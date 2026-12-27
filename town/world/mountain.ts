/** What the Late Riser looks like: a quilt up to its chin, a path across its face, a nightcap that is seen from Main Street, and a slide down its side. */
import * as THREE from "three";
import { shade } from "../drawing/colors.ts";
import { bumps, lerp, smooth } from "../drawing/geometry.ts";
import { mountainFaces, mountainHeight, offThePath, onQuilt, PATH_UP, quiltTop, SLIDE, SLIDE_HALF, SNOW_LINE, TRODDEN_HALF, WAY_THERE, type Bend } from "../src/mountain.ts";
import { OUTSKIRTS } from "../src/street.ts";
import { AN_HOUR, roundsOf } from "./ambience.ts";
import { Carving, type Pair, type Triple } from "./carving.ts";
import { DARK_WOOD, WOOD } from "./houses.ts";
import { joinedCopies, manyOf } from "./many.ts";
import { layBoards, RISER_SIGN, WAY_DOWN, WAY_UP } from "./outskirts.ts";
import { asScenery, isInk, outdoors } from "./outdoors.ts";
import { discard, Solids } from "./solids.ts";

const { riser: RISER } = OUTSKIRTS;
const SIDES = [-1, 1] as const;
export const [SNOW, SHEET, SHEET_FOLD, MOSS] = ["#fbf8f0", "#fdf6e8", "#e9ddc8", "#9dba66"] as const;
const ROCKS = ["#a5968a", "#b3a497", "#97897f"] as const;
const PATCHES = ["#d97f6c", "#ecc873", "#7fa9a3", "#f1dfc4", "#b48db0", "#90b47c"] as const;
/** Warm stone: whatever of it looks out of the bed. */
export const SKIN = "#cfa28e";
export const [CAP, CAP_STRIPE, WOOL] = ["#c9523f", "#fbeed8", "#fffaf0"] as const;
const [ICE, KERB] = ["#dcedf6", ["#d9483b", "#fff6e2"]] as const;
const LASHES = "#4a3a44";

