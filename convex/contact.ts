/** Messages from the contact page. They are read in the Convex dashboard, in the `messages` table. */
import { ConvexError, v } from "convex/values";
import { mutation } from "./_generated/server";
import { spend } from "./allowance";
import { currentOwner } from "./owners";

const LONGEST = { email: 254, text: 2000 };
const LOOKS_LIKE_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const send = mutation({
  args: { visitor: v.string(), email: v.string(), text: v.string() },
  handler: async (ctx, { visitor, ...message }) => {
    const [email, text] = [message.email.trim(), message.text.trim()];
    if (!LOOKS_LIKE_EMAIL.test(email) || email.length > LONGEST.email) throw new ConvexError("Check your email address, so we can reply.");
    if (!text) throw new ConvexError("Write a message first.");
    if (text.length > LONGEST.text) throw new ConvexError(`Keep your message to ${LONGEST.text} characters.`);
    const owner = await currentOwner(ctx, visitor);
    await spend(ctx, owner, "message");
    await ctx.db.insert("messages", { owner, email, text });
  },
});
