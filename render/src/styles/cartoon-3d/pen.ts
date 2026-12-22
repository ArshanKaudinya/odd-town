/** Draws inked, softly shaded cut-outs. Everything is measured with y pointing up. The ink and shading rules are ported from cartoon-3d-short (MIT), see THIRD_PARTY_NOTICES.md. */
import type { Vec2 } from "../../geometry.ts";

export const INK = "#241726";
const channels = (hex: string) => [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
export const mix = (from: string, to: string, k: number) => {
  const target = channels(to);
  return `#${channels(from).map((c, i) => Math.round(c + (target[i]! - c) * k).toString(16).padStart(2, "0")).join("")}`;
};
export const brightness = (hex: string) => { const [r, g, b] = channels(hex); return (0.299 * r + 0.587 * g + 0.114 * b) / 255; };
/** The same colour on the side away from the light: darker and a little cooler. */
export const shadowOf = (hex: string, k = 0.42) => mix(hex, "#24123c", k);
export const lighter = (hex: string, k = 0.4) => mix(hex, "#fff4e4", k);

/** Points up and to the right, where the light comes from. */
const LIGHT: Vec2 = [0.66, 0.75];

export const ellipse = (x: number, y: number, rx: number, ry: number, from = 0, to = Math.PI * 2, steps = 40): Vec2[] =>
  Array.from({ length: steps + 1 }, (_, i) => { const a = from + ((to - from) * i) / steps; return [x + rx * Math.cos(a), y + ry * Math.sin(a)]; });
export interface Bean { readonly x: number; readonly y: number; readonly halfWidth: number; readonly halfHeight: number; /** Above 2 it gets boxier. */ readonly square: number; /** Positive is wider at the bottom. */ readonly pear: number }
export const bean = ({ x, y, halfWidth, halfHeight, square, pear }: Bean): Vec2[] => Array.from({ length: 64 }, (_, i) => {
  const [c, s] = [Math.cos((i / 64) * Math.PI * 2), Math.sin((i / 64) * Math.PI * 2)];
  const up = Math.sign(s) * Math.abs(s) ** (2 / square);
  return [x + halfWidth * Math.sign(c) * Math.abs(c) ** (2 / square) * (1 - pear * up), y + halfHeight * up];
});
export const bent = (a: Vec2, control: Vec2, b: Vec2, steps = 14): Vec2[] => Array.from({ length: steps + 1 }, (_, i) => {
  const t = i / steps;
  const s = 1 - t;
  return [s * s * a[0] + 2 * s * t * control[0] + t * t * b[0], s * s * a[1] + 2 * s * t * control[1] + t * t * b[1]];
});
/** A smooth line through every point. */
export const smoothed = (points: readonly Vec2[], closed = false): Vec2[] => {
  const n = points.length;
  const at = (i: number) => (closed ? points[(i + n) % n]! : points[Math.min(n - 1, Math.max(0, i))]!);
  const out = Array.from({ length: closed ? n : n - 1 }, (_, i) => {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    return Array.from({ length: 8 }, (_unused, k): Vec2 => {
      const t = k / 8;
      const along = (d: 0 | 1) => 0.5 * (2 * p1[d] + (p2[d] - p0[d]) * t + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * t * t + (3 * p1[d] - p0[d] - 3 * p2[d] + p3[d]) * t * t * t);
      return [along(0), along(1)];
    });
  }).flat();
  return closed ? out : [...out, points[n - 1]!];
};

/** Moves the points of a drawing before the ink goes down, so drawn shapes bend instead of tilting. */
export type Warp = (point: Vec2) => Vec2;

/** Turns whatever hangs on `root` more and more the further out it is, so it swings like a whip and not like a plank. */
export const swung = ([rx, ry]: Vec2, angle: number): Warp => ([x, y]) => {
  const [dx, dy] = [x - rx, y - ry];
  const a = angle * Math.min(1.6, Math.hypot(dx, dy) * 2.6);
  return [rx + dx * Math.cos(a) - dy * Math.sin(a), ry + dx * Math.sin(a) + dy * Math.cos(a)];
};

const pathOf = (points: readonly Vec2[], closed: boolean) => {
  const path = new Path2D();
  points.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)));
  if (closed) path.closePath();
  return path;
};

