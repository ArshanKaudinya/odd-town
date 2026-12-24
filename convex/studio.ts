/** The way from a finished script to a reel: review the shots as often as the owner asked, then record, draw and join it. */
import { vOnCompleteValidator } from "@convex-dev/workpool";
import { MINUTE } from "@convex-dev/rate-limiter";
import { v, type Infer } from "convex/values";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import { internalMutation, internalQuery, type MutationCtx } from "./_generated/server";
import { handedBack, madeGood } from "./allowance";
import { MACHINES, stretchesOf } from "./drawing";
import { idleUntil, REVIEW_TURN_MS, STUDIO_STEP_MS } from "./due";
import { chunksOf, discardPictures, discardStretches, discardUnused, discardVideos, discardWork, withdrawUndrawn, WITHOUT_WORK } from "./kept";
import { NARRATORS } from "./narrators";
import { roundsOf, USUAL_OPTIONS } from "./options";
import { untilNextModelRequest } from "./pacing";
import { reviewers, studio, writers } from "./pools";
import { isAt, nextRun, reelAt, tryFields, type Try } from "./tries";
import { recordingValidator, reviewValidator, storyValidator } from "./validators";

type Reel = Doc<"reels">;
const IN_THE_STUDIO = ["recording", "drawing", "finishing"] as const;
/** After this long, the plan the reel already has is filmed without the reviewer's word. */
const REVIEWER_PATIENCE_MS = 6 * MINUTE;

const leaveQueue = async (ctx: MutationCtx, reelId: Id<"reels">) => {
  const place = await ctx.db.query("waiting").withIndex("by_reel", (q) => q.eq("reelId", reelId)).unique();
  if (place) await ctx.db.delete("waiting", place._id);
};
/** One reel at a time, because drawing uses every machine there is for it. */
export const startNextReel = async (ctx: MutationCtx) => {
  const first = (stage: Reel["stage"]) => ctx.db.query("reels").withIndex("by_stage_and_queuedAt", (q) => q.eq("stage", stage)).first();
  for (const stage of IN_THE_STUDIO) if (await first(stage)) return;
  const next = await first("queued");
  if (!next) return;
  const attempt = { reelId: next._id, run: next.run };
  await leaveQueue(ctx, next._id);
  await ctx.db.patch("reels", next._id, { stage: "recording", dueAt: Date.now() + STUDIO_STEP_MS });
  await studio.enqueueAction(ctx, internal.production.recordVoice, attempt, whenItBreaks(attempt, "recording"));
};
const queueForDrawing = async (ctx: MutationCtx, reelId: Id<"reels">) => {
  await ctx.db.patch("reels", reelId, { stage: "queued", queuedAt: Date.now(), dueAt: undefined });
  await ctx.db.insert("waiting", { reelId });
  await startNextReel(ctx);
};

/** Takes a reel out of the studio, wherever it is, and lets the next one in. Whatever is finished stays, so that another try goes on from there. */
const takeOut = async (ctx: MutationCtx, { _id, owner, recording, testPictures }: Reel, left: Partial<Reel>) => {
  await leaveQueue(ctx, _id);
  await discardPictures(ctx, testPictures);
  await withdrawUndrawn(ctx, _id);
  await ctx.db.patch("reels", _id, { testPictures: undefined, drawingRound: undefined, dueAt: idleUntil({ owner, recording }), ...left });
  await startNextReel(ctx);
};
const BROKE = "Something broke while making this reel. Your script is safe, so you can try again.";
export const failMaking = async (ctx: MutationCtx, reel: Reel, problem = BROKE) => {
  const failed = { stage: "failed" as const, problem, charges: madeGood(reel.charges, "reel") };
  /** Joining kept work has failed as well, so something may be wrong with that work. */
  const suspect = reel.stage === "finishing" && reel.resumed;
  if (suspect) await discardWork(ctx, reel);
  await takeOut(ctx, reel, suspect ? { ...failed, ...WITHOUT_WORK, dueAt: idleUntil({ owner: reel.owner }) } : failed);
};
/** Nothing was spent yet on a reel that only waited its turn, so giving up its place costs nothing. */
export const cancelMaking = (ctx: MutationCtx, reel: Reel) => takeOut(ctx, reel, {
  stage: "script", review: reel.stage === "reviewing" ? undefined : reel.review, charges: reel.stage === "queued" ? handedBack(reel.charges, "reel") : reel.charges,
});
/** Work that is still running for the reel finds it gone and stops. */
export const removeReel = async (ctx: MutationCtx, reel: Reel) => {
  const { _id, testPictures, videoKey, posterKey } = reel;
  await leaveQueue(ctx, _id);
  await discardPictures(ctx, testPictures);
  await discardWork(ctx, reel);
  await discardVideos(ctx, [videoKey, posterKey]);
  await ctx.db.delete("reels", _id);
  await startNextReel(ctx);
};

