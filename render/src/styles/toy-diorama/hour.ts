/** Which lighting a set gets. A place only brings colours, so the hour is read from its sky. */
import type { PlaceDesign } from "../../design/place.ts";
import { brightness, colorfulness } from "./ink.ts";

export type Hour = "indoors" | "evening indoors" | "day" | "sunset" | "night" | "storm" | "space" | "underwater";
export const isRoom = ({ blocks }: Pick<PlaceDesign, "blocks">) => blocks.some(({ matter }) => matter === "wallpaper");
export const hourOf = (place: PlaceDesign): Hour => {
  const { sky: { top, low, tint } } = place;
  if (isRoom(place)) return tint ? "evening indoors" : "indoors";
  if (!tint) return "day";
  if (brightness(top) < 0.1) return "space";
  if (colorfulness(top) < 0.35) return "storm";
  if (brightness(top) < 0.25) return "night";
  return brightness(low) > 0.72 ? "sunset" : "underwater";
};

type Rgb = readonly [number, number, number];
export interface HourLight {
  /** The lamp over the desk, what the room gives back from above, and what the desk gives back from below. */
  readonly key: Rgb; readonly above: Rgb; readonly below: Rgb;
  /** How bright the set stays outside the lamp's pool, and how strongly its own bulbs burn. */
  readonly outside: number; readonly bulbs: number;
  readonly haze: number; readonly cellophane: number;
}
export const HOUR_LIGHTS: Record<Hour, HourLight> = {
  indoors: { key: [1.18, 0.98, 0.74], above: [0.4, 0.37, 0.4], below: [0.3, 0.21, 0.17], outside: 0.62, bulbs: 0.55, haze: 0, cellophane: 0 },
  "evening indoors": { key: [1.06, 0.95, 0.9], above: [0.36, 0.36, 0.46], below: [0.28, 0.2, 0.19], outside: 0.45, bulbs: 1.5, haze: 0, cellophane: 0 },
  day: { key: [1.34, 1.12, 0.82], above: [0.42, 0.45, 0.52], below: [0.32, 0.25, 0.18], outside: 0.7, bulbs: 0.2, haze: 0.3, cellophane: 0 },
  sunset: { key: [1.5, 0.96, 0.58], above: [0.44, 0.36, 0.48], below: [0.36, 0.22, 0.16], outside: 0.62, bulbs: 0.8, haze: 0.35, cellophane: 0 },
  night: { key: [0.86, 0.94, 1.2], above: [0.32, 0.36, 0.56], below: [0.25, 0.21, 0.27], outside: 0.5, bulbs: 1.9, haze: 0.3, cellophane: 0 },
  storm: { key: [1.08, 1.06, 1.02], above: [0.46, 0.48, 0.52], below: [0.3, 0.26, 0.24], outside: 0.55, bulbs: 0.9, haze: 0.4, cellophane: 0 },
  space: { key: [1.34, 1.2, 1.04], above: [0.24, 0.25, 0.42], below: [0.2, 0.17, 0.26], outside: 0.5, bulbs: 0.9, haze: 0, cellophane: 0 },
  underwater: { key: [1.02, 1.2, 1.16], above: [0.36, 0.5, 0.58], below: [0.22, 0.3, 0.32], outside: 0.6, bulbs: 0.5, haze: 0.5, cellophane: 1 },
};
