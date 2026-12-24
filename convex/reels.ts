import { paginationOptsValidator } from "convex/server";
import { ConvexError, v } from "convex/values";
import { rewriteLine, storyProblems, wordsOf, type Story } from "../render/src/story-spec.ts";
import { FPS } from "../render/src/timing.ts";
import type { Doc, Id } from "./_generated/dataModel";
import { internalQuery, mutation, query, type MutationCtx, type QueryCtx } from "./_generated/server";
import { charge, spend } from "./allowance";
import { idleUntil } from "./due";
import { linksTo } from "./files";
import { chunksOf, discardStretches, discardWork, previewsOf, WITHOUT_WORK } from "./kept";
import { browserOwner, currentOwner, signedInOwner } from "./owners";
import { questionsIn, USUAL_OPTIONS, writtenAlike } from "./options";
import { startingChoices } from "./settings";
import { cancelMaking, removeReel, startMaking } from "./studio";
import { narratorValidator, optionsValidator, styleValidator } from "./validators";
import { planFor } from "./writer";
import { cancelWriting, carryOn, clearScript, startWriting } from "./writing";

/** Room for any script or pile of notes. The upper end only keeps out things that are not ideas at all. */
const IDEA_LENGTH = { min: 3, max: 50_000 };
const HEADING_LENGTH = 120;
const RECENT_REELS = 24;
const CLAIMS_AT_ONCE = 100;
/** Nobody waits long enough to count further. */
const AHEAD_AT_MOST = 50;
const UNFINISHED_TITLE = "A reel in the making";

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
  if (!mine) return UNFINISHED_TITLE;
  const words = wordsOf(idea).join(" ");
  return words.length > HEADING_LENGTH ? `${words.slice(0, HEADING_LENGTH).trimEnd()}…` : words;
};

export const create = mutation({
  args: { visitor: v.string(), idea: v.string(), style: styleValidator, options: v.optional(optionsValidator) },
  handler: async (ctx, { visitor, idea, style, options = USUAL_OPTIONS }) => {
    const owner = await currentOwner(ctx, visitor);
    const { narrator } = await startingChoices(ctx, owner);
    const reel = { owner, idea: checkIdea(idea), style, narrator, options, stage: "writing" as const };
    const charges = await charge(ctx, { owner }, "writing", questionsIn(planFor(options, {}), options));
    const reelId = await ctx.db.insert("reels", { ...reel, charges });
    await startWriting(ctx, { _id: reelId }, options);
    return reelId;
  },
});

/** Writes the script again, from the same idea or a new wording of it, with the same options or new ones. A script that failed halfway goes on from there if nothing about it changed. */
export const rewrite = mutation({
  args: { visitor: v.string(), reelId: v.id("reels"), idea: v.optional(v.string()), options: v.optional(optionsValidator) },
  handler: async (ctx, { visitor, reelId, idea, options }) => {
    const reel = await rewritableReel(ctx, reelId, visitor);
    const wording = checkIdea(idea ?? reel.idea);
    const wanted = options ?? reel.options ?? USUAL_OPTIONS;
    const unfinished = wording === reel.idea && writtenAlike(wanted, reel.options ?? USUAL_OPTIONS) ? reel.unfinished : undefined;
    const steps = planFor(wanted, unfinished?.notes ?? {});
    const before = reel.options ?? USUAL_OPTIONS;
    const charges = await charge(ctx, reel, "writing", questionsIn(unfinished ? steps.slice(steps.indexOf(unfinished.step)) : steps, wanted), questionsIn(planFor(before, {}), before));
    await clearScript(ctx, reel, { idea: wording, options: wanted, charges });
    if (unfinished) return carryOn(ctx, reel, wanted, unfinished);
    await startWriting(ctx, reel, wanted, reel.story?.lines.map(({ text }) => text).join(" / "));
  },
});

const isWorded = (story: Story, texts: readonly string[]) => {
  const plain = (text: string) => wordsOf(text).join(" ");
  return texts.length === story.lines.length && texts.every((text, i) => plain(text) === plain(story.lines[i]!.text));
};

/**
 * Replaces the script. Every line names the old line whose staging it keeps, so lines can be reworded, added and removed. A voice that was recorded for the old one goes.
 * `editedFrom` is the script the edits were made on, so that they never land on one saved from another tab. Pages opened before it was released leave it out.
 */
