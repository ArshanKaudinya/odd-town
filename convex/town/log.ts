/** What has happened, page by page, for everybody or for one resident. */
import { paginationOptsValidator } from "convex/server";
import { v } from "convex/values";
import type { Id } from "../_generated/dataModel";
import { query, type MutationCtx } from "../_generated/server";

export const all = query({
  args: { paginationOpts: paginationOptsValidator },
  handler: async (ctx, { paginationOpts }) => {
    const { page, ...rest } = await ctx.db.query("townLog").withIndex("by_at").order("desc").paginate(paginationOpts);
    return { ...rest, page: page.map(({ _id, at, who, title, told, kind, scene }) => ({ id: _id, at, who, title, told, kind, scene })) };
  },
});
export const of = query({
  args: { who: v.string(), paginationOpts: paginationOptsValidator },
  handler: async (ctx, { who, paginationOpts }) => {
    const { page, ...rest } = await ctx.db.query("townLogPeople").withIndex("by_who_and_at", (q) => q.eq("who", who)).order("desc").paginate(paginationOpts);
    const entries = await Promise.all(page.map(({ logId }) => ctx.db.get("townLog", logId)));
    return { ...rest, page: entries.flatMap((entry) => (entry ? [{ id: entry._id, at: entry.at, who: entry.who, title: entry.title, told: entry.told, kind: entry.kind, scene: entry.scene }] : [])) };
  },
});
const PEOPLE_IN_ONE = 100;
export const removeEntry = async (ctx: MutationCtx, logId: Id<"townLog">) => {
  for (const { _id } of await ctx.db.query("townLogPeople").withIndex("by_logId", (q) => q.eq("logId", logId)).take(PEOPLE_IN_ONE)) await ctx.db.delete("townLogPeople", _id);
  if (await ctx.db.get("townLog", logId)) await ctx.db.delete("townLog", logId);
};
