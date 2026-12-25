/** Every kind of house. It stands on y = 0 with its front wall at z = 1.5, and nothing but the doorstep comes nearer to the street than what is in the yard. */
import * as THREE from "three";
import { shade } from "../../render/src/colors.ts";
import { chanceFor, type Chance } from "../src/chance.ts";
import type { House, HouseStyle } from "../src/house.ts";
import { archOutline, Carving, crateShape, turnedShape, type Pair, type Triple } from "./carving.ts";

export const FRONT_WALL = 1.5;
/** Where smoke or steam comes out of a house. */
export const CHIMNEY = "chimney";
/** Where a cat would sit. */
export const PERCH = "perch";
export const [STONE, WOOD, DARK_WOOD, BRICK, IRON, BRASS] = ["#cfc4b0", "#a8743f", "#6b4430", "#b5654a", "#3a3347", "#e0ab3a"] as const;
export const [LEAF, LIGHT_LEAF, DARK_LEAF] = ["#6a9c45", "#8dbb55", "#4a7d45"] as const;
const SIDES = [-1, 1] as const;

interface Measures { readonly width: number; readonly height: number; /** Where the middle of the door is, from the middle of the house. */ readonly doorAt: number; readonly chance: Chance }
type Build = (to: Carving, house: House, measures: Measures) => void;

const doorway = (to: Carving, x: number, { door, trim }: Pick<House, "door" | "trim">, { width = 0.98, height = 1.9 } = {}) => {
  const at = to.within([x, 0, FRONT_WALL]);
  at.sawn(trim, archOutline(width + 0.3, height + 0.15), 0.18, [0, 0, 0.02]).sawn(door, archOutline(width, height), 0.1, [0, 0, 0.1])
    .crate(STONE, [width + 0.55, 0.15, 0.6], [0, 0.075, 0.38]).ball(BRASS, [0.13, 0.13, 0.13], [-width * 0.32, height * 0.46, 0.19], { sides: 8 })
    .pane([width * 0.5, height * 0.2], [0, height * 0.76, 0.16], { shape: "arched" });
  for (const y of [0.24, 0.5]) at.slab(shade(door, 0.82), [width * 0.62, height * 0.19, 0.03], [0, height * y, 0.16], { bare: true, fine: true });
};
/** What makes a flat door fit into a round wall. */
const porch = (to: Carving, x: number, deep: number, { wall, roof, ...rest }: Pick<House, "wall" | "roof" | "door" | "trim">) => {
  to.sawn(shade(wall, 0.94), archOutline(1.42, 2.16), deep, [x, 0, FRONT_WALL - deep / 2]);
  for (const side of SIDES) to.crate(roof, [1.05, 0.12, deep + 0.35], [x + side * 0.42, 2.3, FRONT_WALL - deep / 2 + 0.12], { turn: [0, 0, -side * 0.55] });
  doorway(to, x, rest);
};
const signboard = (to: Carving, { sign, trim }: House, width: number, at: Triple) => {
  if (!sign) return;
  to.board(sign, trim, [width, 0.56, 0.12], at);
  for (const side of SIDES) to.slab(IRON, [0.06, 0.2, 0.06], [at[0] + side * width * 0.38, at[1] + 0.36, at[2]], { bare: true, fine: true });
};
const signOnPosts = (to: Carving, house: House) => {
  if (!house.sign) return;
  for (const side of SIDES) to.crate(DARK_WOOD, [0.12, 1.95, 0.12], [-1.12 + side * 0.88, 0.97, 1.98]);
  to.board(house.sign, house.trim, [2.05, 0.56, 0.12], [-1.12, 1.62, 2.08]);
};
const chimney = (to: Carving, [x, y, z]: Triple, height: number, color: string = BRICK) => {
  to.crate(color, [0.56, height, 0.56], [x, y + height / 2, z]).crate(shade(color, 0.8), [0.72, 0.14, 0.72], [x, y + height, z]).tube("#c98a5e", [0.12, 0.16, 0.3], [x, y + height + 0.2, z], { sides: 8 }).mark(CHIMNEY, [x, y + height + 0.4, z]);
};
const windowBox = (to: Carving, x: number, y: number, z: number, width: number, chance: Chance) => {
  to.crate(WOOD, [width, 0.2, 0.26], [x, y, z], { fine: true });
  const flower = chance.pick(["#e8505b", "#f4c62f", "#f3a0b6", "#fbfaf6", "#9a6fd0"]);
  const plants = Math.round(width / 0.2);
  for (let i = 0; i < plants; i++) to.ball(i % 2 ? flower : LEAF, [0.2, 0.2, 0.2], [x + (i - (plants - 1) / 2) * 0.19, y + 0.15 + (i % 2) * 0.07, z + 0.02], { sides: 6, fine: true });
};
const shutters = (to: Carving, color: string, [w, h]: Pair, [x, y, z]: Triple) => { for (const side of SIDES) to.slab(color, [w * 0.36, h + 0.12, 0.07], [x + side * (w * 0.72 + 0.1), y, z + 0.03], { fine: true }); };

/** Half a roof as seen from its end, from the ridge down to the eaves. */
const swoop = (half: number, rise: number, rows: number, curl = 1.3): Pair[] => Array.from({ length: rows + 1 }, (_, i) => [(half * i) / rows, rise * (1 - i / rows) ** curl]);
interface Pitched { readonly slope: readonly Pair[]; readonly length: number; readonly color: string; readonly gable: string; readonly overhang?: number; readonly chance: Chance }
/** Rows of shingles over a gable, with the ridge along x. */
const pitched = (to: Carving, { slope, length, color, gable, overhang = 0.28, chance }: Pitched) => {
  const outline = [...slope, ...[...slope].reverse().map(([z, y]): Pair => [-z, y])];
  to.sawn(gable, outline.slice(1), length - overhang * 2, [0, -0.02, 0], { turn: [0, Math.PI / 2, 0] });
  slope.slice(1).forEach(([z, y], row) => {
    const [above, up] = slope[row]!;
    const [run, fall] = [z - above, up - y];
    const [long, angle, raised] = [Math.hypot(run, fall) + 0.14, Math.atan2(fall, run), 0.1 + (slope.length - row) * 0.012];
    for (const side of SIDES) {
      const at = to.within([0, (y + up) / 2 + Math.cos(angle) * raised, side * ((z + above) / 2 + Math.sin(angle) * raised)], [side * angle, 0, 0]);
      at.crate(shade(color, row % 2 ? 0.93 : 1.04), [length + row * 0.05, 0.15, long], [0, 0, 0]);
      for (let i = 0; i < 2; i++) at.slab(shade(color, chance.pick([0.8, 1.14])), [0.42, 0.03, long * 0.5], [chance.between(-0.42, 0.42) * length, 0.08, chance.between(-0.1, 0.1)], { bare: true, fine: true });
    }
  });
  to.put(crateShape(length + 0.1, 0.2, 0.34), shade(color, 0.84), [0, slope[0]![1] + 0.2, 0]);
};
const alongZ = (to: Carving, at: Triple) => to.within(at, [0, Math.PI / 2, 0]);
/** Rows of shingles round a pointed roof, each a little under the one above. */
const cone = (to: Carving, color: string, radius: number, height: number, [x, y, z]: Triple, sides = 16, rows = 3) => {
  const outAt = (up: number) => radius * (1 - up) ** 1.25;
  for (let row = 0; row < rows; row++) {
    const [from, until] = [row / rows, (row + 1) / rows];
    to.turned(shade(color, row % 2 ? 0.9 : 1.04), [[outAt(from) * 0.9, height * from - 0.02], [outAt(from) + 0.05, height * from], [outAt(from) + 0.04, height * from + 0.09], [outAt((from + until) / 2), (height * (from + until)) / 2 + 0.05], [until === 1 ? 0 : outAt(until) - 0.02, height * until + 0.06]], [x, y, z], { sides });
  }
};
const flag = (to: Carving, color: string, [x, y, z]: Triple, height = 0.9) => { to.tube(IRON, [0.03, 0.03, height], [x, y + height / 2, z], { sides: 5 }).sawn(color, [[0, 0], [0.62, 0.17], [0, 0.36]], 0.03, [x, y + height - 0.4, z]); };
/** Turned towards somewhere on the wall of a round house. */
export const onRound = (to: Carving, [x, y, z]: Triple, radius: number, yaw: number, lean = 0) => to.within([x + Math.sin(yaw) * radius, y, z + Math.cos(yaw) * radius], [-lean, yaw, 0]);
const sideWindows = (to: Carving, { trim }: House, width: number, deep: number, y: number, chance: Chance) => {
  for (const side of SIDES) for (const z of [-0.28, 0.28]) to.within([(side * width) / 2, y, FRONT_WALL - deep / 2 + z * deep], [0, (side * Math.PI) / 2, 0]).window([0.62, 0.86], [0, 0, 0.02], { frame: trim, awake: chance.roll() < 0.6 });
  to.within([0, y, FRONT_WALL - deep], [0, Math.PI, 0]).window([0.8, 0.9], [0, 0, 0.02], { frame: trim, awake: chance.roll() < 0.6 });
};
/** The windows beside the door, wherever the door is. */
export const frontWindows = (width: number, doorAt: number): { readonly x: number; readonly wide: number }[] => (Math.abs(doorAt) < 0.5 ? SIDES.map((side) => ({ x: side * (width * 0.5 - 0.6), wide: 0.55 })) : [{ x: -Math.sign(doorAt) * width * 0.22, wide: Math.min(1.3, width * 0.28) }]);

