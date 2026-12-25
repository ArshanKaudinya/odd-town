/** Keeps the town's one story going: a chapter begins on every full hour in town, and until shortly before the next, people choose, help and say what they would like. */
import { ConvexError, v } from "convex/values";
import { z } from "zod";
import { HOUR, realTime } from "../../town/src/clock.ts";
import { readWritten } from "../../town/src/happening.ts";
import { closesAfter, COUNTING, LONGEST_SUGGESTION, nextChapterAt, onTheHour, taskFor } from "../../town/src/story.ts";
import { GATHERING, readTown } from "../../town/src/town.ts";
import { internal } from "../_generated/api";
import { action, internalAction, internalMutation, internalQuery, query, type MutationCtx, type QueryCtx } from "../_generated/server";
import { currentOwner } from "../owners";
import { accountFor } from "../spending";
import { ask } from "../writer/ask";
import { chapterByHand, chapterQuestion, comingIn, isByHand, readChapter, type Suggestion } from "./chapters";
import { characterOf, NO_CHARACTER, ownCharacter, rowOf, wordsOf } from "./characters";
import { judgeScene, judgeWords } from "./judge";
import { allow } from "./limits";
import { NOTICE, recordDone, timeNow, townAt, withDone } from "./record";
import { writtenChapterValidator, type WrittenChapter } from "./shapes";
import { idsIn, isPlayable, peopleOf } from "./wishes";

/** Models cost money, so they write only for a town that somebody has looked at lately. */
const [WRITTEN_FOR_WITHIN, PLAYED_FOR_WITHIN] = [HOUR, 3 * HOUR];
/** A chapter goes on the record this long before it begins, because people have to walk to the square first. */
const PUT_UP_BEFORE = GATHERING + NOTICE;
/** By then, the last vote is on the record. */
const COUNTED = 2;
/** What a finished chapter needs to get onto the record in time. */
const HANDED_IN_BEFORE = 3;
/** More of them make no difference to what a task takes. */
const MOST_SEEN = 40;
const [SUGGESTIONS_READ, SUGGESTIONS_TOLD, SUGGESTIONS_COUNTED, SUGGESTIONS_CLEARED] = [60, 12, 500, 1000];

const storyRow = (ctx: QueryCtx) => ctx.db.query("townStory").first();
const begin = async (ctx: MutationCtx, startsAt: number, isWritten: boolean) => {
  const row = await storyRow(ctx);
  const preparing = { startsAt };
  if (row) await ctx.db.replace("townStory", row._id, { voting: row.voting, preparing });
  else await ctx.db.insert("townStory", { preparing });
  if (isWritten) await ctx.scheduler.runAt(realTime(startsAt - COUNTING + COUNTED), internal.town.story.write, { startsAt });
  await ctx.scheduler.runAt(realTime(startsAt - PUT_UP_BEFORE), internal.town.story.play, { startsAt });
};
/** Whatever becomes of the writer, the chapter is put up in time. */
export const prepare = internalMutation({
  args: {}, returns: v.null(),
  handler: async (ctx) => {
    const time = timeNow();
    const startsAt = onTheHour(time);
    if ((await storyRow(ctx))?.preparing?.startsAt === startsAt) return null;
    const visit = await ctx.db.query("townVisits").withIndex("by_seenAt").order("desc").first();
    const unseenFor = visit ? time - visit.seenAt : Infinity;
    if (unseenFor > PLAYED_FOR_WITHIN) return null;
    const town = await townAt(ctx, time);
    if (town.story && nextChapterAt(town.story, time) !== startsAt) return null;
    const coming = comingIn(town);
    const isWritten = !isByHand(coming) && unseenFor <= WRITTEN_FOR_WITHIN;
    /** Without a model, a story that one began could only be ended, so it waits for somebody to come back. */
    if (coming.story && !isWritten && !isByHand(coming)) return null;
    await begin(ctx, startsAt, isWritten);
    return null;
  },
});
/** The next chapter as soon as it can be written, for whoever runs the town: npx convex run town/story:next */
export const next = internalMutation({
  args: {}, returns: v.null(),
  handler: async (ctx) => {
    const time = timeNow();
    const isWritten = !isByHand(comingIn(await townAt(ctx, time)));
    await begin(ctx, time + (isWritten ? COUNTING : PUT_UP_BEFORE), isWritten);
    return null;
  },
});

