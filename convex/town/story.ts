/** Keeps the town's one story going: a chapter begins on every full hour in town, and until shortly before the next, people choose and help. */
import { v } from "convex/values";
import { HOUR, realTime } from "../../town/src/clock.ts";
import { closesAfter, nextChapterAt, onTheHour, taskFor } from "../../town/src/story.ts";
import { GATHERING } from "../../town/src/town.ts";
import { internal } from "../_generated/api";
import { internalMutation, type MutationCtx, type QueryCtx } from "../_generated/server";
import { nextChapter } from "./chapters";
import { characterOf } from "./characters";
import { NOTICE, recordDone, timeNow, townAt, withDone } from "./record";

/** The story waits while nobody looks at the town. */
const GOES_ON_FOR = 3 * HOUR;
/** A chapter goes on the record this long before it begins, because people have to walk to the square first. */
const PUT_UP_BEFORE = GATHERING + NOTICE;
/** More of them make no difference to what a task takes. */
const MOST_SEEN = 40;

const storyRow = (ctx: QueryCtx) => ctx.db.query("townStory").first();
const begin = async (ctx: MutationCtx, startsAt: number) => {
  const row = await storyRow(ctx);
  const preparing = { startsAt };
  if (row) await ctx.db.replace("townStory", row._id, { voting: row.voting, preparing });
  else await ctx.db.insert("townStory", { preparing });
  await ctx.scheduler.runAt(realTime(startsAt - PUT_UP_BEFORE), internal.town.story.play, { startsAt });
};
/** A cron only knows minutes, so it asks for the chapter a little early, and this sees to it that it is put up on the second. */
export const prepare = internalMutation({
  args: {}, returns: v.null(),
  handler: async (ctx) => {
    const time = timeNow();
    const startsAt = onTheHour(time);
    if ((await storyRow(ctx))?.preparing?.startsAt === startsAt) return null;
    const visit = await ctx.db.query("townVisits").withIndex("by_seenAt").order("desc").first();
    if (!visit || time - visit.seenAt > GOES_ON_FOR) return null;
    const { story } = await townAt(ctx, time);
    if (!story || nextChapterAt(story, time) === startsAt) await begin(ctx, startsAt);
    return null;
  },
});
/** The next chapter at once, for whoever runs the town: npx convex run town/story:next */
export const next = internalMutation({
  args: {}, returns: v.null(),
  handler: async (ctx) => { await begin(ctx, timeNow() + PUT_UP_BEFORE); return null; },
});

/** How many of those who were here in the last hour have a character that can help. */
const helpersAround = async (ctx: QueryCtx, time: number) => {
  const visits = await ctx.db.query("townVisits").withIndex("by_seenAt", (q) => q.gt("seenAt", time - HOUR)).order("desc").take(MOST_SEEN);
  const characters = await Promise.all([...new Set(visits.map(({ owner }) => owner))].map((owner) => characterOf(ctx, owner)));
  return characters.filter(Boolean).length;
};
/** Puts the next chapter up on the square. */
export const play = internalMutation({
  args: { startsAt: v.number() }, returns: v.null(),
  handler: async (ctx, { startsAt }) => {
    const row = await storyRow(ctx);
    if (row?.preparing?.startsAt !== startsAt) return null;
    const time = timeNow();
    const town = await townAt(ctx, time);
    const { task, ...chapter } = nextChapter(town);
    const stored = { ...chapter, ...(task && { task: { ...taskFor(task, await helpersAround(ctx, time)), deeds: [...task.deeds] } }) };
    const done = { kind: "chapter", chapter: { ...stored, closes: 0 } } as const;
    const { eventId, at } = await recordDone(ctx, done);
    /** Only the town knows when everybody is on the square and the chapter is over. */
    const { story } = withDone(town, eventId, at, done);
    if (story?.now.id !== eventId) throw new Error(`no device could play "${chapter.heading}" of ${chapter.saga}`);
    const isLast = !chapter.choices.length;
    const closes = isLast ? story.until : closesAfter(story.until);
    await ctx.db.patch("townEvents", eventId, { done: { kind: "chapter", chapter: { ...stored, closes } } });
    await ctx.db.patch("townStory", row._id, { preparing: undefined, voting: isLast ? undefined : { from: story.until, until: closes, choices: chapter.choices.length } });
    return null;
  },
});