/** From here on ground is too steep for anything to lie on it. */
const [TOO_STEEP, LEVEL_ENOUGH] = [0.62, 0.86];
/** How far down the quilt the sheet is turned over, and how much of that lies in its own shade, in metres. */
const [TURNED_DOWN, IN_SHADE] = [1.3, 0.3];
/** Nobody has sewn two of the same next to each other. */
const patchAt = (round: number, up: number) => PATCHES[(((round * 2 + up * 3 + (up >> 1)) % PATCHES.length) + PATCHES.length) % PATCHES.length]!;
type Corners = readonly Triple[];
/** From how high up on the quilt lies on the lawn, and how wide its hem is, in metres. */
const [LIES_FROM, HEM] = [0.03, 0.32];
/** Cuts a face in two, so that an edge runs straight through it: what lies below zero and what lies above. */
const cut = (face: Corners, over: (corner: Triple) => number): readonly [below: Corners, above: Corners] => {
  const [below, above]: [Triple[], Triple[]] = [[], []];
  face.forEach((from, i) => {
    const to = face[(i + 1) % face.length]!;
    const [a, b] = [over(from), over(to)];
    (a < 0 ? below : above).push(from);
    if (a < 0 === b < 0) return;
    const k = a / (a - b);
    const edge: Triple = [lerp(from[0], to[0], k), lerp(from[1], to[1], k), lerp(from[2], to[2], k)];
    below.push(edge); above.push(edge);
  });
  return [below, above];
};
/** Cuts a face wherever `at` passes a whole number, and tells between which of them each piece lies. */
const inBands = (face: Corners, at: (corner: Triple) => number, visit: (piece: Corners, band: number) => void) => {
  const all = face.map(at);
  const last = Math.floor(Math.max(...all));
  let rest = face;
  for (let band = Math.floor(Math.min(...all)); band < last && rest.length > 2; band++) { const [below, above] = cut(rest, (corner) => at(corner) - band - 1); if (below.length > 2) visit(below, band); rest = above; }
  if (rest.length > 2) visit(rest, last);
};
const [RIM, TRODDEN, TRODDEN_RIM, IN_SNOW, IN_SNOW_RIM] = [0.2, "#dcc8a0", "#bba27a", "#cddae4", "#a8bccc"];
/** No path is as straight as it was meant to be. */
const wobble = (x: number, z: number) => (bumps(x * 0.8, z * 0.8) - 0.5) * 0.22;
const layGround = (to: Solids, paths: Solids) => {
  const known = new Map<number, number>();
  /** Neighbouring faces share their corners. */
  const off = ([x, , z]: Triple) => { const key = Math.round(x * 100) * 1e5 + Math.round(z * 100); const found = known.get(key) ?? offThePath({ x, z }) + wobble(x, z); known.set(key, found); return found; };
  const [open, trodden] = [new Map<string, number[]>(), new Map<string, number[]>()];
  const paint = (face: Corners, color: string, faces = open) => { const list = faces.get(color) ?? faces.set(color, []).get(color)!; for (let i = 2; i < face.length; i++) list.push(...face[0]!, ...face[i - 1]!, ...face[i]!); };
  const [a, b, up] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  mountainFaces((bends) => {
    const corners = bends.map(([x, z, y]): Triple => [x, y, z]) as unknown as readonly [Triple, Triple, Triple];
    const [p, q, r] = corners;
    const [, raised] = cut(corners, ([, y]) => y - LIES_FROM);
    const [path, beside] = cut(raised, off);
    const [rim, face] = cut(beside, (corner) => off(corner) - RIM);
    for (const [part, below, above] of [[path, TRODDEN, IN_SNOW], [rim, TRODDEN_RIM, IN_SNOW_RIM]] as const) { const [low, high] = cut(part, ([, y]) => y - SNOW_LINE); paint(low, below, trodden); paint(high, above, trodden); }
    up.crossVectors(a.set(q[0] - p[0], q[1] - p[1], q[2] - p[2]), b.set(r[0] - p[0], r[1] - p[1], r[2] - p[2])).normalize();
    const [hem, sewn] = cut(face, ([, y]) => y - LIES_FROM - HEM);
    const [quilt, out] = cut(sewn, ([x, y]) => y - quiltTop(x) + TURNED_DOWN);
    const [shaded, over] = cut(out, ([x, y]) => y - quiltTop(x) + TURNED_DOWN - IN_SHADE);
    const [sheet, bare] = cut(over, ([x, y]) => y - quiltTop(x));
    const [low, high] = cut(bare, ([x, y, z]) => y - SNOW_LINE + 1 - bumps(x * 0.5, z * 0.5) * 2);
    const rock = ROCKS[Math.floor(bumps(p[0] * 1.7, p[2] * 1.7) * 2.99)]!;
    /** Right at the back, where nobody looks, it goes round from the last patch to the first. */
    const isJoin = p[0] < RISER.x + 4 && p[0] > RISER.x - 4 && p[2] < RISER.z - 6;
    if (quilt.length > 2) inBands(quilt, (corner) => onQuilt(...corner)[1], (row, level) => {
      if (isJoin) paint(row, patchAt(0, level)); else inBands(row, (corner) => onQuilt(...corner)[0], (patch, round) => paint(patch, patchAt(round, level)));
    });
    paint(hem, SHEET_FOLD); paint(shaded, SHEET_FOLD); paint(sheet, SHEET);
    paint(low, up.y > LEVEL_ENOUGH ? MOSS : rock); paint(high, up.y > TOO_STEEP ? SNOW : rock);
  });
  for (const [solids, faces] of [[to, open], [paths, trodden]] as const) for (const [color, points] of faces) {
    const shape = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
    shape.computeVertexNormals();
    solids.add(shape, color, [0, 0, 0]);
  }
};

