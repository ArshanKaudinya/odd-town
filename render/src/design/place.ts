/** Builds any place a story describes: sky, ground, room or horizon, and its things arranged so none of them overlap. */
import { COLORS as C, shade } from "../colors.ts";
import { noise, type Vec3 } from "../geometry.ts";
import type { Backdrop, Ground, Place, Row, Sky } from "../story-spec.ts";
import { block, box, moved, panel, scaled, type Block } from "./block.ts";
import { boat, cactus, cloud, house, pine, tower, tree } from "./ready-made.ts";
import type { ThingDesign, Things } from "./thing.ts";

export interface SkyDesign { readonly top: string; readonly low: string; /** Multiplies the finished picture. */ readonly tint?: string }
export interface GroundDesign { readonly color: string; readonly detail: string; readonly pattern: "slabs" | "checks" | "planks" | "tufts" | "grit" | "ripples" | "plain"; /** Metres after which the pattern starts again, for ground that goes on past one scene. */ readonly repeats?: number }
/** Solids that drift or sway as time passes. */
export interface Living { readonly blocks: readonly Block[]; readonly at: (t: number) => Vec3 }
/** Something that stands or hangs in a place: its middle, and its size. */
export interface Landmark { readonly at: Vec3; readonly width: number; readonly height: number; readonly depth: number }
export interface PlaceDesign { readonly id: string; /** The scenery by name, for whoever looks at it or touches it. */ readonly landmarks: ReadonlyMap<string, Landmark>; /** Where passers-by walk: a clear strip between the cast and whatever stands behind them. */ readonly lane: number; /** Where a giant stands: behind the nearest ring of the horizon, in front of the next. */ readonly giantAt: number; readonly sky: SkyDesign; readonly ground: GroundDesign; readonly blocks: readonly Block[]; readonly living: readonly Living[] }

const SKY_DESIGNS: Record<Sky, SkyDesign> = {
  day: { top: "#3e7fd2", low: "#b8d0ec" }, sunset: { top: "#6d5aa8", low: "#ffbe86", tint: "#ffe6d2" }, night: { top: "#1b2a6b", low: "#5a6cb4", tint: "#b3bdf2" },
  storm: { top: "#4b5668", low: "#98a4b3", tint: "#cdd5e2" }, space: { top: "#0b0d26", low: "#2b2760", tint: "#dcd9fb" }, underwater: { top: "#1c6fa8", low: "#5fc0cf", tint: "#bfe9f2" },
};
const GROUND_DESIGNS: Record<Ground, GroundDesign> = {
  grass: { color: "#7fae55", detail: "#74a24b", pattern: "tufts" }, sand: { color: "#e6cb94", detail: "#d9ba7e", pattern: "grit" }, snow: { color: "#eef3f7", detail: "#dbe6ee", pattern: "grit" },
  stone: { color: "#b9ab93", detail: "#cfc3ab", pattern: "slabs" }, dirt: { color: "#a57d55", detail: "#946d48", pattern: "grit" }, road: { color: "#6d717c", detail: "#777b87", pattern: "grit" },
  wood: { color: "#cc955b", detail: "#d8a368", pattern: "planks" }, tiles: { color: "#b9c6cf", detail: "#e6ebee", pattern: "checks" }, carpet: { color: "#9a6b78", detail: "#a87986", pattern: "plain" },
  metal: { color: "#7d8794", detail: "#8d97a4", pattern: "checks" }, water: { color: "#4f9fc9", detail: "#a9dcec", pattern: "ripples" }, moon: { color: "#a9abb8", detail: "#9395a4", pattern: "grit" },
};

const ROOM = { width: 12.6, height: 12, back: -4.3 };
const room = (wall: string, back: number): Block[] => {
  const trim = shade(wall, 0.72);
  const depth = 6 - back;
  const middle = (6 + back) / 2;
  return [
    box(wall, [ROOM.width + 1, ROOM.height, 0.2], [0, 0, back - 0.1], { matter: "wallpaper", panels: [panel(trim, 0, 0.5 - ROOM.height / 2, ROOM.width + 1, 1), panel("#efe6d2", 0, 1.04 - ROOM.height / 2, ROOM.width + 1, 0.09)] }),
    ...[-1, 1].flatMap((side) => [box(shade(wall, 0.94), [0.2, ROOM.height, depth], [(side * ROOM.width) / 2, 0, middle], { matter: "wallpaper" }), box(trim, [0.08, 1, depth], [side * (ROOM.width / 2 - 0.15), 0, middle])]),
  ];
};

