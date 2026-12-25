/** The light of the hour. One sky turns into the next slowly, as it does outside. */
import type { Sky } from "../../render/src/story-spec.ts";
import { createPalettes, lightIn, type Light, type Palettes } from "../../render/src/styles/flat-storybook/dusk.ts";
import { blendedGlaze, mixed } from "../../render/src/styles/flat-storybook/tones.ts";
import { lerp } from "../../render/src/geometry.ts";
import { hourOf } from "../src/clock.ts";

const HOURS: readonly (readonly [hour: number, sky: Sky])[] = [[0, "night"], [5, "night"], [6.6, "sunset"], [8, "day"], [16.4, "day"], [18, "sunset"], [19.6, "night"], [24, "night"]];
const STEPS = 40;
const known = new Map<string, { readonly light: Light; readonly palettes: Palettes }>();

const between = (a: Light, b: Light, k: number): Light => ({
  ...(k < 0.5 ? a : b),
  sky: a.sky.map(([at, color], i) => { const [to, other] = b.sky[Math.min(i, b.sky.length - 1)]!; return [lerp(at, to, k), mixed(color, other, k)] as const; }),
  cast: blendedGlaze(a.cast, b.cast, k), set: blendedGlaze(a.set, b.set, k), shade: blendedGlaze(a.shade, b.shade, k),
  haze: mixed(a.haze, b.haze, k), ink: mixed(a.ink, b.ink, k), specks: mixed(a.specks, b.specks, k),
  reach: lerp(a.reach, b.reach, k), lamps: lerp(a.lamps, b.lamps, k), shadow: lerp(a.shadow, b.shadow, k), stretch: lerp(a.stretch, b.stretch, k),
});
/** A scene may bring its own sky; otherwise the clock decides. */
export const lightAt = (time: number, own?: Sky) => {
  const hour = hourOf(time);
  const next = HOURS.findIndex(([at]) => at > hour);
  const [[from, a], [to, b]] = [HOURS[next - 1]!, HOURS[next]!];
  const step = own || a === b ? 0 : Math.round(((hour - from) / (to - from)) * STEPS);
  const sky = own ?? (step * 2 < STEPS ? a : b);
  const key = own ?? `${a}|${b}|${step}`;
  let made = known.get(key);
  if (!made) { const light = own ? lightIn({ indoors: false, sky: own }) : between(lightIn({ indoors: false, sky: a }), lightIn({ indoors: false, sky: b }), step / STEPS); known.set(key, (made = { light, palettes: createPalettes(light) })); }
  return { ...made, sky };
};
