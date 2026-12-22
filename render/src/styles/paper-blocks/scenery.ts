/** The parts of the set no story describes: the torn-paper sky, the threads things hang from, and the shapes laid on the ground. */
import type { GroundDesign, Living } from "../../design/place.ts";
import { lerpVec, noise, translate, type Vec3 } from "../../geometry.ts";
import type { Rgb } from "./light.ts";
import { box, type Solid } from "./solids.ts";

export const GROUND: readonly Vec3[] = [[-60, 0, 30], [60, 0, 30], [60, 0, -60], [-60, 0, -60]];

const slab = (x0: number, z0: number, x1: number, z1: number): Vec3[] => [[x0, 0, z1], [x1, 0, z1], [x1, 0, z0], [x0, 0, z0]];
const flecks = (): Vec3[][] => Array.from({ length: 90 }, (_, i) => {
  const x = noise(i) * 18 - 9;
  const z = noise(i + 200) * 13 - 8;
  const w = 0.12 + noise(i + 400) * 0.2;
  return [[x - w, 0, z + w * 0.5], [x + w, 0, z + w * 0.6], [x + w * 0.7, 0, z - w * 0.6], [x - w * 0.6, 0, z - w * 0.5]];
});
const LAYOUTS: Record<GroundDesign["pattern"], () => Vec3[][]> = {
  plain: () => [],
  ripples: () => Array.from({ length: 60 }, (_, i) => {
    const x = noise(i) * 18 - 9;
    const z = noise(i + 200) * 16 - 11;
    return slab(x, z, x + 0.5 + noise(i + 400) * 0.9, z + 0.07);
  }),
  checks: () => Array.from({ length: 20 * 20 }, (_, i) => [i % 20, Math.floor(i / 20)] as const).filter(([x, z]) => (x + z) % 2).map(([x, z]) => slab(x * 0.9 - 9, z * 0.9 - 10, x * 0.9 - 8.1, z * 0.9 - 9.1)),
  slabs: () => Array.from({ length: 16 * 15 }, (_, i) => {
    const x = (i % 16) - 8;
    const z = Math.floor(i / 16) - 8;
    const inset = 0.05 + noise(x * 31 + z * 17) * 0.05;
    const left = x + (z % 2 ? 0.5 : 0);
    return slab(left + inset, z + inset, left + 1 - inset, z + 1 - inset);
  }),
  planks: () => Array.from({ length: 13 * 5 }, (_, i) => {
    const z = (i % 13) * 0.75 - 4.2;
    const left = Math.floor(i / 13) * 3.4 - 8.5 + (i % 2) * 1.6;
    return slab(left + 0.03, z + 0.03, left + 3.37, z + 0.72);
  }),
  tufts: flecks,
  grit: flecks,
};
const laid = new Map<GroundDesign["pattern"], Vec3[][]>();
/** Flat shapes on the ground, wound counter-clockwise from above. */
export const pavingFor = (pattern: GroundDesign["pattern"]): readonly (readonly Vec3[])[] => {
  let stones = laid.get(pattern);
  if (!stones) laid.set(pattern, (stones = LAYOUTS[pattern]()));
  return stones;
};

const SKY_Z = -58;
const SKY_HALF_WIDTH = 60;
const TEARS = 64;
/** The torn upper edges of the sheets the sky is layered from, highest first, in metres above the ground. */
const TORN_AT = [50, 37, 27, 19, 12.5, 7] as const;
/** One sheet of sky: its torn white core, then the colour that starts just below it. */
export interface Sheet { readonly core: readonly Vec3[]; readonly face: readonly Vec3[]; /** 0 at the top of the sky, 1 at the horizon. */ readonly depth: number }
const tornSheet = (top: number, bottom: number, layer: number): Sheet => {
  const edge = (drop: number, roughness: number): Vec3[] => Array.from({ length: TEARS + 1 }, (_, i) => {
    const x = -SKY_HALF_WIDTH + (i / TEARS) * SKY_HALF_WIDTH * 2;
    return [x, top - drop + Math.sin(x * 0.09 + layer * 2.1) * 1.5 + Math.sin(x * 0.31 + layer) * 0.5 + (noise(i + layer * 97) - 0.5) * roughness, SKY_Z];
  });
  const base: Vec3[] = [[SKY_HALF_WIDTH, bottom, SKY_Z], [-SKY_HALF_WIDTH, bottom, SKY_Z]];
  return { core: [...edge(0, 0.5), ...base], face: [...edge(0.32, 0.75), ...base], depth: (layer + 1) / TORN_AT.length };
};
const OVERLAP = 3.5;
export const SKY_SHEETS: readonly Sheet[] = TORN_AT.map((top, layer) => tornSheet(top, layer === TORN_AT.length - 1 ? -6 : TORN_AT[layer + 1]! - OVERLAP, layer));
export const skyColor = (top: Rgb, low: Rgb, depth: number): Rgb => lerpVec(top, low, depth);

const HUNG_FROM = 2.4;
const THREAD_LENGTH = 40;
/** Clouds and anything else in the air hang on two threads. */
export const threadsFor = ({ blocks, at }: Living, t: number): Solid[] => {
  const [x, y, z] = at(t);
  if (y < HUNG_FROM) return [];
  const widest = blocks.reduce((best, b) => (b.width > best.width ? b : best));
  const top = y + widest.y + widest.height;
  const thickness = Math.max(0.012, -z * 0.0016);
  return [-0.3, 0.3].map((side) => box(thickness, THREAD_LENGTH, thickness, "#efe9da", translate(x + widest.x + side * widest.width, top + THREAD_LENGTH / 2, z + widest.z)));
};
