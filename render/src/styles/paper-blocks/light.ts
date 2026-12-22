/** How the miniature set is lit: a key light, a soft fill and a footlight, changed for the place, the sky and the mood of the lead. */
import { clamp, dot, lerp, lerpVec, normalize, type Vec3 } from "../../geometry.ts";
import type { Mood, Place, Sky } from "../../story-spec.ts";

export type Rgb = Vec3;
export interface Lamp { /** The way its light travels. */ readonly direction: Vec3; readonly color: Rgb }
export interface Lighting {
  readonly key: Lamp;
  /** Lights from the floor in front, so shadows climb the wall. Black when it is off. */
  readonly foot: Lamp;
  readonly ambient: Rgb;
  /** How much darker the set gets away from the lead, from 0 to 1. */
  readonly pool: number;
  /** How strongly lamps, screens and fire shine into the air around them, from 0 to 1. */
  readonly bloom: number;
  /** Metres until distance has washed out most colour, or 0 for clear air. */
  readonly hazeReach: number;
}
interface Rig { readonly from: Vec3; readonly key: Rgb; readonly ambient: Rgb; readonly bloom: number; readonly hazeReach: number; /** How much of a mood's gloom this sky lets through. */ readonly gloom: number }

const OUTDOORS: Record<Sky, Rig> = {
  day: { from: [-0.45, -1, -0.55], key: [0.72, 0.65, 0.53], ambient: [0.7, 0.71, 0.78], bloom: 0.12, hazeReach: 70, gloom: 0.4 },
  sunset: { from: [-0.95, -0.6, -0.55], key: [1.02, 0.62, 0.32], ambient: [0.61, 0.51, 0.65], bloom: 0.4, hazeReach: 45, gloom: 0.75 },
  night: { from: [0.55, -0.9, -0.65], key: [0.44, 0.54, 0.7], ambient: [0.56, 0.52, 0.72], bloom: 0.9, hazeReach: 40, gloom: 0.85 },
  storm: { from: [-0.2, -1, -0.5], key: [0.34, 0.36, 0.38], ambient: [0.66, 0.7, 0.76], bloom: 0.45, hazeReach: 26, gloom: 0.8 },
  space: { from: [-0.9, -0.6, -0.55], key: [1, 0.95, 0.95], ambient: [0.44, 0.42, 0.64], bloom: 0.8, hazeReach: 0, gloom: 0.95 },
  underwater: { from: [-0.15, -1, -0.4], key: [0.46, 0.56, 0.52], ambient: [0.64, 0.75, 0.82], bloom: 0.4, hazeReach: 14, gloom: 0.7 },
};
const INDOORS: Record<Sky, Rig> = {
  day: { from: [-0.6, -0.85, -0.65], key: [0.62, 0.56, 0.45], ambient: [0.69, 0.68, 0.73], bloom: 0.22, hazeReach: 0, gloom: 0.75 },
  sunset: { from: [-0.9, -0.6, -0.7], key: [0.92, 0.6, 0.34], ambient: [0.62, 0.54, 0.62], bloom: 0.5, hazeReach: 0, gloom: 0.85 },
  night: { from: [-0.4, -0.85, -0.7], key: [0.8, 0.6, 0.34], ambient: [0.52, 0.5, 0.68], bloom: 0.85, hazeReach: 0, gloom: 1 },
  storm: { from: [-0.5, -0.9, -0.6], key: [0.46, 0.48, 0.5], ambient: [0.62, 0.65, 0.72], bloom: 0.55, hazeReach: 0, gloom: 0.9 },
  space: { from: [0.6, -0.8, -0.7], key: [0.6, 0.66, 0.78], ambient: [0.54, 0.54, 0.68], bloom: 0.7, hazeReach: 0, gloom: 0.95 },
  underwater: { from: [-0.2, -1, -0.5], key: [0.46, 0.56, 0.52], ambient: [0.64, 0.74, 0.8], bloom: 0.5, hazeReach: 0, gloom: 0.85 },
};

