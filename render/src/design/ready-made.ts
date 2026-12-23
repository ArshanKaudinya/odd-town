/** Everyday things, in metres, standing on the floor and facing the viewer. `color` is their main colour. */
import { COLORS as C, shade } from "../colors.ts";
import { noise } from "../geometry.ts";
import type { ReadyMade } from "../story-spec.ts";
import { block, boundsOf, box, madeOf, panel, scaled, type Block, type Panel } from "./block.ts";

const LIT = "#ffcf7a";
const WOOD = "#a8743f";
const TRIM = "#efe6d2";
const DARK = "#2f3540";
const GLASS = "#a8d8ee";
/** Without a colour, a thing comes in its natural one. */
type Build = (color: string | undefined, text: string) => Block[];

const windowPanels = (x: number, y: number, w: number, h: number, lit: boolean): Panel[] => [
  panel(TRIM, x, y, w, h), panel(lit ? LIT : "#4a7590", x, y, w * 0.76, h * 0.8, lit ? 0.35 : 0),
  panel(TRIM, x, y, w * 0.08, h * 0.8), panel(TRIM, x, y, w * 0.76, h * 0.07),
];
const doorPanels = (x: number, floor: number, w: number, h: number, color: string): Panel[] => [
  panel(TRIM, x, floor + h / 2 + 0.05, w + 0.2, h + 0.1), panel(color, x, floor + h / 2, w, h), panel(C.gold, x + w * 0.32, floor + h * 0.48, 0.1, 0.1),
];

interface HouseDesign { readonly wall: string; readonly roof: string; readonly width?: number; readonly height?: number; readonly text?: string }
export const house = ({ wall, roof, width = 3.8, height = 3.6, text = "" }: HouseDesign): Block[] => {
  const depth = 3;
  const upstairs = [-width / 4, width / 4].flatMap((x) => windowPanels(x, height / 2 - 0.85, 0.8, 1, noise(x + height + width) > 0.3));
  return [
    box(wall, [width, height, depth], [0, 0, 0], { matter: "masonry", panels: [...upstairs, ...doorPanels(text ? width / 4 : 0, -height / 2, 0.95, 1.75, "#6b3f2a")] }),
    box(TRIM, [width + 0.16, 0.16, depth + 0.16], [0, height, 0]),
    block("roof", roof, [width + 0.4, width * 0.4, depth + 0.4], [0, height + 0.16, 0], { facing: "side", matter: "shingle" }),
    ...(text ? [box(TRIM, [width * 0.84, 0.6, 0.12], [0, height * 0.52, depth / 2 + 0.07], { text })] : []),
  ];
};
export const tower = (color: string, width: number, height: number, seed = 1): Block[] => {
  const columns = Math.max(2, Math.round(width / 0.95));
  const floors = Math.max(2, Math.floor((height - 1.2) / 1.05));
  const windows = Array.from({ length: columns * floors }, (_, i) => panel(noise(i + seed * 37) > 0.4 ? LIT : shade(color, 0.62), ((i % columns) - (columns - 1) / 2) * (width / columns), height / 2 - 0.75 - Math.floor(i / columns) * 1.05, (width / columns) * 0.55, 0.62, 0.3));
  return [box(color, [width, height, 2.4], [0, 0, 0], { matter: "masonry", panels: windows }), box(shade(color), [width + 0.14, 0.2, 2.54], [0, height, 0])];
};
const legs = (color: string, w: number, d: number, h: number, thick = 0.09): Block[] =>
  [-1, 1].flatMap((sx) => [-1, 1].map((sz) => box(color, [thick, h, thick], [sx * (w / 2 - thick), 0, sz * (d / 2 - thick)])));
const wheel = (x: number, z: number, size: number): Block[] => [
  block("cylinder", DARK, [size, size, 0.2], [x, 0, z], { facing: "front" }),
  block("cylinder", C["light-grey"], [size * 0.5, size * 0.5, 0.24], [x, size / 4, z], { facing: "front" }),
];

