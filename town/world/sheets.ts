/** Curved surfaces with a thickness: cloth, shells, brims and everything else that is not a simple solid. */
import type { Vec3 } from "../../render/src/geometry.ts";
import { fewer, more, sidesFor, type Shape, type Surface } from "./solids.ts";

interface Grid {
  readonly across: number; readonly down: number; /** Its left and right edges are one. */ readonly round?: boolean;
  /** How thick it is; without any it is a print that lies on something. */ readonly thick?: number;
  /** Its other side is seen too. */ readonly isLined?: boolean;
  /** It goes all around something and hangs down: its line comes from its far side, and its lining needs none. */ readonly isWrapped?: boolean;
  /** It lies flat on something, so that nobody sees behind it. What is not round does, unless it is lined. */ readonly isPatch?: boolean;
  /** Every column is a corner, so that none can be left out. */ readonly isJagged?: boolean;
}
const NEAR = 1e-7;

/** `point` answers for u from 0 to 1 across and v from 0 to 1 down. The outside faces the viewer when u runs to their right. */
export const sheet = (point: (u: number, v: number) => Vec3, grid: Grid): Shape => {
  const { across, down, thick = 0, isLined = false, isJagged = false } = grid;
  return {
    ...surface(point, grid),
    /** Cloth hangs nearly straight, so that it can do with fewer rows than what is round in both directions. */
    far: () => surface(point, { ...grid, across: isJagged ? across : fewer(across), down: Math.ceil(down * (thick ? 0.5 : 0.6)), thick: isLined ? thick : 0 }, true),
    closeUp: () => surface(point, { ...grid, across: across * 2, down: down * 2 }),
  };
};
const surface = (point: (u: number, v: number) => Vec3, { across, down, thick = 0, round = false, isLined = false, isWrapped = false, isPatch = !round && !isLined }: Grid, isFar = false): Surface => {
  const [columns, rows] = [round ? across : across + 1, down + 1];
  const count = columns * rows;
  const at = (row: number, column: number) => row * columns + (round ? column % columns : column);
  const [places, normals] = [new Float32Array(count * 3), new Float32Array(count * 3)];
  for (let row = 0; row < rows; row++) for (let column = 0; column < columns; column++) places.set(point(column / across, row / down), at(row, column) * 3);
  const index: number[] = [];
  const face = (a: number, b: number, c: number) => {
    const [ax, ay, az] = [places[a * 3]!, places[a * 3 + 1]!, places[a * 3 + 2]!];
    const [px, py, pz, qx, qy, qz] = [places[b * 3]! - ax, places[b * 3 + 1]! - ay, places[b * 3 + 2]! - az, places[c * 3]! - ax, places[c * 3 + 1]! - ay, places[c * 3 + 2]! - az];
    const [x, y, z] = [py * qz - pz * qy, pz * qx - px * qz, px * qy - py * qx];
    if (x * x + y * y + z * z < NEAR * NEAR) return;
    for (const corner of [a, b, c]) { normals[corner * 3]! += x; normals[corner * 3 + 1]! += y; normals[corner * 3 + 2]! += z; }
    index.push(a, b, c);
  };
  for (let row = 0; row < down; row++) for (let column = 0; column < across; column++) {
    const [a, b, c, d] = [at(row, column), at(row, column + 1), at(row + 1, column), at(row + 1, column + 1)];
    face(a, c, b); face(b, c, d);
  }
  const isPole = (row: number) => { const [a, b] = [at(row, 0) * 3, at(row, Math.floor(across / 2)) * 3]; return Math.hypot(places[a]! - places[b]!, places[a + 1]! - places[b + 1]!, places[a + 2]! - places[b + 2]!) < 1e-5; };
  const [topIsPole, bottomIsPole] = [isPole(0), isPole(down)];
  for (const [isOne, row] of [[topIsPole, 0], [bottomIsPole, down]] as const) if (isOne) {
    const sum = [0, 0, 0];
    for (let column = 0; column < columns; column++) for (let axis = 0; axis < 3; axis++) sum[axis]! += normals[at(row, column) * 3 + axis]!;
    for (let column = 0; column < columns; column++) normals.set(sum, at(row, column) * 3);
  }
  const straighten = (values: Float32Array) => { for (let i = 0; i < values.length; i += 3) { const long = Math.hypot(values[i]!, values[i + 1]!, values[i + 2]!) || 1; values[i]! /= long; values[i + 1]! /= long; values[i + 2]! /= long; } return values; };
  straighten(normals);
  if (!thick) { const flat = { position: places, normal: normals, index }; return { ...flat, hull: flat }; }

  /** Each corner that has another one beneath it. Those of a lining come in the same order, so that it can have its own colour. */
  const under = new Map<number, number>();
  for (let corner = 0; corner < count; corner++) {
    const [row, column] = [Math.floor(corner / columns), corner % columns];
    if (isLined || (row === 0 && !topIsPole) || (row === down && !bottomIsPole) || (!round && (column === 0 || column === across))) under.set(corner, count + under.size);
  }
  const [position, normal] = [new Float32Array((count + under.size) * 3), new Float32Array((count + under.size) * 3)];
  position.set(places); normal.set(normals);
  for (const [corner, beneath] of under) for (let axis = 0; axis < 3; axis++) { position[beneath * 3 + axis] = places[corner * 3 + axis]! - normals[corner * 3 + axis]! * thick; normal[beneath * 3 + axis] = -normals[corner * 3 + axis]!; }
  const line = normal.slice();
  const corners = [...index];
  /** The rim, and an ink line that reaches round it. That of a patch lies behind it and only comes out at its edges. */
  const rim = (from: number, to: number, isTurned: boolean) => { const [a, b] = isTurned ? [to, from] : [from, to]; const [c, d] = [under.get(a)!, under.get(b)!]; corners.push(a, c, b, b, c, d); };
  const reach = (edge: number, within: number) => {
    const away = [0, 1, 2].map((axis) => places[edge * 3 + axis]! - places[within * 3 + axis]!);
    const long = Math.hypot(...away) || 1;
    for (const corner of [edge, under.get(edge)!]) away.forEach((one, axis) => { line[corner * 3 + axis]! += one / long; });
  };
  for (let column = 0; column < columns; column++) {
    if (!topIsPole) { if (column < across && !isFar) rim(at(0, column), at(0, column + 1), true); reach(at(0, column), at(1, column)); }
    /** From afar only the hem of cloth is as thick as it is. */
    if (!bottomIsPole) { if (column < across && !(isFar && round && !isWrapped)) rim(at(down, column), at(down, column + 1), false); reach(at(down, column), at(down - 1, column)); }
  }
  if (!round) for (let row = 0; row < rows; row++) {
    if (row < down && !isFar) { rim(at(row, across), at(row + 1, across), true); rim(at(row, 0), at(row + 1, 0), false); }
    reach(at(row, across), at(row, across - 1)); reach(at(row, 0), at(row, 1));
  }
  const lining = isLined ? index.map((_, i) => index[i % 3 === 0 ? i + 1 : i % 3 === 1 ? i - 1 : i]! + count) : [];
  const whole = [...corners, ...lining];
  if (!isPatch) return { position, normal, index: whole, hull: { position, normal: straighten(line), index: isWrapped ? corners : whole } };
  const back = line.slice(0, count * 3).map((one, i) => one - 2 * normals[i]!);
  return { position, normal, index: whole, hull: { position: places, normal: straighten(back), index: index.map((_, i) => index[i % 3 === 0 ? i + 1 : i % 3 === 1 ? i - 1 : i]!) } };
};