/** Rows of points become a sheet that is seen from above. */
const sheetOf = (rows: readonly (readonly Triple[])[], isRound = false) => {
  const wide = rows[0]!.length;
  const index: number[] = [];
  for (let row = 0; row < rows.length - 1; row++) for (let i = 0; i < wide - (isRound ? 0 : 1); i++) {
    const [p, q] = [row * wide + i, row * wide + ((i + 1) % wide)];
    index.push(p, p + wide, q, q, p + wide, q + wide);
  }
  return new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(rows.flat(2), 3)).setIndex(index);
};
/** Which way a line goes at each of its points. */
const alongIt = (line: readonly Bend[], i: number): Pair => { const [from, to] = [line[Math.max(0, i - 1)]!, line[Math.min(line.length - 1, i + 1)]!]; const [dx, dz] = [to[0] - from[0], to[1] - from[1]]; const long = Math.hypot(dx, dz) || 1; return [dx / long, dz / long]; };
const EVERY = 0.4;
const finely = (line: readonly Bend[]): Bend[] => line.slice(1).flatMap((to, i) => { const from = line[i]!; const steps = Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1]) / EVERY); return Array.from({ length: steps }, (_, step): Bend => { const k = step / steps; return [lerp(from[0], to[0], k), lerp(from[1], to[1], k), lerp(from[2], to[2], k)]; }); }).concat([line.at(-1)!]);
/** Over the lawn, clear of what else lies on it. The mountain rises out of that. */
const layWay = (to: Solids) => {
  const line = finely([...WAY_THERE, ...PATH_UP[0]!.slice(1, 4)]);
  for (const [color, half, y] of [[TRODDEN_RIM, TRODDEN_HALF + RIM, -0.02], [TRODDEN, TRODDEN_HALF, -0.008]] as const) {
    const shape = sheetOf(line.map(([x, z], i) => { const [dx, dz] = alongIt(line, i); const wide = half - wobble(x, z); return SIDES.map((side): Triple => [x + dz * side * wide, y, z - dx * side * wide]); }));
    shape.computeVertexNormals();
    to.add(shape, color, [0, 0, 0], { bare: true });
  }
};

/** A cross-section, as metres to one side and up, carried along a line. */
const swept = (line: readonly Bend[], section: readonly Pair[]) => line.map(([x, z], i) => { const [dx, dz] = alongIt(line, i); return section.map(([side, up]): Triple => { const [px, pz] = [x - dz * side, z + dx * side]; return [px, Math.max(mountainHeight({ x, z }) + up, Math.abs(side) < SLIDE_HALF ? mountainHeight({ x: px, z: pz }) + 0.03 : -Infinity), pz]; }); });
/** The same, with both ends closed. */
const beam = (line: readonly Bend[], section: readonly Pair[]) => { const rows = swept(line, section); const closed = (row: readonly Triple[]): Triple[] => { const middle = [0, 1, 2].map((axis) => row.reduce((sum, one) => sum + one[axis]!, 0) / row.length) as unknown as Triple; return row.map(() => middle); }; return sheetOf([closed(rows[0]!), ...rows, closed(rows.at(-1)!)]); };
const KERB_EVERY = 4;
const laySlide = (to: Solids) => {
  const line = finely(SLIDE);
  const add = (shape: THREE.BufferGeometry, color: string, bare = false) => { const faceted = shape.toNonIndexed(); faceted.computeVertexNormals(); to.add(faceted, color, [0, 0, 0], { bare }); };
  add(sheetOf(swept(line, [[1.2, 0.36], [0.75, 0.1], [0, 0.05], [-0.75, 0.1], [-1.2, 0.36]])), ICE, true);
  for (const side of SIDES) for (let from = 0, nth = 0; from < line.length - 1; from += KERB_EVERY, nth++) {
    const kerb: readonly Pair[] = [[1.5, -0.5], [1.46, 0.5], [1.16, 0.5], [1.12, 0]];
    add(beam(line.slice(from, from + KERB_EVERY + 1), side > 0 ? kerb : kerb.map(([out, up]): Pair => [-out, up]).reverse()), KERB[nth % 2]!);
  }
};

