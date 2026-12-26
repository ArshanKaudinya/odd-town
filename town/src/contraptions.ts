/** What the pocket lighthouse and the pocket door are doing at any moment. Those who draw them and those who work out what they do to people both go by it. */
import { clamp, lerp, smooth } from "../drawing/geometry.ts";

const WHOLE = Math.PI * 2;
/** Seconds, times round, and metres. `up` is how high the lamp is held, and `wide` half as wide as the beam gets. */
export const BEAM = { lasts: 4.6, turns: 2, up: 1.24, reaches: 8.5, wide: 1.05, comes: 0.25 } as const;
/** Which way the beam points, as a yaw, and how bright it is. */
export const beamAt = (heading: number, since: number) => {
  const k = clamp(since / BEAM.lasts);
  return { heading: heading + WHOLE * BEAM.turns * lerp(k, smooth(k), 0.6), strength: smooth(since / BEAM.comes) * smooth((BEAM.lasts - since) / BEAM.comes) };
};

/** One is set down in front of somebody and goes over them. The other is already over them when they arrive, and leaves them standing there. */
export type Doorway = "door" | "door-out";
interface Doing { readonly from: number; readonly until: number }
interface Schedule { readonly lasts: number; readonly grows: Doing; readonly opens: Doing; readonly passes: Doing; readonly closes: Doing; readonly shrinks: Doing; /** Metres ahead of them, before and after it goes over them. */ readonly ahead: readonly [before: number, after: number] }
export const DOORS: Readonly<Record<Doorway, Schedule>> = {
  door: { lasts: 1.95, grows: { from: 0, until: 0.35 }, opens: { from: 0.38, until: 0.7 }, passes: { from: 0.9, until: 1.45 }, closes: { from: 1.48, until: 1.64 }, shrinks: { from: 1.7, until: 1.95 }, ahead: [1.15, -0.32] },
  "door-out": { lasts: 1.4, grows: { from: -0.1, until: 0.08 }, opens: { from: -1, until: 0 }, passes: { from: 0.12, until: 0.65 }, closes: { from: 0.75, until: 0.95 }, shrinks: { from: 1.12, until: 1.4 }, ahead: [0.42, -1.2] },
};
const through = (since: number, { from, until }: Doing) => clamp((since - from) / (until - from));
/** A little too far, and back. */
const springy = (k: number) => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2;
/** `size` and `open` go from 0 to 1. `ahead` is in metres. */
export const doorAt = (doorway: Doorway, since: number) => {
  const { grows, opens, passes, closes, shrinks, ahead } = DOORS[doorway];
  return { size: springy(through(since, grows)) * (1 - smooth(through(since, shrinks))), open: smooth(through(since, opens)) * (1 - through(since, closes) ** 2), ahead: lerp(...ahead, smooth(through(since, passes))) };
};
