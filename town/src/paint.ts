/** Any colour there is, whatever somebody calls it. */
import { COLOR_NAMES, COLORS } from "../../render/src/colors.ts";

export type Hex = `#${string}`;
export const isHex = (value: unknown): value is Hex => typeof value === "string" && /^#[0-9a-f]{6}$/.test(value);

/** Names beyond those the reels use. */
const MORE: Readonly<Record<string, Hex>> = {
  silver: "#c0c5ce", bronze: "#b0763a", copper: "#c06a3c", turquoise: "#3cc2bd", cyan: "#35c8dc", aqua: "#5ad1d8", mint: "#9fe0bd", olive: "#7d8038", magenta: "#d43c9c", violet: "#8a4fc7", indigo: "#45389c", maroon: "#7a2434", crimson: "#c22443", scarlet: "#e0362c",
  coral: "#f5785f", salmon: "#f39480", rose: "#ea6f92", fuchsia: "#e044a7", lilac: "#c9a6e4", plum: "#7d3c78", mustard: "#dba726", amber: "#f0a02c", lemon: "#f8e04c", beige: "#e6d6b4", ivory: "#f7f0dc", khaki: "#b8a873", chocolate: "#59331f", sand: "#dfc58f", rust: "#a94f28",
  emerald: "#26a269", jade: "#36a37c", neon: "#7dff3a", "neon-green": "#6dff3a", "neon-pink": "#ff4fb8", "hot-pink": "#ff4f9e", "neon-yellow": "#f4ff3a", "sky-blue": "#79c5ef", "baby-blue": "#b2dcf4", "royal-blue": "#3459c4", "dark-blue": "#22336b", "dark-purple": "#432a68", "light-green": "#a8d99a", "light-pink": "#f8c7d5", gray: "#8b909b", "light-gray": "#c9ccd2", "dark-gray": "#4a4f5c", blonde: "#ecc968", blond: "#ecc968", ginger: "#d7702c", charcoal: "#36363f",
};
export const PAINT_NAMES: Readonly<Record<string, Hex>> = { ...(COLORS as Record<string, Hex>), ...MORE };
const nameOf = (value: string) => value.toLowerCase().trim().replace(/[\s_]+/g, "-");
export const hexFrom = (value: unknown): Hex | undefined => {
  if (typeof value !== "string") return undefined;
  const plain = value.trim().toLowerCase();
  if (isHex(plain)) return plain;
  if (/^#[0-9a-f]{3}$/.test(plain)) return `#${[...plain.slice(1)].map((digit) => digit + digit).join("")}`;
  const name = nameOf(value);
  if (Object.hasOwn(PAINT_NAMES, name)) return PAINT_NAMES[name];
  /** "bright yellow" is yellow. */
  const known = name.split("-").findLast((word) => Object.hasOwn(PAINT_NAMES, word));
  return known ? PAINT_NAMES[known] : undefined;
};
/** What a colour is nearest to, in words a story can use. */
export const nameOfHex = (hex: Hex): string => {
  const channels = (color: string) => [1, 3, 5].map((i) => Number.parseInt(color.slice(i, i + 2), 16));
  const wanted = channels(hex);
  const away = (name: (typeof COLOR_NAMES)[number]) => channels(COLORS[name]).reduce((sum, channel, i) => sum + (channel - wanted[i]!) ** 2, 0);
  return COLOR_NAMES.reduce((best, name) => (away(name) < away(best) ? name : best)).replace("-", " ").replace(/^skin.*/, "brown");
};
