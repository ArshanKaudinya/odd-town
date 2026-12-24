/** The one place that decides how much one person may make. */
import { calculateRateLimit, DAY, HOUR, RateLimiter, type RateLimitConfig } from "@convex-dev/rate-limiter";
import { ConvexError, v } from "convex/values";
import { components } from "./_generated/api";
import type { Doc } from "./_generated/dataModel";
import { query, type MutationCtx, type QueryCtx } from "./_generated/server";
import { networkName } from "./addresses";
import { accountOwner, isBrowser } from "./owners";
import { refuseIfTheLineIsLong } from "./pacing";

/**
 * What the models behind the scripts answer in a day, all four together. The free Gemini key gives each of them 20.
 * Every limit on writing is a share of this number, so raising it is all a bigger plan needs.
 */
const MODEL_REQUESTS_A_DAY = 80;
const shareOf = (share: number) => Math.floor(MODEL_REQUESTS_A_DAY * share);
/** Google starts a new day at midnight in California, which is this hour in UTC for most of the year. */
const MODELS_START_THEIR_DAY = 8 * HOUR;

const aDay = (rate: number, atOnce = rate): RateLimitConfig => ({ kind: "token bucket", rate, period: DAY, capacity: atOnce });
const everyDay = (rate: number, start?: number): RateLimitConfig => ({ kind: "fixed window", rate, period: DAY, start });

type Scope = "PerOwner" | "PerNetwork" | "ForVisitors" | "ForEveryone";
interface Rule { readonly limit: RateLimitConfig; readonly refusal: string }
/** Writing is counted in questions to a model, everything else in pieces. A visitor is somebody who has not signed in; only accounts make reels. */
const RULES = {
  writing: {
    PerOwner: { limit: aDay(shareOf(0.5)), refusal: "You’ve used today’s scripts. More open up through the day." },
    PerNetwork: { limit: aDay(shareOf(0.3)), refusal: "That’s a lot of scripts from one place. Sign in to write more, or try again later." },
    ForVisitors: { limit: everyDay(shareOf(0.6), MODELS_START_THEIR_DAY), refusal: "Today’s scripts for visitors are all taken. Sign in to write one, or come back tomorrow." },
    ForEveryone: { limit: everyDay(shareOf(1), MODELS_START_THEIR_DAY), refusal: "The writers have hit their limit for today. Come back tomorrow." },
  },
  reel: {
    PerOwner: { limit: aDay(6, 3), refusal: "You’ve used today’s reels. More open up through the day." },
    ForEveryone: { limit: everyDay(80), refusal: "The studio is fully booked today. Come back tomorrow." },
  },
  copy: {
    PerOwner: { limit: aDay(20, 10), refusal: "That’s a lot of copies for one day. Try again tomorrow." },
    PerNetwork: { limit: aDay(20), refusal: "That’s a lot of copies for one day. Try again tomorrow." },
    ForVisitors: { limit: everyDay(200), refusal: "No more copies can be made today without signing in." },
    ForEveryone: { limit: everyDay(500), refusal: "No more copies can be made today. Come back tomorrow." },
  },
  message: {
    PerOwner: { limit: aDay(5), refusal: "That’s a lot of messages for one day. Try again tomorrow." },
    PerNetwork: { limit: aDay(10), refusal: "That’s a lot of messages for one day. Try again tomorrow." },
    ForVisitors: { limit: everyDay(150), refusal: "The inbox is full for today. Try again tomorrow." },
    ForEveryone: { limit: everyDay(200), refusal: "The inbox is full for today. Try again tomorrow." },
  },
} satisfies Record<string, Partial<Record<Scope, Rule>>>;
type Kind = keyof typeof RULES;

const limiter = new RateLimiter(components.rateLimiter);

interface Spending { readonly count?: number; /** How many of them were promised, so that those do not count against the person. */ readonly promised?: number }
export const spend = async (ctx: MutationCtx, owner: string, kind: Kind, { count = 1, promised = 0 }: Spending = {}) => {
  const rules: Partial<Record<Scope, Rule>> = RULES[kind];
  const take = async (scope: Scope, wanted: number, key?: string) => {
    const rule = rules[scope];
    if (rule && wanted > 0 && !(await limiter.limit(ctx, `${kind}${scope}`, { key, count: wanted, config: rule.limit })).ok) throw new ConvexError(rule.refusal);
  };
  const own = count - promised;
  if (kind === "writing") await refuseIfTheLineIsLong(ctx);
  await take("PerOwner", own, owner);
  if (isBrowser(owner)) {
    const network = await networkName(ctx);
    if (network) await take("PerNetwork", own, network);
    await take("ForVisitors", count);
  }
  await take("ForEveryone", count);
};

type Charged = "writing" | "reel";
type Charges = Doc<"reels">["charges"];
/** Charges for a try, or for as much of it as goes beyond the one that is owed. Returns what the reel has to remember, so that a charge is made good once and no more. */
export const charge = async (ctx: MutationCtx, { owner, charges }: Pick<Doc<"reels">, "owner" | "charges">, kind: Charged, count = 1, before = count): Promise<Charges> => {
  const promised = charges?.[kind] === "owed" ? Math.min(count, before) : 0;
  await spend(ctx, owner, kind, { count, promised });
  return { ...charges, [kind]: promised === count ? "free" : "spent" };
};
/** For a try that failed on our side: the next one is free if this one was not. */
export const madeGood = (charges: Charges, kind: Charged): Charges => (charges?.[kind] === "spent" ? { ...charges, [kind]: "owed" } : charges);
/** For a try that never started: whatever it was given for is there again. */
export const handedBack = (charges: Charges, kind: Charged): Charges => (charges?.[kind] ? { ...charges, [kind]: "owed" } : charges);

const valueOf = async (ctx: QueryCtx, scope: "PerOwner" | "ForEveryone", now: number, key?: string) => {
  const { limit } = RULES.reel[scope];
  const { config, value, ts } = await limiter.getValue(ctx, `reel${scope}`, { key, config: limit });
  return calculateRateLimit({ value, ts }, config, Math.max(now, ts));
};
/** How many reels a person can make now, and when the next one opens up. Null when nobody is signed in. The caller says what time it is, because a query that looks at the clock cannot be cached. */
export const reelsLeft = query({
  args: { now: v.number() },
  returns: v.union(v.null(), v.object({ left: v.number(), most: v.number(), nextAt: v.union(v.number(), v.null()) })),
  handler: async (ctx, { now }) => {
    const owner = await accountOwner(ctx);
    if (!owner) return null;
    const [own, everyones] = [await valueOf(ctx, "PerOwner", now, owner), await valueOf(ctx, "ForEveryone", now)];
    const { rate, period, capacity: most = rate } = RULES.reel.PerOwner.limit;
    const [mine, all] = [Math.max(0, Math.floor(own.value)), Math.max(0, Math.floor(everyones.value))];
    if (all < Math.max(1, mine)) return { left: all, most, nextAt: everyones.ts + period };
    /** One millisecond more than it takes, so that rounding never makes it one too early. */
    return { left: mine, most, nextAt: mine >= most ? null : Math.ceil(own.ts + ((Math.floor(own.value) + 1 - own.value) * period) / rate) + 1 };
  },
});