/** Shots are not reviewed again once a reviewer has seen them, or once the reel was drawn without waiting for one. */
export const startMaking = async (ctx: MutationCtx, reel: Reel) => {
  const { _id, options = USUAL_OPTIONS, review, recording } = reel;
  const run = nextRun(reel);
  const settled = review?.state === "done" || (review?.state === "failed" && recording !== undefined);
  await ctx.db.patch("reels", _id, { run, problem: undefined, resumed: recording ? true : undefined });
  if (roundsOf(options) > 0 && !settled) await queueForReview(ctx, { reelId: _id, run }, 1, []);
  else await queueForDrawing(ctx, _id);
};

const reviewStepValidator = v.object({ ...tryFields, round: v.optional(v.number()), step: v.optional(v.union(v.literal("picturing"), v.literal("mending"))) });
type ReviewStep = Infer<typeof reviewStepValidator>;
const whenReviewBreaks = (context: ReviewStep) => ({ onComplete: internal.studio.reviewEnded, onCompleteExcludeKinds: ["success" as const], context });
const queueForReview = async (ctx: MutationCtx, attempt: Try, round: number, changes: string[]) => {
  await ctx.db.patch("reels", attempt.reelId, { stage: "reviewing", review: { round, state: "waiting", changes }, dueAt: Date.now() + REVIEW_TURN_MS });
  await reviewers.enqueueAction(ctx, internal.rehearsing.pictureShots, { ...attempt, round }, whenReviewBreaks({ ...attempt, round, step: "picturing" }));
};

const inReview = async (ctx: MutationCtx, attempt: Try, round: number | undefined) => {
  const reel = await reelAt(ctx, attempt, "reviewing");
  return reel?.review && (round === undefined || reel.review.round === round) ? { ...reel, review: reel.review } : null;
};

const roundFields = { ...tryFields, round: v.number() };
/** Returns whether the review still needs what comes next. */
export const reviewReached = internalMutation({
  args: { ...roundFields, state: reviewValidator.fields.state },
  handler: async (ctx, { round, state, ...attempt }) => {
    const reel = await inReview(ctx, attempt, round);
    if (!reel || reel.review.state === "mending") return false;
    await ctx.db.patch("reels", reel._id, { review: { ...reel.review, state } });
    return true;
  },
});

/** From here on only a model is needed, so no machine and no expensive action waits for it, and asking again does not draw again. */
export const shotsPictured = internalMutation({
  args: { ...roundFields, pictures: v.array(v.id("_storage")) },
  handler: async (ctx, { round, pictures, ...attempt }) => {
    const reel = await inReview(ctx, attempt, round);
    if (!reel || reel.review.state === "mending") return discardUnused(ctx, attempt.reelId, { pictures });
    const wait = await untilNextModelRequest(ctx);
    const until = Date.now() + wait + REVIEWER_PATIENCE_MS;
    await ctx.db.patch("reels", reel._id, { testPictures: pictures, review: { ...reel.review, state: "mending" }, dueAt: until + STUDIO_STEP_MS });
    await writers.enqueueAction(ctx, internal.editing.mendShots, { ...attempt, round, until }, { runAfter: wait, ...whenReviewBreaks({ ...attempt, round, step: "mending" }) });
  },
});

/** What a reviewer needs. Nothing if the review is no longer wanted. */
export const shotsToMend = internalQuery({
  args: roundFields,
  handler: async (ctx, { reelId, run, round }) => {
    const reel = await ctx.db.get("reels", reelId);
    if (!isAt(reel, { run }, "reviewing") || reel.review?.round !== round || !reel.story || !reel.testPictures) return null;
    const { story, style, options = USUAL_OPTIONS, testPictures } = reel;
    return { story, style, options, pictures: testPictures };
  },
});

