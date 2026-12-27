/** The two pieces of land off the ends of Main Street: what grows and stands there apart from its places. */
import * as THREE from "three";
import { shade } from "../drawing/colors.ts";
import { chanceFor } from "../src/chance.ts";
import { spotsOf } from "../src/beats.ts";
import { ODD_JOBS } from "../src/odd-jobs.ts";
import { PLACES } from "../src/places.ts";
import { OUTSKIRTS, SQUARE, type Land } from "../src/street.ts";
import { AN_HOUR, dusk, roundsOf } from "./ambience.ts";
import { unlit } from "./amusement.ts";
import { Carving, type Pair, type Triple } from "./carving.ts";
import { blob, flat, ribbon } from "./flats.ts";
import { bench, poolsOfLight } from "./furniture.ts";
import { BRASS, DARK_WOOD, IRON, WOOD } from "./houses.ts";
import { lawnEdgeOf } from "./island.ts";
import { joinedCopies, placed } from "./many.ts";
import { asScenery, isInk, outdoors } from "./outdoors.ts";
import { discard, INK, Solids } from "./solids.ts";
import { Piece } from "./workshop.ts";

const { woods: WOODS, point: POINT } = OUTSKIRTS;
const SIDES = [-1, 1] as const;
/** The same for every length of town, because no street comes near. */
const lawnEdge = lawnEdgeOf(2);

