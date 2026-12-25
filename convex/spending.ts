/** What the models may cost: in a day, and ever. Once it is spent, the town makes do without a model and reels wait. */
import { DAY, RateLimiter } from "@convex-dev/rate-limiter";
import { v } from "convex/values";
import { components, internal } from "./_generated/api";
import { env, internalMutation, internalQuery, type ActionCtx, type MutationCtx, type QueryCtx } from "./_generated/server";
import type { Account } from "./writer/ask";

/** Dollars. Each has its own, so that a busy town never stops the reels. Together they are at most 2.50. */
const A_DAY = { town: 0.9, story: 0.35, words: 0.1, reels: 1.15 };
/** Dollars for everything together, for good. It is counted in a table of its own, so that nothing which resets a day resets it. */
const EVER = 75;
export type Purse = keyof typeof A_DAY;
const PURSES = Object.keys(A_DAY) as Purse[];
const purseValidator = v.union(...PURSES.map((purse) => v.literal(purse)));
const MICRO = 1e6;

const wholeDay = (dollars: number) => ({ kind: "fixed window" as const, rate: dollars * MICRO, period: DAY, start: 0 });
const purses = new RateLimiter(components.rateLimiter, { town: wholeDay(A_DAY.town), story: wholeDay(A_DAY.story), words: wholeDay(A_DAY.words), reels: wholeDay(A_DAY.reels) });

const spentOn = (ctx: QueryCtx, purse: Purse) => ctx.db.query("spent").withIndex("by_purse", (q) => q.eq("purse", purse)).unique();
const leftForEver = async (ctx: QueryCtx) => (await Promise.all(PURSES.map((purse) => spentOn(ctx, purse)))).reduce((left, row) => left - (row?.dollars ?? 0), EVER);

export const hasMoneyLeft = internalQuery({
  args: { purse: purseValidator }, returns: v.boolean(),
  handler: async (ctx, { purse }) => (await leftForEver(ctx)) > 0 && (await purses.check(ctx, purse)).ok,
});
/** An answer is paid for once it is there, so the last one of the day may cost a little too much. That is taken off the next day. */
export const pay = internalMutation({
  args: { purse: purseValidator, dollars: v.number() }, returns: v.null(),
  handler: async (ctx, { purse, dollars }) => {
    await purses.limit(ctx, purse, { count: Math.ceil(dollars * MICRO), reserve: true });
    const row = await spentOn(ctx, purse);
    if (row) await ctx.db.patch("spent", row._id, { dollars: row.dollars + dollars });
    else await ctx.db.insert("spent", { purse, dollars });
    return null;
  },
});
export const accountFor = (ctx: ActionCtx | MutationCtx, purse: Purse): Account => ({
  apiKey: env.AWS_BEARER_TOKEN_BEDROCK,
  hasMoneyLeft: () => ctx.runQuery(internal.spending.hasMoneyLeft, { purse }),
  pay: async (dollars) => void (await ctx.runMutation(internal.spending.pay, { purse, dollars })),
});

/** For whoever runs the app: npx convex run spending:leftToday */
export const leftToday = internalQuery({
  args: {}, returns: v.object({ town: v.number(), story: v.number(), words: v.number(), reels: v.number(), /** Of the money for all time. */ ever: v.number() }),
  handler: async (ctx) => {
    const left = async (purse: Purse) => { const { value, ts, config } = await purses.getValue(ctx, purse); return (Date.now() - ts >= DAY ? Math.min(config.rate, value + config.rate) : value) / MICRO; };
    return { town: await left("town"), story: await left("story"), words: await left("words"), reels: await left("reels"), ever: await leftForEver(ctx) };
  },
});