/** Coloured gels and flags put in front of the lamps for a mood. `swing` turns the key light around the set, in radians. */
interface Gel { readonly key: Rgb; readonly ambient: Rgb; readonly foot: Rgb; readonly swing: number; readonly pool: number }
const DARK: Rgb = [0, 0, 0];
const GELS: Record<Mood, Gel> = {
  happy: { key: [1.05, 1, 0.93], ambient: [1, 1, 1], foot: DARK, swing: 0, pool: 0.2 },
  calm: { key: [1, 1, 1], ambient: [0.98, 0.99, 1.01], foot: DARK, swing: 0.15, pool: 0.24 },
  delighted: { key: [1.14, 1.07, 0.94], ambient: [1.03, 1.01, 1], foot: DARK, swing: -0.1, pool: 0.16 },
  proud: { key: [1.18, 1.04, 0.8], ambient: [0.94, 0.92, 0.98], foot: DARK, swing: -0.3, pool: 0.38 },
  sly: { key: [0.94, 1, 0.82], ambient: [0.84, 0.9, 0.95], foot: [0.1, 0.17, 0.1], swing: 0.9, pool: 0.45 },
  shocked: { key: [0.92, 0.98, 1.08], ambient: [0.82, 0.84, 0.93], foot: [0.18, 0.2, 0.24], swing: 0.3, pool: 0.42 },
  worried: { key: [0.88, 0.93, 1.02], ambient: [0.92, 0.95, 1.04], foot: DARK, swing: 0.45, pool: 0.36 },
  scared: { key: [0.56, 0.6, 0.76], ambient: [0.78, 0.81, 0.95], foot: [0.36, 0.37, 0.4], swing: 0.7, pool: 0.58 },
  sad: { key: [0.74, 0.83, 0.98], ambient: [0.88, 0.92, 1.06], foot: DARK, swing: 0.6, pool: 0.5 },
  angry: { key: [1.08, 0.84, 0.72], ambient: [0.96, 0.85, 0.87], foot: [0.26, 0.12, 0.07], swing: -0.6, pool: 0.5 },
  tired: { key: [0.84, 0.79, 0.74], ambient: [0.88, 0.86, 0.95], foot: DARK, swing: 0.5, pool: 0.46 },
};
const FOOTLIGHT: Vec3 = normalize([0.16, 0.4, -1]);

const times = (a: Rgb, b: Rgb): Rgb => [a[0] * b[0], a[1] * b[1], a[2] * b[2]];
const swung = ([x, y, z]: Vec3, angle: number): Vec3 => normalize([x * Math.cos(angle) - z * Math.sin(angle) * 0.6, y, z * Math.cos(angle * 0.5)]);

export const lightingFor = ({ indoors, sky }: Pick<Place, "indoors" | "sky">, mood: Mood): Lighting => {
  const rig = (indoors ? INDOORS : OUTDOORS)[sky];
  const gel = GELS[mood];
  return {
    key: { direction: swung(rig.from, gel.swing), color: times(rig.key, gel.key) }, foot: { direction: FOOTLIGHT, color: gel.foot },
    ambient: times(rig.ambient, gel.ambient), pool: gel.pool * rig.gloom, bloom: rig.bloom, hazeReach: rig.hazeReach,
  };
};
export const crossfaded = (a: Lighting, b: Lighting, k: number): Lighting => (k <= 0 ? a : k >= 1 ? b : {
  key: { direction: normalize(lerpVec(a.key.direction, b.key.direction, k)), color: lerpVec(a.key.color, b.key.color, k) },
  foot: { direction: FOOTLIGHT, color: lerpVec(a.foot.color, b.foot.color, k) },
  ambient: lerpVec(a.ambient, b.ambient, k), pool: lerp(a.pool, b.pool, k), bloom: lerp(a.bloom, b.bloom, k), hazeReach: lerp(a.hazeReach, b.hazeReach, k),
});

/** What a surface facing `normal` receives, for each colour channel. */
export const lightOn = (normal: Vec3, { key, foot, ambient }: Lighting): Rgb => {
  const [k, f] = [Math.max(0, -dot(normal, key.direction)), Math.max(0, -dot(normal, foot.direction))];
  return [ambient[0] + key.color[0] * k + foot.color[0] * f, ambient[1] + key.color[1] * k + foot.color[1] * f, ambient[2] + key.color[2] * k + foot.color[2] * f];
};
export const FULL_LIGHT: Rgb = [1.05, 1.05, 1.05];
export const dimmed = (light: Rgb, k: number): Rgb => [light[0] * k, light[1] * k, light[2] * k];

const parsed = new Map<string, Rgb>();
export const toRgb = (hex: string): Rgb => {
  let rgb = parsed.get(hex);
  if (!rgb) {
    const n = Number.parseInt(hex.slice(1), 16);
    parsed.set(hex, (rgb = [(n >> 16) & 255, (n >> 8) & 255, n & 255]));
  }
  return rgb;
};
export const css = ([r, g, b]: Rgb, alpha = 1) => `rgba(${Math.round(clamp(r, 0, 255))},${Math.round(clamp(g, 0, 255))},${Math.round(clamp(b, 0, 255))},${alpha})`;
export const lit = (hex: string, light: Rgb): Rgb => times(toRgb(hex), light);
/** Nudges a colour towards another. */
export const mixed = (a: Rgb, b: Rgb, k: number): Rgb => (k <= 0 ? a : lerpVec(a, b, k));
