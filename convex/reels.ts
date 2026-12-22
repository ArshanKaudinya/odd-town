import { Workpool, vOnCompleteValidator } from "@convex-dev/workpool";
import { paginationOptsValidator } from "convex/server";
import { ConvexError, v } from "convex/values";
import { rewriteLine, storyProblems, wordsOf } from "../render/src/story-spec.ts";
import { components, internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import { internalMutation, internalQuery, mutation, query, type MutationCtx, type QueryCtx } from "./_generated/server";
import { spend } from "./allowance";
import { linksTo } from "./files";
import { browserOwner, currentOwner, signedInOwner } from "./owners";
import { startingChoices } from "./settings";
import { narratorValidator, stageValidator, storyValidator, styleValidator } from "./validators";

const IDEA_LENGTH = { min: 3, max: 400 };
const RECENT_REELS = 24;
const CLAIMS_AT_ONCE = 100;
const MACHINES_AT_MOST = 16;
const PREVIEWS_AT_MOST = 200;

/** One reel at a time, because each one uses every render machine the plan allows. */
const studio = new Workpool(components.studio, { maxParallelism: 1 });

const ownReel = async (ctx: QueryCtx, id: Id<"reels">, visitor: string) => {
  const reel = await ctx.db.get("reels", id);
  if (!reel || reel.owner !== (await currentOwner(ctx, visitor))) throw new ConvexError("This reel belongs to someone else.");
  return reel;
};
const editableReel = async (ctx: MutationCtx, id: Id<"reels">, visitor: string) => {
  const reel = await ownReel(ctx, id, visitor);
  if (reel.stage !== "script" && !(reel.stage === "failed" && reel.story)) throw new ConvexError("This reel can’t be changed right now.");
  return reel;
};
const chunksOf = (ctx: QueryCtx, reelId: Id<"reels">) =>
  ctx.db.query("chunks").withIndex("by_reel_and_index", (q) => q.eq("reelId", reelId)).take(MACHINES_AT_MOST);
const firstPreview = async (ctx: QueryCtx, reelId: Id<"reels">) => {
  const preview = await ctx.db.query("previews").withIndex("by_reel_and_frame", (q) => q.eq("reelId", reelId)).first();
  return preview && ctx.storage.getUrl(preview.picture);
};
const checkIdea = (idea: string) => {
  const trimmed = idea.trim();
  if (trimmed.length < IDEA_LENGTH.min || trimmed.length > IDEA_LENGTH.max) throw new ConvexError(`Describe your idea in ${IDEA_LENGTH.min} to ${IDEA_LENGTH.max} characters.`);
  return trimmed;
};

export const create = mutation({
  args: { visitor: v.string(), idea: v.string(), style: styleValidator },
  handler: async (ctx, { visitor, idea, style }) => {
    const owner = await currentOwner(ctx, visitor);
    const { narrator } = await startingChoices(ctx, owner);
    const reel = { owner, idea: checkIdea(idea), style, narrator, stage: "writing" as const };
    await spend(ctx, owner, "script");
    const reelId = await ctx.db.insert("reels", reel);
    await ctx.scheduler.runAfter(0, internal.writing.writeStory, { reelId });
    return reelId;
  },
});

/** Starts the script again, from the same idea or a new wording of it. */
export const rewrite = mutation({
  args: { visitor: v.string(), reelId: v.id("reels"), idea: v.optional(v.string()) },
  handler: async (ctx, { visitor, reelId, idea }) => {
    const reel = await ownReel(ctx, reelId, visitor);
    if (reel.stage !== "script" && reel.stage !== "failed") throw new ConvexError("This reel can’t be rewritten right now.");
    const wording = checkIdea(idea ?? reel.idea);
    await spend(ctx, reel.owner, "script");
    await ctx.db.patch("reels", reelId, { idea: wording, stage: "writing", problem: undefined, story: undefined });
    await ctx.scheduler.runAfter(0, internal.writing.writeStory, { reelId });
  },
});

/** Replaces the script. Every line names the old line whose staging it keeps, so lines can be reworded, added and removed. */
export const saveScript = mutation({
  args: { visitor: v.string(), reelId: v.id("reels"), lines: v.array(v.object({ text: v.string(), from: v.number() })) },
  handler: async (ctx, { visitor, reelId, lines }) => {
    const { story } = await editableReel(ctx, reelId, visitor);
    if (!story || lines.some(({ from }) => !story.lines[from])) throw new ConvexError("This script has changed since you opened it. Reload the page.");
    const edited = { ...story, lines: lines.map(({ text, from }) => rewriteLine(story.lines[from]!, wordsOf(text).join(" "))) };
    const [problem] = storyProblems(edited);
    if (problem) throw new ConvexError(problem);
    await ctx.db.patch("reels", reelId, { story: edited });
  },
});

export const choose = mutation({
  args: { visitor: v.string(), reelId: v.id("reels"), style: v.optional(styleValidator), narrator: v.optional(narratorValidator) },
  handler: async (ctx, { visitor, reelId, style, narrator }) => {
    const reel = await editableReel(ctx, reelId, visitor);
    await ctx.db.patch("reels", reelId, { style: style ?? reel.style, narrator: narrator ?? reel.narrator });
  },
});

export const make = mutation({
  args: { visitor: v.string(), reelId: v.id("reels") },
  handler: async (ctx, { visitor, reelId }) => {
    const owner = await signedInOwner(ctx, "Sign in to make the reel.");
    await editableReel(ctx, reelId, visitor);
    await spend(ctx, owner, "reel");
    await clearProgress(ctx, reelId);
    await ctx.db.patch("reels", reelId, { stage: "queued", queuedAt: Date.now(), problem: undefined, frames: undefined, lineStarts: undefined });
    await studio.enqueueAction(ctx, internal.production.produceReel, { reelId }, {
      retry: false, onComplete: internal.reels.produced, onCompleteExcludeKinds: ["success"], context: { reelId },
    });
  },
});

/** Hands everything made in this browser to the account that just signed in there. Returns whether more is waiting. */
export const claim = mutation({
  args: { visitor: v.string() },
  handler: async (ctx, { visitor }) => {
    const owner = await signedInOwner(ctx, "Sign in to keep these reels.");
    const reels = await ctx.db.query("reels").withIndex("by_owner", (q) => q.eq("owner", browserOwner(visitor))).take(CLAIMS_AT_ONCE);
    for (const { _id } of reels) await ctx.db.patch("reels", _id, { owner });
    return reels.length === CLAIMS_AT_ONCE;
  },
});

/** A fresh reel from the same script, so it can be tried in another style. */
export const copy = mutation({
  args: { visitor: v.string(), reelId: v.id("reels") },
  handler: async (ctx, { visitor, reelId }) => {
    const { owner, idea, style, narrator, story } = await ownReel(ctx, reelId, visitor);
    if (!story) throw new ConvexError("This reel has no script to reuse.");
    return ctx.db.insert("reels", { owner, idea, style, narrator, story, stage: "script" });
  },
});

/** Anyone with the link may watch; only the owner may change anything. The address comes from a link, so it may be anything. */
export const watch = query({
  args: { visitor: v.string(), address: v.string() },
  handler: async (ctx, { visitor, address }) => {
    const reelId = ctx.db.normalizeId("reels", address);
    const reel = reelId && (await ctx.db.get("reels", reelId));
    if (!reel) return null;
    const { owner, idea, style, narrator, stage, problem, story, frames, lineStarts } = reel;
    const chunks = await chunksOf(ctx, reelId);
    const previews = await ctx.db.query("previews").withIndex("by_reel_and_frame", (q) => q.eq("reelId", reelId)).take(PREVIEWS_AT_MOST);
    return {
      id: reelId, mine: owner === (await currentOwner(ctx, visitor)), idea, style, narrator, stage, problem, story, frames, lineStarts, ...linksTo(reel),
      ahead: stage === "queued" ? (await ctx.db.query("reels").withIndex("by_stage_and_queuedAt", (q) => q.eq("stage", "queued").lt("queuedAt", reel.queuedAt)).take(50)).length : 0,
      chunks: chunks.map(({ frames, framesDone }) => ({ frames, framesDone })),
      previews: await Promise.all(previews.map(async ({ frame, picture }) => ({ frame, url: await ctx.storage.getUrl(picture) }))),
    };
  },
});

const summaryOf = async (ctx: QueryCtx, reel: Doc<"reels">) => {
  const chunks = reel.stage === "drawing" ? await chunksOf(ctx, reel._id) : [];
  return {
    id: reel._id, title: reel.story?.title ?? reel.idea, stage: reel.stage, frames: reel.frames,
    framesDone: chunks.reduce((sum, { framesDone }) => sum + framesDone, 0), cover: linksTo(reel).poster ?? (await firstPreview(ctx, reel._id)),
  };
};
const reelsOf = async (ctx: QueryCtx, visitor: string) => {
  const owner = await currentOwner(ctx, visitor);
  return ctx.db.query("reels").withIndex("by_owner", (q) => q.eq("owner", owner)).order("desc");
};

export const recent = query({
  args: { visitor: v.string() },
  handler: async (ctx, { visitor }) => Promise.all((await (await reelsOf(ctx, visitor)).take(RECENT_REELS)).map((reel) => summaryOf(ctx, reel))),
});

export const all = query({
  args: { visitor: v.string(), paginationOpts: paginationOptsValidator },
  handler: async (ctx, { visitor, paginationOpts }) => {
    const reels = await (await reelsOf(ctx, visitor)).paginate(paginationOpts);
    return { ...reels, page: await Promise.all(reels.page.map((reel) => summaryOf(ctx, reel))) };
  },
});

export const read = internalQuery({ args: { reelId: v.id("reels") }, handler: (ctx, { reelId }) => ctx.db.get("reels", reelId) });

export const storyWritten = internalMutation({
  args: { reelId: v.id("reels"), story: storyValidator },
  handler: (ctx, { reelId, story }) => ctx.db.patch("reels", reelId, { stage: "script", story }),
});

export const fail = internalMutation({
  args: { reelId: v.id("reels"), problem: v.string() },
  handler: (ctx, { reelId, problem }) => ctx.db.patch("reels", reelId, { stage: "failed", problem }),
});

export const advance = internalMutation({
  args: { reelId: v.id("reels"), stage: stageValidator },
  handler: (ctx, { reelId, stage }) => ctx.db.patch("reels", reelId, { stage }),
});

export const startDrawing = internalMutation({
  args: { reelId: v.id("reels"), chunkFrames: v.array(v.number()), lineStarts: v.array(v.number()) },
  handler: async (ctx, { reelId, chunkFrames, lineStarts }) => {
    await ctx.db.patch("reels", reelId, { stage: "drawing", lineStarts, frames: chunkFrames.reduce((sum, frames) => sum + frames, 0) });
    for (const [index, frames] of chunkFrames.entries()) await ctx.db.insert("chunks", { reelId, index, frames, framesDone: 0 });
  },
});

export const framesDrawn = internalMutation({
  args: { reelId: v.id("reels"), chunk: v.number(), framesDone: v.number(), frame: v.number(), picture: v.id("_storage") },
  handler: async (ctx, { reelId, chunk, framesDone, frame, picture }) => {
    const row = await ctx.db.query("chunks").withIndex("by_reel_and_index", (q) => q.eq("reelId", reelId).eq("index", chunk)).unique();
    if (row) await ctx.db.patch("chunks", row._id, { framesDone });
    const old = await ctx.db.query("previews").withIndex("by_reel_and_frame", (q) => q.eq("reelId", reelId).eq("frame", frame)).unique();
    if (old) {
      await ctx.storage.delete(old.picture);
      await ctx.db.patch("previews", old._id, { picture });
    } else await ctx.db.insert("previews", { reelId, frame, picture });
  },
});

export const finished = internalMutation({
  args: { reelId: v.id("reels"), videoKey: v.string(), posterKey: v.string() },
  handler: async (ctx, { reelId, videoKey, posterKey }) => {
    await ctx.db.patch("reels", reelId, { stage: "done", videoKey, posterKey });
    await clearProgress(ctx, reelId);
  },
});

export const produced = internalMutation({
  args: vOnCompleteValidator(v.object({ reelId: v.id("reels") })),
  handler: async (ctx, { context: { reelId }, result }) => {
    if (result.kind === "failed") console.error(reelId, result.error);
    await ctx.db.patch("reels", reelId, { stage: "failed", problem: "Something broke while making this reel. Your script is safe, so you can try again." });
    await clearProgress(ctx, reelId);
  },
});

async function clearProgress(ctx: MutationCtx, reelId: Id<"reels">) {
  for (const { _id } of await chunksOf(ctx, reelId)) await ctx.db.delete("chunks", _id);
  for (const { _id, picture } of await ctx.db.query("previews").withIndex("by_reel_and_frame", (q) => q.eq("reelId", reelId)).take(PREVIEWS_AT_MOST)) {
    await ctx.storage.delete(picture);
    await ctx.db.delete("previews", _id);
  }
}