export const saveScript = mutation({
  args: { visitor: v.string(), reelId: v.id("reels"), lines: v.array(v.object({ text: v.string(), from: v.number() })), editedFrom: v.optional(v.array(v.string())) },
  handler: async (ctx, { visitor, reelId, lines, editedFrom }) => {
    const reel = await editableReel(ctx, reelId, visitor);
    const { owner, story } = reel;
    if (story && lines.length === story.lines.length && lines.every(({ text, from }, i) => from === i && text === story.lines[i]!.text)) return;
    if (!story || lines.some(({ from }) => !story.lines[from]) || (editedFrom && !isWorded(story, editedFrom)))
      throw new ConvexError("This script was changed somewhere else, so your version wasn’t saved. Copy what you want to keep, then reload the page.");
    const edited = { ...story, lines: lines.map(({ text, from }) => rewriteLine(story.lines[from]!, wordsOf(text).join(" "))) };
    const [problem] = storyProblems(edited);
    if (problem) throw new ConvexError(problem);
    await discardWork(ctx, reel);
    await ctx.db.patch("reels", reelId, { ...WITHOUT_WORK, story: edited, review: undefined, dueAt: idleUntil({ owner }) });
  },
});

/** A new narrator needs a new recording. A new style only needs new drawings. */
export const choose = mutation({
  args: { visitor: v.string(), reelId: v.id("reels"), style: v.optional(styleValidator), narrator: v.optional(narratorValidator) },
  handler: async (ctx, { visitor, reelId, style, narrator }) => {
    const reel = await editableReel(ctx, reelId, visitor);
    const restyled = style !== undefined && style !== reel.style;
    const revoiced = narrator !== undefined && narrator !== reel.narrator;
    if (revoiced) await discardWork(ctx, reel);
    else if (restyled) await discardStretches(ctx, reelId);
    await ctx.db.patch("reels", reelId, {
      ...(revoiced && WITHOUT_WORK), style: style ?? reel.style, narrator: narrator ?? reel.narrator, review: restyled ? undefined : reel.review,
      dueAt: idleUntil({ owner: reel.owner, recording: revoiced ? undefined : reel.recording }),
    });
  },
});

/** Goes on from whatever an earlier try left behind. */
export const make = mutation({
  args: { visitor: v.string(), reelId: v.id("reels") },
  handler: async (ctx, { visitor, reelId }) => {
    await signedInOwner(ctx, "Sign in to make the reel.");
    const reel = await editableReel(ctx, reelId, visitor);
    await ctx.db.patch("reels", reelId, { charges: await charge(ctx, reel, "reel") });
    await startMaking(ctx, reel);
  },
});

/** Stops whatever is being done for a reel. It goes back to its script, or to its idea when there is no script yet. */
export const cancel = mutation({
  args: { visitor: v.string(), reelId: v.id("reels") },
  returns: v.null(),
  handler: async (ctx, { visitor, reelId }) => {
    const reel = await ownReel(ctx, reelId, visitor);
    if (reel.stage === "script" || reel.stage === "failed" || reel.stage === "done") throw new ConvexError("Nothing is being made here right now.");
    await (reel.stage === "writing" ? cancelWriting : cancelMaking)(ctx, reel);
    return null;
  },
});

/** Deletes a reel for good, at any stage, with its videos and everything made on the way. */
export const remove = mutation({
  args: { visitor: v.string(), reelId: v.id("reels") },
  returns: v.null(),
  handler: async (ctx, { visitor, reelId }) => {
    await removeReel(ctx, await ownReel(ctx, reelId, visitor));
    return null;
  },
});

/** Hands everything made in this browser to the account that just signed in there. Returns whether more is waiting. */
export const claim = mutation({
  args: { visitor: v.string() },
  handler: async (ctx, { visitor }) => {
    const owner = await signedInOwner(ctx, "Sign in to keep these reels.");
    const reels = await ctx.db.query("reels").withIndex("by_owner", (q) => q.eq("owner", browserOwner(visitor))).take(CLAIMS_AT_ONCE);
    for (const { _id, stage, dueAt } of reels) await ctx.db.patch("reels", _id, { owner, dueAt: stage === "writing" ? dueAt : undefined });
    return reels.length === CLAIMS_AT_ONCE;
  },
});