const BARK = "#76687a";
const LEAVES = ["#5f938c", "#78a88f", "#547f8a"] as const;
const [SCARF, CLOTH, CREAM] = ["#c96f62", "#e0a58c", "#f3ead6"] as const;
type Lay = (to: Carving, leaf: string, round: number) => void;
/** `girth` is what nobody walks through. Whatever stands in front of a path carries its leaves over people's heads. */
interface Kind { readonly girth: number; readonly lay: Lay }
const trunk = (to: Carving, tall: number, width = 0.17) => to.tube(BARK, [width * 0.75, width * 1.3, tall], [0, tall / 2, 0], { sides: 6 });
const KINDS = {
  /** Somebody has been at them with a ruler. */
  square: { girth: 0.35, lay: (to, leaf) => { trunk(to, 2.4); to.crate(leaf, [2.2, 2, 2.2], [0, 3.2, 0], { bevel: 0.12 }).crate(shade(leaf, 1.14), [1.25, 1.05, 1.25], [0.2, 4.7, 0], { bevel: 0.1, turn: [0, 0.5, 0] }); } },
  stacked: { girth: 0.35, lay: (to, leaf, round) => { trunk(to, 5.2, 0.15); for (const [y, wide, tall] of [[2.3, 1.15, 0.7], [3.35, 0.9, 0.62], [4.3, 0.64, 0.54], [5.1, 0.38, 0.46]] as const) to.tube(shade(leaf, 0.88 + y * 0.055), [wide * 0.92, wide, tall], [0, y, 0], { sides: round }); } },
  egg: { girth: 0.35, lay: (to, leaf, round) => { trunk(to, 2.2); to.ball(leaf, [1.7, 4, 1.7], [0, 3.8, 0], { sides: round }); } },
  /** One can look through it, at the next one. */
  ring: { girth: 0.4, lay: (to, leaf, round) => { trunk(to, 2.4, 0.2); to.ring(leaf, [1.15, 0.5], [0, 3.9, 0], { sides: round + 3 }); } },
  /** It stops whenever somebody looks. */
  walking: { girth: 0.7, lay: (to, leaf, round) => {
    to.bent(BARK, [[-0.12, 2.6, 0], [-0.62, 1.5, 0.05], [-0.42, 0.1, 0]], 0.16, { segments: 5, sides: 6 }).bent(BARK, [[0.12, 2.6, 0], [0.66, 1.65, 0], [0.92, 0.1, 0]], 0.16, { segments: 5, sides: 6 });
    for (const x of [-0.32, 1.04]) to.ball(BARK, [0.52, 0.24, 0.34], [x, 0.1, 0.02], { sides: 7 });
    to.ball(leaf, [2.5, 2, 2.1], [0, 3.4, 0], { sides: round }).ball(shade(leaf, 1.14), [1.4, 1.1, 1.3], [0.35, 4.35, 0], { sides: round });
  } },
  knotted: { girth: 0.45, lay: (to, leaf, round) => {
    to.bent(BARK, [[0, 0, 0], [-0.05, 0.8, 0], [0.5, 1.5, 0.12], [0.1, 2.15, 0.16], [-0.5, 1.6, 0], [0, 1.1, -0.16], [0.35, 1.9, -0.1], [0.05, 2.9, 0]], 0.15, { segments: 22, sides: 6 });
    to.ball(leaf, [2.3, 1.9, 2.1], [0, 3.6, 0], { sides: round }).ball(shade(leaf, 0.88), [1.3, 1, 1.3], [-0.8, 3.1, 0.3], { sides: round });
  } },
  /** The trunk opens, or would, if anybody had the key. */
  locked: { girth: 0.85, lay: (to, leaf) => {
    to.turned(BARK, [[0.95, 0], [0.7, 0.35], [0.62, 1.4], [0.66, 2.9]], [0, 0, 0], { sides: 9 });
    const door = to.within([0, 0, 0.7]);
    door.sawn(shade(BARK, 0.72), [[-0.36, 0.2], [0.36, 0.2], [0.36, 1.45], [0.22, 1.72], [-0.22, 1.72], [-0.36, 1.45]], 0.24, [0, 0, -0.06]).ball(BRASS, [0.17, 0.17, 0.17], [0.23, 0.96, 0.1], { sides: 8 }).tube(IRON, [0.03, 0.03, 0.02], [0.23, 0.76, 0.055], { turn: [Math.PI / 2, 0, 0], sides: 6, bare: true });
    to.crate(leaf, [3.1, 1.7, 2.7], [0, 3.6, 0], { bevel: 0.16 }).crate(shade(leaf, 1.14), [2, 1.3, 1.8], [-0.3, 5, 0], { bevel: 0.14, turn: [0, -0.3, 0] });
  } },
  /** It feels the cold, and the others do not talk about it. */
  scarved: { girth: 0.45, lay: (to, leaf, round) => {
    trunk(to, 2.9, 0.26);
    to.ball(leaf, [2.1, 3.1, 2.1], [0, 4.3, 0], { sides: round }).ring(SCARF, [0.42, 0.17], [0, 2.55, 0], { turn: [Math.PI / 2, 0, 0], sides: 10 });
    for (let i = 0; i < 5; i++) to.within([0.24, 2.4, 0.5], [0.08, 0.1, 0.1]).slab(i % 2 ? CREAM : SCARF, [0.36, 0.25, 0.09], [0, -0.12 - i * 0.25, 0]);
  } },
  /** Nobody has put it up. It has grown. */
  lamp: { girth: 0.4, lay: (to, leaf) => {
    to.bent(BARK, [[0, 0, 0], [-0.12, 1.6, 0], [0.05, 3, 0], [0.6, 3.75, 0], [1.2, 3.5, 0], [1.25, 3.2, 0]], 0.13, { segments: 11, sides: 6 });
    to.crate(leaf, [1.15, 0.95, 1.15], [-0.15, 3.75, 0], { bevel: 0.1 }).crate(shade(leaf, 1.14), [0.6, 0.55, 0.6], [0.05, 4.45, 0], { bevel: 0.07, turn: [0, 0.6, 0] });
    to.turned(shade(leaf, 0.7), [[0.36, 0], [0.25, 0.2], [0.06, 0.3], [0, 0.32]], [1.25, 2.9, 0], { sides: 9 }).ball("#fff0c0", [0.3, 0.3, 0.3], [1.25, 2.86, 0], { sides: 8 });
  } },
  bush: { girth: 0.6, lay: (to, leaf) => { to.crate(leaf, [1.1, 0.9, 1], [0, 0.42, 0], { bevel: 0.09 }); } },
  stump: { girth: 0.5, lay: (to) => { to.turned(BARK, [[0.6, 0], [0.46, 0.22], [0.44, 0.62]], [0, 0, 0], { sides: 9 }).tube("#c9b8a6", [0.44, 0.44, 0.03], [0, 0.63, 0], { sides: 9 }).tube("#a8947f", [0.2, 0.2, 0.01], [0, 0.65, 0], { sides: 8, bare: true }); } },
} as const satisfies Readonly<Record<string, Kind>>;
type Growing = keyof typeof KINDS;
interface Grown { readonly kind: Growing; readonly x: number; readonly z: number; readonly size: number; readonly yaw: number; /** Which of the colours. */ readonly leaf: number }

