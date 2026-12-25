/** Folds the one long road into a town: every further stretch lies behind the one before, and runs the other way, so that the road turns the corner without a break. */
import { isOnSquare, isTurned, LENGTH, onGround, SQUARE, stretchAt, STRIDE, WALKABLE } from "../src/street.ts";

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
/** The same with how far from the houses it is, which may be more than anybody can walk. On the square, both are the same as on the map. */
export const onRoadAt = (x: number, z: number, streets: number): { readonly x: number; readonly z: number } => {
  if (isOnSquare(x) && z > (SQUARE.back + streetZ(1)) / 2) return { x, z };
  const stretch = streetNear(z - (WALKABLE.back + WALKABLE.front) / 2, streets);
  return { x: stretch * STRIDE + streetX(stretch, Math.min(LENGTH, Math.max(0, x))), z: z - streetZ(stretch) };
};
/** Where a scene can be played, along the road, for somebody who stands there on the map. */
export const stageFor = (at: { readonly x: number; readonly z: number }): { readonly x: number; readonly z: number } => { const road = onRoadAt(at.x, at.z, Infinity); const { x, z } = onGround(road.x, road.z); return { x, z }; };
interface Way { readonly x: number; readonly y: number; readonly z: number }
/** Where a look or a press meets the ground, unless it goes past the horizon. */
export const groundUnder = ({ origin, direction }: { readonly origin: Way; readonly direction: Way }): { readonly x: number; readonly z: number } | undefined => {
  const far = -origin.y / direction.y;
  return far > 0 && Number.isFinite(far) ? { x: origin.x + direction.x * far, z: origin.z + direction.z * far } : undefined;
};
