import { MINUTE, RateLimiter } from "@convex-dev/rate-limiter";
import { ConvexError } from "convex/values";
import { components } from "./_generated/api";
import type { MutationCtx } from "./_generated/server";

const REQUESTS_A_MINUTE = 3;
const LONGEST_WAIT_MINUTES = 20;
/** Half of the line is kept for scripts already under way, so that they are never held up by new ones. */
const LONGEST_WAIT_FOR_NEW_MINUTES = LONGEST_WAIT_MINUTES / 2;
/** A free Gemini key allows only a few requests a minute. A burst of two and three more each minute keeps below that. */
const pace = new RateLimiter(components.rateLimiter, { modelRequest: { kind: "token bucket", rate: REQUESTS_A_MINUTE, period: MINUTE, capacity: 2, maxReserved: REQUESTS_A_MINUTE * LONGEST_WAIT_MINUTES } });

/** Books the next free moment to ask a model something, and says how many milliseconds away it is. When the line is full, work under way goes to its end all the same. */
export const untilNextModelRequest = async (ctx: MutationCtx) => {
  const { ok, retryAfter = 0 } = await pace.limit(ctx, "modelRequest", { reserve: true });
  return ok ? retryAfter : LONGEST_WAIT_MINUTES * MINUTE;
};

/** Turns new scripts away while there is more than enough to write already. */
export const refuseIfTheLineIsLong = async (ctx: MutationCtx) => {
  const { ok, retryAfter = 0 } = await pace.check(ctx, "modelRequest", { reserve: true });
  if (!ok || retryAfter > LONGEST_WAIT_FOR_NEW_MINUTES * MINUTE) throw new ConvexError("There’s a long line for the writers right now. Try again in about ten minutes.");
};