/** Fast asleep, with the path going past under its eyes. */
const layFace = (to: Carving) => {
  const on = (x: number, z: number, lift: number): Triple => [x, mountainHeight({ x, z }) + lift, z];
  for (const side of SIDES) {
    const eye = to.within(on(-54.2 + side * 4.3, -47.9, 1.5), [-0.3, side * 0.14, -side * 0.05]);
    eye.ball(SKIN, [4.3, 3.3, 2.2], [0, 0, -0.1], { sides: 16 });
    eye.bent(LASHES, [[-2, -0.1, 0.5], [-1, -0.92, 1], [0, -1.18, 1.1], [1, -0.92, 1], [2, -0.1, 0.5]], 0.15, { segments: 14, sides: 5 });
    for (const [x, y, z, roll] of [[-1.35, -0.86, 0.95, 0.5], [0, -1.34, 1.14, 0], [1.35, -0.86, 0.95, -0.5]] as const) eye.within([x, y, z], [0.5, 0, -roll]).tube(LASHES, [0.05, 0.11, 0.7], [0, -0.26, 0], { sides: 5 });
    for (const [x, y, wide] of [[-1.25, 1.75, 1.7], [0, 2.02, 2], [1.25, 1.75, 1.7]] as const) eye.ball(SNOW, [wide, 0.95, 1.5], [x, y + side * x * 0.12, 0.1], { sides: 9 });
  }
  const nose = to.within(on(-54.2, -41.3, 1.3));
  nose.ball(SKIN, [3.3, 2.9, 3.3], [0, 0, 0], { sides: 16 });
  for (const side of SIDES) nose.ball(SKIN, [1.5, 1.3, 1.6], [side * 1.35, -0.5, 0.35], { sides: 10 });
};

/** From the middle of its band to where the bobble hangs, and how thick it is on the way. */
const CAP_AT = { x: -54, z: -63.2 } as const;
const CAP_BENDS: readonly (readonly [...Triple, radius: number])[] = [[0, 0.4, 0, 5], [0, 3.2, -0.2, 4.6], [0.3, 6.2, -0.2, 3.8], [1.2, 9.2, 0.4, 2.8], [2.8, 11.2, 1.8, 1.95], [4.4, 10.6, 3.8, 1.3], [5.1, 8.6, 5.1, 0.85], [5.2, 7, 5.6, 0.45]];
/** Where the string of the bobble is tied on, on the map. */
export const CAP_ENDS: Triple = (() => { const [x, y, z] = CAP_BENDS.at(-1)!; return [CAP_AT.x + x, mountainHeight(CAP_AT) + y, CAP_AT.z + z]; })();
const [STRIPES, ROWS_A_STRIPE] = [9, 2];
const layCap = (to: Solids, sides: number) => {
  const [middle, widths] = [new THREE.CatmullRomCurve3(CAP_BENDS.map(([x, y, z]) => new THREE.Vector3(x, y, z))), CAP_BENDS.map(([, , , radius]) => radius)];
  const rows = STRIPES * ROWS_A_STRIPE;
  const frames = middle.computeFrenetFrames(rows, false);
  const rings = Array.from({ length: rows + 1 }, (_, row) => {
    const at = (row / rows) * (widths.length - 1);
    const i = Math.min(widths.length - 2, Math.floor(at));
    const [centre, radius] = [middle.getPoint(row / rows), lerp(widths[i]!, widths[i + 1]!, at - i)];
    return Array.from({ length: sides }, (_, side): Triple => { const angle = (-side / sides) * Math.PI * 2; return centre.clone().addScaledVector(frames.normals[row]!, Math.cos(angle) * radius).addScaledVector(frames.binormals[row]!, Math.sin(angle) * radius).toArray(); });
  });
  const base: Triple = [CAP_AT.x, mountainHeight(CAP_AT), CAP_AT.z];
  for (let stripe = 0; stripe < STRIPES; stripe++) { const shape = sheetOf(rings.slice(stripe * ROWS_A_STRIPE, (stripe + 1) * ROWS_A_STRIPE + 1), true).toNonIndexed(); shape.computeVertexNormals(); to.add(shape, stripe % 2 ? CAP_STRIPE : CAP, base); }
  to.ball(WOOL, [0.95, 0.8, 0.95], CAP_ENDS, { sides: 9 });
  const tufts = 15;
  for (let i = 0; i < tufts; i++) { const angle = (i / tufts) * Math.PI * 2; to.ball(i % 2 ? WOOL : shade(WOOL, 0.95), [2.7, 2.2, 2.5], [base[0] + Math.cos(angle) * 5.05, base[1] + 0.45, base[2] + Math.sin(angle) * 5.05], { sides: 9, turn: [0, -angle, 0] }); }
};

