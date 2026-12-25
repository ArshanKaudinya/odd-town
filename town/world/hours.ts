/** The light of every hour, and of the skies a scene can bring. */
import * as THREE from "three";
import type { Sky } from "../../render/src/story-spec.ts";
import { lerp } from "../../render/src/geometry.ts";
import { hourOf } from "../src/clock.ts";

interface Tones { readonly high: string; readonly low: string; readonly sun: string; readonly strength: number; readonly shade: string; readonly fill: number; /** How far the lamps are up, from 0 to 1. */ readonly lamps: number }
const NIGHT: Tones = { high: "#2a1a3a", low: "#5a3560", sun: "#b9a4e0", strength: 0.9, shade: "#9478ad", fill: 1.75, lamps: 1 };
const SUNSET: Tones = { high: "#b0627f", low: "#ffb27a", sun: "#ff9e63", strength: 2.3, shade: "#c99ab0", fill: 1.4, lamps: 0.7 };
const HOURS: readonly (readonly [hour: number, tones: Tones])[] = [
  [0, NIGHT], [5, { ...NIGHT, low: "#6b3f63" }], [6.8, { high: "#8fb4c4", low: "#ffd2a6", sun: "#ffc48a", strength: 2.2, shade: "#e9c9c0", fill: 1.5, lamps: 0.5 }],
  [8.5, { high: "#8ecbd6", low: "#fbeccb", sun: "#fff1d6", strength: 2.45, shade: "#dfe0dc", fill: 1.5, lamps: 0 }], [16, { high: "#8ecbd6", low: "#fbe6c0", sun: "#ffecc8", strength: 2.45, shade: "#dfe0dc", fill: 1.5, lamps: 0 }],
  [18.2, SUNSET], [19.8, { high: "#38204a", low: "#8d4a6c", sun: "#c7a0dc", strength: 1, shade: "#9478ad", fill: 1.7, lamps: 1 }], [24, NIGHT],
];
const BROUGHT: Record<Exclude<Sky, "day">, Tones> = {
  sunset: SUNSET, night: NIGHT, space: { ...NIGHT, high: "#140d22", low: "#33244f" },
  storm: { high: "#3c4658", low: "#7d8794", sun: "#c4d0e0", strength: 1, shade: "#8d97a8", fill: 1.6, lamps: 0.8 },
  underwater: { high: "#1f6f8c", low: "#6cc0c0", sun: "#c9f4ec", strength: 1.7, shade: "#7fb9c4", fill: 1.6, lamps: 0.2 },
};
const DAYTIME = 12;
const STEPS_AN_HOUR = 20;

export type PartOfDay = "day" | "dusk" | "night";
export interface Light { /** The same for as long as nothing has changed. */ readonly key: string; readonly sky: THREE.Color; readonly sun: THREE.Color; readonly strength: number; readonly shade: THREE.Color; readonly fill: number; readonly lamps: number; readonly from: THREE.Vector3; readonly part: PartOfDay }
const colorOf = (a: string, b: string, k: number) => new THREE.Color(a).lerp(new THREE.Color(b), k);

let latest: Light | undefined;
export const lightAt = (time: number, brought?: Sky): Light => {
  const hour = Math.round((brought === "day" ? DAYTIME : hourOf(time)) * STEPS_AN_HOUR) / STEPS_AN_HOUR;
  const key = brought && brought !== "day" ? brought : String(hour);
  if (latest?.key === key) return latest;
  const next = Math.max(1, HOURS.findIndex(([at]) => at > hour));
  const [[start, before], [end, after]] = [HOURS[next - 1]!, HOURS[next]!];
  const [a, b, k] = brought && brought !== "day" ? [BROUGHT[brought], BROUGHT[brought], 0] : [before, after, Math.min(1, (hour - start) / (end - start))];
  const lamps = lerp(a.lamps, b.lamps, k);
  const across = Math.min(1, Math.max(0, (hour - 6) / 12)) * Math.PI;
  return (latest = {
    key, lamps, strength: lerp(a.strength, b.strength, k), fill: lerp(a.fill, b.fill, k), sun: colorOf(a.sun, b.sun, k), shade: colorOf(a.shade, b.shade, k), sky: colorOf(a.low, b.low, k).lerp(colorOf(a.high, b.high, k), 0.35),
    from: hour > 6.3 && hour < 18.6 ? new THREE.Vector3(Math.cos(across) * -34, 26 + Math.sin(across) * 26, 30) : new THREE.Vector3(-20, 40, 26), part: lamps > 0.55 ? "night" : lamps > 0.2 ? "dusk" : "day",
  });
};
