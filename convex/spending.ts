/** What the judge of people's words may cost: in a day, and ever. Once it is spent, the town only lets words from its own lists through. */
import { DAY, RateLimiter } from "@convex-dev/rate-limiter";
import { v } from "convex/values";
import { components, internal } from "./_generated/api";
import { env, internalMutation, internalQuery, type ActionCtx, type MutationCtx, type QueryCtx } from "./_generated/server";
import type { Account } from "./town/ask";

/** Dollars. */
const A_DAY = 0.3;
/** Dollars for good. It is counted in a table of its own, so that nothing which resets a day resets it. */
const EVER = 75;
/** Its row among all that was ever spent. The other rows are from what the models did in earlier releases. */
const PURSE = "words";
const MICRO = 1e6;

const purse = new RateLimiter(components.rateLimiter, { [PURSE]: { kind: "fixed window", rate: A_DAY * MICRO, period: DAY, start: 0 } });

/** Every row counts, also the older ones. */
const leftForEver = async (ctx: QueryCtx) => (await ctx.db.query("spent").collect()).reduce((left, { dollars }) => left - dollars, EVER);

export const hasMoneyLeft = internalQuery({
  args: {}, returns: v.boolean(),
  handler: async (ctx) => (await leftForEver(ctx)) > 0 && (await purse.check(ctx, PURSE)).ok,
});
/** An answer is paid for once it is there, so the last one of the day may cost a little too much. That is taken off the next day. */
export const pay = internalMutation({
  args: { dollars: v.number() }, returns: v.null(),
  handler: async (ctx, { dollars }) => {
    await purse.limit(ctx, PURSE, { count: Math.ceil(dollars * MICRO), reserve: true });
    const row = await ctx.db.query("spent").withIndex("by_purse", (q) => q.eq("purse", PURSE)).unique();
    if (row) await ctx.db.patch("spent", row._id, { dollars: row.dollars + dollars });
    else await ctx.db.insert("spent", { purse: PURSE, dollars });
    return null;
  },
});
export const accountFor = (ctx: ActionCtx | MutationCtx): Account => ({
  apiKey: env.AWS_BEARER_TOKEN_BEDROCK,
  hasMoneyLeft: () => ctx.runQuery(internal.spending.hasMoneyLeft, {}),
  pay: async (dollars) => void (await ctx.runMutation(internal.spending.pay, { dollars })),
});

/** For whoever runs the app: npx convex run spending:left */
export const left = internalQuery({
  args: {}, returns: v.object({ today: v.number(), ever: v.number() }),
  handler: async (ctx) => {
    const { value, ts, config } = await purse.getValue(ctx, PURSE);
    return { today: (Date.now() - ts >= DAY ? Math.min(config.rate, value + config.rate) : value) / MICRO, ever: await leftForEver(ctx) };
  },
});