const WALLS = ["#e7c9a0", "#d9a98a", "#efe0bd", "#b9c7a7", "#9fb8c9", "#c98f6b", "#e6d2b5"];
const ROOFS = ["#9c4a3a", "#566a8c", "#7a5a3c", "#a2573f", "#4f5a7a"];
const scatter = (count: number, build: (i: number) => readonly Block[], width: number, z: number, wobble = 1.4) => Array.from({ length: count }, (_, i) =>
  moved(build(i), ((i + 0.5) / count - 0.5) * width + (noise(i + count) - 0.5) * 0.8, 0, z - noise(i + 31) * wobble)).flat();
const mound = (x: number, z: number, width: number, height: number, color: string) => [0, 1, 2].map((i) => box(color, [width * (1 - i * 0.28), height / 3, 2.4 - i * 0.5], [x, (i * height) / 3, z], { matter: "earth" }));

const GIANT_STEP = 4.6;
/** The far ring starts at `z` and only goes further away. */
const HORIZONS: Record<Backdrop, (z: number) => Block[]> = {
  none: () => [],
  town: (z) => [
    ...[-5.6, -1.15, 3.3, 7.8].flatMap((x, i) => moved(house({ wall: WALLS[i]!, roof: ROOFS[i]!, width: 3.8, height: 3.3 + noise(i + 4) * 1.6 }), x, 0, z - 1.6)),
    ...scatter(5, (i) => house({ wall: WALLS[(i + 3) % 7]!, roof: ROOFS[(i + 2) % 5]!, width: 4.4, height: 5 + noise(i) * 2 }), 24, z - 9),
  ],
  city: (z) => [...scatter(6, (i) => tower(["#8fa3bf", "#c98f6b", "#7d8aa0", "#b7a58c", "#6f86a8", "#a77f74"][i]!, 2.5 + noise(i), 3.6 + noise(i + 9) * 2.6, i), 19, z - 1.4), ...scatter(6, (i) => tower(["#6d7f9c", "#8793a8", "#77839a"][i % 3]!, 3.2, 12 + noise(i + 3) * 7, i + 9), 25, z - 9.5)],
  hills: (z) => [...mound(-9, z - 9, 15, 4.5, "#8fb36d"), ...mound(8, z - 10, 17, 5.4, "#7fa65f"), ...mound(0, z - 15, 20, 7.5, "#a3c17f"), ...scatter(4, (i) => tree(1.6 + noise(i) * 0.6), 13, z - 1)],
  mountains: (z) => [...[[-8, 13, 11], [0.5, 16, 15], [9, 13, 10]].flatMap(([x, w, h], i) => [block("cone", ["#7d8aa3", "#8a97b0", "#74819a"][i]!, [w!, h!, 8], [x!, 0, z - 12 - i], { matter: "stone" }), block("cone", "#f4f8fb", [w! * 0.31, h! * 0.3, 2.6], [x!, h! * 0.712, z - 11.9 - i])]), ...scatter(5, (i) => pine(1.1 + noise(i) * 0.6), 14, z - 1)],
  forest: (z) => [...scatter(6, (i) => (i % 2 ? pine(1.5 + noise(i) * 0.5) : tree(2 + noise(i) * 0.7)), 14, z), ...scatter(7, (i) => pine(2.2 + noise(i + 5) * 0.8, "#33684a"), 21, z - 7.5)],
  desert: (z) => [...mound(-8, z - 10, 16, 3.2, "#dcb679"), ...mound(9, z - 11, 18, 4, "#d3a867"), ...mound(0, z - 16, 20, 5.5, "#c99a5c"), ...scatter(4, (i) => cactus(1.2 + noise(i) * 0.8), 13, z - 0.6)],
  sea: (z) => [box("#4f9fc9", [90, 0.06, 34], [0, 0, z - 18]), ...Array.from({ length: 14 }, (_, i) => box("#cdeefa", [1 + noise(i) * 1.3, 0.03, 0.12], [-9 + noise(i + 40) * 18, 0.065, z - 2.5 - noise(i + 80) * 17])), ...mound(-15, z - 30, 18, 4, "#6f9c4c"), ...mound(17, z - 31, 18, 3, "#7fa65f")],
};

