/** The land the town stands on. It reaches as far back as there are streets, and ends in beaches, cliffs and hills. */
import * as THREE from "three";
import { shade } from "../drawing/colors.ts";
import { bumps, clamp, lerp, smooth } from "../drawing/geometry.ts";
import { chanceFor } from "../src/chance.ts";
import { isTurned, LENGTH, OUTSKIRTS, SQUARE } from "../src/street.ts";
import { dusk, roundsOf, whenDrawn } from "./ambience.ts";
import { Carving, crateShape, turnedShape, type Pair, type Steps, type Triple } from "./carving.ts";
import { blob, flat, oblong, ribbon } from "./flats.ts";
import { WOOD } from "./houses.ts";
import { joinedCopies, manyOf, placed } from "./many.ts";
import { BETWEEN_STREETS, streetZ } from "./map.ts";
import { asScenery, isInk, outdoors } from "./outdoors.ts";
import { bushModel, layFarTree, rockModel, treeModel, type Tree } from "./plants.ts";
import { onlyShadow, withoutShadow } from "./shadows.ts";
import { chartShore, SEA_LEVEL } from "./sea.ts";
import { discard, Solids } from "./solids.ts";

const [GRASS, DEEP_GRASS, FRESH_GRASS, SAND, DAMP_SAND, EARTH, DARK_EARTH, ROCK, SNOW] = ["#a3c566", "#86ab55", "#b4d274", "#f0dcaa", "#d9bf8c", "#c08f63", "#99684a", "#a5968a", "#fbf8f0"];
const [ROAD, ROAD_EDGE, PAVEMENT, PAVEMENT_EDGE] = ["#dcc8a0", "#bba27a", "#ece0c6", "#c9b691"];
/** People walk on y = 0, which is the top of the road. */
const [LAWN, PATCH, EDGE, TOP] = [-0.045, -0.03, -0.015, 0];

const { point: HEADLAND, woods: WRONG_WOODS, riser: MOUNTAIN } = OUTSKIRTS;
const [HILL_COUNTRY, BEACH] = [50, 11];
const rounded = (x: number, z: number, [left, right]: Pair, [back, front]: Pair, radius: number) => {
  const [dx, dz] = [Math.abs(x - (left + right) / 2) - (right - left) / 2 + radius, Math.abs(z - (back + front) / 2) - (front - back) / 2 + radius];
  return Math.hypot(Math.max(dx, 0), Math.max(dz, 0)) + Math.min(Math.max(dx, dz), 0) - radius;
};
const melted = (a: number, b: number, softness: number) => { const k = clamp(0.5 + (0.5 * (b - a)) / softness); return lerp(b, a, k) - softness * k * (1 - k); };
/** Metres to the waterline, negative on land. */
export const coastOf = (streets: number) => {
  const back = streetZ(streets - 1);
  return (x: number, z: number) => {
    const town = rounded(x, z, [-26, LENGTH + 28], [back - 21, 21], 16);
    const square = rounded(x, z, [SQUARE.left - 13, -8], [SQUARE.back - 15, 21], 15);
    const hills = rounded(x, z, [-6, LENGTH + 8], [back - HILL_COUNTRY, back], 22);
    const [headland, woods, mountain] = [HEADLAND, WRONG_WOODS, MOUNTAIN].map((one) => Math.hypot(x - one.x, z - one.z) - one.radius) as [number, number, number];
    const neck = rounded(x, z, [WRONG_WOODS.x + 10, SQUARE.left], [-10, 12], 6);
    /** Without it, the sea comes in between the mountain and the first streets. */
    const meadow = rounded(x, z, [MOUNTAIN.x + 14, -4], [MOUNTAIN.z - 12, -8], 12);
    return melted(melted(melted(melted(melted(town, square, 12), hills, 14), headland, 20), melted(woods, neck, 8), 8), melted(mountain, meadow, 12), 12) - bumps(x * 0.045 + 3, z * 0.045 + 9) * 7 - bumps(x * 0.13, z * 0.13) * 1.6;
  };
};
type Coast = ReturnType<typeof coastOf>;
/** 1 where the land ends in a cliff, 0 where it ends in a beach. */
const steepness = (x: number, z: number, back: number) => {
  const byChance = smooth(clamp((bumps(x * 0.028 + 11, z * 0.028 + 2) - 0.42) * 7));
  const atFront = clamp((z - 2) / 9) * clamp((LENGTH + 14 - x) / 8);
  const atHills = clamp((back - 14 - z) / 10);
  const atHeadland = clamp((x - LENGTH - 20) / 7) * clamp((z + 22) / 8);
  const atWoods = clamp((SQUARE.left - 14 - x) / 6);
  const atMountain = clamp((MOUNTAIN.z + 12 - z) / 8) * clamp((-20 - x) / 6);
  return Math.max(byChance * (1 - atFront), atHills, atHeadland, atWoods, atMountain);
};
/** How far from the water the lawn ends, and the beach or the cliff begins. */
const lawnEnds = (steep: number) => lerp(9.6, 2.2, steep);
/** Metres from the edge of the lawn, negative on it. `back` is where the last street is. */
export const lawnEdgeOf = (streets: number) => { const [coast, back] = [coastOf(streets), streetZ(streets - 1)]; return (x: number, z: number) => coast(x, z) + lawnEnds(steepness(x, z, back)); };
interface ShorePoint { readonly x: number; readonly z: number; readonly steep: number }
const slopeAt = (coast: Coast, x: number, z: number): Pair => { const [dx, dz] = [coast(x + 0.4, z) - coast(x - 0.4, z), coast(x, z + 0.4) - coast(x, z - 0.4)]; const long = Math.hypot(dx, dz) || 1; return [dx / long, dz / long]; };
const slideTo = (coast: Coast, from: Pair, distance: number, tries: number): Pair => { let [x, z] = from; for (let i = 0; i < tries; i++) { const [dx, dz] = slopeAt(coast, x, z); const by = distance - coast(x, z); x += dx * by; z += dz * by; } return [x, z]; };
const STEP = 1.9;
/** Walks once round the island, so far from the water. */
const roundTheIsland = (coast: Coast, distance: number, back: number): ShorePoint[] => {
  const start = slideTo(coast, [LENGTH / 2, 9], distance, 12);
  const points: ShorePoint[] = [];
  let [x, z] = start;
  do {
    points.push({ x, z, steep: steepness(x, z, back) });
    const [dx, dz] = slopeAt(coast, x, z);
    [x, z] = slideTo(coast, [x + dz * STEP, z - dx * STEP], distance, 1);
  } while (points.length < 6 || (Math.hypot(x - start[0], z - start[1]) > STEP * 0.8 && points.length < 4000));
  /** A beach turns into a cliff bit by bit. */
  const around = Array.from({ length: 13 }, (_, i) => i - 6);
  return points.map((one, i) => ({ ...one, steep: around.reduce((sum, by) => sum + points.at((i + by) % points.length)!.steep, 0) / around.length }));
};

