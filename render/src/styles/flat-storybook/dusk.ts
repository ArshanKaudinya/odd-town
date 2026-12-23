/** The hour of the picture book. It is dusk unless the story says otherwise, and every other sky is mixed from the same plum, rose and amber. */
import type { Mood, Place, Sky } from "../../story-spec.ts";
import { blendedGlaze, glazed, mixed, type Rgb } from "./tones.ts";

export type Stop = readonly [at: number, color: string];
export interface Light {
  /** From the top of the picture to the horizon. */ readonly sky: readonly Stop[];
  /** Low in the sky, or none. */ readonly disc?: { readonly kind: "sun" | "moon"; readonly color: string; readonly glow: string; readonly size: number };
  /** Multiplies the colours of people and of what they handle, of everything around them, and of whatever is in shade. */
  readonly cast: Rgb; readonly set: Rgb; readonly shade: Rgb;
  /** What far things fade into, and how many metres that takes. */ readonly haze: string; readonly reach: number;
  readonly ink: string;
  /** How strongly windows and lamps shine into the air. */ readonly lamps: number;
  /** How dark the ground under somebody is, and how far a shadow stretches, in heights. */ readonly shadow: number; readonly stretch: number;
  readonly specks: string;
}
const INK = "#2b1628";
const PLUM: Rgb = [0.72, 0.58, 0.74];

const OUTDOORS: Record<Sky, Light> = {
  day: {
    sky: [[0, "#3d8cc9"], [0.5, "#79bfdb"], [0.84, "#c9e2d8"], [1, "#ffe3b4"]], disc: { kind: "sun", color: "#fff3c8", glow: "#ffe2a0", size: 1 },
    cast: [1, 1, 1], set: [1, 0.96, 0.92], shade: PLUM, haze: "#cfdccd", reach: 36, ink: INK, lamps: 0.25, shadow: 0.3, stretch: 1, specks: "#fff6da",
  },
  sunset: {
    sky: [[0, "#35265e"], [0.4, "#a0466f"], [0.72, "#ec7f57"], [1, "#ffc873"]], disc: { kind: "sun", color: "#ffe6a6", glow: "#ffb063", size: 1.35 },
    cast: [1, 0.95, 0.93], set: [0.94, 0.74, 0.74], shade: [0.68, 0.5, 0.68], haze: "#c9657a", reach: 26, ink: INK, lamps: 0.8, shadow: 0.42, stretch: 1.7, specks: "#ffdea0",
  },
  night: {
    sky: [[0, "#120f36"], [0.45, "#2b2364"], [0.8, "#64407f"], [1, "#b0628a"]], disc: { kind: "moon", color: "#fff0cf", glow: "#c9a0d8", size: 0.8 },
    cast: [0.9, 0.87, 0.99], set: [0.56, 0.5, 0.76], shade: [0.6, 0.52, 0.76], haze: "#4b377a", reach: 22, ink: "#1a0f2a", lamps: 1, shadow: 0.42, stretch: 0.9, specks: "#ffe0a0",
  },
  storm: {
    sky: [[0, "#2f314d"], [0.45, "#565674"], [0.8, "#86768c"], [1, "#b98f92"]],
    cast: [0.95, 0.94, 0.98], set: [0.72, 0.7, 0.79], shade: [0.66, 0.6, 0.74], haze: "#837c94", reach: 17, ink: "#241a30", lamps: 0.7, shadow: 0.26, stretch: 0.3, specks: "#d8dbe8",
  },
  space: {
    sky: [[0, "#0b0822"], [0.5, "#241548"], [0.82, "#5a2a6e"], [1, "#a04a7c"]],
    cast: [0.97, 0.94, 1], set: [0.78, 0.7, 0.88], shade: [0.56, 0.46, 0.7], haze: "#4a2a68", reach: 60, ink: "#170c26", lamps: 0.9, shadow: 0.45, stretch: 1.4, specks: "#fff0cf",
  },
  underwater: {
    sky: [[0, "#1c6f96"], [0.4, "#1f8fa0"], [0.8, "#3fae9f"], [1, "#8fcfa8"]],
    cast: [0.9, 0.98, 1], set: [0.62, 0.84, 0.88], shade: [0.56, 0.62, 0.8], haze: "#2f9aa0", reach: 13, ink: "#1d2140", lamps: 0.6, shadow: 0.22, stretch: 0.2, specks: "#d5fbee",
  },
};
/** Indoors the same hour comes in through the window. */
const INDOORS: Record<Sky, Pick<Light, "cast" | "set" | "shade" | "lamps">> = {
  day: { cast: [1, 1, 1], set: [0.97, 0.9, 0.86], shade: PLUM, lamps: 0.45 },
  sunset: { cast: [1, 0.96, 0.94], set: [0.94, 0.76, 0.74], shade: [0.7, 0.54, 0.68], lamps: 0.8 },
  night: { cast: [0.98, 0.95, 0.98], set: [0.8, 0.69, 0.84], shade: [0.64, 0.54, 0.74], lamps: 1 },
  storm: { cast: [0.97, 0.96, 1], set: [0.78, 0.74, 0.82], shade: [0.68, 0.6, 0.74], lamps: 0.7 },
  space: { cast: [0.97, 0.95, 1], set: [0.76, 0.7, 0.88], shade: [0.62, 0.52, 0.74], lamps: 0.9 },
  underwater: { cast: [0.93, 0.98, 1], set: [0.66, 0.84, 0.9], shade: [0.6, 0.62, 0.8], lamps: 0.6 },
};
export const lightIn = ({ indoors, sky }: Pick<Place, "indoors" | "sky">): Light => (indoors ? { ...OUTDOORS[sky], ...INDOORS[sky], reach: 0, shadow: 0.28, stretch: 0.35 } : OUTDOORS[sky]);

