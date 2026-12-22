/**
 * What a character has on top of a plain body. Head blocks are measured in heads: the head fills x and z from -0.5 to 0.5
 * and y from 0 (chin) to 1. Body blocks are measured in torsos the same way, so every style's proportions can wear them.
 */
import { COLORS as C, shade } from "../colors.ts";
import type { Character, FaceWear, Hair, Hat, Outfit, Species } from "../story-spec.ts";
import { block, boundsOf, box, moved, panel, type Block } from "./block.ts";

/** Where a hat rests on a head of hair. */
const SKULL_TOP = 1.136;
const pair = (build: (side: -1 | 1) => Block[]) => ([-1, 1] as const).flatMap(build);

const hairCap = (color: string): Block[] => [box(color, [1.064, 0.176, 1.064], [0, 0.952, 0]), box(color, [1.064, 0.72, 0.16], [0, 0.32, -0.48])];
const HAIRSTYLES: Record<Hair, (color: string) => Block[]> = {
  none: () => [],
  short: hairCap,
  ponytail: (color) => [...hairCap(color), box(color, [0.36, 0.72, 0.36], [0, 0.12, -0.74])],
  messy: (color) => [
    ...hairCap(color),
    ...[[-0.36, 0.2, 0.4, 0.24], [0.08, 0.36, 0.28, -0.16], [0.4, 0.16, 0.24, 0.36], [-0.16, 0.28, 0.24, -0.4], [0.28, 0.44, 0.2, 0.08]].map(([x, h, w, z], i) =>
      box(color, [w!, h!, w!], [x!, 1.128, z!], { tilt: (i % 2 ? 1 : -1) * 0.3 })),
    box(color, [0.28, 0.24, 0.1], [-0.24, 0.776, 0.56]),
  ],
  long: (color) => [...hairCap(color), box(color, [1.064, 0.7, 0.16], [0, -0.38, -0.6]), ...pair((side) => [box(color, [0.1, 1.05, 0.66], [side * 0.56, -0.1, -0.16])])],
  bob: (color) => [...hairCap(color), ...pair((side) => [box(color, [0.1, 0.76, 0.72], [side * 0.56, 0.19, -0.12])])],
  bun: (color) => [...hairCap(color), box(color, [0.46, 0.36, 0.46], [0, 1.128, -0.12])],
  curly: (color) => [...hairCap(color), ...[[-0.36, 0.22], [0, 0.3], [0.36, 0.22], [-0.3, -0.28], [0.3, -0.28]].map(([x, z]) => block("ball", color, [0.5, 0.42, 0.5], [x!, 1, z!])), ...pair((side) => [block("ball", color, [0.36, 0.44, 0.5], [side * 0.6, 0.6, -0.16])])],
  mohawk: (color) => [0.32, 0.06, -0.2, -0.44].map((z, i) => box(color, [0.2, 0.42 - Math.abs(i - 1) * 0.06, 0.26], [0, 1, z])),
};