type Ring = readonly Triple[];
const band = (solids: Solids, inner: Ring, outer: Ring, color: string, isHere: (i: number) => boolean = () => true) => {
  const index: number[] = [];
  const count = inner.length;
  for (let i = 0; i < count; i++) { if (!isHere(i)) continue; const next = (i + 1) % count; index.push(i, i + count, next, next, i + count, next + count); }
  if (!index.length) return;
  const shape = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute([...inner, ...outer].flat(), 3)).setIndex(index);
  shape.computeVertexNormals();
  solids.add(shape, color, [0, 0, 0], { bare: true });
};
const shoreline = function* (solids: Solids, coast: Coast, back: number): Steps<readonly ShorePoint[]> {
  const inland = roundTheIsland(coast, -BEACH, back);
  yield;
  let at: Pair[] = inland.map(({ x, z }) => [x, z]);
  const ring = (metres: (steep: number) => number, height: (steep: number) => number): Ring => { at = at.map((one, i) => slideTo(coast, one, metres(inland[i]!.steep), 2)); return at.map(([x, z], i): Triple => [x, height(inland[i]!.steep), z]); };
  const between = (beach: number, cliff: number) => (steep: number) => lerp(beach, cliff, steep);
  const isCliff = (i: number) => inland[i]!.steep > 0.5;
  const isBeach = (i: number) => !isCliff(i);
  const start = inland.map(({ x, z }): Triple => [x, LAWN, z]);
  const edge = ring((steep) => -lawnEnds(steep), () => LAWN);
  yield;
  const lip = ring(between(-9.1, -1.7), between(LAWN - 0.16, LAWN - 0.5));
  const upper = ring(between(-5.2, -1.5), between(-1.05, -1.3));
  yield;
  const middle = ring(between(-1.9, -0.9), between(-2.3, -2.1));
  const water = ring(between(0.6, -0.3), between(SEA_LEVEL - 0.1, SEA_LEVEL - 0.1));
  yield;
  const below = ring(() => 5, () => SEA_LEVEL - 2.4);
  yield;
  flat(solids, GRASS, [inland.map(({ x, z }) => [x, z])], LAWN);
  band(solids, start, edge, GRASS); band(solids, edge, lip, DEEP_GRASS);
  band(solids, lip, upper, SAND, isBeach); band(solids, lip, upper, EARTH, isCliff);
  band(solids, upper, middle, SAND, isBeach); band(solids, upper, middle, DARK_EARTH, isCliff);
  band(solids, middle, water, DAMP_SAND, isBeach); band(solids, middle, water, ROCK, isCliff);
  band(solids, water, below, DAMP_SAND);
  return inland.map(({ steep }, i) => ({ steep, x: water[i]![0], z: water[i]![2] }));
};

