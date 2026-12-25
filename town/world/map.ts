/** Folds the one long road into a town: every further stretch lies behind the one before, and runs the other way, so that the road turns the corner without a break. */
import { isTurned, LENGTH, stretchAt, STRIDE } from "../src/street.ts";

export const BETWEEN_STREETS = 18;
/** How far the road goes on past the last house before it turns. */
export const CORNER = (STRIDE - LENGTH) / 2;
/** `turned` streets run from right to left. */
export interface Place { readonly x: number; readonly z: number; readonly turned: boolean; readonly isOnCorner: boolean }

export const streetZ = (stretch: number) => (stretch ? -stretch * BETWEEN_STREETS : 0);
const streetX = (stretch: number, along: number) => (isTurned(stretch) ? LENGTH - along : along);

export const onMap = (road: number, z = 0): Place => {
  const stretch = stretchAt(road);
  const along = road - stretch * STRIDE;
  const past = along > LENGTH ? along - LENGTH : along < 0 && stretch ? along : 0;
  return { x: streetX(stretch, along), z: streetZ(stretch) + z - (past / (CORNER * 2)) * BETWEEN_STREETS, turned: isTurned(stretch), isOnCorner: past !== 0 };
};
export const streetNear = (z: number, streets: number) => Math.min(streets - 1, Math.max(0, Math.round(-z / BETWEEN_STREETS)));
/** The spot on the road nearest to a place on the map. */
export const onRoad = (x: number, z: number, streets: number) => {
  const stretch = streetNear(z, streets);
  return stretch * STRIDE + streetX(stretch, Math.min(LENGTH, Math.max(0, x)));
};
