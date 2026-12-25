/** Messages from the contact page. They are read in the Convex dashboard, in the `messages` table. */
import { DAY, RateLimiter } from "@convex-dev/rate-limiter";
import { ConvexError, v } from "convex/values";
import { components } from "./_generated/api";
import { mutation, type MutationCtx } from "./_generated/server";
import { networkName } from "./addresses";
import { currentOwner, isBrowser } from "./owners";

const LONGEST = { email: 254, text: 2000 };
const LOOKS_LIKE_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const each = (rate: number) => ({ kind: "token bucket" as const, rate, period: DAY, capacity: rate });
const together = (rate: number) => ({ kind: "fixed window" as const, rate, period: DAY });
const [TOO_MANY, INBOX_FULL] = ["That’s a lot of messages for one day. Try again tomorrow.", "The inbox is full for today. Try again tomorrow."];
const limiter = new RateLimiter(components.rateLimiter, { messagePerOwner: each(5), messagePerNetwork: each(10), messageForVisitors: together(150), messageForEveryone: together(200) });
/** Leaves some room for people with an account, however many messages come from browsers. */
const countMessage = async (ctx: MutationCtx, owner: string) => {
  const take = async (limit: "messagePerOwner" | "messagePerNetwork" | "messageForVisitors" | "messageForEveryone", refusal: string, key?: string) => {
    if (!(await limiter.limit(ctx, limit, { key })).ok) throw new ConvexError(refusal);
  };
  await take("messagePerOwner", TOO_MANY, owner);
  if (isBrowser(owner)) {
    const network = await networkName(ctx);
    if (network) await take("messagePerNetwork", TOO_MANY, network);
    await take("messageForVisitors", INBOX_FULL);
  }
  await take("messageForEveryone", INBOX_FULL);
};

export const send = mutation({
  args: { visitor: v.string(), email: v.string(), text: v.string() },
  handler: async (ctx, { visitor, ...message }) => {
    const [email, text] = [message.email.trim(), message.text.trim()];
    if (!LOOKS_LIKE_EMAIL.test(email) || email.length > LONGEST.email) throw new ConvexError("Check your email address, so we can reply.");
    if (!text) throw new ConvexError("Write a message first.");
    if (text.length > LONGEST.text) throw new ConvexError(`Keep your message to ${LONGEST.text} characters.`);
    const owner = await currentOwner(ctx, visitor);
    await countMessage(ctx, owner);
    await ctx.db.insert("messages", { owner, email, text });
  },
});
