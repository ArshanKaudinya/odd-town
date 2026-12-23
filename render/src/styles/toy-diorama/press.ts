/** Prints flat colours, dotted shades and one brown line, the way cheap printed card looks. Everything is measured with y pointing up. */
import type { Vec2 } from "../../geometry.ts";
import { darker, INK } from "./ink.ts";

export const SIDES = [-1, 1] as const;
export const oval = (x: number, y: number, rx: number, ry = rx, from = 0, to = Math.PI * 2, steps = 36): Vec2[] =>
  Array.from({ length: steps + 1 }, (_, i) => { const a = from + ((to - from) * i) / steps; return [x + rx * Math.cos(a), y + ry * Math.sin(a)]; });
/** An oval with its corners pushed out: 2 is round, 3 a pillow, 6 nearly a box. `pear` above 0 is wider at the bottom. */
export const pillow = (x: number, y: number, rx: number, ry: number, square = 2.7, pear = 0): Vec2[] => Array.from({ length: 72 }, (_, i) => {
  const [c, s] = [Math.cos((i / 72) * Math.PI * 2), Math.sin((i / 72) * Math.PI * 2)];
  const up = Math.sign(s) * Math.abs(s) ** (2 / square);
  return [x + rx * Math.sign(c) * Math.abs(c) ** (2 / square) * (1 - pear * up), y + ry * up];
});
export const arc = (a: Vec2, control: Vec2, b: Vec2, steps = 14): Vec2[] => Array.from({ length: steps + 1 }, (_, i) => {
  const t = i / steps;
  const s = 1 - t;
  return [s * s * a[0] + 2 * s * t * control[0] + t * t * b[0], s * s * a[1] + 2 * s * t * control[1] + t * t * b[1]];
});
/** A smooth closed shape through every point. */
export const blob = (points: readonly Vec2[]): Vec2[] => points.flatMap((p1, i) => {
  const n = points.length;
  const [p0, p2, p3] = [points[(i + n - 1) % n]!, points[(i + 1) % n]!, points[(i + 2) % n]!];
  return Array.from({ length: 8 }, (_, k): Vec2 => {
    const t = k / 8;
    const along = (d: 0 | 1) => 0.5 * (2 * p1[d] + (p2[d] - p0[d]) * t + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * t * t + (3 * p1[d] - p0[d] - 3 * p2[d] + p3[d]) * t * t * t);
    return [along(0), along(1)];
  });
});
export const mirrored = (points: readonly Vec2[]): Vec2[] => points.map(([x, y]) => [-x, y]);
export const shifted = (points: readonly Vec2[], dx: number, dy: number): Vec2[] => points.map(([x, y]) => [x + dx, y + dy]);
export const star = (x: number, y: number, r: number): Vec2[] => Array.from({ length: 10 }, (_, i) => { const a = Math.PI / 2 + (i * Math.PI) / 5; const k = i % 2 ? r * 0.46 : r; return [x + Math.cos(a) * k, y + Math.sin(a) * k]; });

const pathOf = (points: readonly Vec2[], closed: boolean) => {
  const path = new Path2D();
  points.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)));
  if (closed) path.closePath();
  return path;
};
/** Points to where the light comes from. */
const LIT: Vec2 = [0.62, 0.78];

export interface Ink { /** Width of the brown line; 0 leaves it out. */ readonly line?: number; /** How much of the shape the dots cover, 0 to 1. */ readonly shade?: number }
export class Press {
  readonly g: CanvasRenderingContext2D;
  /** The width of a line and the distance between two dots, in whatever unit is being drawn. */
  readonly line: number;
  readonly dot: number;
  constructor(g: CanvasRenderingContext2D, line: number, dot: number) {
    this.g = g;
    this.line = line;
    this.dot = dot;
    g.lineCap = g.lineJoin = "round";
  }
  fill(points: readonly Vec2[], color: string) {
    this.g.fillStyle = color;
    this.g.fill(pathOf(points, true));
  }
  stroke(points: readonly Vec2[], width = this.line, color = INK, closed = false) {
    this.g.strokeStyle = color;
    this.g.lineWidth = width;
    this.g.stroke(pathOf(points, closed));
  }
  within(points: readonly Vec2[], draw: () => void) {
    this.g.save();
    this.g.clip(pathOf(points, true));
    draw();
    this.g.restore();
  }
  /** A printed shape: flat colour, dots on the side away from the light, and a line around it. */
  shape(points: readonly Vec2[], color: string, { line = this.line, shade = 0.42 }: Ink = {}) {
    this.fill(points, color);
    if (shade > 0) this.within(points, () => this.dots(points, darker(color, 0.3), shade));
    if (line > 0) this.stroke(points, line, INK, true);
  }
  /** Something long and round-ended: straps, tails, antennas. */
  strip(points: readonly Vec2[], width: number, color: string, line = this.line) {
    if (line > 0) this.stroke(points, width + line * 2);
    this.stroke(points, width, color);
  }
  /** Dots that grow towards the dark side until they run together. */
  private dots(points: readonly Vec2[], color: string, cover: number) {
    const reach = points.map(([x, y]) => x * LIT[0] + y * LIT[1]);
    const [dark, light] = [Math.min(...reach), Math.max(...reach)];
    const [xs, ys] = [points.map(([x]) => x), points.map(([, y]) => y)];
    const [left, right, bottom, top] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const pitch = this.dot;
    const path = new Path2D();
    for (let row = Math.floor(bottom / pitch); row * pitch < top + pitch; row++) for (let i = Math.floor(left / pitch); i * pitch < right + pitch; i++) {
      const [x, y] = [(i + (row % 2 ? 0.5 : 0)) * pitch, row * pitch];
      const depth = 1 - (x * LIT[0] + y * LIT[1] - dark) / ((light - dark) * cover || 1);
      if (depth <= 0.03) continue;
      const r = pitch * Math.min(0.8, 0.14 + depth * 0.62);
      path.moveTo(x + r, y);
      path.arc(x, y, r, 0, 7);
    }
    this.g.fillStyle = color;
    this.g.fill(path);
  }
}
