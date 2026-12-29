/** Where everybody is who is walked about by hand just now. It is only of use for as long as they are here, so none of it goes on the record. */
import { ConvexError, v } from "convex/values";
import { CEILING, FASTEST_EVER, gestureCalled, GONE_AFTER, HEARD_WITHIN } from "../../town/src/footing.ts";
import { roadOf } from "../../town/world/map.ts";
import type { Stood } from "../../town/src/events.ts";
import type { Doc } from "../_generated/dataModel";
import { mutation, query, type MutationCtx, type QueryCtx } from "../_generated/server";
import { currentOwner } from "../owners";
import { allow } from "./limits";
import { ownCharacter } from "./own";
import { timeNow } from "./record";
import { footingFields } from "./shapes";

/** Everybody who watches gets all of them, each time one of them turns. */
const MOST_SEEN = 60;
/** Seconds. A page says something new no more often than this. */
const LEAST_GAP = 0.1;
/** Metres, further than any street goes. */
const FURTHEST = 5000;
const FORGOTTEN_AT_ONCE = 200;
/** Clocks of pages are off by a little. */
const CLOCKS_DIFFER = 5;

const walkerOf = (ctx: QueryCtx, resident: string) => ctx.db.query("townWalkers").withIndex("by_resident", (q) => q.eq("resident", resident)).unique();

export const walk = mutation({
  args: { visitor: v.string(), page: v.string(), ...footingFields }, returns: v.null(),
  handler: async (ctx, { visitor, page, ...footing }) => {
    const { x, z, vx, vz, heading, left, up = 0, gesture } = footing;
    const isSound = [x, z, vx, vz, heading, left, up].every(Number.isFinite) && up >= 0 && up <= CEILING && Math.max(Math.abs(x), Math.abs(z)) < FURTHEST && Math.hypot(vx, vz) <= FASTEST_EVER + 0.5 && page.length <= 40 && (!gesture || (gestureCalled(gesture.id) !== undefined && Number.isFinite(gesture.nth)));
    if (!isSound) throw new ConvexError("Nobody can walk like that.");
    const { resident } = await ownCharacter(ctx, visitor);
    await allow(ctx, await currentOwner(ctx, visitor), "walk");
    const at = timeNow();
    const row = { ...footing, left: Math.min(left, at + CLOCKS_DIFFER), resident, page, at };
    const before = await walkerOf(ctx, resident);
    if (!before) await ctx.db.insert("townWalkers", row);
    else if (at - before.at >= LEAST_GAP) await ctx.db.replace("townWalkers", before._id, row);
    return null;
  },
});
/** Whoever closes the page is gone at once, unless another page walks them by now. */
export const leave = mutation({
  args: { visitor: v.string(), page: v.string() }, returns: v.null(),
  handler: async (ctx, { visitor, page }) => {
    const row = await walkerOf(ctx, (await ownCharacter(ctx, visitor)).resident);
    await allow(ctx, await currentOwner(ctx, visitor), "walk");
    if (row?.page === page) await ctx.db.delete("townWalkers", row._id);
    return null;
  },
});
const seen = v.array(v.object({ who: v.string(), ...footingFields, at: v.number(), page: v.string() }));
const seenAs = ({ resident, x, z, vx, vz, heading, left, up, gesture, at, page }: Doc<"townWalkers">) => ({ who: resident, x, z, vx, vz, heading, left, ...(up && { up }), ...(gesture && { gesture }), at, page });
/** For asking now and then. Subscribed to, it is a call for every page whenever anybody turns. */
export const all = query({ args: {}, returns: seen, handler: async (ctx) => (await ctx.db.query("townWalkers").withIndex("by_at").order("desc").take(MOST_SEEN)).map(seenAs) });
/** For subscribing to: whatever happens elsewhere in town is no news here. */
export const near = query({
  args: { x: v.number() }, returns: seen,
  handler: async (ctx, { x }) => (await ctx.db.query("townWalkers").withIndex("by_x", (q) => q.gte("x", x - HEARD_WITHIN).lte("x", x + HEARD_WITHIN)).take(MOST_SEEN)).map(seenAs),
});

/** For the record: where somebody else was when something was done with them. */
export const stoodOf = async (ctx: QueryCtx, resident: string): Promise<Stood | undefined> => {
  const row = await walkerOf(ctx, resident);
  return row && row.at > timeNow() - GONE_AFTER ? { who: resident, ...roadOf(row), left: row.left } : undefined;
};
export const forgetWalker = async (ctx: MutationCtx, resident: string) => { const row = await walkerOf(ctx, resident); if (row) await ctx.db.delete("townWalkers", row._id); };
export const forgetGone = async (ctx: MutationCtx) => { for (const { _id } of await ctx.db.query("townWalkers").withIndex("by_at", (q) => q.lt("at", timeNow() - GONE_AFTER)).take(FORGOTTEN_AT_ONCE)) await ctx.db.delete("townWalkers", _id); };
