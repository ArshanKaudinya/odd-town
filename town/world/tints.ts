/** Colours worked out from other colours, and the few that belong to a material. */
import { Color, SRGBColorSpace } from "three";
import { INK } from "./solids.ts";

export const [WHITE, SNOW, PINK, YELLOW, GOLD, STEEL, IRON, RED, LEAF] = ["#ffffff", "#fbfaf6", "#f3a0b6", "#f4b93c", "#f4c62f", "#c9ccd2", "#4a4f5c", "#cf3f34", "#5f9e3d"] as const;
const mixed = (a: string, b: string, k: number) => `#${new Color(a).lerp(new Color(b), k).getHexString()}`;
export const darker = (color: string, k = 0.25) => mixed(color, INK, k);
export const lighter = (color: string, k = 0.45) => mixed(color, "#fff4e0", k);
const brightness = (color: string) => { const { r, g, b } = new Color(color).convertLinearToSRGB(); return r * 0.3 + g * 0.59 + b * 0.11; };
export const isDark = (color: string) => brightness(color) < 0.32;
/** For stitches, laces and trimmings: seen on any colour. */
export const against = (color: string, k = 0.3) => (isDark(color) ? lighter(color, k) : darker(color, k));
/** Something that goes with a colour without being like it. */
export const partner = (color: string) => {
  const one = new Color(color);
  const { h, s, l } = one.getHSL({ h: 0, s: 0, l: 0 }, SRGBColorSpace);
  return s < 0.14 ? GOLD : `#${one.setHSL((h + 0.45) % 1, Math.min(0.62, Math.max(0.42, s)), Math.min(0.66, Math.max(0.5, l + 0.1)), SRGBColorSpace).getHexString()}`;
};