/** Those who helped come first, then the latest. */
export const townToWriteFor = internalQuery({
  args: { at: v.number() }, returns: v.object({ town: v.string(), suggestions: v.array(v.object({ by: v.string(), text: v.string() })) }),
  handler: async (ctx, { at }) => {
    const town = await townAt(ctx, at);
    const latest: Suggestion[] = (await ctx.db.query("townSuggestions").order("desc").take(SUGGESTIONS_READ)).map(({ by, text }) => ({ by, text }));
    const hasHelped = ({ by }: Suggestion) => Number(Boolean(town.story?.helped?.[by]));
    return { town: JSON.stringify(town), suggestions: latest.sort((a, b) => hasHelped(b) - hasHelped(a)).slice(0, SUGGESTIONS_TOLD) };
  },
});
export const write = internalAction({
  args: { startsAt: v.number() }, returns: v.null(),
  handler: async (ctx, { startsAt }) => {
    const until = realTime(startsAt - PUT_UP_BEFORE - HANDED_IN_BEFORE);
    try {
      const at = timeNow();
      const asked = await ctx.runQuery(internal.town.story.townToWriteFor, { at });
      const [town, { suggestions }] = [readTown(asked.town), asked];
      const coming = comingIn(town);
      const residents = idsIn(town);
      const account = accountFor(ctx, "story");
      const isWhole = (answer: unknown) => { try { return Boolean(readChapter(answer, residents, coming, suggestions)); } catch { return false; } };
      const answer = await ask(account, { system: "You write the ongoing story of a live cartoon town that is suitable for all ages.", content: chapterQuestion(town, at, coming, suggestions), answer: z.record(z.string(), z.unknown()).refine(isWhole, "that is not a whole chapter"), isDescribed: true, until });
      const { draft, ...chapter } = readChapter(answer, residents, coming, suggestions);
      const scene = readWritten(draft, residents);
      const { fine, reason } = await judgeScene(account, { people: peopleOf(town, scene.script.cast), scene: { story: chapter, scene } }, until);
      if (!fine) { console.info("a chapter was turned down:", reason); return null; }
      const { number, of, story } = coming;
      await ctx.runMutation(internal.town.story.handIn, { startsAt, written: { ...chapter, draft, number, of, saga: story?.saga ?? `story-${Math.round(at)}`, title: story?.title ?? chapter.title } });
    } catch (error) { console.warn("no model wrote this chapter:", error instanceof Error ? error.message : error); }
    return null;
  },
});
export const handIn = internalMutation({
  args: { startsAt: v.number(), written: writtenChapterValidator }, returns: v.null(),
  handler: async (ctx, { startsAt, written }) => {
    const row = await storyRow(ctx);
    if (row?.preparing?.startsAt === startsAt) await ctx.db.patch("townStory", row._id, { preparing: { startsAt, written } });
    return null;
  },
});

