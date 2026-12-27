/** Folds the one long road into a town: every further stretch lies behind the one before, and runs the other way, so that the road turns the corner without a break. */
import { isAtTheMountain, mountainHeight } from "../src/mountain.ts";
import { isOnSquare, isTurned, LENGTH, SQUARE, standingAt, stretchAt, STRIDE, WALKABLE, type Ground } from "../src/street.ts";

export const BETWEEN_STREETS = 18;
/** How far the road goes on past the last house before it turns. */
export const CORNER = (STRIDE - LENGTH) / 2;
/** `turned` streets run from right to left. */
export interface Place { readonly x: number; readonly z: number; readonly turned: boolean; readonly isOnCorner: boolean }

export const streetZ = (stretch: number) => (stretch ? -stretch * BETWEEN_STREETS : 0);
const streetX = (stretch: number, along: number) => (isTurned(stretch) ? LENGTH - along : along);

/** Past its ends the road turns the corner, but whoever is off the road goes straight on. */
export const onMap = (road: number, z = 0, beside?: number): Place => {
  if (beside !== undefined) return { x: streetX(beside, road - beside * STRIDE), z: streetZ(beside) + z, turned: isTurned(beside), isOnCorner: false };
  const stretch = stretchAt(road);
  const along = road - stretch * STRIDE;
  const past = along > LENGTH ? along - LENGTH : along < 0 && stretch ? along : 0;
  return { x: streetX(stretch, along), z: streetZ(stretch) + z - (past / (CORNER * 2)) * BETWEEN_STREETS, turned: isTurned(stretch), isOnCorner: past !== 0 };
};
export const mapOf = ({ x, z, beside }: { readonly x: number; readonly z?: number; readonly beside?: number }): Place => onMap(x, z, beside);
export const streetNear = (z: number, streets: number) => Math.min(streets - 1, Math.max(0, Math.round(-z / BETWEEN_STREETS)));
/** The spot on the road nearest to a place on the map. */
export const onRoad = (x: number, z: number, streets: number) => {
  const stretch = streetNear(z, streets);
  return stretch * STRIDE + streetX(stretch, Math.min(LENGTH, Math.max(0, x)));
};
/** Beside the first and the last house of a street, there is room up to the woods. */
export const BESIDE = 11.5;
/** What lies further out than any street belongs to the first one. */
const isPastTheStreets = (x: number, z: number) => x < SQUARE.left || x > LENGTH + BESIDE + 0.1 || isAtTheMountain({ x, z });
/** The other way round: exactly where somebody stands on the map, as the town writes it down. */
export const roadOf = ({ x, z }: { readonly x: number; readonly z: number }): Ground => {
  if (isPastTheStreets(x, z) || (isOnSquare(x) && z > (SQUARE.back + streetZ(1)) / 2)) return standingAt(0, x, z);
  const stretch = streetNear(z - (WALKABLE.back + WALKABLE.front) / 2, Infinity);
  return standingAt(stretch, stretch * STRIDE + streetX(stretch, x), z - streetZ(stretch));
};
/** Nobody presses the ground from further away than this, and no ground is higher. */
const [FURTHEST_LOOK, HIGHEST_GROUND] = [400, 30];
interface Way { readonly x: number; readonly y: number; readonly z: number }
/** Metres along a look between two spots where it may have gone into raised ground, and how closely the first of those is then found. */
const [LOOKS_EVERY, CLOSE_ENOUGH] = [0.5, 0.01];
/** Where a look or a press meets the ground, unless it goes past the horizon. `direction` is one metre long. */
export const groundUnder = ({ origin, direction }: { readonly origin: Way; readonly direction: Way }): { readonly x: number; readonly z: number } | undefined => {
  const seen = (far: number) => ({ x: origin.x + direction.x * far, z: origin.z + direction.z * far });
  const isUnder = (far: number) => origin.y + direction.y * far < mountainHeight(seen(far));
  const level = -origin.y / direction.y;
  const until = level > 0 ? level : FURTHEST_LOOK;
  const from = direction.y < 0 ? Math.max(0, (HIGHEST_GROUND - origin.y) / direction.y) : 0;
  for (let far = from; far < Math.min(until, FURTHEST_LOOK); far += LOOKS_EVERY) {
    if (!isAtTheMountain(seen(far)) || !isUnder(far)) continue;
    let [before, after] = [far - LOOKS_EVERY, far];
    while (after - before > CLOSE_ENOUGH) { const middle = (before + after) / 2; if (isUnder(middle)) after = middle; else before = middle; }
    return seen(after);
  }
  return level > 0 && Number.isFinite(level) ? seen(level) : undefined;
};