const HATS: Record<Hat, (color: string) => Block[]> = {
  none: () => [],
  cap: (color) => [box(color, [1.09, 0.3, 1.09], [0, SKULL_TOP, 0]), box(shade(color), [0.8, 0.09, 0.5], [0, SKULL_TOP, 0.78])],
  beanie: (color) => [box(shade(color, 0.82), [1.14, 0.22, 1.14], [0, SKULL_TOP - 0.03, 0]), box(color, [1.04, 0.26, 1.04], [0, SKULL_TOP + 0.19, 0]), block("ball", C.white, [0.28, 0.28, 0.28], [0, SKULL_TOP + 0.43, 0])],
  chef: () => [box(C.white, [0.96, 0.3, 0.96], [0, SKULL_TOP, 0]), box(C.white, [1.24, 0.4, 1.24], [0, SKULL_TOP + 0.3, 0])],
  "top-hat": (color) => [box(color, [1.44, 0.1, 1.44], [0, SKULL_TOP, 0]), box(C.gold, [0.92, 0.12, 0.92], [0, SKULL_TOP + 0.1, 0]), box(color, [0.9, 0.55, 0.9], [0, SKULL_TOP + 0.22, 0])],
  crown: () => [box(C.gold, [1.06, 0.24, 1.06], [0, SKULL_TOP, 0], { panels: [panel(C.red, 0, 0, 0.16, 0.13)] }), ...pair((x) => pair((z) => [block("cone", C.gold, [0.26, 0.26, 0.26], [x * 0.38, SKULL_TOP + 0.24, z * 0.38])])), block("cone", C.gold, [0.28, 0.32, 0.28], [0, SKULL_TOP + 0.24, 0.36])],
  pirate: (color) => [box(color, [1.6, 0.16, 1.2], [0, SKULL_TOP, 0]), box(color, [1.25, 0.34, 0.2], [0, SKULL_TOP + 0.16, 0.44], { panels: [panel(C.white, 0, 0.03, 0.2, 0.2), panel(C.white, 0, -0.1, 0.12, 0.08)] }), box(shade(color, 1.3), [0.86, 0.34, 0.62], [0, SKULL_TOP + 0.16, 0]), box(C.gold, [1.27, 0.06, 0.22], [0, SKULL_TOP + 0.5, 0.44])],
  wizard: (color) => [block("cylinder", color, [1.6, 0.1, 1.6], [0, SKULL_TOP, 0]), block("cone", color, [1, 1.15, 1], [0, SKULL_TOP + 0.1, 0]), block("cylinder", C.gold, [1.02, 0.12, 1.02], [0, SKULL_TOP + 0.1, 0])],
  cowboy: (color) => [box(color, [1.8, 0.1, 1.4], [0, SKULL_TOP, 0]), box(shade(color, 0.6), [0.98, 0.12, 0.9], [0, SKULL_TOP + 0.1, 0]), box(color, [0.94, 0.36, 0.86], [0, SKULL_TOP + 0.22, 0])],
  "hard-hat": (color) => [box(color, [1.24, 0.1, 1.34], [0, SKULL_TOP, 0.06]), box(color, [1.06, 0.3, 1.06], [0, SKULL_TOP + 0.1, 0]), box(shade(color, 0.9), [0.22, 0.08, 1.08], [0, SKULL_TOP + 0.4, 0])],
  party: (color) => [block("cone", color, [0.72, 0.8, 0.72], [0, SKULL_TOP - 0.02, 0]), block("ball", C.yellow, [0.24, 0.24, 0.24], [0, SKULL_TOP + 0.7, 0])],
  halo: () => [block("cylinder", "#ffe48a", [0.95, 0.08, 0.95], [0, SKULL_TOP + 0.34, 0], { glow: 0.7 })],
  headphones: (color) => [box(color, [1.24, 0.12, 0.2], [0, SKULL_TOP, 0]), ...pair((side) => [box(color, [0.1, 0.62, 0.16], [side * 0.57, 0.52, 0]), box(shade(color, 0.7), [0.16, 0.42, 0.42], [side * 0.62, 0.3, 0])])],
  nightcap: (color) => [box(C.white, [1.12, 0.18, 1.12], [0, SKULL_TOP - 0.03, 0]), block("cone", color, [1, 0.72, 1], [0, SKULL_TOP + 0.15, 0]), block("ball", C.white, [0.28, 0.28, 0.28], [0, SKULL_TOP + 0.75, 0])],
  "space-helmet": (color) => [box(C.white, [1.3, 0.2, 1.3], [0, 1.02, 0]), box(C.white, [1.3, 1.2, 0.2], [0, 0, -0.62]), ...pair((side) => [box(C.white, [0.14, 1.02, 0.95], [side * 0.58, 0, -0.06]), box(color, [0.12, 0.34, 0.34], [side * 0.71, 0.3, 0])])],
};

const FACE_WEARS: Record<FaceWear, (character: Character) => Block[]> = {
  none: () => [],
  glasses: () => [...pair((side) => [
    box(C.black, [0.42, 0.05, 0.05], [side * 0.24, 0.72, 0.54]), box(C.black, [0.42, 0.05, 0.05], [side * 0.24, 0.38, 0.54]),
    box(C.black, [0.05, 0.34, 0.05], [side * 0.05, 0.4, 0.54]), box(C.black, [0.05, 0.34, 0.05], [side * 0.43, 0.4, 0.54]),
  ])],
  sunglasses: () => [...pair((side) => [box("#17151d", [0.42, 0.28, 0.07], [side * 0.23, 0.44, 0.545], { panels: [panel("#5d6b86", -0.08, 0.05, 0.12, 0.06)] })]), box("#17151d", [0.1, 0.07, 0.06], [0, 0.6, 0.54])],
  eyepatch: () => [box("#17151d", [0.34, 0.34, 0.05], [0.18, 0.4, 0.54]), box("#17151d", [1.02, 0.07, 0.04], [0, 0.73, 0.53])],
  beard: ({ hairColor }) => [box(C[hairColor], [1.04, 0.24, 0.16], [0, -0.1, 0.5]), box(C[hairColor], [0.7, 0.24, 0.14], [0, -0.32, 0.5]), ...pair((side) => [box(C[hairColor], [0.16, 0.42, 0.1], [side * 0.44, 0.13, 0.54])])],
  moustache: ({ hairColor }) => pair((side) => [box(C[hairColor], [0.27, 0.1, 0.08], [side * 0.14, 0.36, 0.55], { tilt: side * -0.18 })]),
  mask: ({ accent }) => [box(C[accent], [1.06, 0.42, 0.06], [0, 0, 0.53]), ...pair((side) => [box(C[accent], [0.05, 0.1, 1], [side * 0.53, 0.26, 0])])],
};

