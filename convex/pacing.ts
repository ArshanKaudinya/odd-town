import { MINUTE, RateLimiter } from "@convex-dev/rate-limiter";
import { components } from "./_generated/api";
import type { MutationCtx } from "./_generated/server";

/** The gateway answers five requests a minute. A burst of two and three more each minute never asks for a sixth. */
const pace = new RateLimiter(components.rateLimiter, { modelRequest: { kind: "token bucket", rate: 3, period: MINUTE, capacity: 2 } });

/** Books the next free moment to ask a model something, and says how many milliseconds away it is. */
export const untilNextModelRequest = async (ctx: MutationCtx) => (await pace.limit(ctx, "modelRequest", { reserve: true })).retryAfter ?? 0;