/** Where people have walked, from bend to bend, and how far it is to each side. */
interface Way { readonly through: readonly Pair[]; readonly half: number }
/** The last one leads nowhere, at length. */
const WOOD_WAYS: readonly Way[] = [
  { half: 1.05, through: [[SQUARE.left + 0.4, 1], [-49, 1.7], [-55, 2.5], [-61, 1.9], [-68, 3], [-75, 2.6], [-80, 3.8], [-84, 5]] },
  { half: 0.75, through: [[-67, 2.8], [-70.4, 0.4], [-73.2, -2.6], [-74.4, -5.2]] },
  { half: 0.75, through: [[-78, 3], [-82.6, 0.2], [-87, -1.6], [-91, -3.8]] },
  { half: 0.75, through: [[-65.5, 2.5], [-67.8, 5.4], [-69, 8.6], [-70, 11]] },
  { half: 0.6, through: [[-83.4, 4.8], [-87, 8.6], ...Array.from({ length: 15 }, (_, i): Pair => { const [angle, out] = [-1.2 - i * 0.62, 3.3 - i * 0.2]; return [-90.4 + Math.sin(angle + Math.PI) * out, 12 + Math.cos(angle + Math.PI) * out]; })] },
];
const POINT_WAYS: readonly Way[] = [
  { half: 1.05, through: [[73, 1.8], [79, 2], [85, 1.4], [91, 1.2], [94.4, 3.6], [95, 7.4], [97.4, 9.5]] },
  { half: 0.75, through: [[90.4, 1.2], [96, -0.8], [101, -1.9], [106.2, -2.7]] },
  { half: 0.75, through: [[96.8, 9.3], [101, 11.4], [106.4, 13]] },
];
const bends = ({ through }: Way): Pair[] => { const line = new THREE.CatmullRomCurve3(through.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, "centripetal"); return line.getPoints(through.length * 5).map(({ x, z }): Pair => [x, z]); };

const SPOTS: readonly Pair[] = [...PLACES.map(({ spot }) => spot), ...ODD_JOBS.flatMap(({ legs }) => legs.flatMap(({ beats }) => beats.flatMap(spotsOf)))].map(({ x, z }): Pair => [x, z]);
const [AROUND_A_PLACE, AROUND_A_SPOT, BESIDE_A_WAY] = [3.9, 2, 1.4];
/** Nothing tall stands so near in front of whatever people come to see: metres to each side, and to the front. */
const VIEW: Pair = [2.1, 11];
const PATHS = WOOD_WAYS.map((way) => ({ half: way.half, points: bends(way) }));
/** Whoever looks for the way up the mountain looks over here. */
const isBeforeTheMountain = (x: number, z: number) => (x > -68 && z < -11) || z < -20;
const isFree = (x: number, z: number, isTall: boolean) => lawnEdge(x, z) < -0.9 && !isBeforeTheMountain(x, z)
  && PLACES.every(({ at }) => Math.hypot(at.x - x, at.z - z) > AROUND_A_PLACE)
  && SPOTS.every(([sx, sz]) => Math.hypot(sx - x, sz - z) > AROUND_A_SPOT && !(isTall && Math.abs(sx - x) < VIEW[0] && z > sz && z < sz + VIEW[1]))
  && PATHS.every(({ half, points }) => points.every(([px, pz]) => Math.hypot(px - x, pz - z) > half + BESIDE_A_WAY));

/** The odd ones, each where somebody comes past. */
const ODD_ONES: readonly Grown[] = ([
  ["lamp", -53, -2.6, 1, 0], ["lamp", -65.6, -2.4, 1.05, 0.2], ["lamp", -80.6, 0.6, 0.95, -0.3],
  ["locked", -57.4, -4.6, 1, 0.25], ["scarved", -69.4, -5, 1, 0], ["walking", -64.8, -8.4, 1.1, 0.2], ["walking", -95.6, 2.4, 1, 2.9], ["ring", -80.4, -9.6, 1.15, 0.25], ["ring", -60.6, -10.4, 1.05, -0.2], ["knotted", -87.4, -9.8, 1.1, 0.3], ["knotted", -97, 7.6, 1, 0.6],
] as const).map(([kind, x, z, size, yaw], i) => ({ kind, x, z, size, yaw, leaf: i % LEAVES.length }));
const APART = 3.1;
/** Tall ones behind and at the far end, and at the front only what one can see over. */
const [TALL_BEHIND, TALL_BEYOND, LOW_FROM] = [-9.5, -95, 12.5];
const GROWTH: readonly Grown[] = (() => {
  const [chance, grown] = [chanceFor("wrong-woods"), [...ODD_ONES]];
  const reach = WOODS.radius + 1;
  for (let z = WOODS.z - reach; z < WOODS.z + reach; z += 3.3) for (let x = WOODS.x - reach; x < WOODS.x + reach; x += 3.5) {
    const [px, pz, luck, size, yaw, leaf] = [x + chance.between(-1.1, 1.1), z + chance.between(-0.9, 0.9), chance.roll(), chance.between(0.85, 1.3), chance.between(-0.5, 0.5), Math.floor(chance.roll() * LEAVES.length)];
    const [isTall, isLow] = [pz < TALL_BEHIND || (px < TALL_BEYOND && pz < LOW_FROM), pz > LOW_FROM && luck < 0.4];
    if (!(isTall || isLow) || !isFree(px, pz, isTall) || grown.some((one) => Math.hypot(one.x - px, one.z - pz) < APART)) continue;
    const kind: Growing = isLow ? chance.pick(["bush", "bush", "stump"]) : chance.pick(["square", "square", "stacked", "egg"]);
    grown.push({ kind, x: px, z: pz, size, yaw, leaf });
  }
  return grown;
})();