/** On holiday, just under the snow line, which is as warm as they dare. */
const SNOWMAN: Triple = [-37.2, 12.9, -42.4];
const laySnowman = (to: Carving) => {
  const at = to.within(SNOWMAN, [0, 0.35, 0]);
  for (const x of SIDES) at.slab("#b98a5c", [0.08, 1.7, 0.08], [x * 0.55, 0.62, -0.15], { turn: [-0.75, 0, 0] }).slab("#b98a5c", [0.08, 1.2, 0.08], [x * 0.6, 0.45, 0], { turn: [0.8, 0, 0] });
  for (let i = 0; i < 5; i++) at.slab(i % 2 ? "#fff6e2" : "#4f9fae", [0.22, 1.6, 0.05], [(i - 2) * 0.22, 0.66, -0.1], { turn: [-0.75, 0, 0] });
  at.ball(WOOL, [1.05, 0.9, 1.05], [0, 0.72, 0.18], { sides: 11 }).ball(WOOL, [0.78, 0.74, 0.76], [0, 1.24, -0.2], { sides: 11 }).ball(WOOL, [0.56, 0.54, 0.56], [0, 1.72, -0.42], { sides: 10 });
  for (const x of SIDES) at.tube(LASHES, [0.12, 0.12, 0.05], [x * 0.13, 1.8, -0.15], { turn: [Math.PI / 2 - 0.2, 0, 0], sides: 9, bare: true });
  at.slab(LASHES, [0.4, 0.04, 0.03], [0, 1.85, -0.15], { bare: true }).cone("#f08a3a", [0.06, 0.34, 6], [0, 1.68, 0], { turn: [Math.PI / 2, 0, 0] });
  at.tube("#fbf3e0", [0.05, 0.05, 2.9], [0.95, 1.45, -0.5], { sides: 6 });
  for (let i = 0; i < 8; i++) at.put(new THREE.ConeGeometry(1.4, 0.6, 2, 1, true, (i * Math.PI) / 4, Math.PI / 4), i % 2 ? "#fffaf0" : "#e8604f", [0.95, 2.95, -0.5]);
};

/** Put out for the morning. */
const SLIPPERS: readonly (readonly [...Pair, yaw: number])[] = [[-64.3, -22.7, 0.35], [-66.6, -23.1, 0.05]];
const laySlippers = (to: Carving) => {
  for (const [x, z, yaw] of SLIPPERS) to.within([x, 0, z], [0, yaw, 0]).ball("#8a5a78", [1.5, 0.34, 2.9], [0, 0.12, 0], { sides: 14 }).ball(CAP, [1.5, 1.35, 1.7], [0, 0.35, 0.55], { sides: 14 }).ball("#5d3b4f", [1.02, 0.7, 0.4], [0, 0.52, -0.22], { sides: 10, bare: true }).ball(WOOL, [0.62, 0.62, 0.62], [0, 1.05, 0.75], { sides: 8 });
};
/** What nobody walks through up there, on the map, and how wide it is from its middle. */
export const OBSTACLES: readonly (readonly [...Pair, radius: number])[] = [[CAP_AT.x, CAP_AT.z, 5.9], [SNOWMAN[0], SNOWMAN[2], 0.95], ...[WAY_UP, WAY_DOWN].map(([x, , z]) => [x, z, 0.12] as const), ...SIDES.map((side) => [RISER_SIGN[0] + side * 1.05, RISER_SIGN[2], 0.15] as const), ...SLIPPERS.map(([x, z]) => [x, z, 1.1] as const)];
const laySigns = (to: Carving) => {
  const posts = to.within(RISER_SIGN, [0, 0.1, 0]);
  for (const x of SIDES) posts.crate(DARK_WOOD, [0.15, 2.95, 0.15], [x * 1.05, 1.45, 0]);
  for (const at of [WAY_UP, WAY_DOWN]) to.within(at).tube(WOOD, [0.07, 0.09, 2.4], [0, 1.15, 0], { sides: 7 });
  layBoards(to, "riser");
};

