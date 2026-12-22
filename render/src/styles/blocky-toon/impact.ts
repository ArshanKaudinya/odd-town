import type { Motion, Shot } from "../../story-spec.ts";

/** How long after the hit word each heavy thing meets the floor. */
const LANDINGS: Partial<Record<Motion, number>> = { "drop-in": 0, "tip-over": 0.4, "fall-off": 0.4, break: 0 };
/** Seconds since something heavy hit the floor, if anything in this shot does. */
export const sinceImpact = ({ exhibits }: Shot, sinceHit: number): number | undefined => {
  const landing = exhibits.map(({ motion }) => LANDINGS[motion]).find((delay) => delay !== undefined);
  return landing === undefined ? undefined : sinceHit - landing;
};