/** Blown over to the right by the wind, all but one. */
const BUSHES: readonly (readonly [...Pair, size: number, leans: 1 | -1])[] = [[86.6, -9.6, 1.1, 1], [98.4, -11, 1.3, 1], [103.4, -8.6, 0.9, 1], [113, -1.4, 1.1, 1], [113.4, 8.6, 1.25, 1], [88.4, 11.2, 0.85, -1], [93, 17.6, 1.2, 1], [103.6, 19.6, 1.1, 1], [85.4, 6.6, 0.8, 1]];
const [BUSH_GIRTH, CHAIR_GIRTH] = [0.6, 0.5];
/** Which way whoever sits there looks: hardly ever at the sea. */
const CHAIRS: readonly (readonly [...Pair, yaw: number])[] = [[111.8, 2.4, -1.5], [111.6, 4.4, -1.75], [97, 17.4, Math.PI], [98.7, 17.6, 0.1], [100.4, 17.4, Math.PI - 0.1]];
const [BENCH, KITE, SIGNPOST, WOODS_SIGN]: readonly [Pair, Pair, Pair, Pair] = [[90.4, 11.1], [92.4, -9.8], [78.5, -3.2], [-47.6, -2.9]];

/** What nobody walks through there, on the map, and how wide it is from its middle. */
export const OBSTACLES: readonly (readonly [...Pair, radius: number])[] = [
  ...GROWTH.map(({ kind, x, z, size }) => [x, z, KINDS[kind].girth * size] as const), ...BUSHES.map(([x, z, size]) => [x, z, BUSH_GIRTH * size] as const), ...CHAIRS.map(([x, z]) => [x, z, CHAIR_GIRTH] as const),
  [...BENCH, 0.7], [...KITE, 0.4], [...SIGNPOST, 0.2], [WOODS_SIGN[0] - 1.1, WOODS_SIGN[1], 0.15], [WOODS_SIGN[0] + 1.1, WOODS_SIGN[1], 0.15],
];

/** From the bottom up, clear of what the island lays on its lawn. */
const [FLOOR, STREAK, WAY_EDGE, WAY_TOP] = [-0.034, -0.024, -0.0165, -0.0075];
/** Narrow as they are, their edges are nearly straight. */
const TRODDEN = 0.12;
const layWays = (solids: Solids, ways: readonly Way[], [edge, top]: readonly [string, string]) => {
  for (const [color, rim, y] of [[edge, 0.22, WAY_EDGE], [top, 0, WAY_TOP]] as const) ways.forEach((way, i) => {
    const [points, half, lower] = [bends(way), way.half + rim, y - i * 0.0012];
    ribbon(solids, color, points, half, lower, TRODDEN);
    flat(solids, color, [blob(...points.at(-1)!, half * 1.15, 14, 0.06)], lower - 0.0006);
  });
};
/** As far as the lawn goes, or so many metres. */
const floorOf = ({ x, z, radius }: (typeof OUTSKIRTS)[keyof typeof OUTSKIRTS]) => Array.from({ length: 90 }, (_, i): Pair => {
  const angle = (i / 90) * Math.PI * 2;
  const at = (far: number): Pair => [x + Math.cos(angle) * far, z + Math.sin(angle) * far];
  let far = 6;
  while (far < radius - 1.2 + Math.sin(angle * 9) * 0.6 && lawnEdge(...at(far + 0.1)) < -0.7) far += 0.1;
  return at(far);
});

