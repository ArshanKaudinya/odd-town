/** The Late Riser: a mountain that is still asleep, with a path up its front and a slide down its side. How high the ground is there, and where on it somebody can stand. */
import { bumps } from "../drawing/geometry.ts";
import { OUTSKIRTS } from "./street.ts";

interface Point { readonly x: number; readonly z: number }
export type Bend = readonly [x: number, z: number, y: number];

const { riser: RISER } = OUTSKIRTS;
/** From the square to the foot, which is level. */
const APPROACH: readonly Bend[] = [[-43.8, 1.2, 0], [-44.2, -5, 0], [-45, -12, 0], [-46.6, -18.5, 0], [-48, -25, 0]];
/** To and fro up the front, so that whoever is on it is never behind the mountain. The last bend of each leg is the first of the next. */
const LEGS: readonly (readonly Bend[])[] = [
  [[-48, -25, 0], [-51, -28.4, 0.5], [-56, -29.8, 1.7], [-62, -30.4, 3.2], [-67.5, -31.4, 4.6], [-70.8, -34, 5.4]],
  [[-70.8, -34, 5.4], [-69, -36.9, 6.1], [-63, -37.8, 7.5], [-54, -37.4, 9.5], [-46, -38, 11.3], [-41.6, -39.4, 12.3], [-39.6, -42, 12.9]],
  [[-39.6, -42, 12.9], [-41.6, -44.6, 13.6], [-47, -45.2, 14.8], [-54, -44.8, 16.4], [-60.6, -45.6, 17.9], [-63.8, -48, 18.7]],
  [[-63.8, -48, 18.7], [-62, -50.8, 19.4], [-57, -52, 20.6], [-52.5, -53.6, 21.7], [-50.4, -55, 22]],
];
const SLIDES_DOWN: readonly Bend[] = [[-46.4, -55.2, 21.9], [-42, -55.9, 20.2], [-36.8, -53.6, 17.2], [-33.4, -48.6, 13.6], [-32.4, -42.6, 10], [-33.4, -36.8, 6.7], [-35.8, -31.4, 3.6], [-39, -27, 1.2], [-43, -24.2, 0.05]];
/** Level ground to stand about on. */
const LEDGES: readonly (readonly [...Bend, radius: number])[] = [[-50.4, -55.2, 22, 4.4], [-71.6, -34, 5.4, 3.3], [-54, -37.6, 9.5, 2.3], [-39, -42.2, 12.9, 3.2]];
const FOOT = { from: [-58.5, -23.6, 0], until: [-43, -23.8, 0], half: 3 } as const satisfies { readonly from: Bend; readonly until: Bend; readonly half: number };
/** Metres from the middle of the path, and of the slide, to its edge. */
export const [PATH_HALF, SLIDE_HALF] = [1.6, 1.1];

const STEPS_A_BEND = 5;
/** Through all of these, without corners. */
const curved = (bends: readonly Bend[]): readonly Bend[] => bends.slice(1).flatMap((to, i) => {
  const from = bends[i]!;
  const [before, after] = [bends[i - 1] ?? from, bends[i + 2] ?? to];
  return Array.from({ length: STEPS_A_BEND }, (_, step) => {
    const t = (step + 1) / STEPS_A_BEND;
    return [0, 1, 2].map((axis) => { const [a, b, c, d] = [before[axis]!, from[axis]!, to[axis]!, after[axis]!]; return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3); }) as unknown as Bend;
  });
}).reduce<Bend[]>((all, one) => [...all, one], [bends[0]!]);

