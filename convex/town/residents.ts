/** The residents people make, and what they have them do. */
import { ConvexError, v } from "convex/values";
import { HOURS, MOST_RESIDENTS, nameProblem, SAYINGS, signProblem } from "../../town/src/making.ts";
import { plotId, plotOf, PLOTS } from "../../town/src/street.ts";
import type { Doc } from "../_generated/dataModel";
import { internalMutation, mutation, query, type MutationCtx, type QueryCtx } from "../_generated/server";
import { browserOwner, currentOwner, signedInOwner } from "../owners";
import { allow } from "./limits";
import { recordDone } from "./record";
import { makingValidator, orderValidator } from "./shapes";

/** Scripts of ideas name people by their id, and models copy short ones better. */
const ID_LENGTH = 12;
const [SHORTEST, TALLEST] = [0.6, 1.2];

const ownedBy = (ctx: QueryCtx, owner: string) => ctx.db.query("townResidents").withIndex("by_owner", (q) => q.eq("owner", owner)).take(MOST_RESIDENTS);
export const mine = query({
  args: { visitor: v.string() }, returns: v.array(v.object({ id: v.string(), name: v.string(), home: v.string() })),
  handler: async (ctx, { visitor }) => (await ownedBy(ctx, await currentOwner(ctx, visitor))).map(({ resident, name, home }) => ({ id: resident, name, home })),
});

const isTaken = async (ctx: QueryCtx, home: string) => (await ctx.db.query("townResidents").withIndex("by_home", (q) => q.eq("home", home)).first()) !== null;
/** The first free plot. The town is filled from its start, so that nobody lives alone at the far end. */
const nextPlot = async (ctx: QueryCtx) => {
  const last = await ctx.db.query("townResidents").withIndex("by_stretch").order("desc").first();
  for (let stretch = Math.max(1, (last?.stretch ?? 1) - 1); ; stretch++) for (let number = 0; number < PLOTS; number++) { const home = plotId({ stretch, number }); if (!(await isTaken(ctx, home))) return home; }
};

export const moveIn = mutation({
  args: { visitor: v.string(), making: makingValidator, /** A plot somebody picked, or none. */ home: v.optional(v.string()) },
  returns: v.object({ id: v.string(), home: v.string() }),
  handler: async (ctx, { visitor, making, home: wanted }) => {
    const owner = await currentOwner(ctx, visitor);
    const problem = nameProblem(making.name) ?? signProblem(making.sign);
    if (problem) throw new ConvexError(problem);
    if ((await ownedBy(ctx, owner)).length >= MOST_RESIDENTS) throw new ConvexError(`You can have ${MOST_RESIDENTS} residents. Let one move out first.`);
    if (await ctx.db.query("townResidents").withIndex("by_name", (q) => q.eq("name", making.name)).first()) throw new ConvexError("Somebody in town has that name already.");
    await allow(ctx, owner, "moveIn");
    const free = await nextPlot(ctx);
    if (wanted && (!plotOf(wanted) || plotOf(wanted)!.stretch > plotOf(free)!.stretch + 1)) throw new ConvexError("Nobody can build there yet.");
    if (wanted && (await isTaken(ctx, wanted))) throw new ConvexError("Somebody just took that plot. Pick another.");
    const home = wanted ?? free;
    const { name, job, want, voice, rhythm, wall, roof, sign, ...looks } = making;
    const id = `r-${crypto.randomUUID().replaceAll("-", "").slice(0, ID_LENGTH)}`;
    await ctx.db.insert("townResidents", { owner, resident: id, name, home, stretch: plotOf(home)!.stretch });
    const [wakes, sleeps] = HOURS[rhythm];
    await recordDone(ctx, { kind: "arrival", resident: { id, name, job, voice, want, known: `They are new and they are the ${job}.`, house: { wall, roof, sign }, home, work: home, wakes, sleeps, look: { ...looks, id, madeOf: "", height: Math.min(TALLEST, Math.max(SHORTEST, looks.height)) } } });
    return { id, home };
  },
});

const ownResident = async (ctx: QueryCtx, visitor: string, id: string) => {
  const row = await ctx.db.query("townResidents").withIndex("by_resident", (q) => q.eq("resident", id)).unique();
  if (!row || row.owner !== (await currentOwner(ctx, visitor))) throw new ConvexError("That is somebody else’s resident.");
  return row;
};
export const tell = mutation({
  args: { visitor: v.string(), id: v.string(), order: orderValidator }, returns: v.object({ at: v.number() }),
  handler: async (ctx, { visitor, id, order }) => {
    const { owner } = await ownResident(ctx, visitor, id);
    if (order.do === "say" && !SAYINGS.some(({ text }) => text === order.text)) throw new ConvexError("Pick one of the lines.");
    if (order.do === "go" && !(order.x >= 0 && order.x < 1e6)) throw new ConvexError("That is not on the road.");
    await allow(ctx, owner, "order");
    const { at } = await recordDone(ctx, { kind: "order", who: id, order });
    return { at };
  },
});

export const removeResident = async (ctx: MutationCtx, { _id, resident }: Doc<"townResidents">) => {
  await ctx.db.delete("townResidents", _id);
  await recordDone(ctx, { kind: "departure", who: resident });
};
export const moveOut = mutation({
  args: { visitor: v.string(), id: v.string() }, returns: v.null(),
  handler: async (ctx, { visitor, id }) => { await removeResident(ctx, await ownResident(ctx, visitor, id)); return null; },
});
/** For whoever runs the town, from the dashboard. */
export const evict = internalMutation({
  args: { id: v.string() },
  handler: async (ctx, { id }) => { const row = await ctx.db.query("townResidents").withIndex("by_resident", (q) => q.eq("resident", id)).unique(); if (row) await removeResident(ctx, row); },
});
/** Residents made in this browser go along when somebody signs in. */
export const claim = mutation({
  args: { visitor: v.string() }, returns: v.null(),
  handler: async (ctx, { visitor }) => {
    const owner = await signedInOwner(ctx, "Sign in to keep your residents.");
    for (const { _id } of await ownedBy(ctx, browserOwner(visitor))) await ctx.db.patch("townResidents", _id, { owner });
    return null;
  },
});
