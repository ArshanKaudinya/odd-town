/** Houses as they are seen from far away: every kind in few and simple solids, of the same size and in the same place as the real one. */
import * as THREE from "three";
import { shade } from "../../render/src/colors.ts";
import type { House, HouseStyle } from "../src/house.ts";
import type { Hex } from "../src/paint.ts";
import type { Carving, Pair, Triple } from "./carving.ts";
import { BRASS, BRICK, DARK_LEAF, DARK_WOOD, FRONT_WALL, frontWindows, hullShape, IRON, LEAF, onRound, ribbedShape, STONE, WOOD, type HouseSize } from "./houses.ts";

const SIDES = [-1, 1] as const;
/** What is stronger than this is toned down, as air does over a distance. */
const LOUD = 0.42;
const quiet = (color: Hex): Hex => {
  const { r, g, b } = new THREE.Color(color).convertLinearToSRGB();
  const [most, least] = [Math.max(r, g, b), Math.min(r, g, b)];
  const strength = most - least;
  if (strength <= LOUD) return color;
  const kept = (LOUD + (strength - LOUD) * 0.35) / strength;
  const middle = (r + g + b) / 3;
  const [red, green, blue] = [r, g, b].map((one) => THREE.MathUtils.lerp(middle, one, kept)) as [number, number, number];
  return `#${new THREE.Color(red, green, blue).convertSRGBToLinear().getHexString()}`;
};

type Size = Required<Omit<HouseSize, "seed">>;
interface Colors { readonly wall: string; readonly roof: string; readonly door: string; readonly trim: string; readonly sign: string }
const sheet = (to: Carving, color: string, [w, h]: Pair, at: Triple) => to.put(new THREE.PlaneGeometry(w, h), color, at, { bare: true });
const opening = (to: Carving, { trim }: Colors, [w, h]: Pair, [x, y, z]: Triple, isRound = false) => {
  if (isRound) to.put(new THREE.CircleGeometry((w + 0.26) / 2, 9), trim, [x, y, z + 0.05], { bare: true }); else sheet(to, trim, [w + 0.24, h + 0.24], [x, y, z + 0.05]);
  to.pane([w, h], [x, y, z + 0.1], { shape: isRound ? "round" : "square" });
};
const door = (to: Carving, colors: Colors, x: number, z = FRONT_WALL) => { sheet(to, colors.trim, [1.3, 2.08], [x, 1.04, z + 0.06]); sheet(to, colors.door, [0.98, 1.9], [x, 0.95, z + 0.12]); to.slab(STONE, [1.5, 0.15, 0.6], [x, 0.075, z + 0.35], { bare: true }); };
/** A door in front of a round wall. */
const porch = (to: Carving, colors: Colors, x: number) => { to.slab(shade(colors.wall, 0.94), [1.42, 2.1, 0.7], [x, 1.05, FRONT_WALL - 0.35]).sawn(colors.roof, [[-0.95, 0], [0.95, 0], [0, 0.62]], 0.95, [x, 2.06, FRONT_WALL - 0.3]); door(to, colors, x); };
/** The ridge runs from the front to the back. Its slopes hang a little. */
const gable = (half: number, rise: number): Pair[] => [[-half, 0], [half, 0], [half * 0.5, rise * 0.42], [0, rise], [-half * 0.5, rise * 0.42]];
const along: { readonly turn: Triple } = { turn: [0, Math.PI / 2, 0] };
const spire = (to: Carving, color: string, radius: number, height: number, at: Triple, sides = 8) => to.cone(color, [radius, height, sides], [at[0], at[1] + height / 2, at[2]]);
const flag = (to: Carving, color: string, [x, y, z]: Triple) => { to.slab(IRON, [0.06, 0.9, 0.06], [x, y + 0.45, z], { bare: true }).slab(color, [0.62, 0.34, 0.05], [x + 0.32, y + 0.7, z], { bare: true }); };
const chimney = (to: Carving, color: string, [x, y, z]: Triple, height: number) => to.slab(color, [0.62, height, 0.62], [x, y + height / 2, z]);
const board = (to: Carving, { sign, trim }: Colors, width: number, at: Triple) => { if (sign) to.slab(trim, [width, 0.56, 0.12], at); };