export const tree = (size = 1, leaf = "#5f9e3d", light = "#6fb048"): Block[] => [
  box("#7a5233", [0.26 * size, size, 0.26 * size], [0, 0, 0], { matter: "wood" }),
  box(leaf, [1.12 * size, 0.79 * size, 1.12 * size], [0, 0.85 * size, 0], { matter: "leaf" }),
  box(light, [0.72 * size, 0.52 * size, 0.72 * size], [0, 1.64 * size, 0], { matter: "leaf" }),
];
export const pine = (size = 1, leaf = "#3d7a4e"): Block[] => [
  box("#7a5233", [0.26 * size, 0.6 * size, 0.26 * size], [0, 0, 0], { matter: "wood" }),
  ...[[1.5, 1, 0.5], [1.15, 0.9, 1.2], [0.8, 0.8, 1.85]].map(([w, h, y]) => block("cone", leaf, [w! * size, h! * size, w! * size], [0, y! * size, 0])),
];
export const cloud = (size = 1, color = "#ffffff"): Block[] => [
  box(color, [2.95 * size, 0.79 * size, size], [0, 0, 0], { glow: 0.25, matter: "cloud" }),
  box(color, [1.44 * size, 0.55 * size, 0.94 * size], [-0.5 * size, 0.79 * size, 0], { glow: 0.25, matter: "cloud" }),
  box(color, [1.18 * size, 0.38 * size, 0.94 * size], [0.86 * size, 0.79 * size, 0], { glow: 0.25, matter: "cloud" }),
];
export const cactus = (size = 1, color: string = C.green): Block[] => [
  box(color, [0.4 * size, 1.7 * size, 0.4 * size], [0, 0, 0]),
  box(color, [0.4 * size, 0.24 * size, 0.24 * size], [0.4 * size, 0.7 * size, 0]), box(color, [0.24 * size, 0.62 * size, 0.24 * size], [0.72 * size, 0.7 * size, 0]),
  box(color, [0.4 * size, 0.24 * size, 0.24 * size], [-0.4 * size, 0.5 * size, 0]), box(color, [0.24 * size, 0.55 * size, 0.24 * size], [-0.72 * size, 0.5 * size, 0]),
];
export const boat = (sail: string, size = 1): Block[] => scaled([
  box(C.cream, [2.3, 0.5, 1], [0, 0, 0]), box("#c0563f", [2.4, 0.16, 1.06], [0, 0.5, 0]), box("#7a4a2a", [0.11, 2.9, 0.11], [0, 0.66, 0]),
  ...[1.35, 1.1, 0.78, 0.45].map((w, i) => box(sail, [w, 0.54, 0.05], [w / 2 + 0.09, 1 + i * 0.56, 0], { matter: "cloth" })),
], size);
const cake = (icing: string): Block[] => [
  block("cylinder", "#d9a55e", [0.9, 0.36, 0.9], [0, 0, 0]), block("cylinder", icing, [0.96, 0.2, 0.96], [0, 0.36, 0]),
  ...[-0.22, 0, 0.22].flatMap((x) => [box(C.white, [0.05, 0.22, 0.05], [x, 0.56, 0]), box("#ffb13d", [0.06, 0.09, 0.06], [x, 0.78, 0], { glow: 0.6 })]),
];