/** The middle of the road from the square to the end of the last street. */
const roadThrough = (streets: number): Pair[] => {
  const points: Pair[] = [];
  for (let stretch = 0; stretch < streets; stretch++) {
    const [z, turned] = [streetZ(stretch) + 1.6, isTurned(stretch)];
    const [from, until] = [stretch ? -1 : SQUARE.right - 1, LENGTH + 1];
    const steps = 46;
    for (let i = 0; i <= steps; i++) { const x = lerp(from, until, i / steps); points.push([turned ? LENGTH - x : x, z]); }
    if (stretch < streets - 1) for (let i = 1; i < 12; i++) { const angle = (i / 12) * Math.PI; points.push([turned ? -1 - Math.sin(angle) * 6 : LENGTH + 1 + Math.sin(angle) * 6, z - (BETWEEN_STREETS / 2) * (1 - Math.cos(angle))]); }
  }
  return points;
};
const roads = (solids: Solids, streets: number) => {
  const middle = roadThrough(streets);
  const [endX, endZ] = middle.at(-1)!;
  for (const [half, y, color] of [[4.72, EDGE, ROAD_EDGE], [4.45, TOP, ROAD]] as const) { ribbon(solids, color, middle, half, y); flat(solids, color, [blob(endX, endZ, half + 0.9, 28, 0.04)], y - 0.004); }
  const pavements = (rim: number) => Array.from({ length: streets }, (_, stretch) => oblong(-rim, LENGTH + rim, streetZ(stretch) - 3.35, streetZ(stretch) - 1.85 + rim * 0.5));
  flat(solids, PAVEMENT_EDGE, pavements(0.4), 0.006); flat(solids, PAVEMENT, pavements(0.2), 0.014);
};
/** From the square to the woods, and from Main Street to the point. */
export const WAYS_OUT = [{ left: WRONG_WOODS.x + 14, right: SQUARE.left + 2, back: -3.4, front: 5.6 }, { left: LENGTH + 11, right: HEADLAND.x - 10, back: -3, front: 7 }] as const;
/** Where the way from the square comes up to the mountain. */
const BEFORE_THE_MOUNTAIN = { left: -64, right: -36, back: -34, front: -10 } as const;
/** Where nothing may grow, because people walk, houses stand or a mountain lies there. */
const isBuiltUp = (x: number, z: number, back: number) => (x > -12.5 && x < LENGTH + 12.5 && z > back - 8.5 && z < 9) || (x > SQUARE.left - 2 && x < -4 && z > SQUARE.back - 8 && z < 9) || [HEADLAND, WRONG_WOODS].some((one) => Math.hypot(x - one.x, z - one.z) < one.radius + 4) || Math.hypot(x - MOUNTAIN.x, z - MOUNTAIN.z) < MOUNTAIN.radius + 2 || [...WAYS_OUT, BEFORE_THE_MOUNTAIN].some(({ left, right, back: far, front }) => x > left && x < right && z > far - 1 && z < front + 1) || (z > 6 && x < LENGTH + 14);
const mountain = (solids: Solids, [x, z]: Pair, radius: number, height: number, seed: number) => {
  const [sides, rows] = [15, 7];
  const chance = chanceFor("mountain", seed);
  const spots = Array.from({ length: rows + 1 }, (_, row) => { const up = row / rows; return Array.from({ length: sides }, (_, i): Triple => { const angle = ((i + (row % 2) / 2) / sides) * Math.PI * 2; const out = row === rows ? 0 : radius * (1 - up) ** 1.25 * chance.between(0.82, 1.2); return [x + Math.cos(angle) * out, LAWN + up * height * (row === rows || !row ? 1 : chance.between(0.93, 1.07)), z + Math.sin(angle) * out]; }); });
  const faces = { grass: [] as number[], rock: [] as number[], snow: [] as number[] };
  const face = (...corners: readonly [Triple, Triple, Triple]) => { const up = corners.reduce((sum, [, y]) => sum + y, 0) / 3 / height; faces[up > 0.62 ? "snow" : up > 0.2 ? "rock" : "grass"].push(...corners.flat()); };
  for (let row = 0; row < rows; row++) for (let i = 0; i < sides; i++) {
    const [a, b, c, d] = [spots[row]![i]!, spots[row]![(i + 1) % sides]!, spots[row + 1]![i]!, spots[row + 1]![(i + 1) % sides]!];
    if (row % 2) { face(a, d, b); face(a, c, d); } else { face(a, c, b); face(b, c, d); }
  }
  for (const [points, color] of [[faces.grass, DEEP_GRASS], [faces.rock, ROCK], [faces.snow, SNOW]] as const) { const shape = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(points, 3)); shape.computeVertexNormals(); solids.add(shape, color, [0, 0, 0]); }
};
const HILLS: readonly (readonly [x: number, behind: number, radius: number, height: number, color: string])[] = [[-1, 27, 13, 6, DEEP_GRASS], [17, 20, 11, 4, FRESH_GRASS], [36, 24, 14, 6.5, GRASS], [54, 21, 12, 5, FRESH_GRASS], [68, 28, 13, 7.5, DEEP_GRASS], [26, 35, 15, 9, DEEP_GRASS]];
/** How high the ground is somewhere in the hills. */
const hillAt = (x: number, z: number, back: number) => HILLS.reduce((top, [hx, behind, radius, height]) => { const far = Math.hypot(x - hx, z - (back - behind)) / radius; return far < 1 ? Math.max(top, height * Math.sqrt(1 - far * far)) : top; }, 0);
const MOUNTAINS: readonly (readonly [x: number, behind: number, radius: number, height: number])[] = [[22, 38, 17, 27], [44, 37, 14, 19], [6, 38, 11, 14]];
/** How much further out than its radius a mountain may bulge. */
const BULGES = 1.2;
/** Its sails reach that far to each side, and over the trees around it by so many metres. */
const MILL = { x: 68, behind: 28, reach: 4.8, over: 4.5 } as const;
/** How high the hills and the mountains behind the last street are at a place, and the mill as far as no tree is as tall. */
export const wildsOf = (streets: number) => {
  const back = streetZ(streets - 1);
  const mill = hillAt(MILL.x, back - MILL.behind, back) + MILL.over;
  return (x: number, z: number) => MOUNTAINS.reduce((top, [mx, behind, radius, height]) => Math.max(top, height * (1 - (Math.hypot(x - mx, z - back + behind) / (radius * BULGES)) ** 0.8)), Math.hypot(x - MILL.x, z - back + MILL.behind) < MILL.reach ? mill : hillAt(x, z, back));
};

