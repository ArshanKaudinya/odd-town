import { inkOn } from "../../colors.ts";
import type { Block } from "../../design/block.ts";
import { add, apply, compose, cross, normalize, rotateX, rotateY, rotateZ, scaleVec, sub, translate, type Transform, type Vec2, type Vec3 } from "../../geometry.ts";

export interface Face { readonly indices: readonly number[]; readonly color: string; readonly normal: Vec3 }
/** A flat paper shape glued to one face of a solid. */
export interface Decal { readonly face: number; readonly points: readonly Vec3[]; readonly color: string }
export interface Label { readonly face: number; readonly text: string; readonly color: string; readonly topLeft: Vec3; readonly topRight: Vec3; readonly bottomLeft: Vec3 }
/** A convex polyhedron in world space. */
export interface Solid {
  readonly vertices: readonly Vec3[];
  readonly faces: readonly Face[];
  readonly decals: readonly Decal[];
  readonly labels: readonly Label[];
  readonly color: string;
  /** Shines by itself, so it is never in shade. */
  readonly glowing?: boolean;
  /** Only its decals show, like a face stuck on someone. */
  readonly invisible?: boolean;
}
export const FRONT = 0;
export const LIGHT_DIRECTION: Vec3 = normalize([-0.45, -1, -0.55]);

export interface DecalShape { readonly points: readonly Vec2[]; readonly color: string }
export interface LabelShape { readonly text: string; readonly color: string; readonly center: Vec2; readonly width: number; readonly height: number }
/** Lilita capitals are about 0.56 as wide as they are tall. */
const labelOn = (text: string, color: string, w: number, h: number): LabelShape => {
  const words = text.toUpperCase();
  const height = Math.min(h * 0.62, (w * 0.84) / (words.length * 0.56));
  return { text: words, color, center: [0, 0], width: height * words.length * 0.56, height };
};
interface SolidOptions { readonly decals?: readonly DecalShape[]; readonly labels?: readonly LabelShape[]; readonly sideColor?: string }

const build = (local: readonly Vec3[], faces: readonly { indices: readonly number[]; color: string }[], place: Transform, color: string) => {
  const vertices = local.map((v) => apply(place, v));
  return {
    vertices, color,
    faces: faces.map(({ indices, color: faceColor }) => {
      const [a, b, c] = indices.map((i) => vertices[i]!) as [Vec3, Vec3, Vec3];
      return { indices, color: faceColor, normal: normalize(cross(sub(b, a), sub(c, b))) };
    }),
  };
};

/** Extrudes a counter-clockwise convex outline along z, centred on z = 0. Decals sit on the front (+z). */
export const extrude = (outline: readonly Vec2[], depth: number, color: string, place: Transform, options: SolidOptions = {}): Solid => {
  const n = outline.length;
  const z = depth / 2;
  const side = options.sideColor ?? color;
  const local: Vec3[] = [...outline.map(([x, y]): Vec3 => [x, y, z]), ...outline.map(([x, y]): Vec3 => [x, y, -z])];
  const ring = outline.map((_, i) => i);
  const solid = build(local, [
    { indices: ring, color },
    { indices: ring.map((i) => n + (n - 1 - i)), color },
    ...ring.map((i) => ({ indices: [i, n + i, n + ((i + 1) % n), (i + 1) % n], color: side })),
  ], place, color);
  const onFront = ([x, y]: Vec2): Vec3 => apply(place, [x, y, z]);
  return {
    ...solid,
    decals: (options.decals ?? []).map((d) => ({ face: FRONT, points: d.points.map(onFront), color: d.color })),
    labels: (options.labels ?? []).map(({ text, color: ink, center: [cx, cy], width, height }) => ({
      face: FRONT, text, color: ink,
      topLeft: onFront([cx - width / 2, cy + height / 2]),
      topRight: onFront([cx + width / 2, cy + height / 2]),
      bottomLeft: onFront([cx - width / 2, cy - height / 2]),
    })),
  };
};