const SHAPES: Record<HouseStyle, (to: Carving, colors: Colors, size: Size) => void> = {
  cottage: (to, colors, { width, height, doorAt }) => {
    const [deep, wide, walls] = [3.9, width * 0.94, height * 0.92];
    const middle = FRONT_WALL - deep / 2;
    to.slab(colors.wall, [wide, walls, deep], [0, walls / 2, middle]).sawn(colors.wall, gable(deep / 2, width * 0.44), wide, [0, walls - 0.1, middle], along).sawn(colors.roof, gable(deep / 2 + 0.42, width * 0.5), wide + 0.3, [0, walls + 0.02, middle], along);
    for (const { x, wide: across } of frontWindows(width, doorAt)) opening(to, colors, [across, 1], [x, 1.42, FRONT_WALL]);
    const dormer = to.within([-Math.sign(doorAt || 1) * width * 0.2, walls + width * 0.09, FRONT_WALL - 0.55]);
    dormer.slab(colors.wall, [1.05, 0.95, 1.5], [0, 0.35, -0.4]).sawn(colors.roof, gable(0.78, 0.6), 1.7, [0, 0.8, -0.4]);
    opening(dormer, colors, [0.56, 0.56], [0, 0.36, 0.36], true);
    chimney(to, BRICK, [width * 0.27, walls + width * 0.2, middle - 0.35], 1.3);
    door(to, colors, doorAt);
    board(to, colors, width * 0.78, [0, walls + 0.12, FRONT_WALL + 0.66]);
  },
  shop: (to, colors, { width, height, doorAt }) => {
    const deep = 4.1;
    const middle = FRONT_WALL - deep / 2;
    const [half, rise] = [width / 2 + 0.06, width * 0.16];
    to.slab(colors.wall, [width, height, deep], [0, height / 2, middle]).sawn(colors.roof, gable(deep / 2 - 0.05, width * 0.27), width - 0.1, [0, height, middle - 0.2], along)
      .sawn(colors.wall, [[-half, -0.1], [half, -0.1], [half, 0.42], [half * 0.55, 0.5 + rise * 0.5], [0, 0.42 + rise * 1.3], [-half * 0.55, 0.5 + rise * 0.5], [-half, 0.42]], 0.3, [0, height, FRONT_WALL - 0.12]);
    sheet(to, colors.trim, [width + 0.2, 0.16], [0, height + 0.02, FRONT_WALL + 0.12]);
    if (height > 3.5) for (const x of [-1, 0, 1]) opening(to, colors, [0.6, height - 3.2], [x * width * 0.3, height - (height - 2.8) / 2, FRONT_WALL]);
    opening(to, { ...colors, trim: colors.door }, [width * 0.46, 1.12], [-Math.sign(doorAt || 1) * width * 0.21, 1.12, FRONT_WALL]);
    const awning = to.within([0, 2.22, FRONT_WALL], [0.62, 0, 0]);
    awning.slab(colors.roof, [width - 0.1, 0.07, 0.84], [0, 0, 0.42]);
    for (const x of [-0.36, -0.12, 0.12, 0.36]) awning.slab(colors.trim, [width * 0.11, 0.09, 0.86], [x * width, 0, 0.42], { bare: true });
    door(to, colors, doorAt);
    board(to, colors, width * 0.86, [0, 2.6, FRONT_WALL + 0.12]);
  },
  townhouse: (to, colors, { width, height, doorAt }) => {
    const deep = 4.2;
    const middle = FRONT_WALL - deep / 2;
    to.slab(colors.wall, [width * 0.96, height, deep], [0, height / 2, middle]).sawn(colors.roof, [[-width * 0.47, 0], [width * 0.47, 0], [0, width * 0.5]], deep - 0.1, [0, height, middle - 0.1]);
    const [steps, tread, riser] = [3, (width * 0.5) / 3.4, (width * 0.62) / 3];
    const stairs = Array.from({ length: steps }, (_, i): Pair[] => [[width / 2 - i * tread, i * riser], [width / 2 - i * tread, (i + 1) * riser]]).flat();
    to.sawn(colors.wall, [[-width / 2, -0.1], [width / 2, -0.1], ...stairs, ...[...stairs].reverse().map(([x, y]): Pair => [-x, y])], 0.34, [0, height, FRONT_WALL - 0.13]);
    for (let i = 0; i < steps; i++) sheet(to, colors.trim, [(width / 2 - i * tread) * 2, 0.15], [0, height + (i + 1) * riser - 0.05, FRONT_WALL + 0.07]);
    opening(to, colors, [0.62, 0.95], [0, height + width * 0.2, FRONT_WALL + 0.04]);
    const floors = Math.max(1, Math.floor((height - 2.7) / 1.25));
    for (let floor = 0; floor < floors; floor++) for (const x of [-1, 0, 1]) opening(to, colors, [0.58, 0.88], [x * width * 0.3, 3.35 + floor * 1.25, FRONT_WALL]);
    for (const { x, wide } of frontWindows(width, doorAt)) opening(to, colors, [wide, 1.1], [x, 1.5, FRONT_WALL]);
    chimney(to, BRICK, [width * 0.24, height + width * 0.18, middle - 0.7], 1.6);
    door(to, colors, doorAt);
    board(to, colors, width * 0.84, [0, 2.45, FRONT_WALL + 0.14]);
  },
  tower: (to, colors, { width, height, doorAt }) => {
    const [radius, x, tall] = [Math.min(1.55, width * 0.4), doorAt * 0.5, height * 1.12];
    const z = FRONT_WALL - radius - 0.08;
    to.turned(colors.wall, [[radius + 0.1, 0], [radius * 0.92, tall * 0.8], [radius * 1.12, tall * 0.9], [radius * 1.12, tall]], [x, 0, z], { sides: 10 }).turned(colors.trim, [[radius * 0.98, tall * 0.42], [radius * 0.98, tall * 0.47]], [x, 0, z], { sides: 10, bare: true });
    spire(to, colors.roof, radius * 1.4, radius * 1.9, [x, tall - 0.06, z], 10);
    flag(to, colors.door, [x, tall + radius * 1.8, z]);
    for (const [yaw, up] of [[-0.45, 0.33], [0.42, 0.57], [-0.35, 0.7]] as const) opening(onRound(to, [x, tall * up, z], radius * 0.96, yaw), colors, [0.5, 0.8], [0, 0, 0]);
    if (Math.abs(doorAt) > 0.5) {
      const [turret, low] = [-Math.sign(doorAt) * 1.35, height * 0.62];
      to.tube(colors.wall, [0.74, 0.8, low], [turret, low / 2, 0.45], { sides: 8 });
      spire(to, colors.roof, 1.02, 1.35, [turret, low - 0.04, 0.45]);
      opening(to, colors, [0.44, 0.66], [turret, low * 0.68, 1.2]);
    }
    porch(to, colors, doorAt);
  },
  barn: (to, colors, { width, height, doorAt }) => {
    const [deep, walls, half] = [4.4, height * 0.82, width * 0.49];
    const middle = FRONT_WALL - deep / 2;
    const slope = (grown: number): Pair[] => [[-half - grown, 0], [half + grown, 0], [half * 0.72, width * 0.3], [0, width * 0.5], [-half * 0.72, width * 0.3]];
    to.slab(colors.wall, [half * 2, walls, deep], [0, walls / 2, middle]).sawn(colors.wall, slope(0), deep, [0, walls - 0.06, middle]).sawn(colors.roof, slope(0.24), deep + 0.1, [0, walls + 0.1, middle - 0.24]);
    const [x, across] = [-Math.sign(doorAt || 1) * width * (doorAt ? 0.23 : 0.33), doorAt ? 1.7 : 0.9];
    sheet(to, colors.trim, [across + 0.16, 2], [x, 1.02, FRONT_WALL + 0.05]);
    for (const side of SIDES) sheet(to, shade(colors.wall, 0.8), [across * 0.42, 1.72], [x + side * across * 0.24, 1.02, FRONT_WALL + 0.1]);
    opening(to, colors, [0.92, 0.82], [0, walls + width * 0.12, FRONT_WALL]);
    const silo = to.within([-width * 0.5 - 0.05, 0, middle - deep * 0.32]);
    silo.tube("#d6cdbb", [0.72, 0.76, walls + 1.7], [0, (walls + 1.7) / 2, 0], { sides: 9 }).turned(colors.roof, [[0.8, 0], [0.5, 0.62], [0, 0.8]], [0, walls + 1.7, 0], { sides: 9 });
    door(to, colors, doorAt);
    board(to, colors, width * 0.72, [0, Math.max(2.35, walls - 0.2), FRONT_WALL + 0.16]);
  },
  castle: (to, colors, { width, height, doorAt }) => {
    const [deep, walls] = [3.4, height * 0.88];
    const middle = FRONT_WALL - 0.1 - deep / 2;
    to.slab(colors.wall, [width * 0.86, walls, deep], [0, walls / 2, middle]);
    for (const x of [-0.24, -0.08, 0.08, 0.24]) to.slab(colors.wall, [0.4, 0.46, 0.4], [x * width, walls + 0.22, FRONT_WALL - 0.24]);
    sheet(to, colors.trim, [width * 0.8, 0.18], [0, walls - 0.06, FRONT_WALL - 0.05]);
    const keep = to.within([-Math.sign(doorAt || 1) * width * 0.08, walls, middle - 0.5]);
    keep.slab(shade(colors.wall, 1.05), [1.7, 1.5, 1.7], [0, 0.75, 0]).put(new THREE.ConeGeometry(1.5, 1.4, 4).rotateY(Math.PI / 4), colors.roof, [0, 2.2, 0]);
    opening(keep, colors, [0.5, 0.8], [0, 0.8, 0.85]);
    flag(keep, colors.door, [0, 2.8, 0]);
    for (const side of SIDES) {
      const [x, z, tall] = [side * width * 0.44, FRONT_WALL - 0.62, walls + (side === Math.sign(doorAt || 1) ? 0.5 : 1.1)];
      to.tube(colors.wall, [0.6, 0.62, tall], [x, tall / 2, z], { sides: 8 });
      spire(to, colors.roof, 0.84, 1.55, [x, tall, z]);
      opening(to, colors, [0.28, 0.66], [x, tall * 0.76, z + 0.58]);
    }
    if (doorAt) opening(to, colors, [0.85, 1.15], [-Math.sign(doorAt) * width * 0.14, 1.45, FRONT_WALL - 0.1]);
    door(to, colors, doorAt, FRONT_WALL - 0.05);
  },
  mushroom: (to, colors, { width, height, doorAt }) => {
    const [x, z, stalk, broad] = [doorAt * 0.35, -0.05, height * 0.78, Math.min(2.55, width * 0.6)];
    to.turned(colors.wall, [[1.52, 0], [1.3, stalk * 0.45], [1.2, stalk + 0.2]], [x, 0, z], { sides: 10 })
      .turned(colors.roof, [[1, 0], [broad, 0.05], [broad * 0.95, 0.62], [broad * 0.5, 1.6], [0, 1.9]], [x, stalk, z], { sides: 12 });
    for (const [yaw, up, size] of [[0.2, 0.62, 0.8], [-0.7, 0.4, 0.62], [1, 0.4, 0.62], [2.4, 0.6, 0.7], [-2.2, 0.62, 0.7], [-0.4, 1, 0.5]] as const) {
      const [out, high, lean] = [Math.cos(up * 1.25) * broad, 0.12 + Math.sin(up * 1.25) * 1.82, Math.atan2(Math.sin(up * 1.25) / 1.8, Math.cos(up * 1.25) / broad)];
      onRound(to, [x, stalk + high, z], out + 0.02, yaw, lean).put(new THREE.CircleGeometry(size / 2, 8), colors.trim, [0, 0, 0.03], { bare: true });
    }
    for (const yaw of [-0.62, -1.9]) opening(onRound(to, [x, stalk * 0.55, z], 1.3, yaw), { ...colors, trim: colors.door }, [0.62, 0.62], [0, 0, 0], true);
    porch(to, colors, doorAt);
  },
  teapot: (to, colors, { height, doorAt }) => {
    const [x, z, tall, round] = [doorAt * 0.32, -0.16, height * 0.92, 1.72];
    to.turned(colors.wall, [[1.1, 0], [round * 0.92, tall * 0.2], [round, tall * 0.46], [round * 0.9, tall * 0.68], [round * 0.58, tall * 0.92]], [x, 0, z], { sides: 12 })
      .turned(colors.trim, [[round * 1.01, tall * 0.44], [round * 1.01, tall * 0.5]], [x, 0, z], { sides: 12, bare: true })
      .turned(colors.roof, [[round * 0.68, -0.04], [round * 0.6, 0.16], [0.12, 0.7]], [x, tall * 0.92, z], { sides: 10 }).ball(colors.roof, [0.46, 0.46, 0.46], [x, tall * 0.92 + 0.84, z], { sides: 6 })
      .bent(colors.wall, [[x - round * 0.85, tall * 0.32, z], [x - round - 0.42, tall * 0.44, z], [x - round - 0.62, tall * 0.72, z], [x - round - 1.02, tall * 0.94, z]], 0.29, { segments: 4, sides: 5 })
      .bent(colors.roof, [[x + round * 0.8, tall * 0.76, z], [x + round + 0.55, tall * 0.82, z], [x + round + 0.8, tall * 0.55, z], [x + round + 0.45, tall * 0.28, z], [x + round * 0.86, tall * 0.26, z]], 0.17, { segments: 6, sides: 4 });
    for (const [yaw, up, lean] of [[-0.55, 0.66, 0.3], [0.4, 0.72, 0.3], [-1, 0.32, -0.12]] as const) opening(onRound(to, [x, tall * up, z], round * (up > 0.6 ? 0.92 : 0.98), yaw, lean), colors, [0.6, 0.6], [0, 0, 0], true);
    porch(to, colors, doorAt);
  },
  igloo: (to, colors, { width, height, doorAt }) => {
    const [round, tall, z] = [Math.min(2.2, width * 0.5), height * 0.86, -0.75];
    const domeAt = (angle: number, out = 0): Pair => [Math.cos(angle) * round + out, Math.sin(angle) * tall];
    to.turned(colors.wall, [0, 0.35, 0.7, 1.05].map((angle) => domeAt(angle)), [0, 0, z], { sides: 12 }).turned(colors.roof, [domeAt(0.95, 0.12), domeAt(1.25, 0.14), [0, tall + 0.26]], [0, 0, z], { sides: 12 });
    for (const angle of [0.28, 0.6]) to.turned(shade(colors.wall, 0.8), [domeAt(angle - 0.02, 0.03), domeAt(angle + 0.02, 0.03)], [0, 0, z], { sides: 12, bare: true });
    to.turned(colors.trim, [domeAt(0.88, 0.1), domeAt(0.92, 0.22), domeAt(1, 0.14)], [0, 0, z], { sides: 12, bare: true }).ball(colors.trim, [0.6, 0.56, 0.6], [0, tall + 0.46, z], { sides: 6 });
    to.sawn(colors.wall, [[-0.86, 0], [0.86, 0], [0.86, 1.4], [0.5, 2.05], [0, 2.25], [-0.5, 2.05], [-0.86, 1.4]], 1.3, [doorAt, 0, 0.83]);
    if (doorAt) opening(onRound(to, [0, tall * 0.36, z], round * 0.95, -Math.sign(doorAt) * 0.5, 0.42), { ...colors, trim: colors.door }, [0.7, 0.7], [0, 0, 0], true);
    door(to, colors, doorAt);
  },
  treehouse: (to, colors, { width, height, doorAt }) => {
    const [x, z, floor, bark] = [doorAt * 0.62, 0.05, Math.max(2.65, height * 0.72), "#8d6242"];
    to.turned(bark, [[1.6, 0], [1.08, 0.9], [0.8, floor + 2]], [x, 0, z], { sides: 7 });
    for (const [at, size, color] of [[[0.9, 3.1, -1], 3, DARK_LEAF], [[-1.4, 3.3, -1.1], 2.7, LEAF], [[0.2, 4.4, -0.8], 3, LEAF]] as const) to.ball(color, [size, size * 0.82, size * 0.92], [at[0], floor + at[1] - 1, at[2]], { sides: 7 });
    to.slab(WOOD, [width * 0.96, 0.18, 3.3], [0, floor, 0.1]);
    sheet(to, colors.trim, [width * 0.96, 0.12], [0, floor + 0.7, 1.74]);
    const cabin = to.within([width * 0.06, floor + 0.08, 0.1]);
    cabin.slab(colors.wall, [2.7, 1.75, 2.2], [0, 0.88, 0]).sawn(colors.roof, gable(1.55, 1.15), 3.2, [0, 1.7, 0], along);
    for (const at of [-0.72, 0.55]) opening(cabin, colors, [0.72, 0.8], [at, 0.98, 1.1]);
    to.slab(WOOD, [0.6, floor + 0.3, 0.09], [-width * 0.36, floor / 2 + 0.15, 1.78], { turn: [-0.1, 0, 0] });
    porch(to, { ...colors, wall: bark }, doorAt);
  },
  ship: (to, colors, { width, height, doorAt }) => {
    const [long, z, deck, mast, tall] = [width * 1.2, 0.1, 2.25, -width * 0.156, height + 1.5];
    to.put(hullShape(long, 1.35, deck, [6, 4]), colors.wall, [0, 0.12, z]).slab(colors.trim, [long * 0.8, 0.14, 2.76], [0.1, 1.5, z], { bare: true }).slab(WOOD, [long * 0.72, 0.1, 2.3], [0.1, deck * 0.98, z], { bare: true });
    const cabin = to.within([long * 0.27, deck, z]);
    cabin.slab(colors.wall, [1.55, 1.25, 2], [0, 0.6, 0]).slab(colors.roof, [1.85, 0.16, 2.3], [0, 1.28, 0]);
    for (const x of SIDES) opening(cabin, colors, [0.44, 0.5], [x * 0.34, 0.66, 1]);
    to.slab(DARK_WOOD, [0.18, tall, 0.18], [mast, deck + tall / 2, z]);
    for (const [wide, high, y] of [[2.3, tall * 0.4, deck + tall * 0.36], [1.6, tall * 0.25, deck + tall * 0.74]] as const) to.sawn(colors.roof, [[-wide / 2, 0], [0, 0.4], [wide / 2, 0], [0, 0.55]], high, [mast, y, z + 0.1], { turn: [Math.PI / 2, 0, 0] });
    flag(to, colors.door, [mast, deck + tall, z]);
    for (const x of [-0.27, -0.12]) opening(to, { ...colors, trim: BRASS }, [0.4, 0.4], [x * long, 1.05, z + 1.36], true);
    porch(to, colors, doorAt);
  },
  rocket: (to, colors, { height, doorAt }) => {
    const [x, z, tall, round, base] = [doorAt * 0.55, -0.02, height * 1.22, 1.34, 0.75];
    to.turned(IRON, [[0.9, 0.05], [0.8, base + 0.1]], [x, 0, z], { sides: 8 })
      .turned(colors.wall, [[round * 0.72, base], [round, base + tall * 0.36], [round * 0.92, base + tall * 0.7], [round * 0.7, base + tall * 0.9]], [x, 0, z], { sides: 11 })
      .turned(colors.roof, [[round * 0.74, 0], [round * 0.48, 0.85], [0, 1.7]], [x, base + tall * 0.89, z], { sides: 11 })
      .turned(colors.trim, [[round * 0.99, base + tall * 0.64], [round * 0.96, base + tall * 0.69]], [x, 0, z], { sides: 11, bare: true });
    for (const yaw of [Math.PI / 2, -Math.PI / 2, Math.PI]) to.within([x, base, z], [0, yaw - Math.PI / 2, 0]).sawn(colors.roof, [[0, 0.5], [0, 2.1], [0.92, 0.45], [1, -0.72], [0.62, -0.72]], 0.2, [round * 0.8, 0, 0]);
    for (const [yaw, up] of [[-0.35, 0.36], [0, 0.58]] as const) opening(onRound(to, [x, base + tall * up, z], round * 0.985, yaw), colors, [0.7, 0.7], [0, 0, 0], true);
    to.slab(BRICK, [0.5, tall * 0.8, 0.12], [x - 1.95, tall * 0.4, -0.2]);
    porch(to, colors, doorAt);
  },
  pumpkin: (to, colors, { width, height, doorAt }) => {
    const [round, tall, z] = [Math.min(2.25, width * 0.52), height * 1.04, -0.5];
    const profile = Array.from({ length: 6 }, (_, i): Pair => { const angle = -1.02 + (i / 5) * 2.4; return [Math.cos(angle) * round, tall * 0.46 + Math.sin(angle) * tall * 0.54]; });
    to.put(ribbedShape(profile, 8, 0.2, 16), colors.wall, [0, 0, z]).tube(colors.roof, [0.28, 0.5, 0.9], [0.1, tall * 0.94 + 0.4, z], { sides: 6, turn: [0, 0, -0.16] }).ball(colors.roof, [1.1, 0.14, 0.72], [0.7, tall * 0.98, z + 0.3], { sides: 6 });
    const away = -Math.sign(doorAt || 1);
    for (const yaw of [0.72, -0.02]) onRound(to, [0, tall * 0.66, z], round * 0.96, away * yaw, 0.28).pane([0.72, 0.72], [0, 0, 0.12], { shape: "triangle" });
    porch(to, colors, doorAt);
  },
  boot: (to, colors, { width, height, doorAt }) => {
    const [x, z, tall] = [doorAt * 0.86, -0.02, height * 1.02];
    const toe = x - width * 0.56;
    const [middle, long] = [(x + toe) / 2, x + 1.95 - toe];
    to.turned(DARK_WOOD, [[1, 0], [1, 0.3]], [middle, 0, z], { size: [long / 2 + 0.08, 1, 1.38], sides: 11, bare: true }).turned(colors.wall, [[1, 0], [0.99, 0.35], [0.7, 1], [0, 1.2]], [middle, 0.28, z], { size: [long / 2, 1.2, 1.28], sides: 11 })
      .turned(colors.wall, [[1.2, 0], [1.08, tall * 0.55], [1.24, tall]], [x, 0.28, z], { sides: 11 }).turned(colors.trim, [[1.28, tall - 0.14], [1.32, tall + 0.1]], [x, 0.28, z], { sides: 11, bare: true });
    spire(to, colors.roof, 1.62, 1.75, [x, tall + 0.3, z], 10);
    chimney(to, BRICK, [x + 0.55, tall + 0.75, z - 0.4], 1);
    for (let i = 0; i < 3; i++) sheet(onRound(to, [x, tall * (0.45 + i * 0.14) + 0.28, z], 1.12, -0.95), colors.trim, [0.8, 0.13], [0, 0, 0.06]);
    opening(to, colors, [0.62, 0.62], [middle - 0.32, 1.02, z + 1.2], true);
    opening(onRound(to, [x, tall * 0.74 + 0.28, z], 1.12, -0.1), colors, [0.62, 0.78], [0, 0, 0]);
    porch(to, colors, doorAt);
  },
};
export const laySilhouette = (to: Carving, { style, wall, roof, trim, ...rest }: House, size: Size) => SHAPES[style](to, { ...rest, wall: quiet(wall), roof: quiet(roof), trim: quiet(trim) }, size);