/** All that is written there, on one sheet: where on it, and in which colours. */
interface Lettering { readonly at: Pair; readonly size: Pair; readonly text: string; readonly on: string; readonly ink: string }
const SHEET: Pair = [1024, 512];
const LETTERINGS = {
  woods: { at: [0, 0], size: [512, 104], text: "THE WRONG WOODS", on: "#3f6a6e", ink: CREAM },
  elsewhere: { at: [0, 104], size: [512, 68], text: "THE RIGHT ONES ARE ELSEWHERE", on: CREAM, ink: INK },
  point: { at: [512, 0], size: [512, 104], text: "NEARLY POINT", on: "#4f7f9a", ink: CREAM },
  moon: { at: [512, 104], size: [512, 88], text: "THE MOON, 30 STEPS", on: CREAM, ink: INK },
  paris: { at: [512, 192], size: [512, 88], text: "PARIS, ALMOST", on: "#e6c47c", ink: INK },
  here: { at: [512, 280], size: [512, 88], text: "HERE, IN A MINUTE", on: CREAM, ink: INK },
  riser: { at: [0, 172], size: [512, 104], text: "THE LATE RISER", on: "#7a5c86", ink: CREAM },
  asleep: { at: [0, 276], size: [512, 68], text: "NOT BEFORE TEN THOUSAND", on: CREAM, ink: INK },
  up: { at: [0, 344], size: [512, 88], text: "UP, EVENTUALLY", on: CREAM, ink: INK },
  down: { at: [512, 368], size: [256, 88], text: "DOWN!", on: "#d9483b", ink: CREAM },
} as const satisfies Readonly<Record<string, Lettering>>;
const FONT = '60px "Lilita One", sans-serif';
const letterSheet = () => {
  const canvas = Object.assign(document.createElement("canvas"), { width: SHEET[0], height: SHEET[1] });
  const [pen, sheet] = [canvas.getContext("2d")!, new THREE.CanvasTexture(canvas)];
  sheet.colorSpace = THREE.SRGBColorSpace; sheet.anisotropy = 8;
  const draw = () => {
    for (const { at: [x, y], size: [w, h], text, on, ink } of Object.values<Lettering>(LETTERINGS)) {
      pen.fillStyle = on; pen.fillRect(x, y, w, h);
      pen.font = FONT;
      pen.font = FONT.replace("60", String(Math.min(h * 0.74, (60 * w * 0.9) / pen.measureText(text).width)));
      pen.textAlign = "center"; pen.textBaseline = "middle"; pen.fillStyle = ink; pen.fillText(text, x + w / 2, y + h * 0.54);
    }
    sheet.needsUpdate = true;
  };
  draw();
  /** The letters may arrive later than the land. */
  if (!document.fonts.check(FONT)) void document.fonts.load(FONT).then(draw, () => undefined);
  return sheet;
};
interface Board { readonly says: keyof typeof LETTERINGS; readonly wide: number; readonly at: Triple; readonly yaw: number; readonly roll?: number; /** Which way it points, if it does. */ readonly points?: 1 | -1 }
/** On the way to the mountain, at its foot and at the top of its slide. */
export const [RISER_SIGN, WAY_UP, WAY_DOWN]: readonly [Triple, Triple, Triple] = [[-42.3, 0, -14.6], [-50.4, 0, -21.1], [-46.1, 22, -57.4]];
const BOARDS = {
  woods: [{ says: "woods", wide: 2.9, at: [WOODS_SIGN[0], 2.5, WOODS_SIGN[1]], yaw: 0.12 }, { says: "elsewhere", wide: 2.85, at: [WOODS_SIGN[0], 1.86, WOODS_SIGN[1]], yaw: 0.12, roll: -0.05 }],
  point: [{ says: "point", wide: 2.5, at: [SIGNPOST[0], 3.62, SIGNPOST[1]], yaw: -0.12 },
{ says: "moon", wide: 1.75, at: [SIGNPOST[0] + 0.42, 3.04, SIGNPOST[1]], yaw: -0.2, roll: 0.04, points: 1 }, { says: "paris", wide: 1.6, at: [SIGNPOST[0] - 0.4, 2.58, SIGNPOST[1]], yaw: 0.25, roll: -0.05, points: -1 }, { says: "here", wide: 1.5, at: [SIGNPOST[0] + 0.2, 1.98, SIGNPOST[1]], yaw: -0.1, roll: -0.32, points: 1 }],
  riser: [
    { says: "riser", wide: 2.75, at: [RISER_SIGN[0], 2.5, RISER_SIGN[2]], yaw: 0.1 }, { says: "asleep", wide: 2.7, at: [RISER_SIGN[0], 1.86, RISER_SIGN[2]], yaw: 0.1, roll: 0.04 },
    { says: "up", wide: 1.9, at: [WAY_UP[0], 1.95, WAY_UP[2]], yaw: 0.1, roll: -0.12, points: -1 }, { says: "down", wide: 1.3, at: [WAY_DOWN[0], WAY_DOWN[1] + 1.95, WAY_DOWN[2]], yaw: 0.1, roll: -0.18, points: 1 },
  ],
} as const satisfies Readonly<Record<Land, readonly Board[]>>;
const [THICK, IN_FRONT] = [0.1, 0.12];
const highOf = ({ says, wide }: Board) => { const [w, h] = LETTERINGS[says].size; return (wide * h) / w; };
const layBoard = (to: Carving, board: Board) => {
  const { says, wide, at, yaw, roll = 0, points } = board;
  const [w, h] = [wide / 2 + 0.05, highOf(board) / 2 + 0.05];
  const outline: Pair[] = [[-w, -h], [w, -h], ...(points ? [[w + h * 1.1, 0] as const] : []), [w, h], [-w, h]];
  to.within(at, [0, yaw, roll]).sawn(LETTERINGS[says].on, points === -1 ? outline.map(([x, y]): Pair => [-x, y]).reverse() : outline, THICK, [0, 0, IN_FRONT]);
};
export const layBoards = (to: Carving, land: Land) => { for (const board of BOARDS[land]) layBoard(to, board); };
const ALL_BOARDS: readonly Board[] = Object.values(BOARDS).flat();
const letters = () => {
  const geometry = new THREE.BufferGeometry();
  const [position, uv, index]: [number[], number[], number[]] = [[], [], []];
  for (const [i, board] of ALL_BOARDS.entries()) {
    const { at: [left, top], size: [w, h] } = LETTERINGS[board.says];
    const place = new THREE.Matrix4().compose(new THREE.Vector3(...board.at), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, board.yaw, board.roll ?? 0, "YXZ")), new THREE.Vector3(1, 1, 1));
    for (const [x, y] of [[0, 0], [1, 0], [1, 1], [0, 1]] as const) {
      position.push(...new THREE.Vector3((x - 0.5) * board.wide, (y - 0.5) * highOf(board), IN_FRONT + THICK / 2 + 0.006).applyMatrix4(place).toArray());
      uv.push((left + 1 + x * (w - 2)) / SHEET[0], 1 - (top + h - 1 - y * (h - 2)) / SHEET[1]);
    }
    index.push(...[0, 1, 2, 0, 2, 3].map((corner) => corner + i * 4));
  }
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(position, 3)).setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)).setIndex(index);
  const [map, painted] = [letterSheet(), new Piece()];
  const material = new THREE.MeshBasicMaterial({ map });
  return {
    mesh: new THREE.Mesh(geometry, material),
    dim: () => { material.color.copy(unlit(painted)); },
    close: () => { map.dispose(); material.dispose(); },
  };
};

