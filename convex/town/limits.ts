/** How much one person, one network, and everybody together may do to the town. */
import { DAY, HOUR, MINUTE, RateLimiter, type RateLimitConfig } from "@convex-dev/rate-limiter";
import { ConvexError } from "convex/values";
import { components } from "../_generated/api";
import type { MutationCtx } from "../_generated/server";
import { networkName } from "../addresses";
import { isBrowser } from "../owners";

const each = (rate: number, period: number, atOnce = rate): RateLimitConfig => ({ kind: "token bucket", rate, period, capacity: atOnce });
/** Kept in several parts, so that a crowd does not queue for one row. Each part has to be large enough not to run out by chance. */
const PART = 25;
const shared = (rate: number, period: number, atOnce = rate): RateLimitConfig => ({ kind: "token bucket", rate, period, capacity: atOnce, shards: Math.max(1, Math.floor(atOnce / PART)) });
/** Says when to try again, so that a page can count down to it. */
export type Refusal = { problem: string; waitMs: number };
const OUT_OF_BREATH = "Your character needs to catch their breath.";
interface Rule { readonly person: RateLimitConfig; readonly network: RateLimitConfig; readonly everyone: RateLimitConfig }
/** `order`, `vote`, `say`, `talk`, `wish` and `create` are what puts events on the record: together at most 17 a second for long. Deeds and answers are orders, because they cost nothing either. */
const RULES = {
  create: { person: each(10, DAY, 5), network: shared(100, DAY, 40), everyone: shared(500, DAY, 150), refusal: "That’s enough new faces for today. Try again later." },
  order: { person: each(40, MINUTE, 15), network: shared(400, MINUTE, 120), everyone: shared(600, MINUTE, 150), refusal: OUT_OF_BREATH },
  vote: { person: each(6, MINUTE, 4), network: shared(120, MINUTE, 60), everyone: shared(300, MINUTE, 150), refusal: "One sign at a time. Try again in a moment." },
  say: { person: each(8, MINUTE, 4), network: shared(30, MINUTE, 15), everyone: shared(60, MINUTE, 30), refusal: OUT_OF_BREATH },
  talk: { person: each(10, MINUTE, 5), network: shared(60, MINUTE, 20), everyone: shared(60, MINUTE, 30), refusal: OUT_OF_BREATH },
  suggest: { person: each(10, HOUR, 4), network: shared(60, HOUR, 20), everyone: shared(300, HOUR, 60), refusal: "That’s plenty of ideas for one chapter. Try again later." },
  wish: { person: each(40, DAY, 10), network: shared(120, HOUR, 10), everyone: shared(8, MINUTE, 16), refusal: "The street needs to catch its breath." },
  /** Watching for the first time on a day. */
  visit: { person: each(5, DAY), network: each(400, DAY, 100), everyone: shared(20_000, DAY, 2000), refusal: "Too many people are watching from there." },
  /** Asking the judge about words that are not on any list. */
  words: { person: each(120, DAY, 30), network: shared(300, DAY, 60), everyone: shared(1500, DAY, 300), refusal: "That’s enough words of your own for now. Pick some from the lists." },
} satisfies Record<string, Rule & { readonly refusal: string }>;
/** Replies that a model writes. They share their money with the judge, which has to have some left at the end of a day. */
const WRITTEN_REPLIES: Rule = { person: each(120, DAY, 30), network: shared(300, DAY, 60), everyone: shared(1000, DAY, 200) };

const limiter = new RateLimiter(components.rateLimiter);
/** Counts one more, and says how long to wait if that is one too many. */
const waitFor = async (ctx: MutationCtx, owner: string, kind: string, { person, network, everyone }: Rule): Promise<number | undefined> => {
  const place = isBrowser(owner) ? await networkName(ctx) : null;
  for (const [scope, config, key] of [["person", person, owner], ...(place ? [["network", network, place] as const] : []), ["everyone", everyone, undefined]] as const) {
    const { ok, retryAfter } = await limiter.limit(ctx, `town-${kind}-${scope}`, { key, config });
    if (!ok) return retryAfter;
  }
  return undefined;
};
export const allow = async (ctx: MutationCtx, owner: string, kind: keyof typeof RULES) => {
  const waitMs = await waitFor(ctx, owner, kind, RULES[kind]);
  if (waitMs !== undefined) throw new ConvexError({ problem: RULES[kind].refusal, waitMs } satisfies Refusal);
};
export const mayBeWritten = async (ctx: MutationCtx, owner: string) => (await waitFor(ctx, owner, "reply", WRITTEN_REPLIES)) === undefined;