const BUILDS: Record<HouseStyle, Build> = {
  cottage: (to, house, { width, height, doorAt, chance }) => {
    const [deep, wide, walls] = [3.9, width * 0.94, height * 0.92];
    const middle = FRONT_WALL - deep / 2;
    to.crate(house.wall, [wide, walls, deep], [0, walls / 2, middle], { bevel: 0.1 }).crate(STONE, [wide + 0.12, 0.34, deep + 0.12], [0, 0.17, middle]);
    for (const x of [-1, 1]) to.crate(DARK_WOOD, [0.17, walls, 0.17], [x * (wide / 2 - 0.05), walls / 2, FRONT_WALL], { fine: true });
    pitched(to.within([0, walls - 0.1, middle]), { slope: swoop(deep / 2 + 0.42, width * 0.5, 4), length: wide + 0.62, color: house.roof, gable: house.wall, chance });
    for (const { x, wide: across } of frontWindows(width, doorAt)) {
      to.window([across, 1], [x, 1.42, FRONT_WALL + 0.02], { frame: house.trim });
      shutters(to, house.door, [across, 1], [x, 1.42, FRONT_WALL + 0.02]);
      windowBox(to, x, 0.8, FRONT_WALL + 0.16, across + 0.2, chance);
    }
    const dormer = to.within([-Math.sign(doorAt || 1) * width * 0.2, walls + width * 0.09, FRONT_WALL - 0.55]);
    dormer.crate(house.wall, [1.05, 0.95, 1.5], [0, 0.35, -0.4]).window([0.56, 0.56], [0, 0.36, 0.37], { shape: "round", frame: house.trim });
    pitched(alongZ(dormer, [0, 0.76, -0.4]), { slope: swoop(0.78, 0.6, 2, 1.1), length: 1.85, color: house.roof, gable: house.wall, chance });
    chimney(to, [width * 0.27, walls + width * 0.2, middle - 0.35], 1.25);
    to.mark(PERCH, [-width * 0.3, walls + width * 0.5 + 0.18, middle]);
    sideWindows(to, house, wide, deep, 1.42, chance);
    doorway(to, doorAt, house);
    signboard(to, house, width * 0.78, [0, walls + 0.12, FRONT_WALL + 0.66]);
  },
  shop: (to, house, { width, height, doorAt, chance }) => {
    const deep = 4.1;
    const middle = FRONT_WALL - deep / 2;
    to.crate(house.wall, [width, height, deep], [0, height / 2, middle], { bevel: 0.05 }).crate(shade(house.wall, 0.78), [width + 0.1, 0.36, deep + 0.1], [0, 0.18, middle]);
    pitched(to.within([0, height, middle - 0.2]), { slope: swoop(deep / 2 - 0.05, width * 0.27, 3, 1.05), length: width - 0.1, color: house.roof, gable: house.wall, overhang: 0.1, chance });
    const crest = new THREE.Shape();
    const [half, rise] = [width / 2 + 0.06, width * 0.16];
    crest.moveTo(-half, -0.1); crest.lineTo(half, -0.1); crest.lineTo(half, 0.42); crest.quadraticCurveTo(half * 0.62, 0.42, half * 0.5, 0.42 + rise * 0.7); crest.quadraticCurveTo(0, 0.42 + rise * 1.7, -half * 0.5, 0.42 + rise * 0.7); crest.quadraticCurveTo(-half * 0.62, 0.42, -half, 0.42);
    to.sawn(house.wall, crest, 0.3, [0, height, FRONT_WALL - 0.12]).crate(house.trim, [width + 0.34, 0.16, 0.5], [0, height + 0.02, FRONT_WALL - 0.08]);
    to.window([0.62, 0.62], [0, height + 0.62, FRONT_WALL + 0.05], { shape: "round", frame: house.trim });
    if (height > 3.5) for (const x of [-1, 0, 1]) to.window([0.6, height - 3.2], [x * width * 0.3, height - (height - 2.8) / 2 + 0.02, FRONT_WALL + 0.02], { frame: house.trim, awake: chance.roll() < 0.7 });
    const [shown, showsAt] = [width * 0.46, -Math.sign(doorAt || 1) * width * 0.21];
    to.window([shown, 1.12], [showsAt, 1.12, FRONT_WALL + 0.03], { frame: house.door });
    for (let i = 0; i < 4; i++) to.ball(chance.pick([house.roof, house.trim, "#e8b04a", "#d9705a", "#8dbb55"]), [0.26, chance.between(0.22, 0.42), 0.14], [showsAt + (i - 1.5) * shown * 0.24, 0.74, FRONT_WALL + 0.13], { sides: 8, bare: true, fine: true });
    const stripes = Math.max(6, Math.round(width / 0.52));
    const awning = to.within([0, 2.22, FRONT_WALL + 0.02], [0.62, 0, 0]);
    for (let i = 0; i < stripes; i++) {
      const [x, wide, color] = [((i + 0.5) / stripes - 0.5) * (width - 0.1), (width - 0.1) / stripes, i % 2 ? house.trim : house.roof];
      awning.slab(color, [wide, 0.07, 0.74], [x, 0, 0.36]).tube(color, [wide / 2, wide / 2, 0.07], [x, 0, 0.73], { sides: 8 });
    }
    sideWindows(to, house, width, deep, 1.5, chance);
    doorway(to, doorAt, house, { height: 1.8 });
    signboard(to, house, width * 0.86, [0, 2.6, FRONT_WALL + 0.12]);
    to.mark(PERCH, [width * 0.4, height + 0.42, FRONT_WALL - 0.12]);
    if (chance.roll() < 0.6) chimney(to, [-width * 0.3, height + 0.3, middle - 0.9], 1.1);
  },
  townhouse: (to, house, { width, height, doorAt, chance }) => {
    const deep = 4.2;
    const middle = FRONT_WALL - deep / 2;
    to.crate(house.wall, [width * 0.96, height, deep], [0, height / 2, middle], { bevel: 0.05 }).crate(STONE, [width, 0.4, deep + 0.08], [0, 0.2, middle]);
    pitched(alongZ(to, [0, height, middle - 0.1]), { slope: swoop(width * 0.47, width * 0.5, 4, 1), length: deep - 0.1, color: house.roof, gable: house.wall, overhang: 0.05, chance });
    const steps = 4;
    const [tread, riser] = [(width * 0.5) / (steps + 0.4), (width * 0.62) / steps];
    const stairs = Array.from({ length: steps }, (_, i): Pair[] => [[width / 2 - i * tread, i * riser], [width / 2 - i * tread, (i + 1) * riser]]).flat();
    to.sawn(house.wall, [[-width / 2, -0.1], [width / 2, -0.1], ...stairs, ...[...stairs].reverse().map(([x, y]): Pair => [-x, y])], 0.34, [0, height, FRONT_WALL - 0.13]);
    for (let i = 0; i < steps; i++) for (const side of i === steps - 1 ? [0] : SIDES) to.crate(house.trim, [side ? tread + 0.16 : (width / 2 - i * tread) * 2 + 0.14, 0.13, 0.48], [side * (width / 2 - (i + 0.5) * tread), height + (i + 1) * riser, FRONT_WALL - 0.13]);
    to.window([0.62, 0.95], [0, height + width * 0.2, FRONT_WALL + 0.05], { shape: "arched", frame: house.trim }).crate(house.trim, [width * 1.02, 0.12, 0.3], [0, height - 0.02, FRONT_WALL]);
    const floors = Math.max(1, Math.floor((height - 2.7) / 1.25));
    for (let floor = 0; floor < floors; floor++) for (const x of [-1, 0, 1]) to.window([0.58, 0.88], [x * width * 0.3, 3.35 + floor * 1.25, FRONT_WALL + 0.02], { frame: house.trim, awake: chance.roll() < 0.65 });
    for (const { x, wide } of frontWindows(width, doorAt)) { to.window([wide, 1.1], [x, 1.5, FRONT_WALL + 0.02], { frame: house.trim }); windowBox(to, x, 0.86, FRONT_WALL + 0.16, wide + 0.2, chance); }
    to.mark(PERCH, [0, height + steps * riser + 0.06, FRONT_WALL - 0.13]);
    chimney(to, [width * 0.24, height + width * 0.18, middle - 0.7], 1.5);
    sideWindows(to, house, width * 0.96, deep, height - 1.1, chance);
    doorway(to, doorAt, house);
    signboard(to, house, width * 0.84, [0, 2.45, FRONT_WALL + 0.14]);
  },
  tower: (to, house, { width, height, doorAt, chance }) => {
    const radius = Math.min(1.55, width * 0.4);
    const x = doorAt * 0.5;
    const z = FRONT_WALL - radius - 0.08;
    const tall = height * 1.12;
    to.turned(STONE, [[radius + 0.2, 0], [radius + 0.16, 0.35], [radius + 0.04, 0.42]], [x, 0, z]).turned(house.wall, [[radius + 0.06, 0], [radius * 0.93, tall * 0.5], [radius * 0.92, tall * 0.8], [radius * 1.12, tall * 0.9], [radius * 1.12, tall]], [x, 0, z], { sides: 20 });
    to.ring(house.trim, [radius * 0.96, 0.08], [x, tall * 0.79, z], { turn: [Math.PI / 2, 0, 0], sides: 20 }).ring(house.trim, [radius * 0.98, 0.06], [x, tall * 0.44, z], { turn: [Math.PI / 2, 0, 0], sides: 20 });
    cone(to, house.roof, radius * 1.38, radius * 1.9, [x, tall - 0.06, z], 20, 4);
    to.ball(BRASS, [0.24, 0.24, 0.24], [x, tall + radius * 1.9, z], { sides: 8 });
    flag(to, house.door, [x, tall + radius * 1.9, z], 0.95);
    const windows: readonly Pair[] = [[-0.45, 0.33], [0.42, 0.55], [-0.35, 0.68], [2.3, 0.5], [-2, 0.62], [1.6, 0.34]];
    for (const [yaw, up] of windows) onRound(to, [x, tall * up, z], radius * 0.945, yaw).window([0.5, 0.85], [0, 0, 0.02], { shape: "arched", frame: house.trim, awake: chance.roll() < 0.75 });
    for (let i = 0; i < 8; i++) onRound(to, [x, tall * 0.94, z], radius * 1.12, (i * Math.PI) / 4 + 0.2).pane([0.34, 0.36], [0, 0, 0.01]);
    if (Math.abs(doorAt) > 0.5) {
      const [turretX, low] = [-Math.sign(doorAt) * 1.35, height * 0.62];
      to.tube(house.wall, [0.74, 0.8, low], [turretX, low / 2, 0.45], { sides: 14 });
      cone(to, house.roof, 1.02, 1.35, [turretX, low - 0.04, 0.45], 14);
      onRound(to, [turretX, low * 0.68, 0.45], 0.76, 0).window([0.46, 0.7], [0, 0, 0.02], { shape: "arched", frame: house.trim });
      to.crate(house.wall, [1.2, low * 0.7, 1], [-Math.sign(doorAt) * 0.6, low * 0.35, 0.1]);
    }
    porch(to, doorAt, 0.55, house);
    signOnPosts(to, house);
  },
  barn: (to, house, { width, height, doorAt, chance }) => {
    const [deep, walls] = [4.4, height * 0.82];
    const middle = FRONT_WALL - deep / 2;
    to.crate(house.wall, [width * 0.98, walls, deep], [0, walls / 2, middle], { bevel: 0.04 }).crate(STONE, [width, 0.3, deep + 0.08], [0, 0.15, middle]);
    const half = width * 0.49;
    pitched(alongZ(to, [0, walls, middle]), { slope: [[0, width * 0.5], [half * 0.34, width * 0.43], [half * 0.66, width * 0.33], [half * 0.88, width * 0.16], [half + 0.24, -0.12]], length: deep + 0.7, color: house.roof, gable: house.wall, overhang: 0.35, chance });
    for (let i = 1; i < 9; i++) { const x = (i / 9 - 0.5) * width * 0.96; to.slab(shade(house.wall, 0.84), [0.045, walls - 0.3, 0.02], [x, walls / 2 + 0.15, FRONT_WALL + 0.012], { bare: true, fine: true }); }
    const barnDoor = to.within([-Math.sign(doorAt || 1) * (doorAt ? width * 0.23 : width * 0.33), 1.02, FRONT_WALL + 0.04]);
    const across = doorAt ? 1.7 : 0.9;
    barnDoor.crate(shade(house.wall, 0.88), [across, 1.85, 0.12], [0, 0, 0]);
    for (const side of SIDES) barnDoor.slab(house.trim, [0.13, 1.85, 0.08], [side * (across / 2 - 0.06), 0, 0.06]).slab(house.trim, [across, 0.13, 0.08], [0, side * 0.86, 0.06]).slab(house.trim, [0.11, Math.hypot(across, 1.7), 0.05], [0, 0, 0.08], { turn: [0, 0, side * Math.atan2(across - 0.2, 1.7)] });
    const loft = to.within([0, walls + width * 0.12, FRONT_WALL + 0.04]);
    loft.crate(house.trim, [1.15, 1.05, 0.12], [0, 0, 0]).pane([0.92, 0.82], [0, 0, 0.07]).ball("#e6c25a", [0.92, 0.5, 0.4], [0, -0.26, 0.06], { sides: 9 }).ball("#d6ad45", [0.4, 0.3, 0.3], [0.2, -0.36, 0.18], { sides: 7 }).crate(DARK_WOOD, [0.16, 0.16, 0.6], [0, 0.74, 0.22]);
    to.mark(PERCH, [0, walls + width * 0.5 + 0.3, middle + 0.9]);
    const silo = to.within([-width * 0.5 - 0.05, 0, middle - deep * 0.32]);
    silo.tube("#d6cdbb", [0.72, 0.76, walls + 1.7], [0, (walls + 1.7) / 2, 0], { sides: 14 }).turned(house.roof, [[0.8, 0], [0.74, 0.3], [0.5, 0.62], [0, 0.8]], [0, walls + 1.7, 0], { sides: 14 });
    for (const y of [0.25, 0.5, 0.75]) silo.ring(shade("#d6cdbb", 0.78), [0.75, 0.035], [0, (walls + 1.7) * y, 0], { turn: [Math.PI / 2, 0, 0], bare: true, sides: 14 });
    sideWindows(to, house, width * 0.98, deep, 1.6, chance);
    doorway(to, doorAt, house, { height: 1.8 });
    signboard(to, house, width * 0.72, [0, Math.max(2.35, walls - 0.2), FRONT_WALL + 0.16]);
  },
  castle: (to, house, { width, height, doorAt, chance }) => {
    const [deep, walls] = [3.4, height * 0.88];
    const middle = FRONT_WALL - 0.1 - deep / 2;
    to.crate(house.wall, [width * 0.86, walls, deep], [0, walls / 2, middle], { bevel: 0.05 }).crate(shade(house.wall, 0.85), [width * 0.94, 0.4, deep + 0.2], [0, 0.2, middle]);
    const battlement = (from: number, until: number, y: number, z: number) => { const teeth = Math.round((until - from) / 0.58); for (let i = 0; i < teeth; i++) to.crate(house.wall, [0.36, 0.42, 0.36], [from + ((i + 0.5) * (until - from)) / teeth, y + 0.2, z]); };
    to.crate(house.trim, [width * 0.92, 0.18, deep + 0.24], [0, walls, middle]);
    battlement(-width * 0.34, width * 0.34, walls + 0.06, FRONT_WALL - 0.22); battlement(-width * 0.34, width * 0.34, walls + 0.06, FRONT_WALL - deep);
    const keep = to.within([-Math.sign(doorAt || 1) * width * 0.08, walls, middle - 0.5]);
    keep.crate(shade(house.wall, 1.05), [1.7, 1.5, 1.7], [0, 0.75, 0]).window([0.5, 0.8], [0, 0.8, 0.87], { shape: "arched", frame: house.trim });
    keep.put(new THREE.ConeGeometry(1.5, 1.4, 4).rotateY(Math.PI / 4), house.roof, [0, 2.2, 0]);
    flag(keep, house.door, [0, 2.8, 0], 1);
    for (const side of SIDES) {
      const [x, tall] = [side * width * 0.44, walls + (side === Math.sign(doorAt || 1) ? 0.5 : 1.1)];
      to.tube(house.wall, [0.56, 0.62, tall], [x, tall / 2, FRONT_WALL - 0.62], { sides: 14 }).tube(house.trim, [0.68, 0.6, 0.26], [x, tall, FRONT_WALL - 0.62], { sides: 14 });
      cone(to, house.roof, 0.82, 1.55, [x, tall + 0.12, FRONT_WALL - 0.62], 14);
      flag(to, house.door, [x, tall + 1.6, FRONT_WALL - 0.62], 0.7);
      onRound(to, [x, tall * 0.76, FRONT_WALL - 0.62], 0.57, 0).window([0.28, 0.66], [0, 0, 0.01], { shape: "arched", frame: house.trim, bars: false });
      to.tube(house.wall, [0.5, 0.56, walls + 0.4], [x, walls / 2 + 0.2, FRONT_WALL - deep + 0.1], { sides: 12 });
      cone(to, house.roof, 0.72, 1.15, [x, walls + 0.38, FRONT_WALL - deep + 0.1], 12);
    }
    for (let i = 0; i < 9; i++) to.crate(shade(house.wall, chance.pick([0.88, 1.08])), [0.42, 0.2, 0.05], [chance.between(-0.33, 0.33) * width, chance.between(0.7, walls - 0.3), FRONT_WALL - 0.09], { bare: true, fine: true });
    if (doorAt) to.window([0.85, 1.15], [-Math.sign(doorAt) * width * 0.14, 1.45, FRONT_WALL - 0.06], { shape: "arched", frame: house.trim });
    doorway(to, doorAt, house, { width: 1.02, height: 1.95 });
    signboard(to, house, width * 0.62, [0, walls - 0.42, FRONT_WALL + 0.06]);
  },
  mushroom: (to, house, { width, height, doorAt, chance }) => {
    const [x, z, stalk] = [doorAt * 0.35, -0.05, height * 0.78];
    to.turned(house.wall, [[1.52, 0], [1.5, 0.25], [1.32, stalk * 0.45], [1.14, stalk * 0.8], [1.3, stalk + 0.2]], [x, 0, z], { sides: 20 });
    const broad = Math.min(2.55, width * 0.6);
    const cap: readonly Pair[] = [[broad * 0.94, -0.06], [broad, 0.16], [broad * 0.95, 0.62], [broad * 0.76, 1.2], [broad * 0.45, 1.66], [broad * 0.16, 1.86], [0, 1.9]];
    to.turned(shade(house.trim, 0.92), [[1.05, 0.12], [broad * 0.7, -0.12], [broad * 0.95, -0.06]], [x, stalk, z], { sides: 22 }).turned(house.roof, cap, [x, stalk, z], { sides: 22 });
    for (let i = 0; i < 16; i++) to.within([x, stalk, z], [0, (i / 16) * Math.PI * 2, 0]).slab(shade(house.trim, 0.78), [0.04, 0.04, broad - 1.1], [0, -0.05, 1.05 + (broad - 1.1) / 2], { bare: true, fine: true, turn: [0.07, 0, 0] });
    const spots: readonly (readonly [yaw: number, up: number, size: number])[] = [[0.15, 0.62, 0.72], [-0.75, 0.42, 0.5], [0.95, 0.4, 0.55], [2, 0.6, 0.6], [-1.9, 0.62, 0.66], [3.1, 0.38, 0.5], [-0.35, 0.92, 0.42], [1.5, 1, 0.4], [-2.7, 1.05, 0.42], [-1.3, 0.22, 0.32], [0.55, 0.14, 0.34]];
    for (const [yaw, up, size] of spots) {
      const angle = up * 1.25;
      const [out, high] = [Math.cos(angle) * broad * 0.985, 0.1 + Math.sin(angle) * 1.8];
      to.within([x + Math.sin(yaw) * out, stalk + high, z + Math.cos(yaw) * out], [-Math.atan2(Math.sin(angle) / 1.8, Math.cos(angle) / broad), yaw, 0]).ball(house.trim, [size, size * 0.92, 0.16], [0, 0, 0], { sides: 10, bare: true });
    }
    for (const [yaw, up] of [[-0.62, 0.52], [-1.9, 0.6], [1.7, 0.55]] as const) onRound(to, [x, stalk * up, z], 1.31, yaw).window([0.66, 0.66], [0, 0, 0.02], { shape: "round", frame: house.door });
    const small = to.within([-width * 0.46, 0, 0.9]);
    small.turned(house.wall, [[0.24, 0], [0.18, 0.4], [0.2, 0.7]], [0, 0, 0], { sides: 10 }).turned(house.roof, [[0.52, -0.02], [0.5, 0.14], [0.3, 0.38], [0, 0.46]], [0, 0.62, 0], { sides: 12 });
    chimney(to, [x + broad * 0.42, stalk + 1.05, z - 0.5], 0.95, house.trim);
    if (chance.roll() < 0.5) small.within([0.55, 0, -0.35], [0, 0, 0.12], [0.62, 0.62, 0.62]).turned(house.wall, [[0.24, 0], [0.2, 0.7]], [0, 0, 0], { sides: 8 }).turned(house.roof, [[0.5, 0], [0.32, 0.36], [0, 0.46]], [0, 0.62, 0], { sides: 10 });
    porch(to, doorAt, 0.55, house);
    signOnPosts(to, house);
  },
  teapot: (to, house, { height, doorAt }) => {
    const [x, z, tall] = [doorAt * 0.32, -0.16, height * 0.92];
    const round = 1.72;
    to.turned(house.trim, [[1.15, 0], [1.25, 0.05], [1.12, 0.22]], [x, 0, z], { sides: 22 });
    to.turned(house.wall, [[1.08, 0.12], [round * 0.92, tall * 0.2], [round, tall * 0.42], [round * 0.95, tall * 0.62], [round * 0.72, tall * 0.84], [round * 0.55, tall * 0.92]], [x, 0, z], { sides: 24 });
    to.ring(house.trim, [round * 0.985, 0.07], [x, tall * 0.5, z], { turn: [Math.PI / 2, 0, 0], sides: 24 }).ring(house.trim, [round * 0.62, 0.1], [x, tall * 0.9, z], { turn: [Math.PI / 2, 0, 0], sides: 20 });
    to.turned(house.roof, [[round * 0.62, 0], [round * 0.6, 0.12], [round * 0.42, 0.42], [round * 0.12, 0.6], [0.12, 0.7]], [x, tall * 0.92, z], { sides: 22 }).ball(house.roof, [0.42, 0.42, 0.42], [x, tall * 0.92 + 0.86, z], { sides: 12 });
    const spout: readonly Triple[] = [[x - round * 0.85, tall * 0.32, z], [x - round - 0.42, tall * 0.44, z], [x - round - 0.62, tall * 0.72, z], [x - round - 1.02, tall * 0.94, z]];
    to.bent(house.wall, spout, 0.27, { segments: 10, sides: 9 }).within(spout[3]!, [0, 0, 0.75]).tube(house.trim, [0.36, 0.3, 0.16], [0, 0.02, 0], { sides: 10 }).mark(CHIMNEY, [0, 0.2, 0]);
    to.bent(house.roof, [[x + round * 0.8, tall * 0.76, z], [x + round + 0.55, tall * 0.82, z], [x + round + 0.8, tall * 0.55, z], [x + round + 0.45, tall * 0.28, z], [x + round * 0.86, tall * 0.26, z]], 0.16, { segments: 14, sides: 8 });
    for (const [yaw, up] of [[-0.55, 0.64], [0.35, 0.72], [-1, 0.32], [2.4, 0.6], [-2.4, 0.6], [3.1, 0.36]] as const) onRound(to, [x, tall * up, z], round * (up > 0.6 ? 0.9 : 0.97), yaw, up > 0.6 ? 0.3 : -0.12).window([0.6, 0.6], [0, 0, 0.02], { shape: "round", frame: house.trim });
    for (let i = 0; i < 9; i++) { const yaw = (i / 9) * Math.PI * 2 + 0.2; onRound(to, [x, tall * 0.5 + 0.02, z], round * 1.01, yaw).ball(house.roof, [0.2, 0.2, 0.1], [0, 0, 0.05], { sides: 7, bare: true, fine: true }); }
    porch(to, doorAt, 0.62, house);
    signOnPosts(to, house);
  },
  igloo: (to, house, { width, height, doorAt }) => {
    const [round, tall, z] = [Math.min(2.2, width * 0.5), height * 0.86, -0.75];
    const dome = Array.from({ length: 8 }, (_, i): Pair => { const angle = (i / 7) * (Math.PI / 2); return [Math.cos(angle) * round, Math.sin(angle) * tall]; });
    const line = shade(house.wall, 0.8);
    to.turned(house.wall, dome, [0, 0, z], { sides: 24 });
    for (let row = 1; row < 5; row++) {
      const angle = (row / 7) * (Math.PI / 2);
      const [out, up, next] = [Math.cos(angle) * round, Math.sin(angle) * tall, ((row - 0.5) / 7) * (Math.PI / 2)];
      to.ring(line, [out + 0.005, 0.028], [0, up, z], { turn: [Math.PI / 2, 0, 0], sides: 24, bare: true });
      for (let i = 0; i < 12; i++) onRound(to, [0, Math.sin(next) * tall, z], Math.cos(next) * round, ((i + (row % 2) / 2) / 12) * Math.PI * 2, next * 0.86).slab(line, [0.045, tall * 0.21, 0.05], [0, 0, 0], { bare: true, fine: true });
    }
    const brim = 0.62 * (Math.PI / 2);
    to.turned(house.roof, [[Math.cos(brim) * round + 0.1, Math.sin(brim) * tall], [Math.cos(brim * 1.25) * round + 0.12, Math.sin(brim * 1.25) * tall + 0.14], [round * 0.12, tall + 0.24], [0, tall + 0.26]], [0, 0, z], { sides: 20 });
    to.ring(house.trim, [Math.cos(brim) * round + 0.08, 0.16], [0, Math.sin(brim) * tall + 0.02, z], { turn: [Math.PI / 2, 0, 0], sides: 22 }).ball(house.trim, [0.6, 0.56, 0.6], [0, tall + 0.46, z], { sides: 10 });
    const tunnel = to.within([doorAt, 0, 0.75]);
    tunnel.sawn(house.wall, archOutline(1.72, 2.2), 1.3, [0, 0, 0.08]);
    for (const deep of [-0.25, 0.2]) tunnel.sawn(line, archOutline(1.75, 2.215), 0.04, [0, 0, deep], { bare: true, fine: true });
    if (doorAt) onRound(to, [0, tall * 0.36, z], round * 0.94, -Math.sign(doorAt) * 0.5, 0.42).window([0.7, 0.7], [0, 0, 0.02], { shape: "round", frame: house.door });
    for (const yaw of [2.2, -2.2]) onRound(to, [0, tall * 0.36, z], round * 0.94, yaw, 0.42).window([0.6, 0.6], [0, 0, 0.02], { shape: "round", frame: house.door });
    to.mark(CHIMNEY, [round * 0.62, tall * 0.92, z - 0.5]).tube(IRON, [0.11, 0.11, 1], [round * 0.62, tall * 0.62, z - 0.5], { sides: 8 }).tube(IRON, [0.05, 0.2, 0.14], [round * 0.62, tall * 0.62 + 0.55, z - 0.5], { sides: 8 });
    const snow = "#f4f7f8";
    for (const [px, pz, size] of [[-width * 0.45, 0.9, 0.9], [width * 0.48, -0.4, 0.8], [-width * 0.3, 1.35, 0.6]] as const) to.turned(snow, [[size, 0], [size * 0.8, size * 0.2], [size * 0.4, size * 0.36], [0, size * 0.42]], [px, 0, pz], { sides: 10 });
    doorway(to, doorAt, house, { height: 1.82 });
    signOnPosts(to, house);
  },
  treehouse: (to, house, { width, height, doorAt, chance }) => {
    const [x, z] = [doorAt * 0.62, 0.05];
    const floor = Math.max(2.65, height * 0.72);
    const bark = "#8d6242";
    to.turned(bark, [[1.65, 0], [1.28, 0.28], [1.08, 0.9], [0.98, floor], [0.8, floor + 2.6]], [x, 0, z], { sides: 14 });
    for (let i = 0; i < 6; i++) { const yaw = i * 1.05 + 0.5; to.ball(bark, [0.6, 0.55, 1.1], [x + Math.sin(yaw) * 1.35, 0.1, z + Math.cos(yaw) * 1.35], { turn: [0, yaw, 0], sides: 8 }); }
    for (let i = 0; i < 6; i++) onRound(to, [x, 1 + chance.between(0, floor - 1.4), z], 1.06, i * 1.05 - 0.9).slab(shade(bark, 0.76), [0.05, chance.between(0.4, 0.9), 0.05], [0, 0, 0], { bare: true, fine: true });
    const crowns: readonly (readonly [Triple, number, string])[] = [[[0.9, 3.1, -1], 3, DARK_LEAF], [[-1.4, 3.3, -1.1], 2.7, LEAF], [[0, 4.2, -0.9], 3, LEAF], [[1.7, 2.3, -0.2], 1.9, LEAF], [[-1.9, 2.4, -0.5], 1.7, DARK_LEAF], [[0.5, 4.9, -0.5], 2.1, LIGHT_LEAF], [[-1.1, 4.4, -0.2], 1.6, LIGHT_LEAF]];
    for (const [[cx, cy, cz], size, color] of crowns) to.ball(color, [size, size * 0.82, size * 0.92], [cx, floor + cy - 1, cz], { sides: 11 });
    to.crate(WOOD, [width * 0.96, 0.18, 3.3], [0, floor, 0.1]);
    for (const side of SIDES) to.crate(DARK_WOOD, [0.16, 1.5, 0.16], [x + side * 1.15, floor - 0.6, 1.1], { turn: [0, 0, side * 0.6] });
    const cabin = to.within([width * 0.06, floor + 0.08, 0.1]);
    cabin.crate(house.wall, [2.7, 1.75, 2.2], [0, 0.88, 0]);
    for (let i = 1; i < 6; i++) cabin.slab(shade(house.wall, 0.84), [2.72, 0.035, 2.22], [0, i * 0.3, 0], { bare: true, fine: true });
    pitched(cabin.within([0, 1.7, 0]), { slope: swoop(1.55, 1.15, 3, 1.15), length: 3.2, color: house.roof, gable: house.wall, chance });
    cabin.window([0.72, 0.8], [-0.72, 0.98, 1.12], { frame: house.trim }).window([0.72, 0.8], [0.55, 0.98, 1.12], { frame: house.trim });
    windowBox(cabin, 0.55, 0.44, 1.26, 0.9, chance);
    for (let i = 0; i < 7; i++) to.crate(house.trim, [0.09, 0.62, 0.09], [(i / 6 - 0.5) * width * 0.92, floor + 0.38, 1.68], { fine: true });
    to.crate(house.trim, [width * 0.96, 0.1, 0.12], [0, floor + 0.7, 1.68]);
    const ladder = to.within([-width * 0.36, 0, 1.78], [-0.1, 0, 0]);
    for (const side of SIDES) ladder.crate(WOOD, [0.09, floor + 0.5, 0.09], [side * 0.26, floor / 2 + 0.2, 0]);
    for (let i = 0; i < 7; i++) ladder.slab(shade(WOOD, 0.85), [0.5, 0.07, 0.07], [0, 0.3 + (i * floor) / 7, 0]);
    to.bent("#cdb48a", [[-width * 0.12, floor, 1.5], [-width * 0.12, 1.3, 1.5]], 0.025, { segments: 2, sides: 4 }).ring(IRON, [0.3, 0.11], [-width * 0.12, 1, 1.5], { sides: 12 });
    porch(to, doorAt, 0.6, { ...house, wall: bark });
    if (house.sign) to.board(house.sign, house.trim, [Math.min(2.6, width * 0.62), 0.56, 0.12], [0, floor - 0.12, 1.86]);
  },
  ship: (to, house, { width, height, doorAt, chance }) => {
    const [long, deep, z] = [width * 1.2, 1.35, 0.1];
    const deck = 2.25;
    const hull = hullShape(long, deep, deck);
    to.put(hull, house.wall, [0, 0.12, z]);
    for (const [up, thick, color] of [[1.16, 0.12, house.trim], [0.7, 0.09, shade(house.wall, 0.8)]] as const) for (const side of SIDES) to.bent(color, Array.from({ length: 9 }, (_, i): Triple => { const t = i / 8; const { beam, top } = stationOf(t, deep, deck); return [(t - 0.5) * long, 0.12 + top * up * 0.86, z + side * beam * (up > 1 ? 1.02 : 0.99)]; }), thick, { segments: 12, sides: 6 });
    for (const x of [-0.26, 0.2]) to.crate(DARK_WOOD, [0.24, 0.55, 2.3], [x * long, 0.2, z]);
    to.crate(WOOD, [long * 0.72, 0.1, deep * 1.7], [0.1, deck * 0.98, z]);
    const cabin = to.within([long * 0.27, deck, z]);
    cabin.crate(house.wall, [1.55, 1.25, 2], [0, 0.6, 0]).crate(house.roof, [1.85, 0.16, 2.3], [0, 1.28, 0]).window([0.46, 0.5], [-0.34, 0.66, 1.02], { frame: house.trim }).window([0.46, 0.5], [0.34, 0.66, 1.02], { frame: house.trim });
    for (const x of [-0.8, -0.27, 0.27, 0.8]) cabin.crate(house.trim, [0.08, 0.42, 0.08], [x, 1.56, 1.05], { fine: true });
    cabin.crate(house.trim, [1.8, 0.09, 0.1], [0, 1.78, 1.05]);
    const [mastX, tall] = [-long * 0.13, height + 1.5];
    to.tube(DARK_WOOD, [0.08, 0.12, tall], [mastX, deck + tall / 2, z], { sides: 8 });
    const sail = (wide: number, high: number, y: number) => {
      const cloth = new THREE.PlaneGeometry(wide, high, 6, 4);
      const points = cloth.getAttribute("position");
      for (let i = 0; i < points.count; i++) { const [u, v] = [points.getX(i) / wide, points.getY(i) / high]; points.setZ(i, (0.25 - u * u) * 1.7 * (0.75 - v * 0.5)); }
      const back = cloth.clone(); back.index!.array.reverse();
      cloth.computeVertexNormals(); back.translate(0, 0, -0.05).computeVertexNormals();
      to.put(cloth, house.roof, [mastX, y, z + 0.12]).put(back, shade(house.roof, 0.85), [mastX, y, z + 0.12]).tube(DARK_WOOD, [0.05, 0.05, wide + 0.3], [mastX, y + high / 2, z + 0.1], { turn: [0, 0, Math.PI / 2], sides: 6 });
    };
    sail(2.3, tall * 0.4, deck + tall * 0.36); sail(1.6, tall * 0.25, deck + tall * 0.74);
    to.tube(house.trim, [0.32, 0.24, 0.3], [mastX, deck + tall * 0.93, z], { sides: 10 });
    flag(to, house.door, [mastX, deck + tall, z], 0.6);
    to.bent(DARK_WOOD, [[-long * 0.46, deck + 0.5, z], [-long * 0.6, deck + 0.95, z]], 0.07, { segments: 2 }).bent("#e8dcc0", [[-long * 0.59, deck + 0.92, z], [mastX, deck + tall * 0.92, z]], 0.02, { segments: 2, sides: 4, fine: true }).bent("#e8dcc0", [[long * 0.3, deck + 1.3, z], [mastX, deck + tall * 0.92, z]], 0.02, { segments: 2, sides: 4, fine: true });
    for (const x of [-0.27, -0.12, 0.03]) to.window([0.4, 0.4], [x * long, 1.42, z + deep * 0.985], { shape: "round", frame: BRASS, awake: chance.roll() < 0.8, bars: false });
    to.ring(IRON, [0.2, 0.05, Math.PI], [-long * 0.37, 0.95, z + 1.18], { turn: [0, 0, Math.PI], sides: 10 }).slab(IRON, [0.07, 0.62, 0.07], [-long * 0.37, 1.12, z + 1.18]);
    porch(to, doorAt, 0.4, house);
    signOnPosts(to, house);
  },
  rocket: (to, house, { height, doorAt }) => {
    const [x, z, tall] = [doorAt * 0.55, -0.02, height * 1.22];
    const round = 1.34;
    const base = 0.75;
    to.turned(IRON, [[0.55, 0.3], [0.9, 0.05], [1, 0.05], [0.8, base + 0.1]], [x, 0, z], { sides: 16 });
    to.turned(house.wall, [[round * 0.72, base], [round * 0.95, base + tall * 0.18], [round, base + tall * 0.42], [round * 0.92, base + tall * 0.7], [round * 0.7, base + tall * 0.9]], [x, 0, z], { sides: 22 });
    to.turned(house.roof, [[round * 0.74, 0], [round * 0.6, 0.5], [round * 0.34, 1.05], [round * 0.1, 1.42], [0, 1.5]], [x, base + tall * 0.89, z], { sides: 22 }).ball(BRASS, [0.26, 0.26, 0.26], [x, base + tall * 0.89 + 1.55, z], { sides: 8 });
    for (const up of [0.12, 0.66]) to.ring(house.trim, [round * (up > 0.5 ? 0.945 : 0.9), 0.07], [x, base + tall * up, z], { turn: [Math.PI / 2, 0, 0], sides: 22 });
    const fin: readonly Pair[] = [[0, 0.5], [0, 2.1], [0.42, 1.55], [0.92, 0.45], [1, -0.72], [0.62, -0.72], [0.45, 0.1]];
    for (const yaw of [Math.PI / 2, -Math.PI / 2, Math.PI]) to.within([x, base, z], [0, yaw - Math.PI / 2, 0]).sawn(house.roof, fin, 0.2, [round * 0.8, 0, 0]);
    for (const [yaw, up] of [[-0.35, 0.36], [0, 0.6], [2.6, 0.5], [-1.9, 0.55]] as const) onRound(to, [x, base + tall * up, z], round * (up > 0.55 ? 0.965 : 0.985), yaw).window([0.7, 0.7], [0, 0, 0.02], { shape: "round", frame: house.trim, bars: false });
    const gantry = to.within([x - 1.95, 0, -0.2]);
    for (const side of SIDES) gantry.crate(BRICK, [0.12, tall * 0.8, 0.12], [side * 0.3, tall * 0.4, 0]);
    for (let i = 0; i < 6; i++) gantry.slab(BRICK, [0.74, 0.07, 0.07], [0, 0.4 + i * tall * 0.13, 0], { turn: [0, 0, i % 2 ? 0.55 : -0.55] });
    gantry.crate(shade(BRICK, 0.8), [1.2, 0.12, 0.7], [0.32, tall * 0.8, 0]);
    to.tube("#b9b2a6", [2.05, 2.15, 0.12], [x * 0.5, 0.06, -0.35], { sides: 22 }).mark(CHIMNEY, [x - 0.9, 0.3, z - 0.9]);
    porch(to, doorAt, 0.55, house);
    signOnPosts(to, house);
  },
  pumpkin: (to, house, { width, height, doorAt }) => {
    const [round, tall, z, x] = [Math.min(2.25, width * 0.52), height * 1.04, -0.5, 0];
    const profile = Array.from({ length: 11 }, (_, i): Pair => { const angle = -1.02 + (i / 10) * 2.4; return [Math.cos(angle) * round, tall * 0.46 + Math.sin(angle) * tall * 0.54]; });
    to.put(ribbedShape(profile, 10, 0.17), house.wall, [x, 0, z]);
    for (let i = 0; i < 10; i++) to.bent(shade(house.wall, 0.72), profile.map(([out, y]): Triple => [x + Math.sin((i + 0.5) * 0.2 * Math.PI) * out * 0.845, y, z + Math.cos((i + 0.5) * 0.2 * Math.PI) * out * 0.845]), 0.045, { segments: 10, sides: 4, bare: true, fine: true });
    to.turned(house.roof, [[0.62, 0], [0.34, 0.12], [0.24, 0.55], [0.3, 0.8], [0, 0.82]], [x, tall * 0.94, z], { sides: 9, turn: [0.08, 0, -0.16] });
    for (const [yaw, size] of [[0.4, 1], [2.4, 1.1], [-1.5, 0.9]] as const) to.within([x, tall * 0.98, z], [0, yaw, 0]).ball(house.roof, [0.72 * size, 0.12, 1.1 * size], [0, 0.02, 0.72], { turn: [0.32, 0, 0], sides: 8 });
    to.bent(house.roof, [[0.2, tall * 1.05, z + 0.2], [0.8, tall * 1.22, z + 0.6], [1.25, tall * 1.02, z + 0.7], [1.45, tall * 1.16, z + 0.8], [1.7, tall * 0.98, z + 0.8]], 0.055, { segments: 16, sides: 5 });
    const eye = (yaw: number, up: number, size: number) => { const face = onRound(to, [x, tall * up, z], round * 0.965, yaw, up > 0.5 ? 0.28 : -0.05); face.put(new THREE.CylinderGeometry(size * 0.68, size * 0.68, 0.16, 3).rotateX(Math.PI / 2).rotateZ(Math.PI), house.trim).pane([size, size], [0, 0, 0.09], { shape: "triangle" }); };
    const away = -Math.sign(doorAt || 1);
    eye(away * 0.72, 0.64, 0.72); eye(away * -0.02, 0.68, 0.72); eye(away * 0.37, 0.5, 0.34);
    for (const yaw of [2.2, -2.2, 3.14]) onRound(to, [x, tall * 0.55, z], round * 0.98, yaw, 0.12).window([0.62, 0.62], [0, 0, 0.02], { shape: "round", frame: house.trim });
    to.bent(LEAF, [[-width * 0.52, 0.08, 1], [-width * 0.42, 0.22, 1.45], [-width * 0.25, 0.08, 1.5], [-width * 0.12, 0.2, 1.65]], 0.05, { segments: 10, sides: 5 }).ball(LEAF, [0.6, 0.1, 0.42], [-width * 0.4, 0.2, 1.5], { sides: 7 });
    to.put(ribbedShape([[0.12, 0.02], [0.34, 0.14], [0.36, 0.28], [0.2, 0.44], [0, 0.46]], 7, 0.12, 14), house.wall, [-width * 0.47, 0, 1.2]).tube(house.roof, [0.05, 0.07, 0.16], [-width * 0.47, 0.52, 1.2], { sides: 5 });
    porch(to, doorAt, 0.62, house);
    signOnPosts(to, house);
  },
  boot: (to, house, { width, height, doorAt, chance }) => {
    const [x, z, tall] = [doorAt * 0.86, -0.02, height * 1.02];
    const toe = x - width * 0.56;
    const middle = (x + toe) / 2;
    const long = x + 1.2 - (toe - 0.75);
    to.turned(DARK_WOOD, [[1, 0], [1.02, 0.1], [1, 0.3]], [middle, 0, z], { size: [long / 2 + 0.08, 1, 1.38], sides: 22 }).crate(shade(DARK_WOOD, 0.8), [1.5, 0.34, 2.1], [x + 0.25, 0.17, z]);
    to.turned(house.wall, [[1, 0], [0.99, 0.35], [0.86, 0.8], [0.52, 1.1], [0, 1.2]], [middle, 0.28, z], { size: [long / 2, 1.2, 1.28], sides: 22 });
    to.turned(house.wall, [[1.22, 0], [1.12, tall * 0.3], [1.08, tall * 0.62], [1.24, tall]], [x, 0.28, z], { sides: 20 }).ring(house.trim, [1.25, 0.14], [x, tall + 0.26, z], { turn: [Math.PI / 2, 0, 0], sides: 20 });
    to.turned(shade(house.wall, 0.82), [[0.72, 0], [0.7, 0.12], [0.42, 0.42], [0, 0.5]], [toe + 0.25, 0.86, z], { size: [1, 1, 1.24], sides: 14, turn: [0, 0, 0.35] });
    cone(to, house.roof, 1.62, 1.75, [x, tall + 0.3, z], 18);
    chimney(to, [x + 0.55, tall + 0.75, z - 0.4], 0.95);
    for (let i = 0; i < 4; i++) for (const side of SIDES) onRound(to, [x, tall * (0.42 + i * 0.12) + 0.28, z], 1.13, -0.95).crate(house.trim, [0.78, 0.1, 0.08], [0, 0, 0], { turn: [0, 0, side * 0.42], fine: i % 2 === 1 });
    const bow = onRound(to, [x, tall * 0.9 + 0.28, z], 1.24, -0.95);
    for (const side of SIDES) bow.ring(house.trim, [0.25, 0.055], [side * 0.25, 0.05, 0.06], { turn: [0, 0, 0], size: [1, 0.72, 1], sides: 10 }).bent(house.trim, [[0, 0, 0.08], [side * 0.16, -0.22, 0.12], [side * 0.3, -0.48, 0.06]], 0.045, { segments: 4, sides: 5 });
    bow.ball(house.trim, [0.18, 0.18, 0.18], [0, 0.02, 0.08], { sides: 7 });
    to.window([0.62, 0.62], [middle - 0.32, 1.02, z + 1.24], { shape: "round", frame: house.trim });
    for (const [yaw, up] of [[-0.1, 0.74], [2.2, 0.6], [1.5, 0.75]] as const) onRound(to, [x, tall * up + 0.28, z], 1.1, yaw).window([0.62, 0.78], [0, 0, 0.02], { shape: "arched", frame: house.trim, awake: chance.roll() < 0.8 });
    porch(to, doorAt, 0.42, house);
    signOnPosts(to, house);
  },
};