const RECIPES: Record<ReadyMade, Build> = {
  tree: () => tree(1.7), pine: () => pine(1.3),
  palm: () => [
    ...[0, 1, 2, 3].map((i) => box("#a87c4f", [0.3 - i * 0.02, 0.75, 0.3 - i * 0.02], [i * i * 0.05, i * 0.75, 0], { matter: "wood" })),
    ...[-0.5, 0.5].map((side) => box("#4f9d4a", [1.3, 0.14, 0.4], [0.45 + side * 1.2, 2.85, 0], { tilt: -side * 0.8 })),
    ...[-0.45, 0.45].map((z) => box("#5fae52", [0.4, 0.14, 1.1], [0.45, 2.98, z])), block("ball", "#7a4a2a", [0.24, 0.24, 0.24], [0.3, 2.72, 0.24]),
  ],
  bush: (color = "#5f9e3d") => madeOf("leaf", [box(color, [1.3, 0.7, 0.8], [0, 0, 0]), box("#6fb048", [0.8, 0.35, 0.6], [0.1, 0.7, 0])]),
  flowers: (color = C.red) => [box("#8d6b4a", [1.2, 0.34, 0.45], [0, 0, 0]), ...[-0.42, -0.14, 0.14, 0.42].flatMap((x, i) => [box("#4f9d4a", [0.05, 0.3, 0.05], [x, 0.34, 0]), box(i % 2 ? C.yellow : color, [0.2, 0.2, 0.2], [x, 0.62, 0])])],
  cactus: () => cactus(1.1),
  rock: (color = "#8f9096") => madeOf("stone", [box(color, [1.2, 0.6, 0.9], [0, 0, 0]), box(shade(color, 1.1), [0.7, 0.35, 0.6], [-0.1, 0.6, 0])]),
  house: (color = C.red) => house({ wall: "#e7c9a0", roof: color }), shop: (color = C.red, text) => house({ wall: "#e3d2a8", roof: color, text: text || "SHOP" }),
  tower: (color = C.red) => tower(color, 3, 7.6),
  tent: (color = C.red) => [block("roof", color, [2.6, 1.8, 2.2], [0, 0, 0], { facing: "front" }), block("roof", shade(color, 0.45), [0.9, 1.1, 0.06], [0, 0, 1.12], { facing: "front" })],
  fence: () => [...[-1.2, -0.72, -0.24, 0.24, 0.72, 1.2].map((x) => box(C.white, [0.22, 0.95, 0.08], [x, 0, 0.09])), ...[0.25, 0.62].map((y) => box(C.white, [2.8, 0.14, 0.08], [0, y, 0]))],
  "street-lamp": () => [box(DARK, [0.3, 0.12, 0.3], [0, 0, 0]), box(DARK, [0.1, 2, 0.1], [0, 0.12, 0]), box("#ffd98a", [0.32, 0.34, 0.32], [0, 2.12, 0], { glow: 0.6 }), box(DARK, [0.4, 0.09, 0.4], [0, 2.46, 0])],
  signpost: (color = C.red, text) => [box(WOOD, [0.12, 1.5, 0.12], [0, 0, 0], { matter: "wood" }), box(color, [1.7, 0.62, 0.12], [0, 0.95, 0.13], { text })],
  bench: () => [...[-0.6, 0.6].map((x) => box(DARK, [0.1, 0.36, 0.4], [x, 0, 0])), ...madeOf("wood", [box(WOOD, [1.5, 0.09, 0.46], [0, 0.36, 0]), box(WOOD, [1.5, 0.3, 0.07], [0, 0.55, -0.22])])],
  table: (color = WOOD) => madeOf("wood", [...legs(shade(color, 0.8), 1.6, 0.9, 0.7), box(color, [1.6, 0.1, 0.9], [0, 0.7, 0])]),
  desk: (color = "#c98d54") => madeOf("wood", [box(shade(color, 0.8), [0.5, 0.72, 0.75], [0.62, 0, 0], { panels: [panel(TRIM, 0, 0.16, 0.36, 0.05), panel(TRIM, 0, -0.14, 0.36, 0.05)] }), box(DARK, [0.08, 0.72, 0.7], [-0.8, 0, 0]), box(color, [1.8, 0.09, 0.85], [0, 0.72, 0])]),
  chair: (color = C.red) => [...legs(WOOD, 0.6, 0.6, 0.42, 0.08), box(color, [0.62, 0.1, 0.62], [0, 0.42, 0]), box(color, [0.62, 0.65, 0.1], [0, 0.52, -0.26])],
  sofa: (color = C.red) => [box(color, [2.1, 0.45, 0.9], [0, 0, 0]), box(shade(color, 0.88), [2.1, 0.55, 0.26], [0, 0.45, -0.32]), ...[-1, 1].map((x) => box(shade(color, 0.8), [0.26, 0.72, 0.94], [x * 1.16, 0, 0]))],
  bed: (color = C.red) => [box(WOOD, [1.5, 0.3, 2.1], [0, 0, 0], { matter: "wood" }), box(C.white, [1.4, 0.2, 2], [0, 0.3, 0]), box(color, [1.46, 0.08, 1.3], [0, 0.5, 0.36]), box(C.white, [0.9, 0.16, 0.45], [0, 0.5, -0.7]), box(shade(WOOD, 0.8), [1.6, 1.05, 0.12], [0, 0, -1.12], { matter: "wood" })],
  shelf: (color = C.red) => [
    ...madeOf("wood", [
      ...[-0.92, 0.92].map((x) => box(WOOD, [0.1, 2, 0.42], [x, 0, 0])), box(shade(WOOD, 0.75), [1.74, 2, 0.06], [0, 0, -0.18]),
      ...[0.1, 0.72, 1.34, 1.92].map((y) => box(WOOD, [1.74, 0.08, 0.34], [0, y, 0.03])),
    ]),
    ...[0.18, 0.8, 1.42].flatMap((y, row) => Array.from({ length: 5 }, (_, i) => box([color, C.teal, C.yellow, C.purple, C.cream][(i + row * 2) % 5]!, [0.2 + noise(i + row * 7) * 0.08, 0.3 + noise(i * 3 + row) * 0.14, 0.22], [-0.66 + i * 0.33, y, 0.04]))),
  ],
  counter: (color = C.red, text) => [box(color, [2.8, 0.95, 0.75], [0, 0, 0], text ? { text } : { matter: "wood", panels: [-0.92, 0, 0.92].map((x) => panel(shade(color, 1.15), x, 0, 0.78, 0.6)) }), box(C.cream, [3, 0.1, 0.92], [0, 0.95, 0])],
  fridge: (color = "#e6ecef") => [box(color, [0.95, 1.9, 0.85], [0, 0, 0], { panels: [panel(shade(color, 0.7), 0, 0.25, 0.95, 0.04), panel(DARK, -0.34, 0.5, 0.06, 0.32), panel(DARK, -0.34, 0, 0.06, 0.32)] })],
  lamp: (color = "#ffd98a") => [block("cylinder", DARK, [0.4, 0.06, 0.4], [0, 0, 0]), box(DARK, [0.07, 1.3, 0.07], [0, 0.06, 0]), block("cone", color, [0.65, 0.5, 0.65], [0, 1.3, 0], { glow: 0.45 })],
  plant: () => [block("cylinder", "#c0563f", [0.5, 0.42, 0.5], [0, 0, 0]), box("#4f9d4a", [0.2, 0.9, 0.12], [-0.16, 0.4, 0], { tilt: 0.35 }), box("#5fae52", [0.2, 1, 0.12], [0.02, 0.42, 0.02]), box("#4f9d4a", [0.2, 0.85, 0.12], [0.2, 0.4, 0], { tilt: -0.4 })],
  window: () => [box(TRIM, [1.35, 1.6, 0.12], [0, 0, 0], { panels: [panel(GLASS, 0, 0, 1.1, 1.35, 0.4), panel(TRIM, 0, 0, 0.08, 1.35), panel(TRIM, 0, 0, 1.1, 0.08)] })],
  picture: (color = C.red, text) => [box("#7a4a2a", [1.2, 0.95, 0.08], [0, 0, 0]), box(color, [1.02, 0.78, 0.04], [0, 0.085, 0.06], text ? { text } : { panels: [panel(C["light-blue"], 0, 0.15, 1.02, 0.48), panel(C.yellow, 0.28, 0.2, 0.18, 0.18)] })],
  clock: () => [block("cylinder", DARK, [0.8, 0.8, 0.08], [0, 0, 0], { facing: "front" }), block("cylinder", "#fbf6e8", [0.68, 0.68, 0.05], [0, 0.06, 0.065], { facing: "front" }), box(DARK, [0.05, 0.27, 0.03], [0, 0.4, 0.105]), box(DARK, [0.2, 0.05, 0.03], [0.1, 0.38, 0.105])],
  board: (color = "#2f5a48", text) => [box("#7a4a2a", [3, 1.5, 0.08], [0, 0, 0]), box(color, [2.8, 1.3, 0.05], [0, 0.1, 0.065], { text })],
  crate: () => [box("#c08a4e", [0.95, 0.95, 0.95], [0, 0, 0], { matter: "wood", panels: [panel("#8f6233", 0, 0.38, 0.95, 0.16), panel("#8f6233", 0, -0.38, 0.95, 0.16), panel("#8f6233", -0.38, 0, 0.16, 0.95), panel("#8f6233", 0.38, 0, 0.16, 0.95)] })],
  barrel: () => [block("cylinder", "#a8743f", [0.8, 1.05, 0.8], [0, 0, 0], { matter: "wood" }), ...[0.18, 0.75].map((y) => block("cylinder", DARK, [0.85, 0.1, 0.85], [0, y, 0]))],
  chest: (color = "#a06a3e") => madeOf("wood", [box("#8a5a36", [1.2, 0.5, 0.75], [0, 0, 0], { panels: [panel(C.gold, 0, 0.14, 0.2, 0.22)] }), box(color, [1.26, 0.26, 0.8], [0, 0.5, 0], { panels: [-0.48, 0.48].map((x) => panel(C.gold, x, 0, 0.1, 0.26)) })]),
  car: (color = C.red) => [box(color, [2.9, 0.62, 1.35], [0, 0.28, 0], { panels: [panel("#fff1b8", 1.32, 0.06, 0.16, 0.18, 0.5), panel(C["dark-red"], -1.34, 0.06, 0.12, 0.18)] }), box(color, [1.6, 0.55, 1.2], [-0.12, 0.9, 0], { panels: [panel(GLASS, -0.38, 0, 0.62, 0.38), panel(GLASS, 0.38, 0, 0.62, 0.38)] }), ...[-0.9, 0.9].flatMap((x) => [...wheel(x, 0.66, 0.62), ...wheel(x, -0.66, 0.62)])],
  bus: (color = C.red, text) => [box(color, [4.4, 1.9, 1.5], [0, 0.32, 0], { panels: [-1.55, -0.78, 0, 0.78, 1.55].map((x) => panel(GLASS, x, 0.42, 0.62, 0.6)) }), ...(text ? [box(TRIM, [2.4, 0.42, 0.06], [0, 0.72, 0.79], { text })] : []), ...[-1.35, 1.35].flatMap((x) => [...wheel(x, 0.72, 0.72), ...wheel(x, -0.72, 0.72)])],
  bicycle: (color = C.red) => [...[-0.6, 0.6].flatMap((x) => [block("cylinder", DARK, [0.75, 0.75, 0.07], [x, 0, 0], { facing: "front" }), block("cylinder", C["light-grey"], [0.56, 0.56, 0.09], [x, 0.095, 0], { facing: "front" })]), box(color, [0.9, 0.09, 0.09], [0, 0.72, 0]), box(color, [0.09, 0.6, 0.09], [-0.32, 0.4, 0.05], { tilt: -0.3 }), box(color, [0.09, 0.85, 0.09], [0.5, 0.36, 0.05], { tilt: 0.2 }), box(DARK, [0.34, 0.09, 0.2], [-0.42, 1, 0]), box(DARK, [0.1, 0.1, 0.6], [0.4, 1.18, 0])],
  boat: (color = C.red) => boat(color),
  ship: (color = C.red) => [
    ...madeOf("wood", [box("#7a4a2a", [4.4, 0.9, 1.6], [0, 0, 0], { panels: [-1.4, -0.45, 0.5, 1.45].map((x) => panel(DARK, x, 0.08, 0.28, 0.28)) }), box("#a8743f", [4.9, 0.3, 1.75], [0, 0.9, 0]), box("#7a4a2a", [1.1, 0.7, 1.6], [-1.85, 1.2, 0]), ...[-0.6, 1.1].map((x) => box("#523425", [0.16, 3.6, 0.16], [x, 1.2, 0]))]),
    ...[-0.6, 1.1].flatMap((x) => [box(color, [1.45, 1.2, 0.08], [x, 1.75, 0.16]), box(color, [1.15, 0.85, 0.08], [x, 3.1, 0.16])]), box(DARK, [0.7, 0.42, 0.05], [1.5, 4.4, 0]),
  ],
  plane: (color = C.red) => [block("cylinder", C.white, [4, 0.9, 0.9], [0, 0.5, 0], { facing: "side" }), block("ball", color, [0.9, 0.9, 0.9], [2, 0.5, 0]), box(color, [0.9, 0.12, 4.2], [0.1, 0.8, 0]), box(color, [0.7, 0.95, 0.12], [-1.75, 1.2, 0]), ...[-0.9, -0.3, 0.3, 0.9].map((x) => box(GLASS, [0.26, 0.26, 0.06], [x, 0.96, 0.44]))],
  rocket: (color = C.red) => [...[-0.62, 0.62].map((x) => box(color, [0.42, 0.9, 0.2], [x, 0.2, 0])), block("cylinder", DARK, [0.7, 0.25, 0.7], [0, 0, 0]), block("cylinder", C.white, [1.05, 2.4, 1.05], [0, 0.25, 0]), block("cone", color, [1.05, 0.95, 1.05], [0, 2.65, 0]), block("cylinder", GLASS, [0.5, 0.5, 0.1], [0, 1.75, 0.53], { facing: "front", glow: 0.2 })],
  cloud: () => cloud(0.8), sun: () => [block("ball", "#ffd23d", [2, 2, 2], [0, 0, 0], { glow: 0.7 })], moon: () => [block("ball", "#fff1c4", [1.8, 1.8, 1.8], [0, 0, 0], { glow: 0.6 })],
  planet: (color = C.red) => [block("ball", color, [1.7, 1.7, 1.7], [0, 0, 0], { glow: 0.15 }), block("cylinder", shade(color, 1.25), [2.7, 0.08, 2.7], [0, 0.8, 0], { tilt: 0.3 })],
  campfire: () => [box("#7a4a2a", [1, 0.18, 0.2], [0, 0, 0.1], { tilt: 0.12, matter: "wood" }), box("#8a5a36", [1, 0.18, 0.2], [0, 0.02, -0.12], { tilt: -0.12, matter: "wood" }), block("cone", "#f0762c", [0.62, 0.85, 0.62], [0, 0.2, 0], { glow: 0.6 }), block("cone", "#ffd23d", [0.36, 0.5, 0.3], [0, 0.2, 0.2], { glow: 0.8 })],
  book: (color = C.red, text) => [box(color, [0.9, 1.15, 0.05], [0, 0, 0.13], { text }), box("#f6f0dd", [0.84, 1.07, 0.2], [0.02, 0.04, 0]), box(color, [0.9, 1.15, 0.05], [0, 0, -0.13]), box(shade(color, 0.8), [0.06, 1.15, 0.31], [-0.47, 0, 0])],
  phone: (color = "#cfe9f7", text) => [box(DARK, [0.72, 1.35, 0.12], [0, 0, 0]), box(color, [0.62, 1.1, 0.04], [0, 0.13, 0.07], { text, glow: 0.3 })],
  laptop: (_, text) => [box("#aeb4bf", [1.1, 0.07, 0.75], [0, 0, 0.2]), box(DARK, [1.1, 0.75, 0.07], [0, 0.07, -0.2]), box("#cfe9f7", [0.98, 0.6, 0.03], [0, 0.15, -0.15], { text, glow: 0.3 })],
  cup: (color = C.red) => [block("cylinder", color, [0.62, 0.7, 0.62], [0, 0, 0]), block("cylinder", "#5a3a26", [0.52, 0.03, 0.52], [0, 0.7, 0]), box(color, [0.24, 0.09, 0.12], [0.4, 0.48, 0]), box(color, [0.24, 0.09, 0.12], [0.4, 0.14, 0]), box(color, [0.09, 0.4, 0.12], [0.5, 0.16, 0])],
  plate: (color = C.red) => [block("cylinder", C.white, [1, 0.08, 1], [0, 0, 0]), block("ball", color, [0.42, 0.3, 0.42], [-0.16, 0.06, 0]), box("#6fb048", [0.3, 0.14, 0.26], [0.22, 0.08, 0.1])],
  cake: (color = C.pink) => cake(color),
  pizza: () => [block("cylinder", "#d9a55e", [1.5, 0.1, 1.5], [0, 0, 0]), block("cylinder", "#ffd56b", [1.3, 0.05, 1.3], [0, 0.1, 0]), ...[[-0.35, 0.2], [0.3, 0.3], [0.1, -0.25], [-0.2, -0.3], [0.45, -0.15]].map(([x, z]) => block("cylinder", C.red, [0.26, 0.04, 0.26], [x!, 0.15, z!]))],
  coin: () => [block("cylinder", C.gold, [1, 1, 0.16], [0, 0, 0], { facing: "front" }), block("cylinder", "#f2c64a", [0.78, 0.78, 0.05], [0, 0.11, 0.1], { facing: "front" }), box("#a87a1c", [0.12, 0.46, 0.04], [0, 0.27, 0.14])],
  "money-bag": () => [block("ball", "#c9a86a", [1, 0.95, 0.9], [0, 0, 0]), box("#8f6a35", [0.36, 0.09, 0.36], [0, 0.88, 0]), block("cone", "#c9a86a", [0.5, 0.35, 0.5], [0, 0.92, 0]), block("cylinder", C.gold, [0.4, 0.4, 0.08], [0, 0.28, 0.44], { facing: "front" })],
  gift: (color = C.red) => [box(color, [0.9, 0.7, 0.9], [0, 0, 0], { panels: [panel(C.yellow, 0, 0, 0.16, 0.7)] }), box(shade(color, 0.85), [0.98, 0.18, 0.98], [0, 0.7, 0], { panels: [panel(C.yellow, 0, 0, 0.16, 0.18)] }), ...[-1, 1].map((side) => box(C.yellow, [0.34, 0.16, 0.14], [side * 0.18, 0.92, 0], { tilt: side * 0.5 }))],
  ball: (color = C.red) => [block("ball", color, [0.8, 0.8, 0.8], [0, 0, 0])],
  trophy: () => [box(DARK, [0.6, 0.2, 0.6], [0, 0, 0]), box(C.gold, [0.16, 0.35, 0.16], [0, 0.2, 0]), block("cylinder", C.gold, [0.62, 0.55, 0.62], [0, 0.55, 0]), ...[-1, 1].map((side) => box(C.gold, [0.12, 0.34, 0.12], [side * 0.4, 0.65, 0])), block("cylinder", "#f2c64a", [0.74, 0.08, 0.74], [0, 1.1, 0])],
  "light-bulb": () => [block("cylinder", C.grey, [0.36, 0.3, 0.36], [0, 0, 0]), block("cylinder", "#ffe48a", [0.46, 0.18, 0.46], [0, 0.3, 0], { glow: 0.7 }), block("ball", "#ffe48a", [0.85, 0.85, 0.85], [0, 0.42, 0], { glow: 0.7 })],
  heart: (color = C.red) => [box(color, [0.62, 0.62, 0.3], [0, 0.13, 0], { tilt: Math.PI / 4 }), ...[-1, 1].map((side) => block("cylinder", color, [0.62, 0.62, 0.3], [side * 0.22, 0.35, 0], { facing: "front" }))],
  bottle: (color = C.red, text) => [block("cylinder", color, [0.5, 0.85, 0.5], [0, 0, 0], { text }), block("cylinder", color, [0.22, 0.32, 0.22], [0, 0.85, 0]), block("cylinder", TRIM, [0.26, 0.1, 0.26], [0, 1.17, 0])],
  microphone: () => [block("cylinder", DARK, [0.5, 0.08, 0.5], [0, 0, 0]), box(DARK, [0.07, 1.2, 0.07], [0, 0.08, 0]), block("cylinder", DARK, [0.16, 0.24, 0.16], [0, 1.24, 0]), block("ball", C.grey, [0.3, 0.3, 0.3], [0, 1.42, 0])],
  glass: (color = "#8fd0ee") => [block("cylinder", "#dff2fa", [0.62, 0.1, 0.62], [0, 0, 0]), block("cylinder", color, [0.64, 0.72, 0.64], [0, 0.1, 0], { glow: 0.12 }), block("cylinder", "#e9f7fd", [0.7, 0.3, 0.7], [0, 0.82, 0], { glow: 0.2 }), box("#ffffff", [0.07, 0.62, 0.03], [-0.16, 0.24, 0.3], { glow: 0.4 })],
  vase: (color = C.blue) => [block("cylinder", shade(color, 0.8), [0.42, 0.08, 0.42], [0, 0, 0]), block("ball", color, [0.86, 0.95, 0.86], [0, 0.04, 0]), block("cylinder", color, [0.34, 0.42, 0.34], [0, 0.86, 0]), block("cylinder", C.gold, [0.52, 0.09, 0.52], [0, 1.26, 0]), block("cylinder", C.gold, [0.89, 0.07, 0.89], [0, 0.5, 0])],
  bowl: (color = C.cream) => [block("cylinder", shade(color, 0.8), [0.45, 0.08, 0.45], [0, 0, 0]), block("cylinder", color, [0.8, 0.2, 0.8], [0, 0.08, 0]), block("cylinder", color, [1, 0.2, 1], [0, 0.26, 0]), block("cylinder", "#d98a4a", [0.86, 0.04, 0.86], [0, 0.45, 0])],
  pan: () => [block("cylinder", DARK, [1, 0.16, 1], [0, 0, 0]), block("cylinder", "#4a5160", [0.86, 0.03, 0.86], [0, 0.15, 0]), box("#7a4a2a", [0.8, 0.09, 0.14], [0.85, 0.06, 0])],
  egg: (color = "#f6ead2") => [block("ball", color, [0.72, 0.95, 0.72], [0, 0, 0])],
  spoon: () => [box("#c3cad4", [0.09, 0.8, 0.06], [0, 0, 0]), block("ball", "#c3cad4", [0.3, 0.42, 0.1], [0, 0.74, 0])],
  broom: (color = C.yellow) => [box(shade(color, 0.85), [0.5, 0.34, 0.16], [0, 0, 0]), box(C.red, [0.5, 0.07, 0.18], [0, 0.34, 0]), box(WOOD, [0.07, 1.2, 0.07], [0, 0.41, 0], { matter: "wood" })],
  hammer: (color = "#7d8794") => [box(WOOD, [0.13, 0.9, 0.13], [0, 0, 0], { matter: "wood" }), box(color, [0.62, 0.26, 0.26], [0, 0.88, 0])],
  key: () => [block("cylinder", C.gold, [0.42, 0.42, 0.1], [0, 0.6, 0], { facing: "front" }), box(C.gold, [0.1, 0.64, 0.1], [0, 0, 0]), box(C.gold, [0.2, 0.09, 0.1], [0.14, 0.03, 0]), box(C.gold, [0.16, 0.09, 0.1], [0.12, 0.2, 0])],
  letter: (color = C.cream, text) => [box(color, [1.1, 0.72, 0.05], [0, 0, 0], { text, panels: text ? [] : [panel(C.red, 0, 0.02, 0.18, 0.18)] })],
  umbrella: (color = C.red) => [box(DARK, [0.06, 1.1, 0.06], [0, 0, 0]), block("cone", color, [1.5, 0.5, 1.5], [0, 0.95, 0]), box(DARK, [0.2, 0.06, 0.06], [0.08, 0, 0])],
  tv: (color = "#8fd0ee", text) => [box(DARK, [0.5, 0.1, 0.35], [0, 0, 0]), box(DARK, [1.7, 1.05, 0.12], [0, 0.1, 0]), box(color, [1.54, 0.88, 0.04], [0, 0.185, 0.07], { text, glow: 0.35 })],
  door: (color = "#a8623c") => [box(TRIM, [1.2, 2.2, 0.14], [0, 0, 0]), box(color, [1, 2.08, 0.08], [0, 0, 0.08], { panels: [panel(shade(color, 0.8), 0, 0.48, 0.66, 0.72), panel(shade(color, 0.8), 0, -0.5, 0.66, 0.72)] }), block("ball", C.gold, [0.12, 0.12, 0.12], [0.38, 0.98, 0.16])],
  bathtub: (color = "#eef2f4") => [...[-0.75, 0.75].map((x) => box(C.gold, [0.16, 0.14, 0.6], [x, 0, 0])), box(color, [2, 0.62, 0.16], [0, 0.14, 0.42]), box(color, [2, 0.62, 0.16], [0, 0.14, -0.42]), ...[-0.92, 0.92].map((x) => box(color, [0.16, 0.62, 0.7], [x, 0.14, 0])), box("#8fd0ee", [1.7, 0.48, 0.7], [0, 0.14, 0]), box(C.gold, [0.1, 0.4, 0.1], [0.92, 0.76, 0]), box(C.gold, [0.3, 0.09, 0.1], [0.8, 1.1, 0])],
  stove: (color = "#dfe5e8") => [box(color, [1.1, 0.95, 0.85], [0, 0, 0], { panels: [panel(DARK, 0, -0.12, 0.8, 0.48), ...[-0.36, -0.12, 0.12, 0.36].map((x) => panel(C.red, x, 0.34, 0.11, 0.11))] }), ...[-0.27, 0.27].map((x) => block("cylinder", DARK, [0.4, 0.05, 0.4], [x, 0.95, 0]))],
  ladder: (color = WOOD) => madeOf("wood", [...[-0.3, 0.3].map((x) => box(color, [0.09, 2.3, 0.09], [x, 0, 0])), ...[0.3, 0.72, 1.14, 1.56, 1.98].map((y) => box(shade(color, 0.85), [0.6, 0.08, 0.07], [0, y, 0]))]),
};