interface Anatomy { readonly head: (skin: string) => Block[]; readonly body: (skin: string) => Block[] }
const nose = (color: string, w = 0.16, h = 0.1): Block => box(color, [w, h, 0.09], [0, 0.4, 0.545]);
const pointedEars = (skin: string, inner: string, size = 0.38) => pair((side) => [
  block("cone", skin, [size, size * 1.15, 0.24], [side * 0.32, 1, 0.05]), block("cone", inner, [size * 0.5, size * 0.6, 0.06], [side * 0.32, 1.02, 0.17]),
]);
const roundEars = (skin: string, size: number, inner = shade(skin, 0.78), y = 0.86) => pair((side) => [
  block("cylinder", skin, [size, size, 0.16], [side * 0.46, y, 0], { facing: "front" }), block("cylinder", inner, [size * 0.55, size * 0.55, 0.04], [side * 0.46, y + size * 0.22, 0.1], { facing: "front" }),
]);
const curledTail = (color: string, tip = color) => [box(color, [0.18, 0.18, 0.6], [0, 0.06, -0.8]), box(color, [0.18, 0.62, 0.2], [0, 0.24, -1.05]), box(tip, [0.18, 0.2, 0.2], [0, 0.86, -1.05])];
const ANATOMY: Record<Species, Anatomy> = {
  person: { head: () => [], body: () => [] },
  thing: { head: () => [], body: () => [] },
  cat: {
    head: (skin) => [...pointedEars(skin, C.pink), nose(C.pink, 0.12, 0.08), ...pair((side) => [0.24, 0.36].map((y) => box(C.white, [0.34, 0.03, 0.03], [side * 0.53, y, 0.53], { tilt: side * (y - 0.3) * 2 })))],
    body: (skin) => curledTail(skin, shade(skin, 0.7)),
  },
  dog: { head: (skin) => [...pair((side) => [box(shade(skin, 0.68), [0.16, 0.62, 0.36], [side * 0.59, 0.4, 0])]), nose(C.black, 0.2, 0.13)], body: (skin) => [box(skin, [0.18, 0.5, 0.2], [0, 0.2, -0.65])] },
  fox: { head: (skin) => [...pointedEars(skin, C.black, 0.44), ...pair((side) => [box(C.white, [0.28, 0.3, 0.05], [side * 0.36, 0, 0.525])]), nose(C.black, 0.14, 0.1)], body: (skin) => [box(skin, [0.34, 0.34, 0.6], [0, 0, -0.85]), box(C.white, [0.3, 0.3, 0.3], [0, 0.04, -1.3])] },
  rabbit: { head: (skin) => [...pair((side) => [box(skin, [0.24, 0.86, 0.16], [side * 0.24, 1, 0]), box(C.pink, [0.12, 0.6, 0.04], [side * 0.24, 1.08, 0.1])]), nose(C.pink, 0.12, 0.08), box(C.white, [0.16, 0.12, 0.06], [0, 0.1, 0.53])], body: () => [block("ball", C.white, [0.34, 0.34, 0.6], [0, 0, -0.8])] },
  bear: { head: (skin) => [...roundEars(skin, 0.38), nose(C.black, 0.22, 0.14)], body: (skin) => [block("ball", skin, [0.26, 0.26, 0.5], [0, 0.04, -0.7])] },
  mouse: { head: (skin) => [...roundEars(skin, 0.62, C.pink, 0.74), nose(C.pink, 0.12, 0.08)], body: () => [box(C.pink, [0.09, 0.09, 0.9], [0, 0.06, -0.95])] },
  pig: { head: (skin) => [...pointedEars(skin, shade(skin, 0.8), 0.32), box(shade(skin, 0.86), [0.38, 0.24, 0.16], [0, 0.34, 0.58], { panels: [panel("#8a4150", -0.09, 0, 0.07, 0.11), panel("#8a4150", 0.09, 0, 0.07, 0.11)] })], body: (skin) => [box(skin, [0.14, 0.14, 0.4], [0, 0.2, -0.65])] },
  cow: { head: (skin) => [...pair((side) => [block("cone", C.cream, [0.18, 0.34, 0.18], [side * 0.34, 1, 0]), box(skin, [0.34, 0.2, 0.14], [side * 0.66, 0.66, 0])]), box(C.black, [0.34, 0.2, 0.05], [0.32, 0.8, 0.51]), box(C.pink, [0.5, 0.17, 0.12], [0, 0.36, 0.55])], body: (skin) => [box(skin, [0.12, 0.7, 0.16], [0, -0.3, -0.6])] },
  monkey: { head: (skin) => [...roundEars(skin, 0.44, C["skin-light"], 0.4), box(skin, [1.04, 0.2, 1.04], [0, 0.95, 0])], body: (skin) => curledTail(skin) },
  bird: { head: (skin) => [block("cone", C.orange, [0.3, 0.2, 0.36], [0, 0.32, 0.66], { facing: "front" }), ...[-0.12, 0.04, 0.2].map((x, i) => box(shade(skin, 0.86), [0.12, 0.3 - i * 0.05, 0.14], [x, 1, 0], { tilt: -x }))], body: (skin) => [box(shade(skin, 0.8), [0.5, 0.18, 0.7], [0, 0, -0.8])] },
  frog: { head: (skin) => pair((side) => [block("ball", skin, [0.42, 0.42, 0.42], [side * 0.28, 0.86, 0.2]), block("ball", C.white, [0.26, 0.26, 0.2], [side * 0.28, 0.98, 0.34])]), body: () => [] },
  shark: { head: (skin) => [block("roof", skin, [0.2, 0.5, 0.6], [0, 1, -0.1], { facing: "side" }), ...[-0.3, -0.1, 0.1, 0.3].map((x) => block("cone", C.white, [0.14, 0.13, 0.05], [x, 0.02, 0.53]))], body: (skin) => [block("roof", skin, [0.2, 0.7, 0.8], [0, 0.2, -0.85], { facing: "side" })] },
  dinosaur: { head: (skin) => [0.3, 0, -0.3].map((z) => block("cone", shade(skin, 0.62), [0.26, 0.3, 0.28], [0, 1, z])), body: (skin) => [box(skin, [0.46, 0.4, 0.8], [0, 0, -0.9]), box(skin, [0.28, 0.24, 0.6], [0, 0, -1.55]), ...[0.3, 0.7].map((y) => block("cone", shade(skin, 0.62), [0.2, 0.3, 0.3], [0, y, -0.6]))] },
  robot: { head: (skin) => [box(shade(skin, 0.6), [0.08, 0.3, 0.08], [0, 1, 0]), block("ball", C.red, [0.22, 0.22, 0.22], [0, 1.28, 0], { glow: 0.5 }), ...pair((side) => [block("cylinder", shade(skin, 0.6), [0.16, 0.34, 0.34], [side * 0.58, 0.36, 0], { facing: "side" })])], body: (skin) => [box(shade(skin, 0.7), [0.62, 0.42, 0.08], [0, 0.42, 0.53], { panels: [panel("#7ef0a0", -0.18, 0.06, 0.12, 0.12, 0.6), panel(C.red, 0, 0.06, 0.12, 0.12, 0.5), panel(C.yellow, 0.18, 0.06, 0.12, 0.12, 0.5)] })] },
  alien: { head: (skin) => pair((side) => [box(skin, [0.06, 0.4, 0.06], [side * 0.26, 1, 0], { tilt: side * -0.25 }), block("ball", C.lime, [0.2, 0.2, 0.2], [side * 0.32, 1.36, 0], { glow: 0.5 })]), body: () => [] },
  monster: { head: () => [...pair((side) => [block("cone", C.cream, [0.24, 0.42, 0.24], [side * 0.4, 1, 0.08], { tilt: side * -0.2 })]), ...pair((side) => [block("cone", C.white, [0.1, 0.13, 0.06], [side * 0.16, 0.16, 0.53])])], body: (skin) => curledTail(skin, shade(skin, 0.6)) },
};

