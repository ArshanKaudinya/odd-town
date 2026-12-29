/** Who is watching, counted without names. It is the only score there is. */
import { v } from "convex/values";
import { DAY } from "../../town/src/clock.ts";
import { RELEASE } from "../../town/src/scenes/index.ts";
import { internalMutation, internalQuery, mutation, query, type QueryCtx } from "../_generated/server";
import { currentOwner } from "../owners";
import { allow } from "./limits";
import { timeNow } from "./record";
import { forgetGone } from "./walkers";

/** Pages report this often. */
const EVERY = 60;
const STILL_HERE = EVERY * 1.6;
const COUNTED = 2000;
const DAYS_KEPT = 60;
const FORGOTTEN_AT_ONCE = 100;
/** Calls a month until pages have to be sparing. The free plan has a million for everything, and a sparing town needs the rest. */
export const CALLS_A_MONTH = 600_000;
/** More than any page needs between two reports. */
export const MOST_CALLS = 3000;
/** Calls a page may claim for the moment it opens, before any time has passed. */
const CALLS_AT_FIRST = 40;
/** Calls a second a page may claim after that. Walking is at most ten of them. */
const CALLS_A_SECOND = 20;

const monthNow = () => new Date().toISOString().slice(0, 7);
const callsIn = (ctx: QueryCtx, month: string) => ctx.db.query("townCalls").withIndex("by_month", (q) => q.eq("month", month)).unique();

/** One more minute of watching. Answers with the time, so that a clock that is off does not matter. */
export const watching = mutation({
  args: { visitor: v.string(), /** Since the last report. */ calls: v.optional(v.number()) }, returns: v.object({ now: v.number() }),
  handler: async (ctx, { visitor, calls = 0 }) => {
    const owner = await currentOwner(ctx, visitor);
    await allow(ctx, owner, "watch");
    const at = timeNow();
    const day = Math.floor(at / DAY);
    const visit = await ctx.db.query("townVisits").withIndex("by_owner_and_day", (q) => q.eq("owner", owner).eq("day", day)).unique();
    const elapsed = visit ? Math.max(0, at - visit.seenAt) : 0;
    if (!visit) {
      await allow(ctx, owner, "visit");
      await ctx.db.insert("townVisits", { owner, day, seconds: 0, seenAt: at });
    } else await ctx.db.patch("townVisits", visit._id, { seenAt: at, seconds: visit.seconds + (at - visit.seenAt < STILL_HERE ? at - visit.seenAt : 0) });
    if (calls > 0) {
      const [month, more] = [monthNow(), Math.min(MOST_CALLS, Math.max(0, calls), CALLS_AT_FIRST + Math.ceil(elapsed * CALLS_A_SECOND))];
      const before = await callsIn(ctx, month);
      if (before) await ctx.db.patch("townCalls", before._id, { calls: before.calls + more });
      else await ctx.db.insert("townCalls", { month, calls: more });
    }
    return { now: Date.now() };
  },
});

export const pulse = query({
  args: {}, returns: v.object({ watching: v.number(), /** The stories the server knows. A page that knows others is from before a release. */ release: v.string(), /** How often something was taken down. A page from before that still shows it. */ takenDown: v.number(), /** Hardly any calls are left this month. */ isSparing: v.boolean() }),
  handler: async (ctx) => { const pulse = await ctx.db.query("townPulse").first(); return { watching: pulse?.watching ?? 0, release: RELEASE, takenDown: pulse?.takenDown ?? 0, isSparing: pulse?.isSparing ?? false }; },
});
export const count = internalMutation({
  args: {},
  handler: async (ctx) => {
    const watching = (await ctx.db.query("townVisits").withIndex("by_seenAt", (q) => q.gt("seenAt", timeNow() - STILL_HERE)).take(COUNTED)).length;
    for (const { _id } of await ctx.db.query("townVisits").withIndex("by_day", (q) => q.lt("day", Math.floor(timeNow() / DAY) - DAYS_KEPT)).take(FORGOTTEN_AT_ONCE)) await ctx.db.delete("townVisits", _id);
    await forgetGone(ctx);
    const pulse = await ctx.db.query("townPulse").first();
    const isSparing = ((await callsIn(ctx, monthNow()))?.calls ?? 0) >= CALLS_A_MONTH;
    if (!pulse) await ctx.db.insert("townPulse", { watching, isSparing });
    else if (pulse.watching !== watching || (pulse.isSparing ?? false) !== isSparing) await ctx.db.patch("townPulse", pulse._id, { watching, isSparing });
  },
});
/** Visits of one day, for working out minutes watched and who came back. */
export const visitsOn = internalQuery({ args: { day: v.number() }, handler: async (ctx, { day }) => (await ctx.db.query("townVisits").withIndex("by_day", (q) => q.eq("day", day)).take(COUNTED)).map(({ owner, seconds }) => ({ who: owner, day, seconds })) });