const WOOD_FRAME = "#b98a5c";
const layChair = (to: Carving) => {
  for (const x of SIDES) to.slab(WOOD_FRAME, [0.06, 1.34, 0.06], [x * 0.33, 0.55, -0.06], { turn: [-0.62, 0, 0] }).slab(WOOD_FRAME, [0.06, 0.98, 0.06], [x * 0.38, 0.38, -0.02], { turn: [0.75, 0, 0] });
  for (const [y, z] of [[1.06, -0.43], [0.16, 0.24]] as const) to.slab(WOOD_FRAME, [0.72, 0.06, 0.06], [0, y, z]);
  for (let i = 0; i < 5; i++) to.slab(i % 2 ? CREAM : CLOTH, [0.125, 1.1, 0.03], [(i - 2) * 0.125, 0.56, -0.02], { turn: [-0.62, 0, 0] });
};
const layWindblown = (to: Carving, leans: number) => {
  to.bent("#8d6f58", [[0, 0, 0], [leans * 0.1, 0.4, 0], [leans * 0.5, 0.72, 0]], 0.09, { segments: 3, sides: 5 });
  for (const [x, y, wide, tall, color] of [[0.35, 0.72, 1.3, 0.66, "#7d9f58"], [0.95, 0.92, 1.05, 0.46, "#93b262"], [-0.1, 0.5, 0.8, 0.5, "#6c8d52"]] as const) to.ball(color, [wide, tall, wide * 0.78], [leans * x, y, 0], { sides: 8, turn: [0, 0, leans * 0.2] });
};