const windmill = () => {
  const to = Carving.start();
  to.turned("#fbf3e0", [[2.1, 0], [1.75, 2.2], [1.4, 5.2], [1.36, 5.6]], [0, 0, 0], { sides: 14 }).turned("#c9523f", [[1.75, 0], [1.6, 0.3], [0.9, 1.35], [0, 1.7]], [0, 5.5, 0], { sides: 14 }).sawn("#6b4430", [[-0.55, 0], [0.55, 0], [0.55, 1.5], [0, 2], [-0.55, 1.5]], 0.2, [0, 0, 2.03]);
  for (const y of [2.6, 4.3]) to.within([0, y, 1.72 - y * 0.05]).window([0.55, 0.7], [0, 0, 0], { shape: "arched", frame: "#c9523f" });
  to.tube("#6b4430", [0.16, 0.16, 1.2], [0, 5.9, 1.6], { turn: [Math.PI / 2, 0, 0], sides: 8 });
  const root = new THREE.Group().add(to.done());
  const arms = Carving.start();
  for (let i = 0; i < 4; i++) {
    const arm = arms.within([0, 0, 0], [0, 0, 0]).within([Math.sin(i * Math.PI / 2) * 2.4, Math.cos(i * Math.PI / 2) * 2.4, 0], [0, 0, (-i * Math.PI) / 2]);
    arm.crate("#6b4430", [0.14, 4.6, 0.12], [0, 0.1, 0]).slab("#fff6e2", [1, 3.5, 0.05], [0.56, 0.5, 0]);
    for (const y of [-0.8, 0.1, 1, 1.9]) arm.slab("#b08a62", [1.02, 0.07, 0.09], [0.56, y, 0], { bare: true });
  }
  arms.ball("#c9523f", [0.6, 0.6, 0.5], [0, 0, 0.1], { sides: 9 });
  const sails = arms.done();
  sails.position.set(0, 5.9, 2.25);
  whenDrawn(sails, (time) => { sails.rotation.z = -time * roundsOf(14); });
  return root.add(sails);
};
const beam = () => {
  const reach = 46;
  const shape = new THREE.ConeGeometry(4.6, reach, 14, 1, true).translate(0, -reach / 2, 0).rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(shape, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { dusk },
    vertexShader: "varying float vOut; void main() { vOut = position.z; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: `uniform float dusk; varying float vOut; void main() { gl_FragColor = vec4(vec3(1., .86, .5) * .2 * smoothstep(.4, .9, dusk) * (1. - vOut / ${reach.toFixed(1)}), 1.); }`,
  }));
  return mesh;
};
const lighthouse = () => {
  const to = Carving.start();
  to.turned("#b9ab98", [[3.4, 0], [3.2, 0.5], [2.4, 0.8], [0, 0.8]], [0, 0, 0], { sides: 12 });
  const outAt = (y: number) => 1.75 - y * 0.062;
  for (let i = 0; i < 6; i++) to.tube(i % 2 ? "#fffaf0" : "#d9483b", [outAt(i * 1.75 + 1.75), outAt(i * 1.75), 1.75], [0, 0.8 + i * 1.75 + 0.875, 0], { sides: 18 });
  to.tube("#3a3347", [1.65, 1.35, 0.35], [0, 11.45, 0], { sides: 18 }).ring("#3a3347", [1.55, 0.05], [0, 12.2, 0], { turn: [Math.PI / 2, 0, 0], sides: 18 });
  for (let i = 0; i < 10; i++) { const angle = (i / 10) * Math.PI * 2; to.slab("#3a3347", [0.05, 0.7, 0.05], [Math.cos(angle) * 1.55, 11.9, Math.sin(angle) * 1.55], { bare: true }); }
  for (let i = 0; i < 8; i++) to.within([0, 12.35, 0], [0, (i * Math.PI) / 4, 0]).pane([0.74, 1.4], [0, 0, 0.88]);
  to.turned("#d9483b", [[1.25, 0], [1.05, 0.3], [0.4, 0.95], [0, 1.1]], [0, 13.05, 0], { sides: 14 }).ball("#e0ab3a", [0.36, 0.36, 0.36], [0, 14.2, 0], { sides: 8 });
  for (const [yaw, y] of [[-0.6, 3.4], [-0.6, 6.9], [2.2, 5]] as const) to.within([Math.sin(yaw) * outAt(y - 0.8), y, Math.cos(yaw) * outAt(y - 0.8)], [0, yaw, 0]).window([0.5, 0.8], [0, 0, 0], { shape: "arched", frame: "#3a3347" });
  to.sawn("#3a3347", [[-0.5, 0], [0.5, 0], [0.5, 1.4], [0, 1.85], [-0.5, 1.4]], 0.3, [-0.98, 0.8, 1.42], { turn: [0, -0.6, 0] });
  const hut = to.within([-4.1, 0, 1.4], [0, 0.5, 0]);
  hut.crate("#fffaf0", [2.6, 1.9, 2.2], [0, 0.95, 0]).sawn("#d9483b", [[-1.6, 0], [1.6, 0], [0, 1.4]], 2.6, [0, 1.85, 0]).window([0.6, 0.7], [-0.55, 1.1, 1.12]).slab("#3f7a8a", [0.7, 1.3, 0.1], [0.55, 0.65, 1.12]);
  const root = new THREE.Group().add(to.done());
  const lamp = new THREE.Group().add(beam());
  lamp.position.y = 12.35;
  whenDrawn(lamp, (time) => { lamp.rotation.y = time * roundsOf(13); });
  return root.add(lamp);
};
/** Where it begins, how far it runs out over the water, how wide it is, and how high its planks lie. */
export const PIER = { x: 49, metres: 8.6, planks: 17, end: 2.6, half: 1.35, endHalf: 2.8, y: -0.5 } as const;
const pier = () => {
  const to = Carving.start();
  const { planks } = PIER;
  for (let i = 0; i < planks; i++) to.crate(i % 3 ? WOOD : shade(WOOD, 1.12), [2.7 + (i % 2) * 0.12, 0.12, 0.92], [0, 0, i]);
  for (let i = 0; i <= planks; i += 4) for (const side of [-1, 1]) to.tube("#6b4430", [0.13, 0.15, 5.4], [side * 1.3, -2.1, i], { sides: 7 }).tube("#fbeed8", [0.15, 0.15, 0.16], [side * 1.3, 0.62, i], { sides: 7 });
  to.crate(WOOD, [5.6, 0.12, 3.4], [0, 0, planks + 0.9]);
  const rowing = (x: number, z: number, color: string, yaw: number) => { const at = to.within([x, SEA_LEVEL + 0.35 + 0.32, z], [0, yaw, 0]); at.put(crateShape(1.25, 0.62, 2.9, 0.26), color, [0, 0, 0]).slab("#8a5a43", [0.86, 0.05, 2.3], [0, 0.31, 0], { bare: true }).crate("#e6c890", [1.05, 0.08, 0.3], [0, 0.36, 0.5]).crate("#e6c890", [1.05, 0.08, 0.3], [0, 0.36, -0.5]); };
  rowing(-2.6, 11.5, "#4f8fae", 0.1); rowing(2.7, 13.6, "#e0705a", -0.16);
  to.crate("#c08a4e", [0.8, 0.7, 0.8], [1.9, 0.4, planks + 1.6]).crate("#c08a4e", [0.6, 0.5, 0.6], [2, 1, planks + 1.6]).tube("#a8743f", [0.4, 0.4, 0.9], [-2.1, 0.5, planks + 1.4], { sides: 10 });
  return to.done();
};
/** Along the shore and metres from the water. */
export const PALMS = [[-34, 7], [-13, 7.6], [6.5, 7], [9, 5.4], [40.5, 6.6], [57, 7], [60, 5.6]] as const;
export const PARASOLS = [[13, 6, "#e8604f", "#fffaf0"], [21.5, 5, "#f4b93a", "#fffaf0"], [35.5, 6, "#4f9fae", "#fffaf0"], [-24, 5.6, "#9a6fd0", "#fffaf0"]] as const;
/** On the sand before Main Street, so many metres from the water. */
export const beachHeight = (metres: number) => (metres > 5.2 ? lerp(-1.05, LAWN - 0.16, (metres - 5.2) / 3.9) : lerp(-2.3, -1.05, (metres - 1.9) / 3.3));
export const onBeach = (coast: Coast, x: number, metres: number): Triple => {
  let z = 12;
  while (coast(x, z) < -metres) z += 0.2;
  return [x, beachHeight(metres), z];
};
const seaside = (coast: Coast) => {
  const to = Carving.start();
  for (const [x, metres, color, other] of PARASOLS) {
    const at = to.within(onBeach(coast, x, metres), [0.12, 0, -0.14]);
    at.tube("#fbf3e0", [0.045, 0.045, 2.2], [0, 1.1, 0], { sides: 6 });
    for (let i = 0; i < 8; i++) at.put(new THREE.ConeGeometry(1.35, 0.62, 2, 1, true, (i * Math.PI) / 4, Math.PI / 4), i % 2 ? other : color, [0, 2.1, 0]);
    to.within(onBeach(coast, x + 1.7, metres - 0.4)).crate(color, [0.9, 0.05, 1.9], [0, 0.08, 0], { turn: [0.32, 0, 0] });
  }
  const castle = to.within(onBeach(coast, 28.4, 4.4), [0.2, 0.4, 0]);
  castle.crate("#e6cb8f", [1.2, 0.42, 1], [0, 0.15, 0]);
  for (const x of [-0.5, 0.5]) for (const z of [-0.4, 0.4]) castle.tube("#e6cb8f", [0.18, 0.22, 0.62], [x, 0.3, z], { sides: 8 }).cone("#dcbd7e", [0.24, 0.3, 8], [x, 0.74, z]);
  castle.tube("#6b4430", [0.02, 0.02, 0.4], [0, 0.55, 0], { sides: 4 }).sawn("#d9483b", [[0, 0], [0.26, 0.08], [0, 0.16]], 0.02, [0, 0.58, 0]);
  return to.done();
};

