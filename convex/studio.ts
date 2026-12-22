/** The way from a finished script to a reel: review the shots as often as the owner asked, then record, draw and join it. */
import { NonRetryableError, Workpool, vOnCompleteValidator } from "@convex-dev/workpool";
import { v } from "convex/values";
import { components, internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import { internalMutation, internalQuery, type MutationCtx, type QueryCtx } from "./_generated/server";
import { roundsOf, USUAL_OPTIONS } from "./options";
import { untilNextModelRequest } from "./pacing";
import { reviewValidator, storyValidator } from "./validators";
import { videos } from "./videos";

/** Daytona's starting plan allows 10 machines at once. Eight leaves room for a review, and for one that is still being deleted. */
const MACHINES = 8;
/** A machine draws a frame in about two seconds, and Convex stops an action after ten minutes, so a long reel goes around the machines more than once. */
const FRAMES_AT_ONCE = 150;
const CHUNKS_AT_MOST = 64;
export const PREVIEWS_AT_MOST = 200;
/** Every step of making a reel. A step that breaks is tried once more before the reel fails. */
const studio = new Workpool(components.studio, { maxParallelism: MACHINES, retryActionsByDefault: true, defaultRetryBehavior: { maxAttempts: 2, initialBackoffMs: 3_000, base: 2 } });
/** A review needs one machine for its test pictures, and may run while another reel is being drawn. */
const reviewers = new Workpool(components.reviewers, { maxParallelism: 1, retryActionsByDefault: true, defaultRetryBehavior: { maxAttempts: 2, initialBackoffMs: 30_000, base: 2 } });

const IN_THE_STUDIO = ["recording", "drawing", "finishing"] as const;
export const chunksOf = (ctx: QueryCtx, reelId: Id<"reels">) =>
  ctx.db.query("chunks").withIndex("by_reel_and_index", (q) => q.eq("reelId", reelId)).take(CHUNKS_AT_MOST);

/** One reel at a time, because drawing uses every machine there is for it. */
const startNextReel = async (ctx: MutationCtx) => {
  const first = (stage: Doc<"reels">["stage"]) => ctx.db.query("reels").withIndex("by_stage_and_queuedAt", (q) => q.eq("stage", stage)).first();
  for (const stage of IN_THE_STUDIO) if (await first(stage)) return;
  const next = await first("queued");
  if (!next) return;
  await ctx.db.patch("reels", next._id, { stage: "recording" });
  await studio.enqueueAction(ctx, internal.production.recordVoice, { reelId: next._id }, whenItBreaks(next._id));
};
const queueForDrawing = async (ctx: MutationCtx, reelId: Id<"reels">) => {
  await ctx.db.patch("reels", reelId, { stage: "queued", queuedAt: Date.now() });
  await startNextReel(ctx);
};

const queueForReview = async (ctx: MutationCtx, reelId: Id<"reels">, round: number, changes: string[]) => {
  await ctx.db.patch("reels", reelId, { stage: "reviewing", review: { round, state: "waiting", changes } });
  await reviewers.enqueueAction(ctx, internal.editing.reviewReel, { reelId, round }, {
    runAfter: await untilNextModelRequest(ctx), onComplete: internal.studio.reviewEnded, onCompleteExcludeKinds: ["success"], context: { reelId },
  });
};

/** Shots that have been reviewed are not reviewed again, so trying again after a failure goes straight to drawing. */
export const startMaking = async (ctx: MutationCtx, { _id, options = USUAL_OPTIONS, review }: Doc<"reels">) => {
  if (roundsOf(options) > 0 && review?.state !== "done") await queueForReview(ctx, _id, 1, []);
  else await queueForDrawing(ctx, _id);
};

const inReview = async (ctx: MutationCtx, reelId: Id<"reels">, round: number) => {
  const reel = await ctx.db.get("reels", reelId);
  if (reel?.stage !== "reviewing" || reel.review?.round !== round) throw new NonRetryableError("this review is no longer wanted");
  return { reel, review: reel.review };
};

export const reviewReached = internalMutation({
  args: { reelId: v.id("reels"), round: v.number(), state: reviewValidator.fields.state },
  handler: async (ctx, { reelId, round, state }) => {
    const { review } = await inReview(ctx, reelId, round);
    await ctx.db.patch("reels", reelId, { review: { ...review, state } });
  },
});

export const roundReviewed = internalMutation({
  args: { reelId: v.id("reels"), round: v.number(), story: storyValidator, changes: v.array(v.string()) },
  handler: async (ctx, { reelId, round, story, changes }) => {
    const { reel, review } = await inReview(ctx, reelId, round);
    const made = [...review.changes, ...changes];
    await ctx.db.patch("reels", reelId, { story, review: { round, state: "done", changes: made } });
    if (changes.length && round < roundsOf(reel.options ?? USUAL_OPTIONS)) await queueForReview(ctx, reelId, round + 1, made);
    else await queueForDrawing(ctx, reelId);
  },
});

/** The plan the reel already has can be filmed, so a review that breaks costs the owner a better reel, not the reel. */
export const reviewEnded = internalMutation({
  args: vOnCompleteValidator(v.object({ reelId: v.id("reels") })),
  handler: async (ctx, { context: { reelId }, result }) => {
    if (result.kind === "failed") console.error(reelId, result.error);
    const reel = await ctx.db.get("reels", reelId);
    if (reel?.stage !== "reviewing" || !reel.review) return;
    await ctx.db.patch("reels", reelId, { review: { ...reel.review, state: "failed" } });
    await queueForDrawing(ctx, reelId);
  },
});

export const voiceRecorded = internalMutation({
  args: { reelId: v.id("reels"), recording: v.object({ production: v.string(), voice: v.string() }), frames: v.number(), lineStarts: v.array(v.number()) },
  handler: async (ctx, { reelId, recording, frames, lineStarts }) => {
    await ctx.db.patch("reels", reelId, { stage: "drawing", recording, frames, lineStarts });
    const count = MACHINES * Math.ceil(frames / (MACHINES * FRAMES_AT_ONCE));
    const startOf = (index: number) => Math.round((index * frames) / count);
    for (let index = 0; index < count; index++) {
      const from = startOf(index);
      const chunkId = await ctx.db.insert("chunks", { reelId, index, from, frames: startOf(index + 1) - from, framesDone: 0 });
      await studio.enqueueAction(ctx, internal.production.drawChunk, { chunkId }, whenItBreaks(reelId, chunkId));
    }
  },
});

/** What a machine needs to draw a stretch. Nothing if the reel has failed since. */
export const chunkToDraw = internalQuery({
  args: { chunkId: v.id("chunks") },
  handler: async (ctx, { chunkId }) => {
    const chunk = await ctx.db.get("chunks", chunkId);
    const reel = chunk && (await ctx.db.get("reels", chunk.reelId));
    return reel?.recording ? { from: chunk!.from, to: chunk!.from + chunk!.frames, style: reel.style, production: reel.recording.production } : null;
  },
});

/** Returns whether the stretch is still wanted. A machine may be drawing for a reel that has failed since. */
export const framesDrawn = internalMutation({
  args: { chunkId: v.id("chunks"), framesDone: v.number(), frame: v.number(), picture: v.id("_storage") },
  handler: async (ctx, { chunkId, framesDone, frame, picture }) => {
    const chunk = await ctx.db.get("chunks", chunkId);
    if (!chunk) {
      await ctx.storage.delete(picture);
      return false;
    }
    const { reelId } = chunk;
    await ctx.db.patch("chunks", chunkId, { framesDone });
    const old = await ctx.db.query("previews").withIndex("by_reel_and_frame", (q) => q.eq("reelId", reelId).eq("frame", frame)).unique();
    if (old) {
      await ctx.storage.delete(old.picture);
      await ctx.db.patch("previews", old._id, { picture });
    } else await ctx.db.insert("previews", { reelId, frame, picture });
    return true;
  },
});

export const chunkDrawn = internalMutation({
  args: { chunkId: v.id("chunks"), video: v.string() },
  handler: async (ctx, { chunkId, video }) => {
    const chunk = await ctx.db.get("chunks", chunkId);
    if (!chunk) return videos.deleteObject(ctx, video);
    const { reelId, frames } = chunk;
    await ctx.db.patch("chunks", chunkId, { video, framesDone: frames });
    if ((await chunksOf(ctx, reelId)).some((chunk) => !chunk.video)) return;
    await ctx.db.patch("reels", reelId, { stage: "finishing" });
    await studio.enqueueAction(ctx, internal.production.finishReel, { reelId }, whenItBreaks(reelId));
  },
});

export const piecesOf = internalQuery({
  args: { reelId: v.id("reels") },
  handler: async (ctx, { reelId }) => {
    const { recording } = (await ctx.db.get("reels", reelId))!;
    return { recording: recording!, chunks: (await chunksOf(ctx, reelId)).map(({ video }) => video!) };
  },
});

export const finished = internalMutation({
  args: { reelId: v.id("reels"), videoKey: v.string(), posterKey: v.string() },
  handler: async (ctx, { reelId, videoKey, posterKey }) => {
    await ctx.db.patch("reels", reelId, { stage: "done", videoKey, posterKey });
    await clearProgress(ctx, reelId);
    await startNextReel(ctx);
  },
});

const stepValidator = v.object({ reelId: v.id("reels"), chunkId: v.optional(v.id("chunks")) });
const whenItBreaks = (reelId: Id<"reels">, chunkId?: Id<"chunks">) => ({ onComplete: internal.studio.stepBroke, onCompleteExcludeKinds: ["success" as const], context: { reelId, chunkId } });
export const stepBroke = internalMutation({
  args: vOnCompleteValidator(stepValidator),
  handler: async (ctx, { context: { reelId, chunkId }, result }) => {
    if (chunkId && !(await ctx.db.get("chunks", chunkId))) return;
    if (result.kind === "failed") console.error(reelId, result.error);
    await ctx.db.patch("reels", reelId, { stage: "failed", problem: "Something broke while making this reel. Your script is safe, so you can try again." });
    await clearProgress(ctx, reelId);
    await startNextReel(ctx);
  },
});

export const clearProgress = async (ctx: MutationCtx, reelId: Id<"reels">) => {
  const { recording } = (await ctx.db.get("reels", reelId))!;
  const chunks = await chunksOf(ctx, reelId);
  for (const { _id } of chunks) await ctx.db.delete("chunks", _id);
  await ctx.db.patch("reels", reelId, { recording: undefined });
  for (const key of [recording?.production, recording?.voice, ...chunks.map(({ video }) => video)]) if (key) await videos.deleteObject(ctx, key);
  for (const { _id, picture } of await ctx.db.query("previews").withIndex("by_reel_and_frame", (q) => q.eq("reelId", reelId)).take(PREVIEWS_AT_MOST)) {
    await ctx.storage.delete(picture);
    await ctx.db.delete("previews", _id);
  }
};
