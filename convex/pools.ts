/** Where work waits its turn. One pool for each thing there is only so much of. */
import { Workpool } from "@convex-dev/workpool";
import { components } from "./_generated/api";

/** Conversations with a model. The first wait is long enough for a one-minute request limit to clear. */
export const writers = new Workpool(components.writers, { maxParallelism: 3, retryActionsByDefault: true, defaultRetryBehavior: { maxAttempts: 3, initialBackoffMs: 30_000, base: 2 } });
/** Test pictures need one machine, which there is room for while another reel is being drawn. */
export const reviewers = new Workpool(components.reviewers, { maxParallelism: 1, retryActionsByDefault: true, defaultRetryBehavior: { maxAttempts: 2, initialBackoffMs: 5_000, base: 2 } });
/** One step at a time, because a round of drawing rents every machine there is for it. A step that breaks is tried once more before the reel fails. */
export const studio = new Workpool(components.studio, { maxParallelism: 1, retryActionsByDefault: true, defaultRetryBehavior: { maxAttempts: 2, initialBackoffMs: 3_000, base: 2 } });
