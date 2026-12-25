/** Leaving for good. The sign-in itself is WorkOS's; this is everything kept under it here. */
import { v } from "convex/values";
import { internal } from "./_generated/api";
import { internalMutation, mutation } from "./_generated/server";
import { signedInOwner } from "./owners";
import { removeReel } from "./studio";
import { removeCharacter } from "./town/characters";

/** A reel in the making can hold a few hundred small rows and files. */
const REELS_AT_ONCE = 5;
const MESSAGES_AT_ONCE = 100;
/** For a while, people could have up to three, and nobody can have more by now. */
const CHARACTERS_AT_ONCE = 10;

/** Deletes every reel, setting and message of the account, and its characters in the live town, a batch at a time. Anything made after asking stays. */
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
    for (const character of await ctx.db.query("townResidents").withIndex("by_owner", (q) => q.eq("owner", owner)).take(CHARACTERS_AT_ONCE)) await removeCharacter(ctx, character);
    const [visits, wishes] = [await ctx.db.query("townVisits").withIndex("by_owner_and_day", (q) => q.eq("owner", owner)).take(MESSAGES_AT_ONCE), await ctx.db.query("townWishes").withIndex("by_owner", (q) => q.eq("owner", owner)).take(MESSAGES_AT_ONCE)];
    for (const { _id } of visits) await ctx.db.delete("townVisits", _id);
    for (const { _id } of wishes) await ctx.db.delete("townWishes", _id);
    if (visits.length === MESSAGES_AT_ONCE || wishes.length === MESSAGES_AT_ONCE) return void (await ctx.scheduler.runAfter(0, internal.account.removeBatch, { owner, before }));
    const settings = await ctx.db.query("settings").withIndex("by_owner", (q) => q.eq("owner", owner).lte("_creationTime", before)).unique();
    if (settings) await ctx.db.delete("settings", settings._id);
  },
});
