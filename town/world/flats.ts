/** What lies flat on the ground: paths, stones and patches of colour. */
import * as THREE from "three";
import { lerp, smooth } from "../drawing/geometry.ts";
import type { Pair, Triple } from "./carving.ts";
import type { Solids } from "./solids.ts";

const lattice = (x: number, z: number) => { const n = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return n - Math.floor(n); };
/** Repeatable hills and dales between 0 and 1, about one to a metre. */
export const bumps = (x: number, z: number) => {
  const [i, j] = [Math.floor(x), Math.floor(z)];
  const [u, v] = [smooth(x - i), smooth(z - j)];
  return lerp(lerp(lattice(i, j), lattice(i + 1, j), u), lerp(lattice(i, j + 1), lattice(i + 1, j + 1), u), v);
};

const facingUp = (points: readonly Triple[], index: readonly number[]) => new THREE.BufferGeometry()
  .setAttribute("position", new THREE.Float32BufferAttribute(points.flat(), 3)).setAttribute("normal", new THREE.Float32BufferAttribute(points.flatMap(() => [0, 1, 0]), 3)).setIndex([...index]);
/** Any outlines, all of one colour and at one height. */
export const flat = (solids: Solids, color: string, outlines: readonly (readonly Pair[])[], y: number) => {
  const [points, index]: [Triple[], number[]] = [[], []];
  for (const outline of outlines) {
    const corners = outline.map(([x, z]) => new THREE.Vector2(x, z));
    const facesUp = ([a, b, c]: readonly number[]) => corners[b!]!.clone().sub(corners[a!]!).cross(corners[c!]!.clone().sub(corners[a!]!)) < 0;
    for (const face of THREE.ShapeUtils.triangulateShape(corners, [])) index.push(...(facesUp(face) ? face : [...face].reverse()).map((corner) => corner + points.length));
    points.push(...outline.map(([x, z]): Triple => [x, y, z]));
  }
  solids.add(facingUp(points, index), color, [0, 0, 0], { bare: true });
};
export const blob = (x: number, z: number, radius: number, sides: number, uneven: number, long = 1): Pair[] => Array.from({ length: sides }, (_, i) => {
  const angle = (i / sides) * Math.PI * 2;
  const out = radius * (1 - uneven + bumps(x + Math.cos(angle) * 1.4 + 50, z + Math.sin(angle) * 1.4) * uneven * 2);
  return [x + Math.cos(angle) * out * long, z + Math.sin(angle) * out];
});
export const oblong = (left: number, right: number, back: number, front: number): Pair[] => [[left, back], [right, back], [right, front], [left, front]];
/** A way through these points, so wide to each side of the middle, and wider or narrower by up to half of `uneven`, in metres. */
export const ribbon = (solids: Solids, color: string, points: readonly Pair[], half: number, y: number, uneven = 0.4) => {
  const sides = points.flatMap(([x, z], i): Triple[] => {
    const [before, after] = [points[Math.max(0, i - 1)]!, points[Math.min(points.length - 1, i + 1)]!];
    const [dx, dz] = [after[0] - before[0], after[1] - before[1]];
    const long = Math.hypot(dx, dz);
    const out = (side: number) => side * (half + (bumps(x * 0.7 + side * 20, z * 0.7) - 0.5) * uneven);
    return [1, -1].map((side): Triple => [x + (dz / long) * out(side), y, z - (dx / long) * out(side)]);
  });
  solids.add(facingUp(sides, points.slice(1).flatMap((_, i) => [i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2])), color, [0, 0, 0], { bare: true });
};
