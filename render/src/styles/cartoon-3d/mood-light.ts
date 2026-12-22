/** What a mood does to the light on a set. */
import { clamp, lerp } from "../../geometry.ts";
import type { Mood } from "../../story-spec.ts";
import type { Change } from "./nuance.ts";

interface MoodLight {
  /** Colours the light on the set. */
  readonly tone: readonly [number, number, number];
  /** How bright the set stays away from the cast. */
  readonly outside: number;
  /** How far the corners of the picture darken. */
  readonly corners: number;
}
const MOOD_LIGHTS: Record<Mood, MoodLight> = {
  calm: { tone: [1, 1, 1], outside: 0.78, corners: 0.42 },
  happy: { tone: [1.07, 1.03, 0.96], outside: 0.9, corners: 0.34 },
  delighted: { tone: [1.16, 1.08, 0.92], outside: 0.98, corners: 0.26 },
  proud: { tone: [1.14, 1.04, 0.86], outside: 0.72, corners: 0.46 },
  sly: { tone: [0.94, 1, 1], outside: 0.58, corners: 0.56 },
  shocked: { tone: [1.02, 1.04, 1.12], outside: 0.52, corners: 0.58 },
  worried: { tone: [0.94, 0.98, 1.02], outside: 0.66, corners: 0.5 },
  scared: { tone: [0.88, 0.94, 1.14], outside: 0.4, corners: 0.7 },
  sad: { tone: [0.82, 0.9, 1.04], outside: 0.54, corners: 0.58 },
  angry: { tone: [1.2, 0.92, 0.82], outside: 0.46, corners: 0.66 },
  tired: { tone: [0.9, 0.9, 0.96], outside: 0.56, corners: 0.54 },
};
const between = (a: MoodLight, b: MoodLight, k: number): MoodLight => ({
  tone: [lerp(a.tone[0], b.tone[0], k), lerp(a.tone[1], b.tone[1], k), lerp(a.tone[2], b.tone[2], k)], outside: lerp(a.outside, b.outside, k), corners: lerp(a.corners, b.corners, k),
});
/** The first of the cast sets the light; each of the others pulls it a little their way. */
export const moodLight = (changes: readonly Change[]): MoodLight => changes
  .map(({ from, to, brows }) => between(MOOD_LIGHTS[from], MOOD_LIGHTS[to], clamp(brows)))
  .reduce((light, other) => between(light, other, 0.3), changes[0] ? between(MOOD_LIGHTS[changes[0].from], MOOD_LIGHTS[changes[0].to], clamp(changes[0].brows)) : MOOD_LIGHTS.calm);
