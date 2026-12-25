/** What the models may cost in a day. Once it is spent, the town makes do without a model and reels wait for tomorrow. */
import { DAY, RateLimiter } from "@convex-dev/rate-limiter";
import { v } from "convex/values";
import { components } from "./_generated/api";
import { env, internalQuery, type ActionCtx, type MutationCtx } from "./_generated/server";
import type { Account } from "./writer/ask";

/** Dollars. Each has its own, so that a busy town never stops the reels. */
const A_DAY = { town: 1, reels: 1.5 };
export type Purse = keyof typeof A_DAY;
const MICRO = 1e6;

const wholeDay = (dollars: number) => ({ kind: "fixed window" as const, rate: dollars * MICRO, period: DAY, start: 0 });
const purses = new RateLimiter(components.rateLimiter, { town: wholeDay(A_DAY.town), reels: wholeDay(A_DAY.reels) });

/** An answer is paid for once it is there, so the last one of the day may cost a little too much. That is taken off the next day. */
export const accountFor = (ctx: ActionCtx | MutationCtx, purse: Purse): Account => ({
  apiKey: env.AWS_BEARER_TOKEN_BEDROCK,
  hasMoneyLeft: async () => (await purses.check(ctx, purse)).ok,
  pay: async (dollars) => void (await purses.limit(ctx, purse, { count: Math.ceil(dollars * MICRO), reserve: true })),
});

/** For whoever runs the app: npx convex run spending:leftToday */
export const leftToday = internalQuery({
  args: {}, returns: v.object({ town: v.number(), reels: v.number() }),
  handler: async (ctx) => {
    const left = async (purse: Purse) => { const { value, ts, config } = await purses.getValue(ctx, purse); return (Date.now() - ts >= DAY ? Math.min(config.rate, value + config.rate) : value) / MICRO; };
    return { town: await left("town"), reels: await left("reels") };
  },
});