/** How many of those who were here in the last hour have a character that can help. */
const helpersAround = async (ctx: QueryCtx, time: number) => {
  const visits = await ctx.db.query("townVisits").withIndex("by_seenAt", (q) => q.gt("seenAt", time - HOUR)).order("desc").take(MOST_SEEN);
  const characters = await Promise.all([...new Set(visits.map(({ owner }) => owner))].map((owner) => characterOf(ctx, owner)));
  return characters.filter(Boolean).length;
};
/** Puts the next chapter up on the square: the model's, or one written by hand. */
export const play = internalMutation({
  args: { startsAt: v.number() }, returns: v.null(),
  handler: async (ctx, { startsAt }) => {
    const row = await storyRow(ctx);
    if (row?.preparing?.startsAt !== startsAt) return null;
    const { written } = row.preparing;
    const time = timeNow();
    const town = await townAt(ctx, time);
    const coming = comingIn(town);
    const isWritten = written !== undefined && written.number === coming.number && (!coming.story || coming.story.saga === written.saga) && isPlayable(written.draft, town);
    const { title: sagaTitle, choices, task, ...chapter }: WrittenChapter = isWritten ? written : chapterByHand(town, coming);
    const stored = { ...chapter, sagaTitle, choices, ...(task && { task: { ...taskFor(task, await helpersAround(ctx, time)), deeds: task.deeds } }) };
    const done = { kind: "chapter", chapter: { ...stored, closes: 0 } } as const;
    const { eventId, at } = await recordDone(ctx, done);
    /** Only the town knows when everybody is on the square and the chapter is over. */
    const { story } = withDone(town, eventId, at, done);
    if (story?.now.id !== eventId) throw new Error(`no device could play "${chapter.heading}" of ${chapter.saga}`);
    const isLast = !choices.length;
    const closes = isLast ? story.until : closesAfter(story.until);
    await ctx.db.patch("townEvents", eventId, { done: { kind: "chapter", chapter: { ...stored, closes } } });
    await ctx.db.patch("townStory", row._id, { preparing: undefined, voting: isLast ? undefined : { from: story.until, until: closes, choices: choices.length } });
    if (isWritten) for (const { _id } of await ctx.db.query("townSuggestions").take(SUGGESTIONS_CLEARED)) await ctx.db.delete("townSuggestions", _id);
    return null;
  },
});

const suggestionOf = (ctx: QueryCtx, by: string) => ctx.db.query("townSuggestions").withIndex("by_by", (q) => q.eq("by", by)).unique();
/** What one's character would like to happen next. It waits for the next chapter that a model writes, and a new line takes the place of the old one. */
export const suggest = action({
  args: { visitor: v.string(), text: v.string() }, returns: v.null(),
  handler: async (ctx, { visitor, text }): Promise<null> => {
    const suggestion = wordsOf("Your idea", text, LONGEST_SUGGESTION);
    const { owner, by } = await ctx.runMutation(internal.town.story.askToSuggest, { visitor });
    await judgeWords(ctx, owner, [{ use: "wish", text: suggestion }]);
    await ctx.runMutation(internal.town.story.keepSuggestion, { by, text: suggestion });
    return null;
  },
});
export const askToSuggest = internalMutation({
  args: { visitor: v.string() }, returns: v.object({ owner: v.string(), by: v.string() }),
  handler: async (ctx, { visitor }) => {
    const { owner, resident: by } = await ownCharacter(ctx, visitor);
    await allow(ctx, owner, "suggest");
    return { owner, by };
  },
});
export const keepSuggestion = internalMutation({
  args: { by: v.string(), text: v.string() }, returns: v.null(),
  handler: async (ctx, { by, text }) => {
    if (!(await rowOf(ctx, by))) throw new ConvexError(NO_CHARACTER);
    const before = await suggestionOf(ctx, by);
    if (before) await ctx.db.patch("townSuggestions", before._id, { text });
    else await ctx.db.insert("townSuggestions", { by, text });
    return null;
  },
});
/** What is waiting for the writer: one's own line, and how many there are. */
export const suggestions = query({
  args: { visitor: v.string() }, returns: v.object({ mine: v.optional(v.string()), count: v.number() }),
  handler: async (ctx, { visitor }) => {
    const character = await characterOf(ctx, await currentOwner(ctx, visitor));
    const mine = character && (await suggestionOf(ctx, character.resident));
    return { mine: mine?.text, count: (await ctx.db.query("townSuggestions").take(SUGGESTIONS_COUNTED)).length };
  },
});
