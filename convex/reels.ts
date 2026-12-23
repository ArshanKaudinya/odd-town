import { paginationOptsValidator } from "convex/server";
import { ConvexError, v } from "convex/values";
import { rewriteLine, storyProblems, wordsOf, type Story } from "../render/src/story-spec.ts";
import type { Doc, Id } from "./_generated/dataModel";
import { internalQuery, mutation, query, type MutationCtx, type QueryCtx } from "./_generated/server";
import { spend } from "./allowance";
import { linksTo } from "./files";
import { browserOwner, currentOwner, signedInOwner } from "./owners";
import { USUAL_OPTIONS, writtenAlike } from "./options";
import { startingChoices } from "./settings";
import { chunksOf, clearProgress, PREVIEWS_AT_MOST, startMaking } from "./studio";
import { narratorValidator, optionsValidator, styleValidator } from "./validators";
import { carryOn, startWriting } from "./writing";

/** Room for any script or pile of notes. The upper end only keeps out things that are not ideas at all. */
const IDEA_LENGTH = { min: 3, max: 50_000 };
const HEADING_LENGTH = 120;
const RECENT_REELS = 24;
const CLAIMS_AT_ONCE = 100;

const ownReel = async (ctx: QueryCtx, id: Id<"reels">, visitor: string) => {
  const reel = await ctx.db.get("reels", id);
  if (!reel || reel.owner !== (await currentOwner(ctx, visitor))) throw new ConvexError("This reel belongs to someone else.");
  return reel;
};
/** A reel whose script may still be thrown away and written again. */
export const rewritableReel = async (ctx: MutationCtx, id: Id<"reels">, visitor: string) => {
  const reel = await ownReel(ctx, id, visitor);
  if (reel.stage !== "script" && reel.stage !== "failed") throw new ConvexError("This reel can’t be rewritten right now.");
  return reel;
};
const editableReel = async (ctx: MutationCtx, id: Id<"reels">, visitor: string) => {
  const reel = await ownReel(ctx, id, visitor);
  if (reel.stage !== "script" && !(reel.stage === "failed" && reel.story)) throw new ConvexError("This reel can’t be changed right now.");
  return reel;
};
const firstPreview = async (ctx: QueryCtx, reelId: Id<"reels">) => {
  const preview = await ctx.db.query("previews").withIndex("by_reel_and_frame", (q) => q.eq("reelId", reelId)).first();
  return preview && ctx.storage.getUrl(preview.picture);
};
export const checkIdea = (idea: string) => {
  const trimmed = idea.trim();
  if (trimmed.length < IDEA_LENGTH.min) throw new ConvexError("Add an idea first. A few words is enough.");
  if (trimmed.length > IDEA_LENGTH.max) throw new ConvexError(`That’s ${trimmed.length.toLocaleString("en")} characters, and the most that fits is ${IDEA_LENGTH.max.toLocaleString("en")}. Paste the part the reel should be about.`);
  return trimmed;
};
/** What to call a reel. Until it has a title, the owner sees how their idea starts, and nobody else sees any of it. */
const headingOf = ({ story, idea }: Doc<"reels">, mine: boolean) => {
  if (story) return story.title;
  if (!mine) return "A reel in the making";
  const words = wordsOf(idea).join(" ");
  return words.length > HEADING_LENGTH ? `${words.slice(0, HEADING_LENGTH).trimEnd()}…` : words;
};

export const create = mutation({
  args: { visitor: v.string(), idea: v.string(), style: styleValidator, options: v.optional(optionsValidator) },
  handler: async (ctx, { visitor, idea, style, options = USUAL_OPTIONS }) => {
    const owner = await currentOwner(ctx, visitor);
    const { narrator } = await startingChoices(ctx, owner);
    const reel = { owner, idea: checkIdea(idea), style, narrator, options, stage: "writing" as const };
    await spend(ctx, owner, "script");
    const reelId = await ctx.db.insert("reels", reel);
    await startWriting(ctx, reelId, options);
    return reelId;
  },
});

