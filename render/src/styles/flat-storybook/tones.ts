/** Mixing paint. Colours stay hex strings, so that each mixture is worked out once. */
import type { Vec3 } from "../../geometry.ts";
import { clamp } from "../../geometry.ts";

export type Rgb = Vec3;
const parsed = new Map<string, Rgb>();
export const toRgb = (hex: string): Rgb => {
  let rgb = parsed.get(hex);
  if (!rgb) {
    const n = Number.parseInt(hex.slice(1), 16);
    parsed.set(hex, (rgb = [(n >> 16) & 255, (n >> 8) & 255, n & 255]));
  }
  return rgb;
};
const toHex = (rgb: Rgb) => `#${rgb.map((c) => Math.round(clamp(c, 0, 255)).toString(16).padStart(2, "0")).join("")}`;

export const mixed = (from: string, to: string, k: number): string => {
  if (k <= 0) return from;
  const [a, b] = [toRgb(from), toRgb(to)];
  return toHex([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]);
};
export const glazed = (hex: string, glaze: Rgb): string => { const [r, g, b] = toRgb(hex); return toHex([r * glaze[0], g * glaze[1], b * glaze[2]]); };
export const blendedGlaze = (a: Rgb, b: Rgb, k: number): Rgb => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
export const seeThrough = (hex: string, alpha: number) => { const [r, g, b] = toRgb(hex); return `rgba(${r},${g},${b},${clamp(alpha)})`; };
export const brightness = (hex: string) => { const [r, g, b] = toRgb(hex); return 0.299 * r + 0.587 * g + 0.114 * b; };
