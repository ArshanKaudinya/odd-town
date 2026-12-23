/** The shared shapes as a model maker would cut them: edges sanded off, foam and clay left lumpy. All stand on their middle, sized in metres. */
import * as THREE from "three";
import type { Block } from "../../design/block.ts";
import { add, clamp, cross, dot, noise, normalize, scaleVec, sub, type Vec2, type Vec3 } from "../../geometry.ts";

/** How much lighter paint is where an edge has been rubbed. */
const RUBBED = 0.3;
class Builder {
  private readonly positions: number[] = [];
  private readonly normals: number[] = [];
  private readonly uvs: number[] = [];
  private readonly tones: number[] = [];
  corner(at: Vec3, normal: Vec3, [u, v]: Vec2, tone: number) {
    this.positions.push(...at);
    this.normals.push(...normal);
    this.uvs.push(u, v);
    this.tones.push(tone);
  }
  /** A flat polygon, anticlockwise as seen from outside, with its grain running along its first side. */
  flat(corners: readonly Vec3[], tone = 0) {
    const [a, b] = [corners[0]!, corners[1]!];
    const normal = normalize(cross(sub(b, a), sub(corners.at(-1)!, a)));
    const across = normalize(sub(b, a));
    const up = cross(normal, across);
    const place = (at: Vec3) => this.corner(at, normal, [dot(at, across), dot(at, up)], tone);
    for (let i = 1; i < corners.length - 1; i++) { place(a); place(corners[i]!); place(corners[i + 1]!); }
  }
  build() {
    const geometry = new THREE.BufferGeometry();
    for (const [name, values, size] of [["position", this.positions, 3], ["normal", this.normals, 3], ["uv", this.uvs, 2], ["tone", this.tones, 1]] as const) geometry.setAttribute(name, new THREE.Float32BufferAttribute(values, size));
    return geometry;
  }
}

const bevelOf = (...sizes: number[]) => clamp(Math.min(...sizes) * 0.16, 0.002, 0.028);
const SIGNS = [-1, 1] as const;
const buildBox = (w: number, h: number, d: number) => {
  const builder = new Builder();
  const half: Vec3 = [w / 2, h / 2, d / 2];
  const bevel = bevelOf(w, h, d);
  const axis = (i: number, size: number): Vec3 => [i === 0 ? size : 0, i === 1 ? size : 0, i === 2 ? size : 0];
  /** The corner of the face along `out`: pulled in from the other two sides. */
  const corner = (signs: Vec3, out: number): Vec3 => [0, 1, 2].map((i) => signs[i]! * (half[i]! - (i === out ? 0 : bevel))) as unknown as Vec3;
  const facingOut = (points: Vec3[], outwards: Vec3) => (dot(cross(sub(points[1]!, points[0]!), sub(points[2]!, points[0]!)), outwards) < 0 ? [points[0]!, ...points.slice(1).reverse()] : points);
  /** Which axis the grain of each side runs along. */
  const GRAIN = [2, 0, 0] as const;
  for (const out of [0, 1, 2] as const) for (const s of SIGNS) {
    const along = GRAIN[out];
    const other = 3 - out - along;
    const at = (a: number, b: number) => corner(add(add(axis(out, s), axis(along, a)), axis(other, b)), out);
    const points: Vec3[] = [at(-1, -1), at(1, -1), at(1, 1), at(-1, 1)];
    const outwards = axis(out, s);
    const wound = dot(cross(sub(points[1]!, points[0]!), sub(points[2]!, points[0]!)), outwards) < 0 ? [points[1]!, points[0]!, points[3]!, points[2]!] : points;
    builder.flat(wound);
  }
  for (const along of [0, 1, 2] as const) {
    const [p, q] = [(along + 1) % 3, (along + 2) % 3] as [number, number];
    for (const sp of SIGNS) for (const sq of SIGNS) {
      const at = (end: number, out: number) => corner(add(add(axis(p, sp), axis(q, sq)), axis(along, end)), out);
      builder.flat(facingOut([at(-1, p), at(1, p), at(1, q), at(-1, q)], add(axis(p, sp), axis(q, sq))), RUBBED);
    }
  }
  for (const x of SIGNS) for (const y of SIGNS) for (const z of SIGNS) builder.flat(facingOut([0, 1, 2].map((out) => corner([x, y, z], out)), [x, y, z]), RUBBED);
  return builder.build();
};
const buildRoof = (w: number, h: number, d: number) => {
  const [x, y, z] = [w / 2, h / 2, d / 2];
  const builder = new Builder();
  builder.flat([[x, -y, z], [x, -y, -z], [0, y, -z], [0, y, z]]);
  builder.flat([[-x, -y, -z], [-x, -y, z], [0, y, z], [0, y, -z]]);
  builder.flat([[-x, -y, -z], [x, -y, -z], [x, -y, z], [-x, -y, z]]);
  builder.flat([[-x, -y, z], [x, -y, z], [0, y, z]]);
  builder.flat([[x, -y, -z], [-x, -y, -z], [0, y, -z]]);
  return builder.build();
};

