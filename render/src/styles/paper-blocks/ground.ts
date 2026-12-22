import { noise, type Vec3 } from "../../geometry.ts";
import type { GroundDesign } from "../../design/place.ts";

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
