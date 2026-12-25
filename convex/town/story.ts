/** Keeps the town's one story going while somebody watches: a chapter, time to choose, a pause, and the next one. */
import { v } from "convex/values";
import { z } from "zod";
import { MINUTE } from "../../town/src/clock.ts";
import { readWritten } from "../../town/src/happening.ts";
import { readTown } from "../../town/src/town.ts";
import { internal } from "../_generated/api";
import type { Doc } from "../_generated/dataModel";
import { internalAction, internalMutation, internalQuery, type MutationCtx } from "../_generated/server";
import { accountFor } from "../spending";
import { ask } from "../writer/ask";
import { chapterByHand, chapterQuestion, comingIn, isByHand, readChapter } from "./chapters";
import { judgeScene } from "./judge";
import { recordDone, timeNow, townAt, withDone } from "./record";
import { idsIn, isPlayable, peopleOf } from "./wishes";

/** The rhythm, in seconds. With a chapter of about a minute, one begins about every 20 minutes. */
const VOTING = 4 * MINUTE;
const PAUSE_BETWEEN_CHAPTERS = 14 * MINUTE;
const PAUSE_BETWEEN_STORIES = 3 * MINUTE;
/** Pages say every minute that somebody is there. */
const WATCHED_WITHIN = 2 * MINUTE;
const PATIENCE_MS = 100_000;
/** Whoever has been writing for this long has been lost on the way. */
const LOST_AFTER = 3 * MINUTE;

/** Only one writer at a time. The moment they began is what they show when they are done. */
const startWriting = async (ctx: MutationCtx, row: Doc<"townStory"> | null, since: number) => {
  if (row?.writingSince !== undefined && since - row.writingSince < LOST_AFTER) return;
  if (row) await ctx.db.patch("townStory", row._id, { writingSince: since });
  else await ctx.db.insert("townStory", { nextAt: since, writingSince: since });
  await ctx.scheduler.runAfter(0, internal.town.story.write, { since });
};
export const goOn = internalMutation({
  args: {}, returns: v.null(),
  handler: async (ctx) => {
    const time = timeNow();
    const row = await ctx.db.query("townStory").first();
    if (row && time < row.nextAt) return null;
    const isWatched = await ctx.db.query("townVisits").withIndex("by_seenAt", (q) => q.gt("seenAt", time - WATCHED_WITHIN)).first();
    if (isWatched) await startWriting(ctx, row, time);
    return null;
  },
});
/** The next chapter right away, watched or not, for whoever runs the town: npx convex run town/story:next */
export const next = internalMutation({
  args: {}, returns: v.null(),
  handler: async (ctx) => { await startWriting(ctx, await ctx.db.query("townStory").first(), timeNow()); return null; },
});

export const townToWriteFor = internalQuery({ args: { at: v.number() }, returns: v.string(), handler: async (ctx, { at }) => JSON.stringify(await townAt(ctx, at)) });
export const write = internalAction({
  args: { since: v.number() }, returns: v.null(),
  handler: async (ctx, { since }) => {
    const until = Date.now() + PATIENCE_MS;
    const at = timeNow();
    const written = await (async () => {
      const town = readTown(await ctx.runQuery(internal.town.story.townToWriteFor, { at }));
      const coming = comingIn(town);
      if (isByHand(coming)) return undefined;
      const residents = idsIn(town);
      const account = accountFor(ctx, "story");
      const isWhole = (answer: unknown) => { try { return Boolean(readChapter(answer, residents, coming)); } catch { return false; } };
      const answer = await ask(account, { system: "You write the ongoing story of a live cartoon town that is suitable for all ages.", content: chapterQuestion(town, at, coming), answer: z.record(z.string(), z.unknown()).refine(isWhole, "that is not a whole chapter"), isDescribed: true, until });
      const { draft, ...chapter } = readChapter(answer, residents, coming);
      const scene = readWritten(draft, residents);
      const { fine, reason } = await judgeScene(account, { people: peopleOf(town, scene.script.cast), scene: { story: chapter, scene } }, until);
      if (!fine) { console.info("a chapter was turned down:", reason); return undefined; }
      const { number, of, story } = coming;
      return { ...chapter, draft, number, of, saga: story?.saga ?? `story-${Math.round(at)}`, title: story?.title ?? chapter.title };
    })().catch((error: unknown) => { console.warn("no model wrote this chapter:", error instanceof Error ? error.message : error); return undefined; });
    await ctx.runMutation(internal.town.story.settle, { since, written });
    return null;
  },
});

const writtenValidator = v.object({ saga: v.string(), title: v.string(), number: v.number(), of: v.number(), heading: v.string(), draft: v.string(), question: v.string(), choices: v.array(v.object({ label: v.string(), means: v.string() })) });
/** Puts the next chapter on the square: the model's, or one written by hand. */
export const settle = internalMutation({
  args: { since: v.number(), written: v.optional(writtenValidator) }, returns: v.null(),
  handler: async (ctx, { since, written }) => {
    const row = await ctx.db.query("townStory").first();
    if (row?.writingSince !== since) return null;
    const town = await townAt(ctx, timeNow());
    const coming = comingIn(town);
    const fits = written && written.number === coming.number && (!coming.story || coming.story.saga === written.saga) && isPlayable(written.draft, town);
    const { title: sagaTitle, choices, ...chapter } = fits ? written : chapterByHand(town, coming);
    const stored = { ...chapter, sagaTitle, choices: [...choices] };
    const done = { kind: "chapter", chapter: { ...stored, closes: 0 } } as const;
    const { eventId, at } = await recordDone(ctx, done);
    /** Only the town knows when everybody is on the square and the chapter is over. */
    const { story } = withDone(town, eventId, at, done);
    if (story?.now.id !== eventId) throw new Error(`no device could play "${chapter.heading}" of ${chapter.saga}`);
    const isLast = !choices.length;
    const closes = isLast ? story.until : story.until + VOTING;
    await ctx.db.patch("townEvents", eventId, { done: { kind: "chapter", chapter: { ...stored, closes } } });
    await ctx.db.patch("townStory", row._id, {
      writingSince: undefined, nextAt: closes + (isLast ? PAUSE_BETWEEN_STORIES : PAUSE_BETWEEN_CHAPTERS),
      voting: isLast ? undefined : { from: story.until, until: closes, choices: choices.length },
    });
    return null;
  },
});