/** From further away than this it has no lines round it. */
const LINED = 95;
/** Everything that stands still on one of the two, in one go for each material, and only while it is in the picture. */
const standing = ({ x, z }: (typeof OUTSKIRTS)[keyof typeof OUTSKIRTS], ground: Solids, models: Parameters<typeof joinedCopies>[0]) => {
  const near = asScenery(joinedCopies([{ model: outdoors(ground.done()), places: [new THREE.Matrix4()] }, ...models]));
  const bare = near.children.find((one): one is THREE.Mesh => one instanceof THREE.Mesh && !isInk(one.material))!;
  const shown = new THREE.LOD().addLevel(near, 0).addLevel(bare.clone(), LINED);
  shown.position.set(x, 0, z);
  for (const { object } of shown.levels) object.position.set(-x, 0, -z);
  return shown;
};
const [ROUND, ROUND_ENOUGH] = [10, 7];
const made = (lay: (to: Carving) => void) => { const to = Carving.start(); lay(to); return to.done(); };
const wrongWoods = (isSmall: boolean) => {
  const ground = new Solids();
  flat(ground, "#8db488", [floorOf(WOODS)], FLOOR);
  layWays(ground, WOOD_WAYS, ["#a89d84", "#d3c7a8"]);
  const round = isSmall ? ROUND_ENOUGH : ROUND;
  const alike = new Map<string, Grown[]>();
  for (const one of GROWTH) { const key = `${one.kind},${one.leaf}`; alike.set(key, [...(alike.get(key) ?? []), one]); }
  return standing(WOODS, ground, [
    ...[...alike.values()].map((all) => ({ model: made((to) => KINDS[all[0]!.kind].lay(to, LEAVES[all[0]!.leaf]!, round)), places: all.map(({ x, z, size, yaw }) => placed(x, -0.05, z, size, yaw)) })),
    { places: [new THREE.Matrix4()], model: made((to) => {
      const posts = to.within([WOODS_SIGN[0], 0, WOODS_SIGN[1]], [0, 0.12, 0]);
      for (const x of SIDES) posts.crate(DARK_WOOD, [0.15, 2.95, 0.15], [x * 1.1, 1.45, 0]);
      layBoards(to, "woods");
    }) },
  ]);
};
const [STREAKS, TUFTS, TUFTS_ON_SMALL] = [17, 120, 50];
const nearlyPoint = (isSmall: boolean) => {
  const [ground, chance] = [new Solids(), chanceFor("nearly-point")];
  const somewhere = (): Pair => [chance.between(POINT.x - 11, POINT.x + 16), chance.between(POINT.z - 16, POINT.z + 17)];
  for (let i = 0; i < STREAKS; i++) { const [x, z] = somewhere(); if (lawnEdge(x - 4, z) < -0.8 && lawnEdge(x + 4, z) < -0.8) flat(ground, i % 3 ? "#b8d47a" : "#96ba5e", [blob(x, z, chance.between(0.28, 0.55), 16, 0.12, 6.5)], STREAK + i * 0.0003); }
  layWays(ground, POINT_WAYS, ["#bba27a", "#dcc8a0"]);
  const tufts = Array.from({ length: isSmall ? TUFTS_ON_SMALL : TUFTS }, somewhere).filter(([x, z]) => lawnEdge(x, z) < -0.6 && POINT_WAYS.every((way) => bends(way).every(([px, pz]) => Math.hypot(px - x, pz - z) > way.half + 0.5)) && PLACES.every(({ at }) => Math.hypot(at.x - x, at.z - z) > 3.4));
  const alone = [new THREE.Matrix4()];
  return standing(POINT, ground, [
    ...[1, -1].map((leans) => ({ model: made((to) => layWindblown(to, leans)), places: BUSHES.filter((one) => one[3] === leans).map(([x, z, size]) => placed(x, -0.05, z, size)) })),
    { model: made(layChair), places: CHAIRS.map(([x, z, yaw]) => placed(x, -0.02, z, 1, yaw)) },
    { model: made((to) => { for (const [x, tall] of [[-0.14, 0.42], [0, 0.6], [0.13, 0.46]] as const) to.cone("#86a850", [0.075, tall, 3], [x + tall * 0.25, tall * 0.42, 0], { turn: [0, 0, -0.55], bare: true }); }), places: tufts.map(([x, z]) => placed(x, -0.05, z, chance.between(0.8, 1.5), chance.between(-0.3, 0.3))) },
    { places: alone, model: made((to) => {
      bench(to, [BENCH[0], -0.03, BENCH[1]], -Math.PI / 2);
      to.within([SIGNPOST[0], 0, SIGNPOST[1]]).tube(WOOD, [0.075, 0.1, 4], [0, 1.95, 0], { sides: 7 }).ball(BRASS, [0.24, 0.24, 0.24], [0, 4.02, 0], { sides: 8 });
      layBoards(to, "point");
      const kite = to.within([KITE[0], 0, KITE[1]], [0, 0.25, 0.1]);
      for (const [color, corners] of [[CLOTH, [[0, 0], [0.52, 0.98], [0, 0.98]]], [CREAM, [[0, 0], [0, 0.98], [-0.52, 0.98]]], [CREAM, [[0, 0.98], [0.52, 0.98], [0, 1.5]]], [CLOTH, [[0, 0.98], [0, 1.5], [-0.52, 0.98]]]] as const) kite.sawn(color, corners, 0.05, [0, -0.1, 0]);
    }) },
  ]);
};

/** The kite stands on the ground and holds the string, and at the other end of it a deckchair flies. */
const FLIES_AT: Triple = [3.4, 4.6, -0.6];
const flyingChair = () => {
  const to = Carving.start();
  const [x, y, z] = FLIES_AT;
  to.bent("#fbf3e0", [[0, 0, 0], [x * 0.55, y * 0.42, z * 0.5], [x, y, z]], 0.02, { segments: 8, sides: 3 });
  const chair = to.within([x, y - 0.1, z], [0.2, -0.5, -0.24]);
  layChair(chair);
  for (const [i, color] of [SCARF, CREAM, SCARF].entries()) chair.sawn(color, [[-0.18, 0.1], [0, 0.02], [0.18, 0.1], [0.18, -0.1], [0, -0.02], [-0.18, -0.1]], 0.04, [-0.55 - i * 0.42, 0.35 - i * 0.24, -0.1]);
  const root = asScenery(to.done());
  root.position.set(KITE[0], 0.9, KITE[1]);
  return root;
};

