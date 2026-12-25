/** The light of every hour, and of the skies a scene can bring. */
import * as THREE from "three";
import type { Sky } from "../../render/src/story-spec.ts";
import { lerp } from "../../render/src/geometry.ts";
import { hourOf } from "../src/clock.ts";

const PAINTS = ["high", "mid", "low", "sun", "shade", "sea", "shallows", "cloud", "cloudShade"] as const;
type Paint = (typeof PAINTS)[number];
interface Tones extends Readonly<Record<Paint, string>> { readonly strength: number; readonly fill: number; /** How far the lamps are up, from 0 to 1. */ readonly lamps: number; readonly stars: number }
const NIGHT: Tones = { high: "#191a47", mid: "#41357d", low: "#6b4b8f", sun: "#b9b0ec", strength: 1.05, shade: "#8f84c4", fill: 1.75, lamps: 1, stars: 1, sea: "#2c3474", shallows: "#5468ae", cloud: "#8473b4", cloudShade: "#4b4488" };
const SUNSET: Tones = { high: "#6f5aa8", mid: "#ee8a92", low: "#ffb67c", sun: "#ff9e63", strength: 2.4, shade: "#cf9db4", fill: 1.45, lamps: 0.7, stars: 0.12, sea: "#a0607f", shallows: "#ffb08e", cloud: "#ffc9a0", cloudShade: "#d9738a" };
const DAY: Tones = { high: "#46aede", mid: "#a4e0e8", low: "#fdf0cf", sun: "#fff1d6", strength: 2.5, shade: "#dfe0dc", fill: 1.5, lamps: 0, stars: 0, sea: "#3aa3b8", shallows: "#8fe3cf", cloud: "#fffdf4", cloudShade: "#c4dfe4" };
const DAWN: Tones = { high: "#7fa9d6", mid: "#e6bccb", low: "#ffd0a4", sun: "#ffc48a", strength: 2.2, shade: "#e9c9c0", fill: 1.5, lamps: 0.5, stars: 0.1, sea: "#6f8fb4", shallows: "#ffd3b8", cloud: "#ffe6cc", cloudShade: "#d9a0ac" };
const HOURS: readonly (readonly [hour: number, tones: Tones])[] = [
  [0, NIGHT], [5, { ...NIGHT, low: "#8a5a86" }], [6.6, DAWN], [8.5, DAY], [16, { ...DAY, low: "#ffeac2" }],
  [18.2, SUNSET], [19.6, { ...NIGHT, high: "#2f2a63", mid: "#74498e", low: "#b0628c", stars: 0.6, sea: "#4a3f7c", shallows: "#8a6aa8" }], [21, NIGHT], [24, NIGHT],
];
const BROUGHT: Record<Exclude<Sky, "day">, Tones> = {
  sunset: { ...SUNSET, high: "#6a3a96", mid: "#f0757e", low: "#ffc070", stars: 0.2 }, night: NIGHT,
  space: { ...NIGHT, high: "#0f0b2c", mid: "#2a1a5c", low: "#4a2d78", sun: "#d4c4ff", stars: 1, sea: "#1f1850", shallows: "#7a4fc0", cloud: "#7a55b4", cloudShade: "#3a2a70" },
  storm: { high: "#262f45", mid: "#59677e", low: "#b4c0ba", sun: "#c4d0e0", strength: 1, shade: "#8d97a8", fill: 1.6, lamps: 0.8, stars: 0, sea: "#33485c", shallows: "#7f98a3", cloud: "#737f9a", cloudShade: "#2d3551" },
  underwater: { high: "#a5f0e4", mid: "#5fccc6", low: "#2f9aa8", sun: "#c9f4ec", strength: 1.9, shade: "#7fc4cc", fill: 1.6, lamps: 0.2, stars: 0, sea: "#1d6f86", shallows: "#58c4bd", cloud: "#7fd8d0", cloudShade: "#3aa0ac" },
};
const DAYTIME = 12;
const STEPS_AN_HOUR = 20;
const [SUNRISE, SUNSET_HOUR] = [6, 18.6];

export type PartOfDay = "day" | "dusk" | "night";
export interface Light extends Readonly<Record<Paint, THREE.Color>> {
  /** The same for as long as nothing has changed. */ readonly key: string; /** Where sky and sea meet: what fog fades into. */ readonly sky: THREE.Color;
  readonly strength: number; readonly fill: number; readonly lamps: number; readonly stars: number; readonly from: THREE.Vector3; readonly part: PartOfDay;
  /** Which way to look for the sun and the moon. Below the horizon they have set. */ readonly sunAt: THREE.Vector3; readonly moonAt: THREE.Vector3;
}

/** Both pass behind the houses, where most pictures can see them. */
const overhead = (across: number) => new THREE.Vector3(-Math.cos(across * Math.PI), Math.sin(across * Math.PI) * 0.95, -0.85).normalize();
const LOW_SUN = new THREE.Vector3(0.28, 0.11, -1).normalize();
const HIGH_MOON = new THREE.Vector3(-0.42, 0.42, -1).normalize();
const placesAt = (hour: number, brought: Sky | undefined) => {
  if (brought === "sunset") return { sunAt: LOW_SUN, moonAt: HIGH_MOON.clone().setY(-1) };
  if (brought && brought !== "day") return { sunAt: LOW_SUN.clone().setY(-1), moonAt: brought === "night" ? HIGH_MOON : HIGH_MOON.clone().setY(-1) };
  return { sunAt: overhead((hour - SUNRISE) / (SUNSET_HOUR - SUNRISE)), moonAt: overhead(((hour + 24 - SUNSET_HOUR) % 24) / (24 - SUNSET_HOUR + SUNRISE)) };
};

let latest: Light | undefined;
export const lightAt = (time: number, brought?: Sky): Light => {
  const hour = Math.round((brought === "day" ? DAYTIME : hourOf(time)) * STEPS_AN_HOUR) / STEPS_AN_HOUR;
  const key = brought && brought !== "day" ? brought : String(hour);
  if (latest?.key === key) return latest;
  const next = Math.max(1, HOURS.findIndex(([at]) => at > hour));
  const [[start, before], [end, after]] = [HOURS[next - 1]!, HOURS[next]!];
  const [a, b, k] = brought && brought !== "day" ? [BROUGHT[brought], BROUGHT[brought], 0] : [before, after, Math.min(1, (hour - start) / (end - start))];
  const between = (of: "strength" | "fill" | "lamps" | "stars") => lerp(a[of], b[of], k);
  const paints = Object.fromEntries(PAINTS.map((paint) => [paint, new THREE.Color(a[paint]).lerp(new THREE.Color(b[paint]), k)])) as Record<Paint, THREE.Color>;
  const lamps = between("lamps");
  const across = Math.min(1, Math.max(0, (hour - SUNRISE) / 12)) * Math.PI;
  return (latest = {
    ...paints, ...placesAt(hour, brought), key, lamps, strength: between("strength"), fill: between("fill"), stars: between("stars"), sky: paints.low,
    from: hour > 6.3 && hour < SUNSET_HOUR ? new THREE.Vector3(Math.cos(across) * -34, 26 + Math.sin(across) * 26, 30) : new THREE.Vector3(-20, 40, 26), part: lamps > 0.55 ? "night" : lamps > 0.2 ? "dusk" : "day",
  });
};