/** How wide and how high a ship is at a share of its length, from bow to stern. */
const stationOf = (t: number, beam: number, height: number) => ({ beam: beam * Math.min(1, Math.sin(Math.min(1, t * 1.9 + 0.04) * (Math.PI / 2)) ** 0.8) * (t > 0.8 ? 1 - (t - 0.8) * 0.9 : 1), top: height * (1 + 0.32 * (1 - Math.min(1, t * 2.4)) ** 2 + 0.16 * Math.max(0, t - 0.6)), keel: 0.75 * Math.max(0, 1 - t * 4.2) ** 1.5 * height * 0.6 });
export const hullShape = (long: number, beam: number, height: number, [stations, around]: Pair = [12, 8]) => {
  const points: number[] = [];
  const index: number[] = [];
  for (let i = 0; i <= stations; i++) {
    const t = i / stations;
    const { beam: wide, top, keel } = stationOf(t, beam, height);
    for (let j = 0; j <= around; j++) { const v = (j / around) * 2 - 1; const out = Math.min(1, (Math.abs(v) * 1.75) ** 0.6); points.push((t - 0.5) * long, keel + (top - keel) * Math.max(0, (Math.abs(v) - 0.32) / 0.68), Math.sign(v) * wide * out); }
  }
  for (let i = 0; i < stations; i++) for (let j = 0; j < around; j++) { const a = i * (around + 1) + j; index.push(a, a + around + 1, a + 1, a + 1, a + around + 1, a + around + 2); }
  for (const end of [0, stations]) for (let j = 1; j < around; j++) { const a = end * (around + 1); index.push(...(end ? [a, a + j + 1, a + j] : [a, a + j, a + j + 1])); }
  const shape = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(points, 3)).setIndex(index);
  shape.computeVertexNormals();
  return shape;
};
export const ribbedShape = (profile: readonly Pair[], ribs: number, depth: number, sides = 40) => {
  const shape = turnedShape(profile, sides);
  const points = shape.getAttribute("position");
  for (let i = 0; i < points.count; i++) { const [x, z] = [points.getX(i), points.getZ(i)]; const k = 1 - depth * (1 - Math.abs(Math.cos((Math.atan2(x, z) * ribs) / 2)) ** 0.6); points.setXYZ(i, x * k, points.getY(i), z * k); }
  shape.computeVertexNormals();
  return shape;
};

export interface HouseSize { readonly width: number; readonly height: number; /** The same seed gives the same small differences. */ readonly seed?: number | string; /** Where the door is, from the middle: a quarter of the width to the right unless told otherwise. */ readonly doorAt?: number }
/** Stands on y = 0, centred on x, with its front towards +z. */
export const layHouse = (to: Carving, house: House, { width, height, seed = 0, doorAt = width / 4 }: HouseSize) => BUILDS[house.style](to, house, { width, height, doorAt, chance: chanceFor("house", house.style, seed) });
export const houseModel = (house: House, size: HouseSize): THREE.Object3D => { const to = Carving.start(); layHouse(to, house, size); return to.done(); };