/** By night there are eyes among the trees, in pairs, and the lamps that have grown there are lit. Turned to whoever looks, all in one go. */
const BULB: Triple = [1.25, 2.84, 0];
const nightLights = (lamps: readonly Triple[]) => {
  const chance = chanceFor("eyes");
  const watchers = GROWTH.filter(({ kind, z }) => (kind === "square" || kind === "stacked" || kind === "egg" || kind === "bush") && z < 20).filter((_, i) => i % 3 === 0);
  const quads: { readonly at: Triple; readonly aside: number; readonly half: number; readonly seed: number }[] = [
    ...lamps.map((at) => ({ at, aside: 0, half: 0.24, seed: -1 })),
    ...watchers.flatMap(({ kind, x, z, size }) => { const [seed, half] = [chance.roll(), chance.between(0.09, 0.15)]; const at: Triple = kind === "bush" ? [x, 1.05 * size, z + 0.2] : [x + 0.62 * size, chance.between(0.8, 1.5), z]; return SIDES.map((side) => ({ at, aside: side * half * 1.35, half, seed })); }),
  ];
  const geometry = new THREE.BufferGeometry();
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const;
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(quads.flatMap(({ at }) => corners.flatMap(() => at)), 3));
  geometry.setAttribute("corner", new THREE.Float32BufferAttribute(quads.flatMap(({ aside, half }) => corners.flatMap(([x, y]) => [x, y, aside, half])), 4));
  geometry.setAttribute("seed", new THREE.Float32BufferAttribute(quads.flatMap(({ seed }) => corners.map(() => seed)), 1));
  geometry.setIndex(quads.flatMap((_, i) => [0, 1, 2, 0, 2, 3].map((corner) => corner + i * 4)));
  const clock = { value: 0 };
  const mesh = new THREE.Mesh(geometry, new THREE.ShaderMaterial({
    uniforms: { clock, dusk },
    vertexShader: `attribute vec4 corner; attribute float seed; uniform float clock, dusk; varying vec2 vAt, vGaze; varying float vIsLamp;
void main() {
  vAt = corner.xy; vIsLamp = step(seed, -.5);
  float turn = fract(clock / (4. + seed * 5.) + seed), gone = step(.72, fract(clock / 23. + seed * 7.));
  float opened = mix(smoothstep(.0, .025, abs(turn - .5) - .012) * (1. - gone), 1., vIsLamp) * smoothstep(.3, .6, dusk);
  vGaze = vec2(sin(floor(clock / 2.7 + seed * 9.) * 2.4 + seed * 30.) * .3, 0.);
  vec4 at = modelViewMatrix * vec4(position, 1.); at.xy += vec2(corner.z + corner.x * corner.w, corner.y * corner.w * opened * mix(1.15, 1., vIsLamp)); at.z += .6 * vIsLamp;
  gl_Position = projectionMatrix * at;
}`,
    fragmentShader: `varying vec2 vAt, vGaze; varying float vIsLamp;
void main() {
  if (length(vAt) > 1.) discard;
  float pupil = (1. - vIsLamp) * step(length((vAt - vGaze) * vec2(2.6, 1.5)), 1.);
  gl_FragColor = vec4(mix(mix(vec3(.93, .95, .5), vec3(1., .82, .42), vIsLamp), vec3(.03, .02, .06), pupil), 1.);
#include <colorspace_fragment>
}`,
  }));
  return { mesh, clock };
};

/** Lights are there from this much dusk on. */
const LIT_FROM = 0.02;
export const createOutskirts = ({ isSmall = false }: { readonly isSmall?: boolean } = {}) => {
  const lamps = GROWTH.filter(({ kind }) => kind === "lamp").map(({ x, z, size, yaw }): Triple => { const { x: lx, y, z: lz } = new THREE.Vector3(...BULB).applyMatrix4(placed(x, 0, z, size, yaw)); return [lx, y, lz]; });
  const [chair, { mesh: lights, clock }, pools] = [flyingChair(), nightLights(lamps), poolsOfLight(lamps.map(([x, , z]): Pair => [x, z]))];
  const [signs, shades] = [letters(), new Set<THREE.Object3D>()];
  chair.traverse((one) => { if (one.castShadow) shades.add(one); });
  const root = new THREE.Group().add(wrongWoods(isSmall), nearlyPoint(isSmall), signs.mesh, chair, lights, pools);
  return {
    root,
    /** `time` is the town's. */
    update: (time: number, still: boolean) => {
      const t = still ? 0 : time % AN_HOUR;
      clock.value = t;
      signs.dim();
      const isDark = dusk.value > LIT_FROM;
      lights.visible = pools.visible = isDark;
      for (const one of shades) one.castShadow = !isDark;
      chair.rotation.set(Math.sin(t * roundsOf(4.3)) * 0.05, Math.sin(t * roundsOf(7.1)) * 0.12, Math.sin(t * roundsOf(3.1)) * 0.045);
    },
    close: () => { discard(root); signs.close(); (lights.material as THREE.Material).dispose(); },
  };
};