export class Pen {
  readonly g: CanvasRenderingContext2D;
  /** How far the ink reaches outside a shape. */
  ink = 0.02;
  private warp: Warp | undefined;
  constructor(g: CanvasRenderingContext2D) {
    this.g = g;
    g.lineCap = g.lineJoin = "round";
  }
  /** Bends everything `draw` draws. Lines keep their width. */
  warped(warp: Warp, draw: () => void) {
    const outer = this.warp;
    this.warp = outer ? (point) => outer(warp(point)) : warp;
    draw();
    this.warp = outer;
  }
  /** Runs `draw` with its own origin, turn and scale. The ink scales along, except inside a warp. */
  within([x, y]: Vec2, turn: number, scale: number | Vec2, draw: () => void) {
    const [across, up] = typeof scale === "number" ? [scale, scale] : scale;
    if (this.warp) {
      const [c, s] = [Math.cos(turn), Math.sin(turn)];
      return this.warped(([px, py]) => [x + px * across * c - py * up * s, y + px * across * s + py * up * c], draw);
    }
    this.g.save();
    this.g.translate(x, y);
    this.g.rotate(turn);
    this.g.scale(across, up);
    draw();
    this.g.restore();
  }
  clipped(points: readonly Vec2[], draw: () => void) {
    this.g.save();
    this.g.clip(pathOf(this.placed(points), true));
    draw();
    this.g.restore();
  }
  fill(points: readonly Vec2[], color: string | CanvasGradient) {
    this.g.fillStyle = color;
    this.g.fill(pathOf(this.placed(points), true));
  }
  line(points: readonly Vec2[], width: number, color = INK, closed = false) {
    this.g.strokeStyle = color;
    this.g.lineWidth = width;
    this.g.stroke(pathOf(this.placed(points), closed));
  }
  /** A brush stroke that starts `from` wide and ends `to` wide. */
  brushed(points: readonly Vec2[], from: number, to: number, color = INK) {
    const edge = (side: -1 | 1) => points.map(([x, y], i): Vec2 => {
      const [a, b] = [points[Math.max(0, i - 1)]!, points[Math.min(points.length - 1, i + 1)]!];
      const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
      const half = (from + ((to - from) * i) / (points.length - 1)) / 2 / (Math.hypot(dx, dy) || 1);
      return [x - dy * half * side, y + dx * half * side];
    });
    this.fill([...edge(1), ...edge(-1).reverse()], color);
    this.dot(...points[0]!, from / 2, color);
    this.dot(...points.at(-1)!, to / 2, color);
  }
  dot(x: number, y: number, r: number, color = INK) { this.fill(ellipse(x, y, r, r, 0, Math.PI * 2, 20), color); }
  /** An inked shape, lit on one side; the ink is thicker where the light doesn't reach. */
  solid(shape: readonly Vec2[], color: string, { ink = this.ink, shade = 0.42 }: { readonly ink?: number; readonly shade?: number } = {}) {
    const points = this.placed(shape);
    const path = pathOf(points, true);
    if (ink) {
      this.g.save();
      this.g.translate(-LIGHT[0] * ink * 0.35, -LIGHT[1] * ink * 0.35);
      this.g.strokeStyle = this.g.fillStyle = INK;
      this.g.lineWidth = ink * 2;
      this.g.stroke(path);
      this.g.restore();
    }
    this.g.fillStyle = shade ? this.acrossLight(points, color, shadowOf(color, shade)) : color;
    this.g.fill(path);
  }
  private placed(points: readonly Vec2[]) { return this.warp ? points.map(this.warp) : points; }
  private acrossLight(points: readonly Vec2[], lit: string, dark: string) {
    const reach = points.map(([x, y]) => x * LIGHT[0] + y * LIGHT[1]);
    const [near, far] = [Math.max(...reach), Math.min(...reach)];
    const [cx, cy] = [0, 1].map((d) => points.reduce((sum, p) => sum + p[d as 0 | 1], 0) / points.length) as [number, number];
    const middle = cx * LIGHT[0] + cy * LIGHT[1];
    const at = (d: number): Vec2 => [cx + LIGHT[0] * (d - middle), cy + LIGHT[1] * (d - middle)];
    const gradient = this.g.createLinearGradient(...at(near), ...at(far));
    gradient.addColorStop(0, lit);
    gradient.addColorStop(0.38, lit);
    gradient.addColorStop(1, dark);
    return gradient;
  }
  /** A round-ended tube with an ink edge: tails, straps, antennas. */
  tube(points: readonly Vec2[], width: number, color: string, ink = this.ink) {
    this.line(points, width + ink * 2, INK);
    this.line(points, width, color);
  }
}