/** Seconds from one breath to the next. */
export const BREATHES = 5.5;
/** Out of its mouth, up past its nose and away over the town. */
const [SNORES, SNORE_LASTS, SNORE_FROM]: readonly [number, number, Triple] = [4, BREATHES * 2, [-52.4, 11.6, -38.4]];
const snoring = () => {
  const letter = Carving.start();
  letter.sawn(WOOL, [[-0.5, -0.5], [0.5, -0.5], [0.5, -0.24], [-0.1, -0.24], [0.5, 0.28], [0.5, 0.5], [-0.5, 0.5], [-0.5, 0.24], [0.1, 0.24], [-0.5, -0.28]], 0.2);
  const all = manyOf(letter.done(false), Array.from({ length: SNORES }, () => new THREE.Matrix4()));
  const [at, turn, size, matrix, lean] = [new THREE.Vector3(), new THREE.Quaternion(), new THREE.Vector3(), new THREE.Matrix4(), new THREE.Euler()];
  /** They go much further than where they start. */
  for (const one of all.root.children) one.frustumCulled = false;
  return {
    root: all.root,
    /** Counted in snores, from one to the next. */
    update: (nth: number) => {
      for (let i = 0; i < SNORES; i++) {
        const k = (nth + i / SNORES) % 1;
        at.set(SNORE_FROM[0] + k * 6 + Math.sin(k * 9 + i) * 0.9, SNORE_FROM[1] + k * 15, SNORE_FROM[2] + k * 2.5);
        all.place(i, matrix.compose(at, turn.setFromEuler(lean.set(0, 0.2, Math.sin(k * 8 + i * 2) * 0.22)), size.setScalar((0.35 + k * 1.75) * smooth(k * 7) * smooth((1 - k) * 5) + 1e-3)));
      }
    },
  };
};

/** Metres from the lens to its middle from where on it has no lines round it. */
const LINED = 125;
export const createMountain = ({ isSmall = false }: { readonly isSmall?: boolean } = {}) => {
  const [solids, paths] = [new Solids(), new Solids()];
  layGround(solids, paths); layWay(paths); laySlide(solids); layCap(solids, isSmall ? 12 : 18);
  const details = Carving.start();
  layFace(details); laySnowman(details); laySigns(details); laySlippers(details);
  const near = asScenery(joinedCopies([outdoors(solids.done()), outdoors(paths.done(false), "trodden"), details.done()].map((model) => ({ model, places: [new THREE.Matrix4()] }))));
  const bare = near.children.filter((one): one is THREE.Mesh => one instanceof THREE.Mesh && !isInk(one.material)).slice(0, 2);
  for (const one of bare) one.castShadow = false;
  const land = new THREE.LOD().addLevel(near, 0).addLevel(new THREE.Group().add(...bare.map((one) => one.clone())), LINED);
  land.position.set(RISER.x, 0, RISER.z);
  for (const { object } of land.levels) object.position.set(-RISER.x, 0, -RISER.z);
  const snores = snoring();
  const root = new THREE.Group().add(land, asScenery(snores.root));
  return {
    root,
    /** `time` is the town's. */
    update: (time: number, still: boolean) => { snores.update(still ? 0.4 : ((time % AN_HOUR) * roundsOf(SNORE_LASTS)) / (Math.PI * 2)); },
    close: () => discard(root),
  };
};
