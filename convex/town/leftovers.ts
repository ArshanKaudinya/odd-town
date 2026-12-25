/** Empties the tables from when people could send in ideas. Their own words are in there and cannot be brought back, so nothing calls this by itself: it is run by hand once that has been decided. This file and the two tables go afterwards. */
import { v } from "convex/values";
import { internal } from "../_generated/api";
import { internalMutation } from "../_generated/server";

const AT_ONCE = 500;

export const clear = internalMutation({
  args: {}, returns: v.null(),
  handler: async (ctx) => {
    const [wishes, suggestions] = [await ctx.db.query("townWishes").take(AT_ONCE), await ctx.db.query("townSuggestions").take(AT_ONCE)];
    for (const { _id } of wishes) await ctx.db.delete("townWishes", _id);
    for (const { _id } of suggestions) await ctx.db.delete("townSuggestions", _id);
    if (wishes.length === AT_ONCE || suggestions.length === AT_ONCE) await ctx.scheduler.runAfter(0, internal.town.leftovers.clear, {});
    return null;
  },
});
