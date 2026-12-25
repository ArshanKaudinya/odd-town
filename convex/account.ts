/** Leaving for good. The sign-in itself is WorkOS's; this is everything kept under it here. */
import { v } from "convex/values";
import { internal } from "./_generated/api";
import { internalMutation, mutation } from "./_generated/server";
import { signedInOwner } from "./owners";
import { removeCharacter } from "./town/characters";

const AT_ONCE = 100;
/** For a while, people could have up to three, and nobody can have more by now. */
const CHARACTERS_AT_ONCE = 10;

/** Deletes the account's character in the town, its visits and its messages, a batch at a time. Messages sent after asking stay. */
export const removeEverything = mutation({
  args: {},
  returns: v.null(),
  handler: async (ctx) => {
    const owner = await signedInOwner(ctx, "Sign in to delete what is yours.");
    await ctx.scheduler.runAfter(0, internal.account.removeBatch, { owner, before: Date.now() });
    return null;
  },
});

export const removeBatch = internalMutation({
  args: { owner: v.string(), before: v.number() },
  handler: async (ctx, { owner, before }) => {
    for (const character of await ctx.db.query("townResidents").withIndex("by_owner", (q) => q.eq("owner", owner)).take(CHARACTERS_AT_ONCE)) await removeCharacter(ctx, character);
    const messages = await ctx.db.query("messages").withIndex("by_owner", (q) => q.eq("owner", owner).lte("_creationTime", before)).take(AT_ONCE);
    for (const { _id } of messages) await ctx.db.delete("messages", _id);
    const visits = await ctx.db.query("townVisits").withIndex("by_owner_and_day", (q) => q.eq("owner", owner)).take(AT_ONCE);
    for (const { _id } of visits) await ctx.db.delete("townVisits", _id);
    if (messages.length === AT_ONCE || visits.length === AT_ONCE) await ctx.scheduler.runAfter(0, internal.account.removeBatch, { owner, before });
  },
});
