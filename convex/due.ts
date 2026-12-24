/** When `upkeep.ts` has to look at a reel: one under way should have moved on by then, and one lying idle has outstayed its welcome. */
import { DAY, MINUTE } from "@convex-dev/rate-limiter";
import type { Doc } from "./_generated/dataModel";
import { isBrowser } from "./owners";

/** A step of writing may ask four models three times over, and be tried three times. */
export const WRITING_STEP_MS = 45 * MINUTE;
/** A review waits behind the reviews before it. */
export const REVIEW_TURN_MS = 60 * MINUTE;
/** Two tries of an action that stops after ten minutes, and the end of the reel before it. */
export const STUDIO_STEP_MS = 30 * MINUTE;
/** The voice and drawings of a reel that could not be finished. */
const KEPT_FOR_MS = 7 * DAY;
/** A script in a browser that has not changed anything about it since. */
const UNCLAIMED_FOR_MS = 90 * DAY;

export const idleUntil = ({ owner, recording }: Pick<Doc<"reels">, "owner" | "recording">) =>
  recording ? Date.now() + KEPT_FOR_MS : isBrowser(owner) ? Date.now() + UNCLAIMED_FOR_MS : undefined;