const [TREE_GRID, CLEARING] = [4.6, 40];
/** How near the middle of a clearing has to be for its trees to be drawn in full, and with a line around them. */
interface Reach { readonly full: number; readonly lined: number }
const [REACH, REACH_ON_SMALL]: readonly [Reach, Reach] = [{ full: 42, lined: 92 }, { full: 28, lined: 62 }];
/** Trees that stand near each other are drawn together, so that those behind the camera are not drawn at all. */
const clearingOf = (kinds: ReadonlyMap<Tree, readonly THREE.Matrix4[]>, [x, z]: Pair, { full, lined }: Reach) => {
  const far = asScenery(joinedCopies([...kinds].map(([tree, places]) => { const to = Carving.start(); layFarTree(to, tree); return { model: to.done(), places }; })));
  const bare = far.children.find((one): one is THREE.Mesh => one instanceof THREE.Mesh && !isInk(one.material))!;
  const near = new THREE.Group().add(onlyShadow(new THREE.Mesh(bare.geometry.clone(), bare.material)));
  for (const [tree, places] of kinds) near.add(withoutShadow(manyOf(treeModel(tree, true), places).root));
  const clearing = new THREE.LOD().addLevel(near, 0).addLevel(far, full).addLevel(bare.clone(), lined);
  clearing.position.set(x, 0, z);
  for (const { object } of clearing.levels) object.position.set(-x, 0, -z);
  return clearing;
};
const woods = function* (coast: Coast, back: number, reach: Reach): Steps<THREE.Group> {
  const clearings = new Map<string, { readonly middle: Pair; readonly kinds: Map<Tree, THREE.Matrix4[]> }>();
  const plant = (tree: Tree, at: THREE.Matrix4) => {
    const { x, z } = new THREE.Vector3().setFromMatrixPosition(at);
    const [across, down] = [Math.floor(x / CLEARING), Math.floor(z / CLEARING)];
    const { kinds } = clearings.get(`${across},${down}`) ?? clearings.set(`${across},${down}`, { middle: [(across + 0.5) * CLEARING, (down + 0.5) * CLEARING], kinds: new Map() }).get(`${across},${down}`)!;
    kinds.set(tree, [...(kinds.get(tree) ?? []), at]);
  };
  const bushes: THREE.Matrix4[] = [];
  const chance = chanceFor("woods");
  for (let z = 14; z > back - HILL_COUNTRY; z -= TREE_GRID) for (let x = SQUARE.left - 14; x < LENGTH + 40; x += TREE_GRID) {
    const [px, pz, luck, size, yaw] = [x + chance.between(-1.5, 1.5), z + chance.between(-1.5, 1.5), chance.roll(), chance.between(0.85, 1.5), chance.between(0, 6)];
    const [off, steep] = [coast(px, pz), steepness(px, pz, back)];
    if (off > lerp(-10.8, -3.6, steep) || isBuiltUp(px, pz, back) || Math.hypot(px - MILL.x, pz - back + MILL.behind) < 6) continue;
    const inHills = clamp((back - 8 - pz) / 8);
    if (luck > lerp(0.62, 0.8, inHills)) { if (luck > 0.86) bushes.push(placed(px, hillAt(px, pz, back) + LAWN - 0.05, pz, size * 1.1, yaw)); continue; }
    const tree: Tree = chance.roll() < 0.2 + inHills * 0.62 ? "pine" : chance.pick(["oak", "oak", "poplar", "blossom"]);
    plant(tree, placed(px, hillAt(px, pz, back) + LAWN - 0.15, pz, size, yaw, size * chance.between(0.92, 1.18)));
  }
  for (const [x, metres] of PALMS) { const [px, y, z] = onBeach(coast, x, metres); plant("palm", placed(px, y - 0.1, z, 0.85 + (Math.abs(x) % 3) * 0.12, x)); }
  const root = new THREE.Group();
  for (const { kinds, middle } of clearings.values()) { yield; root.add(clearingOf(kinds, middle, reach)); }
  root.add(manyOf(bushModel(), bushes).root);
  return root;
};
const rocks = (shore: readonly ShorePoint[]) => {
  const chance = chanceFor("rocks");
  const places = shore.flatMap(({ x, z, steep }) => (chance.roll() < (steep > 0.5 ? 0.24 : 0.035) ? [placed(x + chance.between(-1, 1), SEA_LEVEL - 0.15, z + chance.between(-1, 1), chance.between(0.8, 2.6), chance.between(0, 6))] : []));
  return joinedCopies([0, 1].map((seed) => ({ model: rockModel(seed), places: places.filter((_, i) => i % 2 === seed) })));
};

