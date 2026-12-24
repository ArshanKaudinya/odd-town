import { MOTION_LANDS } from "../../motion.ts";
import type { Shot } from "../../story-spec.ts";

/** Seconds since something heavy hit the floor, if anything in this shot does. */
export const sinceImpact = ({ exhibits }: Shot, sinceHit: number): number | undefined => {
  const landing = exhibits.map(({ motion }) => MOTION_LANDS[motion]).find((delay) => delay !== undefined);
  return landing === undefined ? undefined : sinceHit - landing;
};