/** A line that ground is level across, so far to each side. */
interface Strip { readonly line: readonly Bend[]; readonly half: number; /** Around the line. */ readonly box: { readonly left: number; readonly right: number; readonly back: number; readonly front: number } }
const strip = (line: readonly Bend[], half: number): Strip => { const [xs, zs] = [line.map(([x]) => x), line.map(([, z]) => z)]; return { line, half, box: { left: Math.min(...xs), right: Math.max(...xs), back: Math.min(...zs), front: Math.max(...zs) } }; };
/** Never more than how far it is to the line, and quickly known. */
const atLeastAway = ({ box: { left, right, back, front } }: Strip, { x, z }: Point) => Math.hypot(Math.max(left - x, 0, x - right), Math.max(back - z, 0, z - front));
interface Nearest { readonly x: number; readonly z: number; readonly y: number; readonly away: number; /** Which way the line goes on there. */ readonly dx: number; readonly dz: number; /** Metres down for each metre on. */ readonly drops: number }
const nearestOn = (line: readonly Bend[], { x, z }: Point): Nearest => {
  let [best, share, least] = [0, 0, Infinity];
  for (let i = 0; i < Math.max(1, line.length - 1); i++) {
    const [from, to] = [line[i]!, line[i + 1] ?? line[i]!];
    const [dx, dz] = [to[0] - from[0], to[1] - from[1]];
    const k = Math.min(1, Math.max(0, ((x - from[0]) * dx + (z - from[1]) * dz) / (dx * dx + dz * dz || 1)));
    const [offX, offZ] = [x - from[0] - dx * k, z - from[1] - dz * k];
    const far = offX * offX + offZ * offZ;
    if (far < least) [best, share, least] = [i, k, far];
  }
  const [from, to] = [line[best]!, line[best + 1] ?? line[best]!];
  const [dx, dz, up] = [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
  const long = Math.hypot(dx, dz) || 1;
  return { x: from[0] + dx * share, z: from[1] + dz * share, y: from[2] + up * share, away: Math.sqrt(least), dx: dx / long, dz: dz / long, drops: -up / long };
};

export const PATH_UP: readonly (readonly Bend[])[] = LEGS.map(curved);
export const SLIDE: readonly Bend[] = curved(SLIDES_DOWN);
export const WAY_THERE: readonly Bend[] = curved(APPROACH);
const LEVELS: readonly Strip[] = [...LEDGES.map(([x, z, y, half]) => strip([[x, z, y]], half)), strip([FOOT.from, FOOT.until], FOOT.half)];
const ON_FOOT: readonly Strip[] = [...PATH_UP, WAY_THERE].map((line) => strip(line, PATH_HALF)).concat(LEVELS);
const DOWN = strip(SLIDE, SLIDE_HALF);
const STRIPS: readonly Strip[] = [...ON_FOOT, DOWN];

/** Corners of the ground so many metres apart. Between them it is as flat as it is drawn. */
const CELL = 0.85;
const GRID = { left: RISER.x - 32, back: RISER.z - 31, wide: 78, deep: 72 } as const;
/** How steeply it goes up by itself, and from how far off a path or a slide shapes the ground. */
const [PEAK, SLOPE_REACH, SHAPES_WITHIN] = [{ x: -53, z: -56.5, y: 24 }, 25.5, 3.2];
/** Metres from where on it does not. */
const SHAPES_UP_TO = 15;
/** Between the levels, the ground is a little higher than the path by itself. */
const wild = (x: number, z: number) => {
  const [dx, dz] = [x - PEAK.x, (z - PEAK.z) * (z > PEAK.z ? 0.86 : 1.18)];
  const out = Math.hypot(dx, dz) / (SLOPE_REACH * (0.9 + bumps(x * 0.09 + 5, z * 0.09 + 2) * 0.24));
  return PEAK.y * (1 - out) + (bumps(x * 0.3, z * 0.3 + 7) - 0.5) * 2.6 * Math.min(1, Math.max(0, (1 - out) * 4));
};
const EDGED = 0.35;
/** The quilt is sewn in rows of so many metres up, each of so many patches round the mountain, and puffed up in between by so much. */
const [ROW, ROUND_IT, PUFFED] = [2.1, 30, 0.45];
/** Where on the quilt something is, in patches: how far round from the middle of the front, and how far up. */
export const onQuilt = (x: number, y: number, z: number): readonly [round: number, up: number] => [(Math.atan2(x - PEAK.x, z - PEAK.z) / (Math.PI * 2)) * ROUND_IT, y / ROW];
const puffed = (at: number) => Math.abs(Math.sin(at * Math.PI));
/** Where the quilt ends, which follows the second leg of the path. */
export const quiltTop = (x: number) => Math.min(12, Math.max(4.6, 5.05 + (x + 71) * 0.235));
const shaped = (i: number, j: number) => {
  const [x, z] = [GRID.left + i * CELL, GRID.back + j * CELL];
  let [sum, all] = [wild(x, z) * SHAPES_WITHIN ** -3, SHAPES_WITHIN ** -3];
  for (const one of STRIPS) {
    if (atLeastAway(one, { x, z }) > SHAPES_UP_TO) continue;
    const { y, away } = nearestOn(one.line, { x, z });
    const weight = Math.max(0, 1 / (Math.max(0, away - one.half - EDGED) ** 3 + 1e-5) - SHAPES_UP_TO ** -3);
    sum += y * weight; all += weight;
  }
  const [y, loose] = [sum / all, SHAPES_WITHIN ** -3 / all];
  if (y <= 0 || y >= quiltTop(x)) return y;
  const [round, up] = onQuilt(x, y, z);
  return y + PUFFED * puffed(round) * puffed(up) * Math.min(1, loose * 2);
};
let corners: Float32Array | undefined;
/** Worked out once, when somebody first asks. */
const heights = () => {
  if (corners) return corners;
  const { wide, deep } = GRID;
  corners = new Float32Array(wide * deep);
  for (let j = 0; j < deep; j++) for (let i = 0; i < wide; i++) corners[j * wide + i] = shaped(i, j);
  return corners;
};
export const isAtTheMountain = ({ x, z }: Point) => x > GRID.left && x < GRID.left + (GRID.wide - 1) * CELL && z > GRID.back && z < GRID.back + (GRID.deep - 1) * CELL;
/** How high the ground lies above the streets. */
export const mountainHeight = (at: Point): number => {
  if (!isAtTheMountain(at)) return 0;
  const { left, back, wide } = GRID;
  const [across, down] = [(at.x - left) / CELL, (at.z - back) / CELL];
  const [i, j] = [Math.floor(across), Math.floor(down)];
  const [u, v] = [across - i, down - j];
  const all = heights();
  const [a, b, c, d] = [all[j * wide + i]!, all[j * wide + i + 1]!, all[(j + 1) * wide + i]!, all[(j + 1) * wide + i + 1]!];
  return Math.max(0, u + v < 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v));
};
/** From where on snow lies all the year round. */
export const SNOW_LINE = 14;
export const isSnowy = (at: Point) => mountainHeight(at) > SNOW_LINE || slideAt(at) !== undefined;
/** The two triangles of each cell that is not under the lawn, exactly as `mountainHeight` has them. */
export const mountainFaces = (visit: (corners: readonly [Bend, Bend, Bend]) => void) => {
  const { left, back, wide, deep } = GRID;
  const all = heights();
  const corner = (i: number, j: number): Bend => [left + i * CELL, back + j * CELL, all[j * wide + i]!];
  for (let j = 0; j < deep - 1; j++) for (let i = 0; i < wide - 1; i++) {
    const [a, b, c, d] = [corner(i, j), corner(i + 1, j), corner(i, j + 1), corner(i + 1, j + 1)];
    if (Math.max(a[2], b[2], c[2]) > 0) visit([a, c, b]);
    if (Math.max(b[2], c[2], d[2]) > 0) visit([b, c, d]);
  }
};