/** A wash of colour over everything behind the cast, so that the whole page takes the side of whoever leads the shot. */
export interface Wash { readonly color: string; readonly strength: number; /** How far the corners close in. */ readonly closing: number }
const WASHES: Record<Mood, Wash> = {
  happy: { color: "#ffb45e", strength: 0.05, closing: 0.24 }, calm: { color: "#c98aa8", strength: 0.03, closing: 0.28 }, delighted: { color: "#ffb347", strength: 0.12, closing: 0.18 },
  proud: { color: "#ff9d4a", strength: 0.12, closing: 0.32 }, sly: { color: "#5a3a86", strength: 0.18, closing: 0.42 }, shocked: { color: "#4a2a6a", strength: 0.16, closing: 0.5 },
  worried: { color: "#6a5a94", strength: 0.12, closing: 0.36 }, scared: { color: "#2f1f58", strength: 0.3, closing: 0.6 }, sad: { color: "#3f4c8a", strength: 0.24, closing: 0.42 },
  angry: { color: "#b8243c", strength: 0.24, closing: 0.46 }, tired: { color: "#54427a", strength: 0.18, closing: 0.42 },
};
export const washOf = (from: Mood, to: Mood, k: number): Wash => {
  const [a, b] = [WASHES[from], WASHES[to]];
  return { color: mixed(a.color, b.color, k), strength: a.strength + (b.strength - a.strength) * k, closing: a.closing + (b.closing - a.closing) * k };
};

/** Colours as they look in one light, at one distance. */
export interface Palette { readonly tone: (color: string) => string; readonly shaded: (color: string) => string }
const FADES = 24;
const remembered = (paint: (color: string) => string) => { const known = new Map<string, string>(); return (color: string) => { let made = known.get(color); if (!made) known.set(color, (made = paint(color))); return made; }; };
export const createPalettes = (light: Light) => {
  const made = new Map<string, Palette>();
  const palette = (glaze: Rgb, faded: number): Palette => {
    const step = Math.round(faded * FADES);
    const key = `${glaze.join()}|${step}`;
    let known = made.get(key);
    if (!known) {
      const seen = (color: string) => mixed(color, light.haze, step / FADES);
      made.set(key, (known = { tone: remembered((color) => seen(glazed(color, glaze))), shaded: remembered((color) => seen(glazed(color, [glaze[0] * light.shade[0], glaze[1] * light.shade[1], glaze[2] * light.shade[2]]))) }));
    }
    return known;
  };
  return {
    cast: palette(light.cast, 0),
    /** What people handle and sit on: between the cast and the scenery. */
    near: palette(blendedGlaze(light.set, light.cast, 0.55), 0),
    setAt: (metresAway: number) => palette(light.set, light.reach ? 0.85 * (1 - Math.exp(-Math.max(0, metresAway) / light.reach)) : 0),
  };
};
export type Palettes = ReturnType<typeof createPalettes>;
