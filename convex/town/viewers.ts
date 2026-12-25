/** Who is watching, counted without names. It is the only score there is. */
import { v } from "convex/values";
import { DAY } from "../../town/src/clock.ts";
import { RELEASE } from "../../town/src/scenes/index.ts";
import { internalMutation, internalQuery, mutation, query } from "../_generated/server";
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

/** One more minute of watching. Answers with the time, so that a clock that is off does not matter. */
export const watching = mutation({
  args: { visitor: v.string() }, returns: v.object({ now: v.number() }),
  handler: async (ctx, { visitor }) => {
    const owner = await currentOwner(ctx, visitor);
    const at = timeNow();
    const day = Math.floor(at / DAY);
    const visit = await ctx.db.query("townVisits").withIndex("by_owner_and_day", (q) => q.eq("owner", owner).eq("day", day)).unique();
    if (!visit) {
      await allow(ctx, owner, "visit");
      await ctx.db.insert("townVisits", { owner, day, seconds: 0, seenAt: at });
    } else await ctx.db.patch("townVisits", visit._id, { seenAt: at, seconds: visit.seconds + (at - visit.seenAt < STILL_HERE ? at - visit.seenAt : 0) });
    return { now: Date.now() };
  },
});

export const pulse = query({
  args: {}, returns: v.object({ watching: v.number(), /** The stories the server knows. A page that knows others is from before a release. */ release: v.string(), /** How often something was taken down. A page from before that still shows it. */ takenDown: v.number() }),
  handler: async (ctx) => { const pulse = await ctx.db.query("townPulse").first(); return { watching: pulse?.watching ?? 0, release: RELEASE, takenDown: pulse?.takenDown ?? 0 }; },
});
export const count = internalMutation({
  args: {},
  handler: async (ctx) => {
    const watching = (await ctx.db.query("townVisits").withIndex("by_seenAt", (q) => q.gt("seenAt", timeNow() - STILL_HERE)).take(COUNTED)).length;
    for (const { _id } of await ctx.db.query("townVisits").withIndex("by_day", (q) => q.lt("day", Math.floor(timeNow() / DAY) - DAYS_KEPT)).take(FORGOTTEN_AT_ONCE)) await ctx.db.delete("townVisits", _id);
    await forgetGone(ctx);
    const pulse = await ctx.db.query("townPulse").first();
    if (!pulse) await ctx.db.insert("townPulse", { watching });
    else if (pulse.watching !== watching) await ctx.db.patch("townPulse", pulse._id, { watching });
  },
});
/** Visits of one day, for working out minutes watched and who came back. */
export const visitsOn = internalQuery({ args: { day: v.number() }, handler: async (ctx, { day }) => (await ctx.db.query("townVisits").withIndex("by_day", (q) => q.eq("day", day)).take(COUNTED)).map(({ owner, seconds }) => ({ who: owner, day, seconds })) });
