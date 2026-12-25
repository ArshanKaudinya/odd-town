/** Who is watching, counted without names. It is the only score there is. */
import { v } from "convex/values";
import { DAY } from "../../town/src/clock.ts";
import { internalMutation, internalQuery, mutation, query } from "../_generated/server";
import { currentOwner } from "../owners";
import { timeNow } from "./record";

/** Pages report this often. */
const EVERY = 60;
const STILL_HERE = EVERY * 1.6;
const COUNTED = 2000;

/** One more minute of watching. Answers with the time, so that a clock that is off does not matter. */
export const watching = mutation({
  args: { visitor: v.string() }, returns: v.object({ now: v.number() }),
  handler: async (ctx, { visitor }) => {
    const owner = await currentOwner(ctx, visitor);
    const at = timeNow();
    const day = Math.floor(at / DAY);
    const visit = await ctx.db.query("townVisits").withIndex("by_owner_and_day", (q) => q.eq("owner", owner).eq("day", day)).unique();
    if (!visit) await ctx.db.insert("townVisits", { owner, day, seconds: 0, seenAt: at });
    else await ctx.db.patch("townVisits", visit._id, { seenAt: at, seconds: visit.seconds + (at - visit.seenAt < STILL_HERE ? at - visit.seenAt : 0) });
    return { now: Date.now() };
  },
});

export const pulse = query({ args: {}, returns: v.object({ watching: v.number() }), handler: async (ctx) => ({ watching: (await ctx.db.query("townPulse").first())?.watching ?? 0 }) });
export const count = internalMutation({
  args: {},
  handler: async (ctx) => {
    const watching = (await ctx.db.query("townVisits").withIndex("by_seenAt", (q) => q.gt("seenAt", timeNow() - STILL_HERE)).take(COUNTED)).length;
    const pulse = await ctx.db.query("townPulse").first();
    if (!pulse) await ctx.db.insert("townPulse", { watching });
    else if (pulse.watching !== watching) await ctx.db.patch("townPulse", pulse._id, { watching });
  },
});
/** Visits of one day, for working out minutes watched and who came back. */
export const visitsOn = internalQuery({ args: { day: v.number() }, handler: async (ctx, { day }) => (await ctx.db.query("townVisits").withIndex("by_day", (q) => q.eq("day", day)).take(COUNTED)).map(({ owner, seconds }) => ({ who: owner, day, seconds })) });