/** What the mountain wears in bed: where it sits, how much room it takes, and up to what height above the sea it reaches. */
export const NIGHTCAP = { x: -54, z: -63.2, radius: 5.9, top: 35 } as const;
/** How much of the path to either side of its middle is trodden. */
export const TRODDEN_HALF = 1.15;
/** Metres from the edge of the trodden path and ledges, and less than nothing on them. */
export const offThePath = (at: Point) => Math.min(...PATH_UP.map((line) => nearestOn(line, at).away - TRODDEN_HALF), ...LEDGES.map(([x, z, , radius]) => Math.hypot(at.x - x, at.z - z) - radius + 0.5));
/** Where on the slide somebody is, if they are, and which way it takes them. */
export const slideAt = (at: Point): Nearest | undefined => {
  if (atLeastAway(DOWN, at) > SLIDE_HALF) return undefined;
  const on = nearestOn(SLIDE, at);
  const [endX, endZ] = SLIDE.at(-1)!;
  return on.away <= SLIDE_HALF && Math.hypot(at.x - endX, at.z - endZ) > SLIDE_HALF && !LEVELS.some(({ line, half }) => nearestOn(line, at).away <= half - 0.4) ? on : undefined;
};
/** Metres in which the slide hardly bends. */
const NEARLY_STRAIGHT = 0.5;
/** Where somebody on the slide is so many metres later, if they stay as far to one side. At the end of it they stop. */
export const furtherDown = (from: Point, metres: number): Point => {
  let at = from;
  for (let gone = 0; gone < metres; gone += NEARLY_STRAIGHT) {
    const on = slideAt(at);
    if (!on) break;
    const [far, aside] = [Math.min(NEARLY_STRAIGHT, metres - gone), (at.z - on.z) * on.dx - (at.x - on.x) * on.dz];
    at = { x: on.x + on.dx * far - on.dz * aside, z: on.z + on.dz * far + on.dx * aside };
  }
  return at;
};
/** The nearest spot there that somebody can stand on. */
export const standsOnMountain = (at: Point): Point => {
  let best: Nearest & { readonly half: number } | undefined;
  for (const one of STRIPS) {
    const { half } = one;
    if (best && atLeastAway(one, at) - half > best.away - best.half) continue;
    const on = nearestOn(one.line, at);
    if (on.away <= half) return at;
    if (!best || on.away - half < best.away - best.half) best = { ...on, half };
  }
  const { x, z, away, half } = best!;
  return { x: x + ((at.x - x) / away) * half, z: z + ((at.z - z) / away) * half };
};