const drifting = (blocks: readonly Block[], [x, y, z]: Vec3, speed: number): Living => ({ blocks, at: (t) => [x + t * speed, y, z] });
const bobbing = (blocks: readonly Block[], [x, y, z]: Vec3, speed: number, sway: number, seed: number): Living => ({ blocks, at: (t) => [x + t * speed, y + Math.sin(t * 1.7 + seed) * sway, z] });
const stars = (count: number) => Array.from({ length: count }, (_, i) => box("#fff4cf", [0.16 + noise(i) * 0.16, 0.16 + noise(i) * 0.16, 0.05], [-16 + noise(i + 11) * 32, 6 + noise(i + 23) * 22, -31], { glow: 1, tilt: Math.PI / 4 }));
const clouds = (color: string) => [drifting(cloud(1.6, color), [-6, 12, -26], 0.2), drifting(cloud(1.9, color), [6.5, 15.5, -28], -0.16), drifting(cloud(1.7, color), [0.6, 20, -30], 0.12)];
const heavens = (sky: Sky): { blocks: Block[]; living: Living[] } => {
  switch (sky) {
    case "day": return { blocks: [], living: clouds("#ffffff") };
    case "sunset": return { blocks: [block("ball", "#ffd26b", [5, 5, 0.6], [-5, 8, -34], { glow: 0.9 })], living: clouds("#ffd9c2") };
    case "storm": return { blocks: [], living: clouds("#77818f") };
    case "night": return { blocks: [...stars(40), block("ball", "#fff4cf", [4, 4, 0.6], [-5, 15, -32], { glow: 0.9 })], living: [] };
    case "space": return { blocks: [...stars(56), block("ball", "#d98a5c", [5, 5, 5], [5.5, 12, -30], { glow: 0.2 }), block("cylinder", "#f0c795", [8, 0.14, 8], [5.5, 14.4, -30], { tilt: 0.25 })], living: [] };
    case "underwater": return {
      blocks: [], living: [
        ...Array.from({ length: 12 }, (_, i): Living => ({ blocks: [block("ball", "#d6f5fb", [0.14 + noise(i) * 0.2, 0.14 + noise(i) * 0.2, 0.14 + noise(i) * 0.2], [0, 0, 0], { glow: 0.3 })], at: (t) => [-4.5 + noise(i + 7) * 9 + Math.sin(t * 2 + i) * 0.12, (noise(i + 3) * 8 + t * 0.9) % 8, -3 - noise(i + 13) * 5] })),
        ...[-4.6, -3.4, 3.2, 4.8].map((x, i): Living => ({ blocks: [0, 1, 2].map((k) => box(k % 2 ? "#3f9a6c" : "#2f8a5f", [0.3, 0.8, 0.16], [0, k * 0.8, 0])), at: (t) => [x + Math.sin(t * 1.4 + i) * 0.08, 0, -4.4 - i * 0.6] })),
      ],
    };
  }
};

/** Side by side with a gap, centred on x = 0. */
const inARow = (things: readonly ThingDesign[], gap: number): number[] => {
  const total = things.reduce((sum, { width }) => sum + width, 0) + gap * (things.length - 1);
  let left = -total / 2;
  return things.map(({ width }) => { const x = left + width / 2; left += width + gap; return x; });
};
const LEFT_OF_CAST = 1.2;
/** Alternately on the left and right of the cast, working outwards. */
const flanking = (things: readonly ThingDesign[]): number[] => {
  const edge = [LEFT_OF_CAST, LEFT_OF_CAST];
  return things.map(({ width }, i) => { const side = i % 2; const x = edge[side]! + width / 2; edge[side]! += width + 0.25; return side ? x : -x; });
};
/** A lone thing stands off to the side, where the lead doesn't cover it. */
const behindCast = (things: readonly ThingDesign[]) => (things.length === 1 && things[0]!.width < 2.4 ? [things[0]!.width / 2 + 0.55] : inARow(things, 0.45));

