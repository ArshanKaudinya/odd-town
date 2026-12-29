/** How much one person, one network, and everybody together may do to the town. */
import { DAY, MINUTE, RateLimiter, type RateLimitConfig } from "@convex-dev/rate-limiter";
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
interface Rule { readonly person: RateLimitConfig; readonly network: RateLimitConfig; readonly everyone: RateLimitConfig; readonly refusal: string }
/** `order`, `vote`, `sign` and `create` are what puts events on the record: together at most 21 a second for long. Chats, deeds and answers are orders, because they cost nothing either. */
const RULES = {
  create: { person: each(10, DAY, 5), network: shared(100, DAY, 40), everyone: shared(500, DAY, 150), refusal: "That’s enough new faces for today. Try again later." },
  order: { person: each(60, MINUTE, 20), network: shared(500, MINUTE, 150), everyone: shared(900, MINUTE, 200), refusal: OUT_OF_BREATH },
  vote: { person: each(6, MINUTE, 4), network: shared(120, MINUTE, 60), everyone: shared(300, MINUTE, 150), refusal: "One sign at a time. Try again in a moment." },
  sign: { person: each(8, MINUTE, 4), network: shared(30, MINUTE, 15), everyone: shared(60, MINUTE, 30), refusal: OUT_OF_BREATH },
  /** Watching for the first time on a day. */
  visit: { person: each(5, DAY), network: each(400, DAY, 100), everyone: shared(20_000, DAY, 2000), refusal: "Too many people are watching from there." },
  /** A page reports that it is still here about once a minute, and may try again a few times. */
  watch: { person: each(4, MINUTE, 4), network: shared(400, MINUTE, 200), everyone: shared(4000, MINUTE, 800), refusal: "Too many people are watching from there." },
  /** A page says where its character is at most ten times a second. */
  walk: { person: each(10, 1000, 20), network: shared(200, 1000, 80), everyone: shared(800, 1000, 200), refusal: OUT_OF_BREATH },
  /** Asking the judge about words that are not on any list. */
  words: { person: each(120, DAY, 30), network: shared(300, DAY, 60), everyone: shared(1500, DAY, 300), refusal: "That’s enough words of your own for now. Pick some from the lists." },
} satisfies Record<string, Rule>;

const limiter = new RateLimiter(components.rateLimiter);
/** Counts one more, and refuses it if that is one too many. */
export const allow = async (ctx: MutationCtx, owner: string, kind: keyof typeof RULES) => {
  const { person, network, everyone, refusal } = RULES[kind];
  const place = isBrowser(owner) ? await networkName(ctx) : null;
  for (const [scope, config, key] of [["person", person, owner], ...(place ? [["network", network, place] as const] : []), ["everyone", everyone, undefined]] as const) {
    const { ok, retryAfter: waitMs } = await limiter.limit(ctx, `town-${kind}-${scope}`, { key, config });
    if (!ok) throw new ConvexError({ problem: refusal, waitMs } satisfies Refusal);
  }
};