/** A fresh reel from the same script, so it can be tried in another style. */
export const copy = mutation({
  args: { visitor: v.string(), reelId: v.id("reels") },
  handler: async (ctx, { visitor, reelId }) => {
    const { owner, idea, style, narrator, options, story, facts } = await ownReel(ctx, reelId, visitor);
    if (!story) throw new ConvexError("This reel has no script to reuse.");
    await spend(ctx, owner, "copy");
    return ctx.db.insert("reels", { owner, idea, style, narrator, options, story, facts, stage: "script", dueAt: idleUntil({ owner }) });
  },
});

/** The words of a story. How they are filmed stays on the server. */
const scriptOf = ({ title, lines }: Story) => ({ title, lines: lines.map(({ text }) => ({ text })) });

const reelAtAddress = async (ctx: QueryCtx, address: string) => {
  const reelId = ctx.db.normalizeId("reels", address);
  return reelId && ctx.db.get("reels", reelId);
};
const aheadOf = async (ctx: QueryCtx, reelId: Id<"reels">) => {
  const place = await ctx.db.query("waiting").withIndex("by_reel", (q) => q.eq("reelId", reelId)).unique();
  if (!place) return 0;
  return (await ctx.db.query("waiting").withIndex("by_creation_time", (q) => q.lt("_creationTime", place._creationTime)).take(AHEAD_AT_MOST)).length;
};
const drawnSoFar = async (ctx: QueryCtx, reelId: Id<"reels">) => ({
  chunks: (await chunksOf(ctx, reelId)).map(({ frames, framesDone }) => ({ frames, framesDone })),
  previews: await Promise.all((await previewsOf(ctx, reelId)).map(async ({ frame, picture }) => ({ frame, url: await ctx.storage.getUrl(picture) }))),
});
const NOTHING_DRAWN: Awaited<ReturnType<typeof drawnSoFar>> = { chunks: [], previews: [] };

/** How far the drawing is. It changes many times a minute, so it is asked for on its own and never reads the reel. */
export const progress = query({
  args: { address: v.string() },
  handler: async (ctx, { address }) => {
    const reelId = ctx.db.normalizeId("reels", address);
    return reelId ? drawnSoFar(ctx, reelId) : NOTHING_DRAWN;
  },
});

/** What a link to a reel may show before it is opened. The address may be anything, and an unfinished reel says nothing about itself. */
export const card = query({
  args: { address: v.string() },
  handler: async (ctx, { address }) => {
    const reel = await reelAtAddress(ctx, address);
    if (!reel) return null;
    const { stage, style, story, frames } = reel;
    const { poster: cover, video } = linksTo(reel);
    const done = stage === "done";
    return { title: done && story ? story.title : UNFINISHED_TITLE, stage, seconds: done && frames ? frames / FPS : null, style, cover, video };
  },
});

/** Anyone with the link may watch; only the owner may change anything. The address comes from a link, so it may be anything. */
export const watch = query({
  args: { visitor: v.string(), address: v.string() },
  handler: async (ctx, { visitor, address }) => {
    const reel = await reelAtAddress(ctx, address);
    if (!reel) return null;
    const { _id: reelId, charges, owner, idea, style, narrator, options = USUAL_OPTIONS, stage, problem, story, writing, facts = [], shortened = false, review, frames, lineStarts } = reel;
    const mine = owner === (await currentOwner(ctx, visitor));
    return {
      id: reelId, mine, title: headingOf(reel, mine), style, narrator, options, stage, story: story && scriptOf(story), writing, review: review && { round: review.round, state: review.state }, frames, lineStarts, ...linksTo(reel),
      forOwner: mine ? { idea, problem, facts, shortened, reviewChanges: review?.changes ?? [], nextTryIsFree: charges?.[story ? "reel" : "writing"] === "owed" } : null,
      ahead: stage === "queued" ? await aheadOf(ctx, reelId) : 0,
      /** A page opened before `progress` was released reads these from here, and breaks without them. */
      ...NOTHING_DRAWN,
    };
  },
});

const summaryOf = async (ctx: QueryCtx, reel: Doc<"reels">) => ({
  id: reel._id, title: headingOf(reel, true), stage: reel.stage, frames: reel.frames, cover: linksTo(reel).poster ?? (await firstPreview(ctx, reel._id)),
  /** A page opened before `progress` was released prints this, and says “undefined” without it. */
  framesDone: 0,
});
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
