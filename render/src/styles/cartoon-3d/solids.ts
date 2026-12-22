/** The shared shapes as geometry that knows its size: painted at one scale everywhere, with every edge measured for ink. */
import * as THREE from "three";
import type { Block } from "../../design/block.ts";
import { add, cross, dot, length, normalize, scaleVec, sub, type Vec3 } from "../../geometry.ts";
import { EDGES, NO_EDGE } from "./shading.ts";

class Builder {
  private readonly positions: number[] = [];
  private readonly normals: number[] = [];
  private readonly uvs: number[] = [];
  private readonly edges: number[] = [];
  corner(at: Vec3, normal: Vec3, [u, v]: readonly [number, number], edges: readonly number[]) {
    this.positions.push(...at);
    this.normals.push(...normal);
    this.uvs.push(u, v);
    this.edges.push(...edges);
  }
  /** A rectangle from its lower left corner, given anticlockwise as seen from outside. */
  rectangle(origin: Vec3, across: Vec3, up: Vec3) {
    const [w, h] = [length(across), length(up)];
    const normal = normalize(cross(across, up));
    const place = (i: 0 | 1, k: 0 | 1) => this.corner(add(origin, add(scaleVec(across, i), scaleVec(up, k))), normal, [i * w, k * h], [i * w, (1 - i) * w, k * h, (1 - k) * h]);
    for (const [i, k] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]] as const) place(i, k);
  }
  triangle(corners: readonly [Vec3, Vec3, Vec3]) {
    const [a, b, c] = corners;
    const face = cross(sub(b, a), sub(c, a));
    const normal = normalize(face);
    const across = normalize(sub(b, a));
    const up = cross(normal, across);
    corners.forEach((corner, i) => {
      const opposite = length(sub(corners[(i + 2) % 3]!, corners[(i + 1) % 3]!));
      this.corner(corner, normal, [dot(sub(corner, a), across), dot(sub(corner, a), up)], [0, 1, 2].map((k) => (k === i ? length(face) / opposite : 0)).concat(NO_EDGE));
    });
  }
  build() {
    const geometry = new THREE.BufferGeometry();
    for (const [name, values, size] of [["position", this.positions, 3], ["normal", this.normals, 3], ["uv", this.uvs, 2], [EDGES, this.edges, 4]] as const) geometry.setAttribute(name, new THREE.Float32BufferAttribute(values, size));
    return geometry;
  }
}

/** All stand on their middle, with their long axis up. */
const buildBox = (w: number, h: number, d: number) => {
  const [x, y, z] = [w / 2, h / 2, d / 2];
  const builder = new Builder();
  builder.rectangle([-x, -y, z], [w, 0, 0], [0, h, 0]);
  builder.rectangle([x, -y, -z], [-w, 0, 0], [0, h, 0]);
  builder.rectangle([x, -y, z], [0, 0, -d], [0, h, 0]);
  builder.rectangle([-x, -y, -z], [0, 0, d], [0, h, 0]);
  builder.rectangle([-x, y, z], [w, 0, 0], [0, 0, -d]);
  builder.rectangle([-x, -y, -z], [w, 0, 0], [0, 0, d]);
  return builder.build();
};
const buildRoof = (w: number, h: number, d: number) => {
  const [x, y, z] = [w / 2, h / 2, d / 2];
  const builder = new Builder();
  builder.rectangle([x, -y, z], [0, 0, -d], [-x, h, 0]);
  builder.rectangle([-x, -y, -z], [0, 0, d], [x, h, 0]);
  builder.rectangle([-x, -y, -z], [w, 0, 0], [0, 0, d]);
  builder.triangle([[-x, -y, z], [x, -y, z], [0, y, z]]);
  builder.triangle([[x, -y, -z], [-x, -y, -z], [0, y, -z]]);
  return builder.build();
};
const SIDES = 36;
const around = (i: number): readonly [number, number] => [Math.sin((i / SIDES) * Math.PI * 2), Math.cos((i / SIDES) * Math.PI * 2)];
/** A cylinder, or a cone when `tip` is 0. */
const buildRound = (w: number, h: number, d: number, tip: 0 | 1) => {
  const builder = new Builder();
  const slope = (1 - tip) * 0.5;
  const girth = (Math.PI * (w + d)) / 2;
  const side = (i: number, k: 0 | 1) => {
    const [s, c] = around(i);
    const r = k ? tip / 2 : 0.5;
    builder.corner([s * r * w, (k - 0.5) * h, c * r * d], normalize([s / w, slope / h, c / d]), [(i / SIDES) * girth, k * h], [k * h, tip ? (1 - k) * h : NO_EDGE, NO_EDGE, NO_EDGE]);
  };
  const cap = (y: -1 | 1) => {
    const inner = Math.min(w, d) / 2;
    const place = (i: number | undefined) => { const [s, c] = i === undefined ? [0, 0] : around(i); builder.corner([(s * w) / 2, (y * h) / 2, (c * d) / 2], [0, y, 0], [(s * w) / 2, (c * d) / 2], [i === undefined ? inner : 0, NO_EDGE, NO_EDGE, NO_EDGE]); };
    for (let i = 0; i < SIDES; i++) { place(undefined); place(y > 0 ? i : i + 1); place(y > 0 ? i + 1 : i); }
  };
  for (let i = 0; i < SIDES; i++) {
    side(i, 0); side(i + 1, 0); side(i + 1, 1);
    if (tip) { side(i, 0); side(i + 1, 1); side(i, 1); }
  }
  cap(-1);
  if (tip) cap(1);
  return builder.build();
};
const buildBall = (w: number, h: number, d: number) => {
  const geometry = new THREE.SphereGeometry(0.5, 40, 26).scale(w, h, d);
  const uv = geometry.getAttribute("uv");
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * Math.PI * (w + d)) / 2, (uv.getY(i) * Math.PI * h) / 2);
  return geometry.setAttribute(EDGES, new THREE.Float32BufferAttribute(new Float32Array(uv.count * 4).fill(NO_EDGE), 4));
};

const geometries = new Map<string, THREE.BufferGeometry>();
const remembered = (key: string, build: () => THREE.BufferGeometry) => {
  let geometry = geometries.get(key);
  if (!geometry) geometries.set(key, (geometry = build()));
  return geometry;
};
export const boxSolid = (w: number, h: number, d: number) => remembered(["box", w, h, d].join("|"), () => buildBox(w, h, d));
export const solidOf = ({ shape, facing, width, height, depth }: Block) => {
  if (shape === "box") return boxSolid(width, height, depth);
  return remembered([shape, facing, width, height, depth].join("|"), () => {
    if (shape === "ball") return buildBall(width, height, depth);
    if (shape === "roof") return facing === "side" ? buildRoof(depth, height, width).rotateY(Math.PI / 2) : buildRoof(width, height, depth);
    const tip = shape === "cone" ? 0 : 1;
    if (facing === "front") return buildRound(width, depth, height, tip).rotateX(Math.PI / 2);
    if (facing === "side") return buildRound(height, width, depth, tip).rotateZ(-Math.PI / 2);
    return buildRound(width, height, depth, tip);
  });
};