/** One ring of a turned piece: how wide, how high, which way it faces there and how rubbed it is. */
interface Ring { readonly r: number; readonly y: number; readonly out: number; readonly up: number; readonly tone: number }
const ring = (r: number, y: number, out: number, up: number, tone = 0): Ring => ({ r, y, out, up, tone });
/** Turned on a lathe, `sides` round, from pairs of rings that each bound one band. */
const turned = (w: number, d: number, bands: readonly (readonly [Ring, Ring])[], sides = 32) => {
  const builder = new Builder();
  const girth = (Math.PI * (w + d)) / 2;
  const place = (i: number, { r, y, out, up, tone }: Ring) => {
    const angle = (i / sides) * Math.PI * 2;
    const [s, c] = [Math.sin(angle), Math.cos(angle)];
    const flat = Math.abs(up) > 0.9;
    builder.corner([s * r * w, y, c * r * d], normalize([(s * out) / w, up / Math.max(w, d), (c * out) / d]), flat ? [s * r * w, c * r * d] : [(i / sides) * girth, y], tone);
  };
  for (const [low, high] of bands) for (let i = 0; i < sides; i++) {
    for (const [k, at] of [[i, low], [i + 1, low], [i + 1, high], [i, low], [i + 1, high], [i, high]] as const) place(k, at);
  }
  return builder.build();
};
const buildCylinder = (w: number, h: number, d: number) => {
  const bevel = bevelOf(w, h, d);
  const [y, r] = [h / 2, 0.5 - bevel / Math.min(w, d)];
  return turned(w, d, [
    [ring(0, -y, 0, -1), ring(r, -y, 0, -1)],
    [ring(r, -y, 0.7, -0.7, RUBBED), ring(0.5, -y + bevel, 0.7, -0.7, RUBBED)],
    [ring(0.5, -y + bevel, 1, 0), ring(0.5, y - bevel, 1, 0)],
    [ring(0.5, y - bevel, 0.7, 0.7, RUBBED), ring(r, y, 0.7, 0.7, RUBBED)],
    [ring(r, y, 0, 1), ring(0, y, 0, 1)],
  ]);
};
const buildCone = (w: number, h: number, d: number) => {
  const y = h / 2;
  const slope = Math.min(w, d) / 2 / h;
  return turned(w, d, [[ring(0, -y, 0, -1), ring(0.5, -y, 0, -1)], [ring(0.5, -y, 1, slope), ring(0.03, y * 0.97, 1, slope)], [ring(0.03, y * 0.97, 0.5, 1, RUBBED), ring(0, y, 0, 1, RUBBED)]]);
};

