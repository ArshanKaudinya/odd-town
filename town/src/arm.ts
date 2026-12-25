/** How an arm folds to put its hand somewhere. */
type Point = readonly [out: number, up: number, ahead: number];
export interface Fold { /** Swung to the front, then lifted to the side. */ readonly arm: readonly [number, number]; readonly elbow: number }
/** An arm gets above its shoulder by the front or by the side. */
export type By = "front" | "side";

const [SHORTEST, NEARLY_STRAIGHT] = [0.03, 0.003];
const within = (value: number, least: number, most: number) => Math.min(most, Math.max(least, value));
/** `out` is to the arm's own side. All of it is counted from the shoulder, and what is out of reach is only pointed at. */
export const foldedTo = ([out, up, ahead]: Point, upper: number, fore: number, by: By = up > 0 && ahead > Math.abs(out) * 0.6 ? "front" : "side"): Fold => {
  const [across, over] = [Math.hypot(out, up), by === "front" ? -1 : 1];
  const far = within(Math.hypot(across, ahead), Math.abs(upper - fore) + SHORTEST, upper + fore - NEARLY_STRAIGHT);
  const elbow = Math.acos(within((far * far - upper * upper - fore * fore) / (2 * upper * fore), -1, 1));
  return { arm: [Math.atan2(ahead, over * across) - Math.atan2(fore * Math.sin(elbow), upper + fore * Math.cos(elbow)), across < 1e-6 ? 0 : Math.atan2(over * out, -over * up)], elbow };
};
