/** Flat shapes as an illustrator draws them: one dark contour of uneven weight, one flat colour, one crisp shade. */
import { Path2D, type SKRSContext2D } from "@napi-rs/canvas";
import { lerp, type Vec2 } from "../../geometry.ts";

export type Pen = SKRSContext2D;
export type Outline = readonly Vec2[];

export const drawn = (trace: (path: Path2D) => void): Path2D => { const path = new Path2D(); trace(path); return path; };
export const joined = (paths: readonly Path2D[]): Path2D => (paths.length === 1 ? paths[0]! : drawn((path) => { for (const one of paths) path.addPath(one); }));

const SHARP = 0.35;
const turnAt = (points: Outline, i: number) => {
  const [a, b, c] = [points[(i + points.length - 1) % points.length]!, points[i]!, points[(i + 1) % points.length]!];
  const [ux, uy, vx, vy] = [b[0] - a[0], b[1] - a[1], c[0] - b[0], c[1] - b[1]];
  return Math.abs(Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy));
};
/** Straight edges with softened corners. Points along a curve are left as they are. */
export const cornered = (points: Outline, radius = 0): Path2D => drawn((path) => {
  points.forEach(([x, y], i) => {
    const before = points[(i + points.length - 1) % points.length]!;
    const after = points[(i + 1) % points.length]!;
    const [back, on] = [Math.hypot(before[0] - x, before[1] - y), Math.hypot(after[0] - x, after[1] - y)];
    const r = radius > 0 && turnAt(points, i) > SHARP ? Math.min(radius, back * 0.45, on * 0.45) : 0;
    const from: Vec2 = [x + ((before[0] - x) / (back || 1)) * r, y + ((before[1] - y) / (back || 1)) * r];
    if (i) path.lineTo(...from);
    else path.moveTo(...from);
    if (r) path.quadraticCurveTo(x, y, x + ((after[0] - x) / (on || 1)) * r, y + ((after[1] - y) / (on || 1)) * r);
  });
  path.closePath();
});
/** A soft closed curve that passes by its points. */
export const rounded = (points: Outline): Path2D => drawn((path) => {
  const middle = (i: number): Vec2 => { const [a, b] = [points[i % points.length]!, points[(i + 1) % points.length]!]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; };
  path.moveTo(...middle(points.length - 1));
  points.forEach((point, i) => path.quadraticCurveTo(...point, ...middle(i)));
  path.closePath();
});
export const oval = (x: number, y: number, rx: number, ry = rx, turn = 0): Path2D => drawn((path) => { path.ellipse(x, y, Math.abs(rx), Math.abs(ry), turn, 0, Math.PI * 2); path.closePath(); });
export const slab = (x: number, y: number, width: number, height: number, radius = 0): Path2D => cornered([[x - width / 2, y - height / 2], [x + width / 2, y - height / 2], [x + width / 2, y + height / 2], [x - width / 2, y + height / 2]], radius);
export const curve = (from: Vec2, over: Vec2, to: Vec2, steps = 10): Vec2[] => Array.from({ length: steps + 1 }, (_, i) => {
  const k = i / steps;
  return [lerp(lerp(from[0], over[0], k), lerp(over[0], to[0], k), k), lerp(lerp(from[1], over[1], k), lerp(over[1], to[1], k), k)];
});
export const open = (points: Outline): Path2D => drawn((path) => points.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y))));

const ROUND_END = 5;
/** A band along a line, as wide as `half` says at each point, with round ends. */
export const band = (line: Outline, half: (k: number) => number): Path2D => {
  const last = line.length - 1;
  const across = line.map((_, i): Vec2 => {
    const [a, b] = [line[Math.max(0, i - 1)]!, line[Math.min(last, i + 1)]!];
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [-(b[1] - a[1]) / length, (b[0] - a[0]) / length];
  });
  const side = (i: number, sign: 1 | -1): Vec2 => { const h = half(i / last) * sign; return [line[i]![0] + across[i]![0] * h, line[i]![1] + across[i]![1] * h]; };
  const end = (i: number, outward: 1 | -1): Vec2[] => {
    const [h, [nx, ny]] = [half(i / last), across[i]!];
    return Array.from({ length: ROUND_END }, (_, k) => { const a = ((k + 1) / (ROUND_END + 1)) * Math.PI; const [c, s] = [Math.cos(a) * outward, Math.sin(a) * outward]; return [line[i]![0] + (nx * c + ny * s) * h, line[i]![1] + (ny * c - nx * s) * h]; });
  };
  return cornered([...line.map((_, i) => side(i, 1)), ...end(last, 1), ...line.map((_, i) => side(last - i, -1)), ...end(0, -1)]);
};
/** An arm or a leg: one tapering band that bends softly at the joint. */
export const limb = (from: Vec2, joint: Vec2, to: Vec2, [start, middle, end]: readonly [number, number, number]): Path2D => {
  const near = (a: Vec2, b: Vec2): Vec2 => [lerp(a[0], b[0], 0.62), lerp(a[1], b[1], 0.62)];
  return band([from, ...curve(near(from, joint), joint, near(to, joint), 8), to], (k) => (k < 0.5 ? lerp(start, middle, k * 2) : lerp(middle, end, k * 2 - 1)));
};

/** One flat shape. `shade` is how far its lit side is from its contour on the dark side, in the units it is drawn in. */
export interface Part { readonly path: Path2D; readonly color: string; readonly shade?: number; /** What the light falls on, if that is not the shape itself. */ readonly lit?: Path2D }
export interface Brush {
  readonly pen: Pen;
  /** A colour as it looks in this light. */ readonly tone: (color: string) => string;
  /** Several shapes inside one contour. */
  readonly mass: (parts: readonly Part[], weight?: number) => void;
  readonly fill: (path: Path2D, color: string) => void;
  readonly line: (path: Path2D, width: number, color?: string) => void;
  readonly inside: (path: Path2D, draw: () => void) => void;
}
export interface Paints { readonly ink: string; /** Contour width in the units drawn in; 0 leaves it out. */ readonly contour: number; readonly tone: (color: string) => string; readonly shaded: (color: string) => string }

/** Light comes from the upper left, so contours are heavier below and to the right. Brushes expect y to point up. */
const LEAN = [0.3, -0.42] as const;
const LIGHT = [-1, 0.32] as const;
export const createBrush = (pen: Pen, { ink, contour, tone, shaded }: Paints): Brush => {
  const fill = (path: Path2D, color: string) => { pen.fillStyle = tone(color); pen.fill(path); };
  const inside = (path: Path2D, draw: () => void) => { pen.save(); pen.clip(path); draw(); pen.restore(); };
  const colored = ({ path, color, shade = 0, lit = path }: Part) => {
    if (shade <= 0) return fill(path, color);
    pen.fillStyle = shaded(color);
    pen.fill(path);
    inside(path, () => { pen.translate(shade * LIGHT[0], shade * LIGHT[1]); fill(lit, color); });
  };
  const line = (path: Path2D, width: number, color?: string) => { pen.strokeStyle = color ? tone(color) : ink; pen.lineWidth = width; pen.lineCap = pen.lineJoin = "round"; pen.stroke(path); };
  return {
    pen, tone, fill, inside, line,
    mass: (parts, weight = 1) => {
      const width = contour * weight;
      if (width > 0) {
        pen.save();
        pen.translate(width * LEAN[0], width * LEAN[1]);
        for (const { path } of parts) line(path, width * 2);
        pen.restore();
      }
      parts.forEach(colored);
    },
  };
};