/** How far a lump sticks out in some direction, about -1 to 1. */
type Lumps = (direction: Vec3) => number;
const waves = (scale: number, seed: number): Lumps => {
  const [a, b, c, e] = [0, 1, 2, 3].map((k) => scale * (0.8 + 0.4 * noise(seed + k))) as [number, number, number, number];
  return ([x, y, z]) => (Math.sin(x * a + seed) * Math.sin(y * b + seed * 2) + Math.sin(y * c + z * scale * 0.7) * Math.sin(x * e - z * scale + seed)) / 1.6;
};
interface Lumpiness { readonly depth: number; readonly lumps: Lumps }
const buildBall = (w: number, h: number, d: number, lumpiness?: Lumpiness) => {
  const [columns, rows] = lumpiness ? [30, 20] : [36, 24];
  const geometry = new THREE.SphereGeometry(0.5, columns, rows);
  const [position, uv] = [geometry.getAttribute("position"), geometry.getAttribute("uv")];
  const tones: number[] = [];
  for (let i = 0; i < position.count; i++) {
    const direction = normalize([position.getX(i), position.getY(i), position.getZ(i)]);
    const swell = lumpiness ? lumpiness.lumps(direction) : 0;
    const [x, y, z] = scaleVec(direction, 0.5 * (1 + (lumpiness?.depth ?? 0) * swell));
    position.setXYZ(i, x * w, y * h, z * d);
    uv.setXY(i, (uv.getX(i) * Math.PI * (w + d)) / 2, (uv.getY(i) * Math.PI * h) / 2);
    tones.push(swell * 0.3);
  }
  geometry.setAttribute("tone", new THREE.Float32BufferAttribute(tones, 1));
  geometry.computeVertexNormals();
  /** The seam and the poles have doubled corners, which would each see only half of the ball. */
  const normal = geometry.getAttribute("normal");
  const width = columns + 1;
  for (let row = 0; row <= rows; row++) {
    const [first, last] = [row * width, row * width + columns];
    const together = row === 0 || row === rows ? ([0, row === 0 ? 1 : -1, 0] as Vec3) : normalize([normal.getX(first) + normal.getX(last), normal.getY(first) + normal.getY(last), normal.getZ(first) + normal.getZ(last)]);
    for (const i of row === 0 || row === rows ? Array.from({ length: width }, (_, k) => first + k) : [first, last]) normal.setXYZ(i, ...together);
  }
  return geometry;
};

/** What was never cut to size: how lumpy it is, and how much wider and taller than its box it swells. */
export type Lump = "foam" | "cotton" | "pebble" | "mound";
const LUMPS: Record<Lump, { readonly depth: number; readonly scale: number }> = { foam: { depth: 0.1, scale: 7 }, cotton: { depth: 0.13, scale: 5.5 }, pebble: { depth: 0.1, scale: 3 }, mound: { depth: 0.04, scale: 4 } };

const geometries = new Map<string, THREE.BufferGeometry>();
/** They come back on demand, but nobody needs those of a place that is gone. */
export const forgetSolids = () => { for (const geometry of geometries.values()) geometry.dispose(); geometries.clear(); };
const remembered = (key: string, build: () => THREE.BufferGeometry) => {
  let geometry = geometries.get(key);
  if (!geometry) geometries.set(key, (geometry = build()));
  return geometry;
};
/** A sheet that faces the lens. */
export const sheetSolid = (w: number, h: number) => remembered(["sheet", w, h].join("|"), () => new THREE.PlaneGeometry(w, h).setAttribute("tone", new THREE.Float32BufferAttribute(new Float32Array(4), 1)));
export const boxSolid = (w: number, h: number, d: number) => remembered(["box", w, h, d].join("|"), () => buildBox(w, h, d));
export const lumpSolid = (lump: Lump, w: number, h: number, d: number) => remembered([lump, w, h, d].join("|"), () => { const { depth, scale } = LUMPS[lump]; return buildBall(w, h, d, { depth, lumps: waves(scale, (w * 7 + h * 3) % 5) }); });
/** A round rod with `sides` flats, standing up. */
export const rodSolid = (width: number, length: number, sides: number) => remembered(["rod", width, length, sides].join("|"), () => turned(width, width, [[ring(0.5, -length / 2, 1, 0), ring(0.5, length / 2, 1, 0)], [ring(0.5, length / 2, 0, 1, RUBBED), ring(0, length / 2, 0, 1, RUBBED)]], sides));
export const solidOf = ({ shape, facing, width, height, depth }: Pick<Block, "shape" | "facing" | "width" | "height" | "depth">) => {
  if (shape === "box") return boxSolid(width, height, depth);
  return remembered([shape, facing, width, height, depth].join("|"), () => {
    if (shape === "ball") return buildBall(width, height, depth);
    if (shape === "roof") return facing === "side" ? buildRoof(depth, height, width).rotateY(Math.PI / 2) : buildRoof(width, height, depth);
    const build = shape === "cone" ? buildCone : buildCylinder;
    if (facing === "front") return build(width, depth, height).rotateX(Math.PI / 2);
    if (facing === "side") return build(height, width, depth).rotateZ(-Math.PI / 2);
    return build(width, height, depth);
  });
};
