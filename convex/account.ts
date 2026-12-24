/** Leaving for good. The sign-in itself is WorkOS's; this is everything kept under it here. */
import { v } from "convex/values";
import { internal } from "./_generated/api";
import { internalMutation, mutation } from "./_generated/server";
import { signedInOwner } from "./owners";
import { removeReel } from "./studio";

/** A reel in the making can hold a few hundred small rows and files. */
const REELS_AT_ONCE = 5;
const MESSAGES_AT_ONCE = 100;

/** Deletes every reel, setting and message of the account, a batch at a time. Anything made after asking stays. */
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
    const reels = await ctx.db.query("reels").withIndex("by_owner", (q) => q.eq("owner", owner).lte("_creationTime", before)).take(REELS_AT_ONCE);
    for (const reel of reels) await removeReel(ctx, reel);
    const messages = await ctx.db.query("messages").withIndex("by_owner", (q) => q.eq("owner", owner).lte("_creationTime", before)).take(MESSAGES_AT_ONCE);
    for (const { _id } of messages) await ctx.db.delete("messages", _id);
    if (reels.length === REELS_AT_ONCE || messages.length === MESSAGES_AT_ONCE) return void (await ctx.scheduler.runAfter(0, internal.account.removeBatch, { owner, before }));
    const settings = await ctx.db.query("settings").withIndex("by_owner", (q) => q.eq("owner", owner).lte("_creationTime", before)).unique();
    if (settings) await ctx.db.delete("settings", settings._id);
  },
});