const deepest = (things: readonly ThingDesign[]) => Math.max(0, ...things.map(({ depth }) => depth));

export const buildPlace = (place: Place, things: Things): PlaceDesign => {
  const inRow = (row: Row) => place.things.filter((placed) => placed.row === row).map(({ thing }) => things(thing));
  const standing = (row: readonly ThingDesign[], xs: readonly number[], front: number, y = 0) => row.flatMap(({ blocks, depth }, i) => moved(blocks, xs[i]!, y, front - depth / 2));

  const beside = inRow("beside");
  const behind = inRow("behind");
  const far = inRow("far");
  const above = inRow("above");
  const wall = inRow("wall");
  const besideFront = -0.75;
  const lane = Math.min(-1.7, besideFront - deepest(beside) - 0.4);
  const behindFront = lane - 0.4;
  const farFront = Math.min(place.indoors ? -3.4 : -5.6, behindFront - deepest(behind) - 0.3);
  const farBack = farFront - deepest(far);
  const horizon = Math.min(-8.5, farBack - 1);
  const back = Math.min(ROOM.back, (far.length ? farBack : behindFront - deepest(behind)) - 0.1);
  const heaven = place.indoors ? { blocks: [], living: [] } : heavens(place.sky);
  const wallXs = inARow(wall, 0.6);
  const aboveXs = inARow(above, 1.2);
  const hungAt = ({ height }: ThingDesign) => Math.max(1.75, 2.6 - height / 2);
  const floatsAt = (i: number): Vec3 => [aboveXs[i]!, place.indoors ? 3 : 5.2 + (i % 2) * 1.2, place.indoors ? -2.6 : farBack - 1.5];
  const landmarks = new Map([
    ...([[far, inARow(far, 0.6), farFront], [behind, behindCast(behind), behindFront], [beside, flanking(beside), besideFront]] as const).flatMap(([row, xs, front]) => row.map((design, i) => [design, [xs[i]!, design.height / 2, front - design.depth / 2]] as const)),
    ...wall.map((design, i) => [design, [wallXs[i]!, hungAt(design) + design.height / 2, back + design.depth / 2 + 0.02]] as const),
    ...above.map((design, i) => [design, floatsAt(i)] as const),
  ].map(([{ name, width, height, depth }, at]): [string, Landmark] => [name, { at, width, height, depth }]));

  return {
    id: place.id, landmarks, lane, giantAt: horizon - GIANT_STEP,
    sky: place.indoors ? { top: shade(C[place.wall], 0.9), low: C[place.wall], tint: place.sky === "night" ? "#cdd0f2" : undefined } : SKY_DESIGNS[place.sky],
    ground: GROUND_DESIGNS[place.ground],
    blocks: [
      ...(place.indoors ? room(C[place.wall], back) : HORIZONS[place.backdrop](horizon)),
      ...heaven.blocks,
      ...standing(beside, flanking(beside), besideFront), ...standing(behind, behindCast(behind), behindFront), ...standing(far, inARow(far, 0.6), farFront),
      ...wall.flatMap((design, i) => moved(design.blocks, wallXs[i]!, hungAt(design), back + design.depth / 2 + 0.02)),
    ],
    living: [
      ...heaven.living,
      ...(!place.indoors && place.backdrop === "sea" ? [bobbing(boat("#c0563f", 1.1), [-4, 0.02, horizon - 5], 0.12, 0.07, 0), bobbing(boat("#f2c230", 1.1), [3.4, 0.02, horizon - 11], -0.1, 0.07, 2)] : []),
      ...above.map(({ blocks }, i) => bobbing(scaled(blocks, 1.4), floatsAt(i), 0, 0.12, i * 2)),
    ],
  };
};
