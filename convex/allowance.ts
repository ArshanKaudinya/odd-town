/** The one place that decides how much one person may make. */
import { DAY, HOUR, RateLimiter } from "@convex-dev/rate-limiter";
import { ConvexError } from "convex/values";
import { components } from "./_generated/api";
import type { MutationCtx } from "./_generated/server";

const limiter = new RateLimiter(components.rateLimiter, {
  scriptPerOwner: { kind: "token bucket", rate: 15, period: HOUR, capacity: 8 },
  scriptForEveryone: { kind: "fixed window", rate: 400, period: DAY },
  reelPerOwner: { kind: "token bucket", rate: 6, period: DAY, capacity: 3 },
  reelForEveryone: { kind: "fixed window", rate: 80, period: DAY },
  storyPerOwner: { kind: "token bucket", rate: 40, period: HOUR, capacity: 20 },
  storyForEveryone: { kind: "fixed window", rate: 2000, period: DAY },
  rehearsalPerOwner: { kind: "token bucket", rate: 20, period: DAY, capacity: 6 },
  rehearsalForEveryone: { kind: "fixed window", rate: 200, period: DAY },
  messagePerOwner: { kind: "token bucket", rate: 5, period: DAY, capacity: 5 },
  messageForEveryone: { kind: "fixed window", rate: 200, period: DAY },
});

const MESSAGES = {
  script: { owner: "That’s a lot of scripts in one go. Try again in a little while.", everyone: "The writers have hit their limit for today. Come back tomorrow." },
  reel: { owner: "You’ve used today’s reels. More open up through the day.", everyone: "The studio is fully booked today. Come back tomorrow." },
  story: { owner: "That’s a lot of stories in one go. Try again in a little while.", everyone: "The shelves are full for today. Come back tomorrow." },
  rehearsal: { owner: "You’ve used today’s test pictures. The reel can still be made without them.", everyone: "The test studio is fully booked today. The reel can still be made without it." },
  message: { owner: "That’s a lot of messages for one day. Try again tomorrow.", everyone: "The inbox is full for today. Try again tomorrow." },
} as const;

export const spend = async (ctx: MutationCtx, owner: string, what: keyof typeof MESSAGES) => {
  if (!(await limiter.limit(ctx, `${what}PerOwner`, { key: owner })).ok) throw new ConvexError(MESSAGES[what].owner);
  if (!(await limiter.limit(ctx, `${what}ForEveryone`)).ok) throw new ConvexError(MESSAGES[what].everyone);
};