export const roundReviewed = internalMutation({
  args: { ...roundFields, story: storyValidator, changes: v.array(v.string()) },
  handler: async (ctx, { round, story, changes, ...attempt }) => {
    const reel = await inReview(ctx, attempt, round);
    if (!reel) return;
    const made = [...reel.review.changes, ...changes];
    await discardPictures(ctx, reel.testPictures);
    await ctx.db.patch("reels", reel._id, { story, testPictures: undefined, review: { round, state: "done", changes: made } });
    if (changes.length && round < roundsOf(reel.options ?? USUAL_OPTIONS)) await queueForReview(ctx, attempt, round + 1, made);
    else await queueForDrawing(ctx, reel._id);
  },
});

/** The plan the reel already has can be filmed, so a review that breaks costs the owner a better reel, not the reel. */
export const skipReview = async (ctx: MutationCtx, { _id, review, testPictures }: Reel) => {
  await discardPictures(ctx, testPictures);
  await ctx.db.patch("reels", _id, { testPictures: undefined, review: review && { ...review, state: "failed" } });
  await queueForDrawing(ctx, _id);
};
export const reviewEnded = internalMutation({
  args: vOnCompleteValidator(reviewStepValidator),
  handler: async (ctx, { context: { round, step, ...attempt }, result }) => {
    if (result.kind === "failed") console.error(attempt.reelId, result.error);
    const reel = await inReview(ctx, attempt, round);
    const pictured = step === "picturing" && reel?.review.state === "mending";
    if (reel && !pictured) await skipReview(ctx, reel);
  },
});

export const drawNextRound = async (ctx: MutationCtx, { _id, run, drawingRound = 0 }: Pick<Reel, "_id" | "run" | "drawingRound">) => {
  const attempt = { reelId: _id, run };
  const dueAt = Date.now() + STUDIO_STEP_MS;
  if ((await chunksOf(ctx, _id)).every(({ video }) => video)) {
    await ctx.db.patch("reels", _id, { stage: "finishing", drawingRound: undefined, dueAt });
    await studio.enqueueAction(ctx, internal.production.finishReel, attempt, whenItBreaks(attempt, "finishing"));
    return;
  }
  const round = drawingRound + 1;
  await ctx.db.patch("reels", _id, { stage: "drawing", drawingRound: round, dueAt });
  await studio.enqueueAction(ctx, internal.production.drawRound, { ...attempt, round }, { onComplete: internal.studio.roundEnded, context: { ...attempt, round } });
};

/** Stretches from an earlier try are used again, unless what they were drawn from or the machines that drew them have changed. */
export const voiceRecorded = internalMutation({
  args: { ...tryFields, recording: recordingValidator, frames: v.number(), lineStarts: v.array(v.number()) },
  handler: async (ctx, { recording, frames, lineStarts, ...attempt }) => {
    const reel = await reelAt(ctx, attempt, "recording");
    if (!reel) return discardUnused(ctx, attempt.reelId, { videos: [recording.production, recording.voice] });
    const { _id, run, style, recording: before } = reel;
    if (before?.production !== recording.production || before.image !== recording.image) await discardStretches(ctx, _id);
    await ctx.db.patch("reels", _id, { recording, frames, lineStarts });
    if (before) await discardUnused(ctx, _id, { videos: [before.production, before.voice] });
    if (!(await chunksOf(ctx, _id)).length) for (const [index, stretch] of stretchesOf(style, frames).entries()) await ctx.db.insert("chunks", { reelId: _id, index, ...stretch, framesDone: 0 });
    await drawNextRound(ctx, { _id, run });
  },
});

/** Changing the script or the narrator is up to the owner, so this is not tried again by itself. */
export const narratorGaveUp = internalMutation({
  args: tryFields,
  handler: async (ctx, attempt) => {
    const reel = await reelAt(ctx, attempt, "recording");
    if (!reel) return;
    const { name } = NARRATORS.find(({ id }) => id === reel.narrator)!;
    await failMaking(ctx, reel, `${name} stumbled over this script. Pick another narrator, then try again.`);
  },
});

/** One stretch for every machine, leaving out what is drawn already. Nothing if the reel is no longer wanted. */
export const stretchesToDraw = internalQuery({
  args: roundFields,
  handler: async (ctx, { reelId, run, round }) => {
    const reel = await ctx.db.get("reels", reelId);
    if (!isAt(reel, { run }, "drawing") || reel.drawingRound !== round || !reel.recording) return null;
    const undrawn = (await chunksOf(ctx, reelId)).filter(({ video }) => !video).slice(0, MACHINES);
    return { style: reel.style, recording: reel.recording, stretches: undrawn.map(({ _id, from, frames }) => ({ chunkId: _id, from, frames })) };
  },
});

