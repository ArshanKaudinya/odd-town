/** Prints on cloth: thin shapes that follow whatever they lie on, so that they stay crisp from near and far. */
import type { Vec2, Vec3 } from "../../render/src/geometry.ts";
import type { PatternKind } from "../src/look.ts";
import { sheet } from "./sheets.ts";
import type { Shape, Solids } from "./solids.ts";

/** Something that can be printed on. `spot` is a point of it, `out` above the cloth. */
export interface Cloth {
  readonly spot: (around: number, y: number, out: number) => Vec3;
  readonly from: number; readonly to: number;
  /** From which side to which it goes around, in radians. */ readonly arc: Vec2;
}
const ABOVE = 0.006;
const WHOLE = Math.PI * 2;

/** How far cloth is from the middle of what it goes around. */
const radiusAt = ({ spot }: Cloth, around: number, y: number) => { const [[x, , z], [ox, , oz]] = [spot(around, y, 0), spot(around + Math.PI, y, 0)]; return Math.max(0.05, Math.hypot(x - ox, z - oz) / 2); };
const DOT = 0.034;
/** What is within `reach` of its middle at every angle, laid on the cloth. Its first corner is its top, and from afar it is a dot, whatever its shape. */
const patch = (cloth: Cloth, around: number, y: number, reach: (angle: number) => number, corners: number): Shape => {
  const wide = radiusAt(cloth, around, y);
  const within = (edge: (angle: number) => number) => (u: number, v: number) => { const angle = (u + 0.25) * WHOLE; const out = edge(angle) * v; return cloth.spot(around + (Math.cos(angle) * out) / wide, y + Math.sin(angle) * out, ABOVE); };
  return { ...sheet(within(reach), { across: corners, down: 1, round: true }), far: () => sheet(within(() => DOT), { across: 4, down: 1, round: true }) };
};
const lengthAround = (cloth: Cloth) => { const [from, to] = cloth.arc; return radiusAt(cloth, (from + to) / 2, (cloth.from + cloth.to) / 2) * (to - from); };
const scattered = (cloth: Cloth, apart: number, make: (around: number, y: number) => Shape): Shape[] => {
  const { from, to, arc: [start, end] } = cloth;
  const isWhole = end - start > WHOLE - 0.01;
  const across = Math.max(1, Math.round(lengthAround(cloth) / apart));
  const down = Math.max(1, Math.round((to - from) / (apart * 0.86)));
  return Array.from({ length: down }, (_, row) => Array.from({ length: isWhole || row % 2 ? across : across + 1 }, (_, i) => {
    const step = (end - start) / across;
    const around = start + step * (i + (row % 2 ? 0.5 : 0));
    const margin = isWhole ? 0 : step * 0.45;
    return around < start + margin || around > end - margin ? [] : [make(around, from + ((row + 0.5) / down) * (to - from))];
  }).flat()).flat();
};
const band = ({ spot, arc: [start, end] }: Cloth, low: (u: number) => number, high: (u: number) => number, across: number) =>
  sheet((u, v) => spot(start + (end - start) * u, high(u) + (low(u) - high(u)) * v, ABOVE), { across, down: 1, round: end - start > WHOLE - 0.01 });

const heart = (angle: number) => { const x = Math.abs(Math.cos(angle)); const y = Math.sin(angle); return 0.043 * (1 - y * 0.32 + (y > 0 ? (x - 0.42) * 0.5 * y : 0)) * (y < 0 ? 1 - 0.22 * Math.sin(2 * Math.acos(x)) : 1); };
const star = (angle: number) => { const point = Math.abs((((angle - Math.PI / 2) / WHOLE) * 5) % 1); return 0.021 + 0.029 * Math.abs(Math.abs(point) * 2 - 1); };

const PRINTS: Record<Exclude<PatternKind, "none">, (cloth: Cloth) => Shape[]> = {
  stripes: (cloth) => {
    const { from, to } = cloth;
    const count = Math.max(1, Math.round((to - from) / 0.125));
    const each = (to - from) / count;
    return Array.from({ length: count }, (_, i) => band(cloth, () => from + each * (i + 0.28), () => from + each * (i + 0.76), 16));
  },
  spots: (cloth) => scattered(cloth, 0.125, (around, y) => patch(cloth, around, y, () => DOT, 8)),
  hearts: (cloth) => scattered(cloth, 0.15, (around, y) => patch(cloth, around, y, heart, 12)),
  stars: (cloth) => scattered(cloth, 0.155, (around, y) => patch(cloth, around, y, star, 10)),
  zigzag: (cloth) => {
    const { from, to } = cloth;
    const teeth = Math.max(2, Math.round(lengthAround(cloth) / 0.13));
    const count = Math.max(1, Math.floor((to - from) / 0.17));
    const jag = (u: number) => (Math.abs(((u * teeth) % 1) - 0.5) * 2 - 0.5) * 0.062;
    return Array.from({ length: count }, (_, i) => { const y = from + ((i + 0.5) / count) * (to - from); return band(cloth, (u) => y + jag(u) - 0.022, (u) => y + jag(u) + 0.022, teeth * 2); });
  },
  checks: (cloth) => {
    const { from, to, arc: [start, end], spot } = cloth;
    const across = Math.max(2, Math.round(lengthAround(cloth) / 0.17)) * 2;
    const down = Math.max(1, Math.round((to - from) / 0.085));
    const [wide, high] = [(end - start) / across, (to - from) / down];
    return Array.from({ length: across * down }, (_, i) => [i % across, Math.floor(i / across)] as const).filter(([column, row]) => (column + row) % 2 === 0)
      .map(([column, row]) => sheet((u, v) => spot(start + (column + u) * wide, from + (row + 1 - v) * high, ABOVE), { across: 1, down: 1 }));
  },
  halves: (cloth) => {
    const { from, to, arc: [start, end], spot } = cloth;
    const [left, right] = [Math.max(start, 0), Math.min(end, Math.PI)];
    return [sheet((u, v) => spot(left + (right - left) * u, to + (from - to) * v, ABOVE), { across: 10, down: 7 })];
  },
};
export const print = (solids: Solids, cloth: Cloth, kind: PatternKind, color: string) => { if (kind !== "none") PRINTS[kind](cloth).forEach((one) => solids.add(one, color, [0, 0, 0], { bare: true })); };
