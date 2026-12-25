/** How much one person, and everybody together, may do to the town. */
import { DAY, HOUR, MINUTE, RateLimiter, type RateLimitConfig } from "@convex-dev/rate-limiter";
import { ConvexError } from "convex/values";
import { components } from "../_generated/api";
import type { MutationCtx } from "../_generated/server";
import { networkName } from "../addresses";
import { isBrowser } from "../owners";

/**
 * How many ideas a model writes in a day. Each takes two questions, one to write it and one to judge it, out of the few that the free key answers and that reels need too.
 * After that, ideas are read without a model. A paid key only needs a higher number here.
 */
export const WRITTEN_A_DAY = 12;
const each = (rate: number, period: number, capacity = rate): RateLimitConfig => ({ kind: "token bucket", rate, period, capacity });
/** Says when to try again, so that a page can count down to it. */
export type Refusal = { problem: string; waitMs: number };
const RULES = {
  wish: { person: each(20, HOUR, 4), network: each(200, HOUR, 40), everyone: each(12, MINUTE, 24), refusal: "The street needs to catch its breath." },
  order: { person: each(20, MINUTE, 10), network: each(300, MINUTE, 100), everyone: each(900, MINUTE), refusal: "Your resident needs to catch their breath." },
  moveIn: { person: each(3, DAY), network: each(100, DAY), everyone: each(500, DAY), refusal: "That’s enough new residents for today." },
} satisfies Record<string, { person: RateLimitConfig; network: RateLimitConfig; everyone: RateLimitConfig; refusal: string }>;

const limiter = new RateLimiter(components.rateLimiter);
export const allow = async (ctx: MutationCtx, owner: string, kind: keyof typeof RULES) => {
  const { person, network, everyone, refusal } = RULES[kind];
  const within = async (scope: string, config: RateLimitConfig, key?: string) => {
    const { ok, retryAfter } = await limiter.limit(ctx, `town-${kind}-${scope}`, { key, config });
    if (!ok) throw new ConvexError({ problem: refusal, waitMs: retryAfter } satisfies Refusal);
  };
  await within("person", person, owner);
  const place = isBrowser(owner) ? await networkName(ctx) : null;
  if (place) await within("network", network, place);
  await within("everyone", everyone);
};
export const mayBeWritten = async (ctx: MutationCtx) => (await limiter.limit(ctx, "town-written", { config: { kind: "fixed window", rate: WRITTEN_A_DAY, period: DAY } })).ok;