const OUTFIT_BLOCKS: Record<Outfit, (accent: string, top: string) => Block[]> = {
  plain: () => [],
  apron: (accent) => [box(accent, [0.75, 0.85, 0.06], [0, -0.03, 0.53])],
  tie: (accent) => [box(accent, [0.2, 0.12, 0.08], [0, 0.88, 0.54]), box(accent, [0.16, 0.56, 0.06], [0, 0.32, 0.53])],
  suit: (accent, top) => [box(C.white, [0.4, 0.62, 0.05], [0, 0.38, 0.525]), box(accent, [0.13, 0.5, 0.05], [0, 0.42, 0.575]), ...pair((side) => [box(shade(top, 0.78), [0.13, 0.62, 0.08], [side * 0.25, 0.38, 0.54], { tilt: side * 0.12 })])],
  coat: (accent) => [...pair((side) => [box(accent, [0.42, 1.36, 0.08], [side * 0.33, -0.38, 0.54]), box(accent, [0.06, 1.36, 1.1], [side * 0.53, -0.38, 0])]), box(accent, [1.06, 1.36, 0.08], [0, -0.38, -0.54])],
  dress: (_, top) => [box(top, [1.16, 0.3, 1.2], [0, -0.3, 0]), box(top, [1.36, 0.3, 1.4], [0, -0.6, 0])],
  stripes: (accent) => [0.1, 0.43, 0.76].map((y) => box(accent, [1.05, 0.15, 1.1], [0, y, 0])),
  overalls: (accent) => [box(accent, [0.72, 0.56, 0.06], [0, 0.04, 0.53]), box(accent, [1.04, 0.2, 1.06], [0, -0.04, 0]), ...pair((side) => [box(accent, [0.13, 0.42, 0.06], [side * 0.27, 0.58, 0.53])])],
  belt: (accent) => [box(accent, [1.04, 0.16, 1.06], [0, 0.02, 0]), box(C.gold, [0.24, 0.18, 0.06], [0, 0.01, 0.56])],
  sash: (accent) => [box(accent, [0.21, 1.3, 1.08], [0, -0.15, 0], { tilt: 0.75 })],
  cape: (accent) => [box(accent, [1.2, 1.5, 0.12], [0, -0.55, -0.62]), box(accent, [1.1, 0.13, 0.3], [0, 0.92, -0.45])],
  backpack: (accent) => [box(accent, [0.86, 0.86, 0.6], [0, 0.1, -0.82]), ...pair((side) => [box(accent, [0.15, 0.9, 0.06], [side * 0.32, 0.1, 0.53])])],
  armour: (accent) => [box(accent, [1.06, 0.62, 1.1], [0, 0.36, 0], { panels: [panel(shade(accent, 0.7), 0, 0, 0.06, 0.62)] }), box(shade(accent, 0.85), [1.04, 0.2, 1.08], [0, 0.1, 0])],
};

