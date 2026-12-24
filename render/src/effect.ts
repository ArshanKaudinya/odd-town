/** What an exaggeration does to a body at a given level. Levels are continuous while a change is springing in. */
import { clamp, type Vec2 } from "./geometry.ts";
import type { Physique, Pose } from "./pose.ts";
import type { Effect } from "./story-spec.ts";

const FLOAT_HEIGHTS = [0, 0.45, 0.95, 1.6, 2.4];
const PILE_COUNTS = [0, 1, 3, 6, 11];
/** Copies stand in rows behind the original: [sideways, back], nearest first. */
const COPY_SPOTS: readonly Vec2[] = [[-1.4, -1], [1.4, -1], [0, -2], [-2.7, -2.1], [2.7, -2.1], [-1.4, -3.1], [1.4, -3.1], [0, -4.1]];
const COPY_COUNTS = [0, 1, 3, 5, 8];

const between = (table: readonly number[], level: number) => {
  const at = clamp(level, 0, table.length - 1);
  const low = Math.floor(at);
  return table[low]! + ((table[low + 1] ?? table[low]!) - table[low]!) * (at - low);
};

/** How high above the floor it floats. */
export const hoverUnder = (effect: Effect, level: number) => (effect === "float" ? between(FLOAT_HEIGHTS, level) : 0);
export const sizeUnder = (effect: Effect, level: number) => (effect === "size" ? (level >= 0 ? 1 + 0.6 * level : 1 / (1 - 0.6 * level)) : 1);
export const bodyUnder = (effect: Effect, level: number, { headGrowth }: Physique): Pick<Pose, "headScale" | "size" | "y"> => ({
  headScale: effect === "big-head" ? 1 + headGrowth * Math.max(0, level) : 1,
  size: sizeUnder(effect, level),
  y: hoverUnder(effect, level),
});

/** Things on the head. The fraction is how far the newest one has popped in. */
export const pileCount = (effect: Effect, level: number) => (effect === "pile" ? between(PILE_COUNTS, level) : 0);
/** How far a tall pile leans at one of its things. */
export const pileSway = (t: number, index: number) => Math.sin(t * 2.6 + index * 0.35) * 0.0022 * index * index;

/** Each copy does what the one before it did this many seconds ago. */
const COPY_DELAY = 0.13;
/** Extra copies of the same character, popping in one by one as the level rises. */
export const copiesOf = (poseBefore: (seconds: number) => Pose, level: number): Pose[] => {
  const count = between(COPY_COUNTS, level);
  return COPY_SPOTS.slice(0, Math.ceil(count)).map(([dx, dz], i) => {
    const pose = poseBefore((i + 1) * COPY_DELAY);
    return { ...pose, x: pose.x + dx, z: pose.z + dz, size: pose.size * clamp(count - i, 0.01) };
  });
};
/** Half the width a group of copies needs, measured from the original. */
export const copyReach = (level: number) => Math.max(0, ...COPY_SPOTS.slice(0, Math.round(between(COPY_COUNTS, level))).map(([dx]) => Math.abs(dx)));