/** What is thicker than this at its end has a round end. */
const BLUNT = 0.02;
/** A tube along a curve, thick or thin wherever `radius` says so, closed at both ends. */
export const cord = (path: (v: number) => Vec3, radius: number | ((v: number) => number), { around, along = 6, closed = "both" }: { readonly around?: number; readonly along?: number; /** Which ends are not inside of something else. */ readonly closed?: "both" | "start" | "neither" } = {}): Shape => {
  const wide = typeof radius === "number" ? () => radius : radius;
  const sides = around ?? sidesFor(Math.max(wide(0), wide(0.35), wide(0.65), wide(1)));
  return {
    ...tube(path, wide, sides, along, closed, true),
    far: () => tube(path, wide, fewer(sides), Math.ceil(along / 2), closed, false),
    closeUp: () => tube(path, wide, more(sides), along * 2, closed, true),
  };
};
const tube = (path: (v: number) => Vec3, wide: (v: number) => number, around: number, along: number, closed: "both" | "start" | "neither", isBlunt: boolean): Surface => {
  /** Carried along from one ring to the next, so that the tube never twists. */
  let side: Vec3 = [1, 0, 0];
  const rings = Array.from({ length: along + 1 }, (_, i) => {
    const [before, after] = [path(Math.max(0, (i - 0.5) / along)), path(Math.min(1, (i + 0.5) / along))];
    const [x, y, z] = [after[0] - before[0], after[1] - before[1], after[2] - before[2]];
    const long = Math.hypot(x, y, z) || 1;
    const ahead: Vec3 = [x / long, y / long, z / long];
    const unit = ([a, b, c]: Vec3): Vec3 => { const size = Math.hypot(a, b, c); return size < 1e-4 ? [0, 0, 1] : [a / size, b / size, c / size]; };
    const lean = side[0] * ahead[0] + side[1] * ahead[1] + side[2] * ahead[2];
    side = unit([side[0] - ahead[0] * lean, side[1] - ahead[1] * lean, side[2] - ahead[2] * lean]);
    const up: Vec3 = [ahead[1] * side[2] - ahead[2] * side[1], ahead[2] * side[0] - ahead[0] * side[2], ahead[0] * side[1] - ahead[1] * side[0]];
    return { middle: path(i / along), side, up, ahead, wide: wide(i / along) };
  });
  const [first, last] = [rings[0]!, rings[along]!];
  /** A point closes each end, and one more ring rounds off a blunt one: how wide, and how far beyond the end. */
  const end = (ring: typeof first, way: -1 | 1) => (closed === "neither" || (closed === "start" && way > 0) ? [] : isBlunt && ring.wide > BLUNT ? [{ ring, k: 0.72, out: way * 0.7 }, { ring, k: 0, out: way }] : [{ ring, k: 0, out: way * 0.5 }]);
  const rows = [...end(first, -1).reverse(), ...rings.map((ring) => ({ ring, k: 1, out: 0 })), ...end(last, 1)];
  return surface((u, v) => {
    const { ring, k, out } = rows[Math.round(v * (rows.length - 1))]!;
    const [c, s] = [Math.cos(u * Math.PI * 2) * ring.wide * k, -Math.sin(u * Math.PI * 2) * ring.wide * k];
    return [0, 1, 2].map((axis) => ring.middle[axis]! + ring.side[axis]! * c + ring.up[axis]! * s + ring.ahead[axis]! * out * ring.wide) as unknown as Vec3;
  }, { across: around, down: rows.length - 1, round: true });
};
/** Half a bow: a puffed loop from the knot outwards. */
export const bowLoop = (side: -1 | 1, long: number, high: number, deep: number) => sheet((u, v) => {
  const angle = u * Math.PI * 2;
  const wide = v < 0.72 ? 0.3 + 0.7 * Math.sin((v / 0.72) * (Math.PI / 2)) : Math.sqrt(Math.max(0, 1 - ((v - 0.72) / 0.28) ** 2));
  return [side * v * long, Math.cos(angle) * high * wide, -side * Math.sin(angle) * deep * wide];
}, { across: 10, down: 6, round: true });