/**
 * Returns whether the stretch is still wanted. A stretch that is not drawn gets a new id whenever its reel leaves the studio,
 * so its id alone tells one try from another, and following the drawing never reads the reel.
 */
export const framesDrawn = internalMutation({
  args: { chunkId: v.id("chunks"), framesDone: v.number(), frame: v.number(), picture: v.id("_storage") },
  handler: async (ctx, { chunkId, framesDone, frame, picture }) => {
    const chunk = await ctx.db.get("chunks", chunkId);
    if (!chunk || chunk.video) {
      await discardPictures(ctx, [picture]);
      return false;
    }
    const { reelId } = chunk;
    await ctx.db.patch("chunks", chunkId, { framesDone });
    const old = await ctx.db.query("previews").withIndex("by_reel_and_frame", (q) => q.eq("reelId", reelId).eq("frame", frame)).unique();
    if (old) {
      await discardPictures(ctx, [old.picture]);
      await ctx.db.patch("previews", old._id, { picture });
    } else await ctx.db.insert("previews", { reelId, frame, picture });
    return true;
  },
});

/** Keeps one stretch as soon as it is drawn. Returns whether it was still wanted. */
export const chunkDrawn = internalMutation({
  args: { chunkId: v.id("chunks"), video: v.string(), cover: v.optional(v.string()) },
  handler: async (ctx, { chunkId, video, cover }) => {
    const chunk = await ctx.db.get("chunks", chunkId);
    if (!chunk || chunk.video) {
      if (chunk?.video !== video) await discardVideos(ctx, [video, cover]);
      return false;
    }
    await ctx.db.patch("chunks", chunkId, { video, cover, framesDone: chunk.frames });
    return true;
  },
});

/** A round that broke has still done its work if every stretch is there. */
export const roundEnded = internalMutation({
  args: vOnCompleteValidator(v.object(roundFields)),
  handler: async (ctx, { context: { round, ...attempt }, result }) => {
    if (result.kind === "failed") console.error(attempt.reelId, result.error);
    const reel = await reelAt(ctx, attempt, "drawing");
    if (reel?.drawingRound !== round) return;
    const missing = (await chunksOf(ctx, reel._id)).some(({ video }) => !video);
    if (result.kind !== "success" && missing) await failMaking(ctx, reel);
    else await drawNextRound(ctx, reel);
  },
});

/** Everything there is to join. Nothing if the reel is no longer wanted, or finished already. */
export const piecesOf = internalQuery({
  args: tryFields,
  handler: async (ctx, attempt) => {
    const reel = await ctx.db.get("reels", attempt.reelId);
    if (!isAt(reel, attempt, "finishing") || !reel.recording) return null;
    const chunks = await chunksOf(ctx, attempt.reelId);
    return { recording: reel.recording, chunks: chunks.flatMap(({ video }) => video ?? []), cover: chunks.find(({ cover }) => cover)?.cover };
  },
});

export const finished = internalMutation({
  args: { ...tryFields, videoKey: v.string(), posterKey: v.string() },
  handler: async (ctx, { videoKey, posterKey, ...attempt }) => {
    const reel = await reelAt(ctx, attempt, "finishing");
    if (!reel) return discardUnused(ctx, attempt.reelId, { videos: [videoKey, posterKey] });
    await discardWork(ctx, reel);
    await ctx.db.patch("reels", reel._id, { stage: "done", videoKey, posterKey, recording: undefined, resumed: undefined, dueAt: undefined });
    await startNextReel(ctx);
  },
});

/** Work queued before stages were named only says which reel it was for, and sometimes which stretch. */
const stepValidator = v.object({ ...tryFields, stage: v.optional(v.union(v.literal("recording"), v.literal("finishing"))), chunkId: v.optional(v.id("chunks")) });
const whenItBreaks = (attempt: Try, stage: "recording" | "finishing") => ({ onComplete: internal.studio.stepBroke, onCompleteExcludeKinds: ["success" as const], context: { ...attempt, stage } });
export const stepBroke = internalMutation({
  args: vOnCompleteValidator(stepValidator),
  handler: async (ctx, { context: { stage, chunkId, ...attempt }, result }) => {
    if (result.kind === "failed") console.error(attempt.reelId, result.error);
    if (chunkId && !(await ctx.db.get("chunks", chunkId))) return;
    for (const wanted of stage ? [stage] : IN_THE_STUDIO) {
      const reel = await reelAt(ctx, attempt, wanted);
      if (reel) return failMaking(ctx, reel);
    }
  },
});
