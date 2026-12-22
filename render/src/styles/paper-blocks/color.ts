import { clamp, dot, type Vec3 } from "../../geometry.ts";
import { LIGHT_DIRECTION } from "./solids.ts";

export type Rgb = readonly [number, number, number];
const parsed = new Map<string, Rgb>();
export const toRgb = (hex: string): Rgb => {
  let rgb = parsed.get(hex);
  if (!rgb) {
    const n = Number.parseInt(hex.slice(1), 16);
    rgb = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    parsed.set(hex, rgb);
  }
  return rgb;
};
const css = (r: number, g: number, b: number) => `rgb(${Math.round(clamp(r, 0, 255))},${Math.round(clamp(g, 0, 255))},${Math.round(clamp(b, 0, 255))})`;

/** 1 is full light. Shade cools towards violet instead of going grey. */
export const lightOn = (normal: Vec3) => 0.7 + 0.56 * Math.max(0, -dot(normal, LIGHT_DIRECTION));
export const shaded = (hex: string, light: number) => {
  const [r, g, b] = toRgb(hex);
  const cool = clamp(1 - light);
  return css(r * light, g * (light - cool * 0.08), b * (light + cool * 0.22));
};
export const lightened = (hex: string, light: number, amount: number) => {
  const [r, g, b] = toRgb(hex);
  const mix = (c: number, white: number) => c * light + (white - c * light) * amount;
  return css(mix(r, 255), mix(g, 250), mix(b, 240));
};