const hatHidesHairTop = (hat: Hat) => hat !== "none" && hat !== "halo" && hat !== "headphones";
export const headBlocks = (character: Character): Block[] => {
  const { species, skin, hair, hairColor, hat, face, accent } = character;
  const hairBlocks = HAIRSTYLES[hair](C[hairColor]);
  const anatomy = ANATOMY[species].head(C[skin]);
  const covered = hatHidesHairTop(hat);
  const shownHair = covered ? hairBlocks.filter((b) => b.y < 0.99 && b.y + b.height <= SKULL_TOP) : hairBlocks;
  const sinks = shownHair.length ? 0 : 1 - SKULL_TOP;
  return [
    ...shownHair,
    ...FACE_WEARS[face](character),
    ...(covered ? anatomy.filter((b) => Math.abs(b.x) > 0.15 || b.y < 0.9).map((b) => (b.y > 0.85 ? { ...b, x: Math.sign(b.x) * 0.62, y: b.y - 0.12 } : b)) : anatomy),
    ...moved(HATS[hat](C[accent]), 0, sinks, 0),
  ];
};
export const bodyBlocks = ({ species, skin, outfit, accent, top }: Character): Block[] => [...ANATOMY[species].body(C[skin]), ...OUTFIT_BLOCKS[outfit](C[accent], C[top])];
/** How far the tallest hair, ear or hat rises above the chin, in heads. */
export const headTopOf = (character: Character) => Math.max(1, boundsOf(headBlocks(character)).top);