/** Tufts and flowers where nobody walks, too small for a line of their own. */
const [TUFTS, TUFTS_ON_SMALL] = [620, 320];
const meadow = (coast: Coast, back: number, amount: number) => {
  const chance = chanceFor("meadow");
  const [tufts, blooms]: [THREE.Matrix4[], Pair[]] = [[], []];
  for (let i = 0; i < amount; i++) {
    const [x, z] = [chance.between(SQUARE.left - 8, LENGTH + 26), chance.between(Math.max(back - 12, -60), 14)];
    if (coast(x, z) > -11.6 || (z < 8.6 && isBuiltUp(x, z, back))) continue;
    if (chance.roll() < 0.6) tufts.push(placed(x, LAWN, z, chance.between(0.7, 1.4), chance.between(0, 6))); else blooms.push([x, z]);
  }
  const [grass, flowers] = [Carving.start(), Carving.start()];
  for (const [x, lean, tall] of [[-0.12, 0.3, 0.3], [0, 0, 0.42], [0.12, -0.32, 0.32]] as const) grass.cone(DEEP_GRASS, [0.07, tall, 3], [x, tall / 2, 0], { turn: [0, 0, lean], bare: true });
  for (const [x, z] of blooms) {
    const [color, tall] = [chance.pick(["#fbfaf6", "#f4c62f", "#f3a0b6", "#e8505b", "#9a6fd0"]), chance.between(0.2, 0.36)];
    for (let i = 0; i < 3; i++) { const at = [x + chance.between(-0.5, 0.5), z + chance.between(-0.4, 0.4)] as const; flowers.cone(DEEP_GRASS, [0.03, tall, 3], [at[0], tall / 2 + LAWN, at[1]], { bare: true }).ball(color, [0.2, 0.14, 0.2], [at[0], tall + LAWN, at[1]], { sides: 4, bare: true }); }
  }
  return new THREE.Group().add(manyOf(grass.done(false), tufts).root, flowers.done(false));
};
/** All the land for so many streets, with what stands on it for good. */
const groundFor = function* (streets: number, isSmall: boolean): Steps<THREE.Group> {
  const back = streetZ(streets - 1);
  const coast = coastOf(streets);
  const solids = new Solids();
  const shore = yield* shoreline(solids, coast, back);
  yield;
  const chance = chanceFor("patches");
  for (let i = 0; i < 16 + streets * 9; i++) { const [x, z] = [chance.between(SQUARE.left - 4, LENGTH + 22), chance.between(back - 20, 10)]; if (coast(x, z) < -17) flat(solids, i % 2 ? FRESH_GRASS : shade(GRASS, 0.95), [blob(x, z, chance.between(1.6, 4.6), 14, 0.22, 1.5)], PATCH + (i % 5) * 0.001); }
  yield;
  roads(solids, streets);
  yield;
  for (const [x, behind, radius, height, color] of HILLS) solids.add(turnedShape(Array.from({ length: 8 }, (_, i): Pair => [Math.cos((i / 7) * (Math.PI / 2)) * radius, Math.sin((i / 7) * (Math.PI / 2)) * height]), 22), color, [x, LAWN, back - behind]);
  MOUNTAINS.forEach(([x, behind, radius, height], i) => mountain(solids, [x, back - behind], radius, height, i + 1));
  const land = withoutShadow(outdoors(solids.done()));
  yield;
  const mill = windmill();
  mill.position.set(MILL.x, hillAt(MILL.x, back - MILL.behind, back) - 0.3, back - MILL.behind);
  mill.rotation.y = -0.35;
  yield;
  const [light, jetty] = [lighthouse(), pier()];
  yield;
  light.position.set(HEADLAND.x, LAWN, HEADLAND.z);
  jetty.position.set(PIER.x, PIER.y, onBeach(coast, PIER.x, PIER.metres)[2]);
  const small = [seaside(coast), rocks(shore)];
  yield;
  const root = asScenery(new THREE.Group().add(land, yield* woods(coast, back, isSmall ? REACH_ON_SMALL : REACH), mill, light, jetty, ...small, meadow(coast, back, isSmall ? TUFTS_ON_SMALL : TUFTS)));
  yield* chartShore(coast, { left: SQUARE.left - 95, right: LENGTH + 95, back: Math.min(back - HILL_COUNTRY, MOUNTAIN.z - MOUNTAIN.radius) - 45, front: 66 });
  return root;
};
/** How long may be spent on new land before a picture. */
const BUILDING_MS = 2.5;
/** The land grows with the town. New land is made bit by bit, and takes the place of the old when it is ready. */
export const createLand = ({ isSmall = false }: { readonly isSmall?: boolean } = {}) => {
  const root = new THREE.Group();
  let streets = 0;
  let making: { readonly streets: number; readonly steps: Steps<THREE.Group> } | undefined;
  return {
    root,
    /** How many there is room for. */
    streets: () => streets,
    /** Call it for every picture. Only the first land is made in one go. */
    makeRoomFor: (needed: number) => {
      if (needed !== (making?.streets ?? streets)) making = { streets: needed, steps: groundFor(needed, isSmall) };
      if (!making) return;
      const until = streets ? performance.now() + BUILDING_MS : Infinity;
      let step = making.steps.next();
      while (!step.done && performance.now() < until) step = making.steps.next();
      if (!step.done) return;
      for (const old of root.children.slice()) discard(old);
      root.add(step.value);
      streets = making.streets;
      making = undefined;
    },
    close: () => discard(root),
  };
};
