/** The record of everything that was done to the town. The town itself is worked out from it. */
import { v, type Infer } from "convex/values";
import { gunzipSync, gzipSync, strFromU8, strToU8 } from "fflate";
import { townTime } from "../../town/src/clock.ts";
import { eventsFrom } from "../../town/src/stored.ts";
import { openTown, readTown, runTown, type TownState } from "../../town/src/town.ts";
import { internal } from "../_generated/api";
import type { Doc } from "../_generated/dataModel";
import { query, type MutationCtx, type QueryCtx } from "../_generated/server";
import { doneValidator, type Done } from "./shapes";

/** Most open pages hear of something before it happens. The others go back and catch up. */
export const NOTICE = 0.35;
const LATEST = 6;
const AT_ONCE = 400;
export const READ_AT_ONCE = 1000;
/** A copy is made every hour, and also about once in this many events, so that nobody has to go through many more than that. */
const EVENTS_A_COPY = 1000;

export const timeNow = () => townTime(Date.now());
export const eventValidator = v.object({ id: v.string(), at: v.number(), done: doneValidator });
const sent = ({ _id, at, done }: Doc<"townEvents">): Infer<typeof eventValidator> => ({ id: _id, at, done });

/** Whose character did it, so that everything of theirs can be found again. */
const doerOf = (done: Done) => {
  switch (done.kind) {
    case "idea": return "by" in done ? done.by : undefined;
    case "arrival": return done.resident.id;
    case "departure": case "order": return done.who;
    case "chapter": return undefined;
  }
};
/** Writes down what was done, at a moment that nothing else has, so that the order is the same everywhere. It reads nothing, because then a whole crowd can do things at once without getting in each other's way. */
export const recordDone = async (ctx: MutationCtx, done: Done) => {
  const at = timeNow() + NOTICE + Math.random() / 1000;
  if (Math.random() < 1 / EVENTS_A_COPY) await ctx.scheduler.runAfter(0, internal.town.copies.save, {});
  return { eventId: await ctx.db.insert("townEvents", { at, done, who: doerOf(done) }), at };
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

export const pack = (text: string): ArrayBuffer => new Uint8Array(gzipSync(strToU8(text))).buffer;
export const unpack = (packed: ArrayBuffer) => strFromU8(gunzipSync(new Uint8Array(packed)));
/** All of a copy as text. */
export const textOf = async (ctx: QueryCtx, { _id, packed, state }: Doc<"townCopies">) => {
  if (packed) return unpack(packed);
  const parts = await ctx.db.query("townCopyParts").withIndex("by_copy_and_nth", (q) => q.eq("copy", _id)).collect();
  return [state, ...parts.map(({ text }) => text)].join("");
};
export const latestCopy = async (ctx: QueryCtx): Promise<TownState> => {
  const copy = await ctx.db.query("townCopies").withIndex("by_at").order("desc").first();
  return copy ? readTown(await textOf(ctx, copy)) : openTown();
};
/** The town at a moment after `from`, which is the last copy unless somebody knows better. However much was done since, nothing is left out. */
export const townAt = async (ctx: QueryCtx, time: number, from?: TownState): Promise<TownState> => {
  let town = from ?? (await latestCopy(ctx));
  for (;;) {
    const stored = (await ctx.db.query("townEvents").withIndex("by_at", (q) => q.gt("at", town.time).lte("at", time)).take(READ_AT_ONCE)).map(sent);
    const isAll = stored.length < READ_AT_ONCE;
    town = runTown(town, isAll ? time : stored.at(-1)!.at, eventsFrom(stored, [...town.settlers, ...town.newcomers].map(({ id }) => id)));
    if (isAll) return town;
  }
};
/** The town right after something was done, without looking at what others did in that second: whoever writes must not wait for them. */
export const withDone = (town: TownState, id: string, at: number, done: Done) => runTown(town, at, eventsFrom([{ id, at, done }], [...town.settlers, ...town.newcomers].map((one) => one.id)));