/** How long the longest side of a small thing is, in metres: a little larger than life, so that it reads on a phone. Everything else is drawn true to size. */
const LONGEST_SIDE: Partial<Record<ReadyMade, number>> = {
  cup: 0.24, glass: 0.26, plate: 0.36, bowl: 0.34, pan: 0.62, egg: 0.14, spoon: 0.26, cake: 0.42, pizza: 0.5, coin: 0.18, key: 0.24, letter: 0.36, book: 0.38, phone: 0.28, laptop: 0.52,
  "money-bag": 0.46, gift: 0.46, ball: 0.27, trophy: 0.5, "light-bulb": 0.26, heart: 0.36, bottle: 0.38, vase: 0.5, hammer: 0.46, clock: 0.7, board: 1.7,
};
export const readyMade = (name: ReadyMade, color: string | undefined, text: string) => {
  const blocks = RECIPES[name](color, text);
  const longest = LONGEST_SIDE[name];
  if (!longest) return blocks;
  const { left, right, bottom, top } = boundsOf(blocks);
  return scaled(blocks, longest / Math.max(right - left, top - bottom));
};
const SMALL_ENOUGH: ReadonlySet<ReadyMade> = new Set([...(Object.keys(LONGEST_SIDE) as ReadyMade[]).filter((name) => name !== "clock" && name !== "board"), "tv", "crate", "broom", "umbrella", "flowers"]);
/** Whether somebody could put it on a table. */
export const isPortable = (name: ReadyMade) => SMALL_ENOUGH.has(name);
/** What is laid down rather than stood on its end. */
export const LAID_DOWN: ReadonlySet<ReadyMade> = new Set(["broom", "umbrella", "hammer", "spoon", "key"]);
/** What shatters when it falls. */
export const FRAGILE: ReadonlySet<ReadyMade> = new Set(["glass", "vase", "cup", "plate", "bowl", "egg", "bottle", "light-bulb", "lamp", "phone", "tv", "window", "clock"]);
interface Surface { /** How high above the floor people and things rest on it. */ readonly height: number; /** Towards the viewer from its middle. */ readonly forward: number }
/** Furniture whose resting place is not its top. */
export const SURFACES: Partial<Record<ReadyMade, Surface>> = {
  sofa: { height: 0.45, forward: 0.12 }, chair: { height: 0.52, forward: 0.05 }, bench: { height: 0.45, forward: 0.06 }, bed: { height: 0.58, forward: 0.2 },
  bathtub: { height: 0.3, forward: 0 }, boat: { height: 0.66, forward: 0.2 }, ship: { height: 1.2, forward: 0.4 },
};