/** Writes the script again, from the same idea or a new wording of it, with the same options or new ones. A script that failed halfway goes on from there if nothing about it changed. */
export const rewrite = mutation({
  args: { visitor: v.string(), reelId: v.id("reels"), idea: v.optional(v.string()), options: v.optional(optionsValidator) },
  handler: async (ctx, { visitor, reelId, idea, options }) => {
    const reel = await rewritableReel(ctx, reelId, visitor);
    const wording = checkIdea(idea ?? reel.idea);
    await spend(ctx, reel.owner, "script");
    const wanted = options ?? reel.options ?? USUAL_OPTIONS;
    const { unfinished } = reel;
    await ctx.db.patch("reels", reelId, { idea: wording, options: wanted, stage: "writing", problem: undefined, unfinished: undefined, story: undefined, facts: undefined, shortened: undefined, review: undefined });
    if (unfinished && wording === reel.idea && writtenAlike(wanted, reel.options ?? USUAL_OPTIONS)) return carryOn(ctx, reelId, wanted, unfinished);
    await startWriting(ctx, reelId, wanted, reel.story?.lines.map(({ text }) => text).join(" / "));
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
    await ctx.db.patch("reels", reelId, { story: edited, review: undefined });
  },
});

export const choose = mutation({
  args: { visitor: v.string(), reelId: v.id("reels"), style: v.optional(styleValidator), narrator: v.optional(narratorValidator) },
  handler: async (ctx, { visitor, reelId, style, narrator }) => {
    const reel = await editableReel(ctx, reelId, visitor);
    const restyled = style !== undefined && style !== reel.style;
    await ctx.db.patch("reels", reelId, { style: style ?? reel.style, narrator: narrator ?? reel.narrator, review: restyled ? undefined : reel.review });
  },
});

export const make = mutation({
  args: { visitor: v.string(), reelId: v.id("reels") },
  handler: async (ctx, { visitor, reelId }) => {
    const owner = await signedInOwner(ctx, "Sign in to make the reel.");
    const reel = await editableReel(ctx, reelId, visitor);
    await spend(ctx, owner, "reel");
    await clearProgress(ctx, reelId);
    await ctx.db.patch("reels", reelId, { problem: undefined, frames: undefined, lineStarts: undefined });
    await startMaking(ctx, reel);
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
    const { owner, idea, style, narrator, options, story, facts } = await ownReel(ctx, reelId, visitor);
    if (!story) throw new ConvexError("This reel has no script to reuse.");
    return ctx.db.insert("reels", { owner, idea, style, narrator, options, story, facts, stage: "script" });
  },
});

/** The words of a story. How they are filmed stays on the server. */
const scriptOf = ({ title, lines }: Story) => ({ title, lines: lines.map(({ text }) => ({ text })) });

/** Anyone with the link may watch; only the owner may change anything. The address comes from a link, so it may be anything. */
export const watch = query({
  args: { visitor: v.string(), address: v.string() },
  handler: async (ctx, { visitor, address }) => {
    const reelId = ctx.db.normalizeId("reels", address);
    const reel = reelId && (await ctx.db.get("reels", reelId));
    if (!reel) return null;
    const { owner, idea, style, narrator, options = USUAL_OPTIONS, stage, problem, story, writing, facts = [], shortened = false, review, frames, lineStarts } = reel;
    const mine = owner === (await currentOwner(ctx, visitor));
    const chunks = await chunksOf(ctx, reelId);
    const previews = await ctx.db.query("previews").withIndex("by_reel_and_frame", (q) => q.eq("reelId", reelId)).take(PREVIEWS_AT_MOST);
    return {
      id: reelId, mine, title: headingOf(reel, mine), style, narrator, options, stage, story: story && scriptOf(story), writing, review: review && { round: review.round, state: review.state }, frames, lineStarts, ...linksTo(reel),
      forOwner: mine ? { idea, problem, facts, shortened, reviewChanges: review?.changes ?? [] } : null,
      ahead: stage === "queued" ? (await ctx.db.query("reels").withIndex("by_stage_and_queuedAt", (q) => q.eq("stage", "queued").lt("queuedAt", reel.queuedAt)).take(50)).length : 0,
      chunks: chunks.map(({ frames, framesDone }) => ({ frames, framesDone })),
      previews: await Promise.all(previews.map(async ({ frame, picture }) => ({ frame, url: await ctx.storage.getUrl(picture) }))),
    };
  },
});

const summaryOf = async (ctx: QueryCtx, reel: Doc<"reels">) => {
  const chunks = reel.stage === "drawing" ? await chunksOf(ctx, reel._id) : [];
  return {
    id: reel._id, title: headingOf(reel, true), stage: reel.stage, frames: reel.frames,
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
