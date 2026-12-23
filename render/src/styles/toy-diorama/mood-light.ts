/** Somebody moves the desk lamp with the story: nearer and warmer for joy, low and lonely for fear. */
import { lerp, type Vec3 } from "../../geometry.ts";
import type { Performer } from "../../director.ts";
import type { Mood } from "../../story-spec.ts";
import type { Development } from "./lens.ts";
import { feelingOf } from "./paper-pose.ts";

/** `spread` is how much of the set outside the lamp's pool stays lit, compared to what its hour allows. */
interface MoodLight extends Development { readonly spread: number }
const light = (tone: Vec3, spread: number, corners: number): MoodLight => ({ tone, spread, corners });
const MOOD_LIGHTS: Record<Mood, MoodLight> = {
  calm: light([1, 1, 1], 1, 0.55), happy: light([1.06, 1.03, 0.97], 1.12, 0.45), delighted: light([1.13, 1.07, 0.94], 1.25, 0.36), proud: light([1.1, 1.04, 0.9], 0.95, 0.6),
  sly: light([0.95, 1, 0.98], 0.75, 0.72), shocked: light([1.05, 1.06, 1.12], 0.7, 0.72), worried: light([0.96, 0.99, 1.02], 0.85, 0.65), scared: light([0.9, 0.96, 1.12], 0.55, 0.85),
  sad: light([0.88, 0.94, 1.04], 0.7, 0.72), angry: light([1.16, 0.95, 0.86], 0.62, 0.82), tired: light([0.94, 0.93, 0.98], 0.75, 0.68),
};
const between = (a: MoodLight, b: MoodLight, k: number): MoodLight => ({ tone: [lerp(a.tone[0], b.tone[0], k), lerp(a.tone[1], b.tone[1], k), lerp(a.tone[2], b.tone[2], k)], spread: lerp(a.spread, b.spread, k), corners: lerp(a.corners, b.corners, k) });
const SWAY = 0.3;
/** The lead's mood sets the lamp, and each of the others pulls it a little their way. */
export const moodLight = (performers: readonly Performer[]): MoodLight => {
  const [lead = MOOD_LIGHTS.calm, ...others] = performers.flatMap(({ pose }) => feelingOf(pose) ?? []).map(({ from, to, arrived }) => between(MOOD_LIGHTS[from], MOOD_LIGHTS[to], arrived));
  return others.reduce((all, one) => between(all, one, SWAY), lead);
};
