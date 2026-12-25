/** The record of everything that was done to the town. The town itself is worked out from it. */
import { v, type Infer } from "convex/values";
import { townTime } from "../../town/src/clock.ts";
import { eventsFrom, type StoredEvent } from "../../town/src/stored.ts";
import { openTown, runTown, type TownState } from "../../town/src/town.ts";
import type { Doc } from "../_generated/dataModel";
import { query, type MutationCtx, type QueryCtx } from "../_generated/server";
import { doneValidator } from "./shapes";

/** Long enough for every open page to hear of something before it happens. */
const NOTICE = 1.5;
const LATEST = 12;
const AT_ONCE = 400;
/** More than this between two copies would mean that copying has stopped. */
const MOST_BETWEEN_COPIES = 4000;

export const timeNow = () => townTime(Date.now());
export const eventValidator = v.object({ id: v.string(), at: v.number(), done: doneValidator });
const sent = ({ _id, at, done }: Doc<"townEvents">): Infer<typeof eventValidator> => ({ id: _id, at, done });

/** Writes down what was done. No two things share a moment, so that their order is the same everywhere. */
export const recordDone = async (ctx: MutationCtx, done: Infer<typeof doneValidator>, soonest = timeNow() + NOTICE) => {
  const last = await ctx.db.query("townEvents").withIndex("by_at").order("desc").first();
  const at = Math.max(Math.round(soonest * 1000) / 1000, done.kind === "idea" ? 0 : last && last.at < soonest + 1 ? last.at + 0.001 : 0);
  return { eventId: await ctx.db.insert("townEvents", { at, done }), at };
};

/** What was done last. Pages keep this open, so it stays small. */
export const latest = query({
  args: {}, returns: v.array(eventValidator),
  handler: async (ctx) => (await ctx.db.query("townEvents").withIndex("by_creation_time").order("desc").take(LATEST)).map(sent).reverse(),
});
/** What was done after a moment, for a page that opens or lost its connection. */
export const after = query({
  args: { at: v.number() }, returns: v.object({ events: v.array(eventValidator), isAll: v.boolean() }),
  handler: async (ctx, { at }) => {
    const events = await ctx.db.query("townEvents").withIndex("by_at", (q) => q.gt("at", at)).take(AT_ONCE);
    return { events: events.map(sent), isAll: events.length < AT_ONCE };
  },
});

export const latestCopy = async (ctx: QueryCtx): Promise<TownState> => {
  const copy = await ctx.db.query("townCopies").withIndex("by_at").order("desc").first();
  return copy ? (JSON.parse(copy.state) as TownState) : openTown();
};
/** The town at a moment after the last copy. */
export const townAt = async (ctx: QueryCtx, time: number, opening?: TownState) => {
  const from = opening ?? (await latestCopy(ctx));
  const stored: StoredEvent[] = (await ctx.db.query("townEvents").withIndex("by_at", (q) => q.gt("at", from.time).lte("at", time)).take(MOST_BETWEEN_COPIES)).map(sent);
  return runTown(from, time, eventsFrom(stored, [...from.settlers, ...from.newcomers].map(({ id }) => id)));
};