export const rect = (cx: number, cy: number, w: number, h: number): Vec2[] => [
  [cx - w / 2, cy - h / 2], [cx + w / 2, cy - h / 2], [cx + w / 2, cy + h / 2], [cx - w / 2, cy + h / 2],
];
export const ellipse = (cx: number, cy: number, rx: number, ry: number, n = 18, from = 0, to = Math.PI * 2): Vec2[] => {
  const closed = to - from >= Math.PI * 2 - 1e-6;
  return Array.from({ length: closed ? n : n + 1 }, (_, i): Vec2 => {
    const a = from + ((to - from) * i) / n;
    return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry];
  });
};
export const box = (w: number, h: number, d: number, color: string, place: Transform, options?: SolidOptions) => extrude(rect(0, 0, w, h), d, color, place, options);

const plain = { decals: [], labels: [] };
/** Pointed along +z, centred on the origin. */
const cone = (rx: number, ry: number, length: number, color: string, place: Transform): Solid => {
  const base = ellipse(0, 0, rx, ry, 10);
  const n = base.length;
  return {
    ...build([...base.map(([x, y]): Vec3 => [x, y, -length / 2]), [0, 0, length / 2]], [
      ...base.map((_, i) => ({ indices: [i, (i + 1) % n, n], color })), { indices: base.map((_, i) => n - 1 - i), color },
    ], place, color), ...plain,
  };
};
const RINGS = 5;
const AROUND = 9;
const ball = (w: number, h: number, d: number, color: string, place: Transform): Solid => {
  const ring = (r: number) => {
    const angle = (r / RINGS) * Math.PI - Math.PI / 2;
    return ellipse(0, 0, Math.cos(angle) / 2, Math.cos(angle) / 2, AROUND).map(([x, z]): Vec3 => [x * w, (Math.sin(angle) / 2) * h, -z * d]);
  };
  const middle = Array.from({ length: RINGS - 1 }, (_, r) => ring(r + 1)).flat();
  const [south, north] = [middle.length, middle.length + 1];
  const at = (r: number, i: number) => r * AROUND + (i % AROUND);
  return {
    ...build([...middle, [0, -h / 2, 0], [0, h / 2, 0]], Array.from({ length: AROUND }, (_, i) => [
      { indices: [south, at(0, i + 1), at(0, i)], color }, { indices: [at(RINGS - 2, i), at(RINGS - 2, i + 1), north], color },
      ...Array.from({ length: RINGS - 2 }, (__, r) => ({ indices: [at(r, i), at(r, i + 1), at(r + 1, i + 1), at(r + 1, i)], color })),
    ]).flat(), place, color), ...plain,
  };
};

/** Folds one shared block out of paper. */
export const folded = (block: Block, group: Transform): Solid => {
  const { shape, facing, width: w, height: h, depth: d, color, text, panels, glow } = block;
  const place = compose(group, translate(block.x, block.y + h / 2, block.z), rotateZ(block.tilt));
  const upright = compose(place, rotateX(-Math.PI / 2));
  const sideways = compose(place, rotateY(Math.PI / 2));
  const solid = ((): Solid => {
    switch (shape) {
      case "box": return box(w, h, d, color, place, {
        decals: panels.map((p) => ({ points: rect(p.x, p.y, p.width, p.height), color: p.color })),
        labels: text ? [labelOn(text, inkOn(color), w, h)] : [],
      });
      case "ball": return ball(w, h, d, color, place);
      case "roof": return facing === "side" ? extrude([[-d / 2, -h / 2], [d / 2, -h / 2], [0, h / 2]], w, color, sideways) : extrude([[-w / 2, -h / 2], [w / 2, -h / 2], [0, h / 2]], d, color, place);
      case "cylinder": return facing === "front" ? extrude(ellipse(0, 0, w / 2, h / 2, 16), d, color, place) : facing === "side" ? extrude(ellipse(0, 0, d / 2, h / 2, 14), w, color, sideways) : extrude(ellipse(0, 0, w / 2, d / 2, 14), h, color, upright);
      case "cone": return facing === "front" ? cone(w / 2, h / 2, d, color, place) : facing === "side" ? cone(d / 2, h / 2, w, color, sideways) : cone(w / 2, d / 2, h, color, upright);
    }
  })();
  return glow > 0.3 ? { ...solid, glowing: true } : solid;
};

/** Where a point's shadow falls on the ground. */
export const groundShadow = (v: Vec3): Vec3 => add(v, scaleVec(LIGHT_DIRECTION, v[1] / -LIGHT_DIRECTION[1]));
