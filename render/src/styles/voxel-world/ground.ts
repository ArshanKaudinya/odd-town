/** Floors and fields of cubes: paving with real joints, boards, tiles, tufts of grass and pebbles, all in one lattice. */
import * as THREE from "three";
import { shade } from "../../colors.ts";
import type { GroundDesign } from "../../design/place.ts";
import { clamp, noise } from "../../geometry.ts";
import { CUBES, geometryOf } from "./material.ts";
import { shellOf } from "./mesher.ts";
import { cubeMesh } from "./model.ts";
import { ball, rod, slab, Volume, type Solid } from "./volume.ts";

const GROUND_CUBE = 0.06;
/** The part of the ground anybody looks at closely, in cubes. Further out it is a plain sheet. */
const FIELD = { from: [-170, -2, -170], to: [170, 8, 150] } as const;
const across = (y: number, thick = 1): Solid => ({ from: [FIELD.from[0], y, FIELD.from[2]], to: [FIELD.to[0], y + thick, FIELD.to[2]], inside: () => true });

const waves = (x: number, z: number) => Math.sin(x * 0.09 + Math.sin(z * 0.07) * 1.6) + Math.sin(z * 0.13 - x * 0.05 + 2) + Math.sin((x + z) * 0.21) * 0.5;
const FADE = 50;
/** 1 in the middle of the field, 0 at its edge, where the plain ground takes over. */
const inField = (x: number, z: number) => clamp(Math.min(x - FIELD.from[0], FIELD.to[0] - x, z - FIELD.from[2], FIELD.to[2] - z) / FADE);
/** Soft patches of a slightly different colour. */
const patched = (tones: readonly [string, string, string]) => (x: number, _: number, z: number) => { const height = (waves(x, z) + (noise(Math.floor(x / 2) * 3.3 + Math.floor(z / 2) * 7.9) - 0.5) * 0.5) * inField(x, z); return height > 0.75 ? tones[2] : height < -0.8 ? tones[0] : tones[1]; };
/** Scattered over the field, but not where the cast stands. */
const scattered = (count: number, seed: number, place: (x: number, z: number, i: number) => void) => {
  for (let i = 0; i < count; i++) {
    const [x, z] = [Math.floor(FIELD.from[0] + noise(i + seed) * (FIELD.to[0] - FIELD.from[0])), Math.floor(FIELD.from[2] + noise(i * 1.7 + seed + 40) * (FIELD.to[2] - FIELD.from[2]))];
    if (Math.abs(x) > 26 || z < -22 || z > 34) place(x, z, i);
  }
};
interface Course { readonly long: number; readonly wide: number; /** How far every other row is shifted. */ readonly shift: number; readonly worn: boolean }
/** Rows of flat pieces with a joint of one cube between them. */
const laid = (field: Volume, joint: string, tones: readonly string[], { long, wide, shift, worn }: Course, toneOf = (column: number, row: number) => noise(column * 5.3 + row * 9.7)) => field.add(across(-2), joint).add({
  ...across(-1), inside: (x, _, z) => {
    const row = Math.floor(z / wide);
    const [u, v] = [(((x + (row % 2 ? shift : 0) + (worn ? 0 : noise(row) * long)) % long) + long) % long, ((z % wide) + wide) % wide];
    return u > 1 && v > 1 && !(worn && (u < 2 || u > long - 1) && (v < 2 || v > wide - 1));
  },
}, (x, _, z) => { const row = Math.floor(z / wide); return tones[Math.floor(toneOf(Math.floor((x + (row % 2 ? shift : 0) + (worn ? 0 : noise(row) * long)) / long), row) * tones.length)]!; });

const TILE = 9;
const PETALS = ["#ffffff", "#ffd54a", "#f59ab5", "#b79cf0"] as const;
const PATTERNS: Record<GroundDesign["pattern"], (field: Volume, design: GroundDesign) => void> = {
  tufts: (field, { color, detail }) => {
    field.add(across(-1), patched([shade(detail, 0.94), color, shade(color, 1.07)]));
    scattered(300, 3, (x, z, i) => { for (let k = 0; k < 4; k++) field.add(rod([x + k * 1.2, -0.5, z + (k % 2)], [x + k * 1.9 - 1.6, 1.2 + noise(i + k) * 2, z + (k % 2)], 0.75), k % 2 ? shade(detail, 0.88) : shade(color, 1.1)); });
    scattered(80, 90, (x, z, i) => { field.add(slab([x, 0, z], [x + 1, 3, z + 1]), shade(detail, 0.8)).add(ball([x + 0.5, 3.6, z + 0.5], [1.5, 0.9, 1.5]), PETALS[i % 4]!).add(slab([x, 4, z], [x + 1, 5, z + 1]), "#f2b632"); });
  },
  grit: (field, { color, detail }) => {
    field.add(across(-1), patched([shade(detail, 1.02), color, shade(color, 1.05)]));
    scattered(130, 7, (x, z, i) => { const size = 0.9 + noise(i + 2) * 2; field.add(ball([x, 0, z], [size * 1.2, size, size]), shade(detail, 0.84 + 0.2 * noise(i))); });
  },
  slabs: (field, { color, detail }) => { laid(field, shade(color, 0.6), [color, detail, shade(detail, 1.05), shade(color, 0.94)], { long: 12, wide: 9, shift: 6, worn: true }); },
  checks: (field, { color, detail }) => {
    const joint = shade(color, 0.86);
    field.add(across(-1), (x, _, z) => { const [column, row] = [Math.floor(x / TILE), Math.floor(z / TILE)]; return x - column * TILE < 1 || z - row * TILE < 1 ? joint : (column + row) % 2 ? detail : color; });
  },
  planks: (field, { color, detail }) => { laid(field, shade(color, 0.58), [color, detail, shade(color, 0.93), shade(detail, 1.04)], { long: 42, wide: 6, shift: 17, worn: false }); },
  ripples: (field, { color, detail }) => {
    field.add(across(-1), patched([shade(color, 0.93), color, shade(color, 1.08)]));
    scattered(260, 13, (x, z, i) => { const long = 3 + Math.floor(noise(i) * 9); field.add(slab([x, 0, z], [x + long, 1, z + 1]), detail).add(slab([x + 1, 0, z + 1], [x + long + 2, 1, z + 2]), detail); });
  },
  plain: (field, { color, detail }) => { field.add(across(-1), (x, _, z) => { const [u, v] = [((x % 10) + 10) % 10 - 5, ((z % 10) + 10) % 10 - 5]; return Math.abs(Math.abs(u) + Math.abs(v) - 3) < 0.8 ? detail : color; }); },
};

const FAR = 2400;
/** A frame around the field, tucked one cube under its edges. */
const EDGES = { x: [-FAR, FIELD.from[0] + 1, FIELD.to[0] - 1, FAR], z: [-FAR, FIELD.from[2] + 1, FIELD.to[2] - 1, FAR] } as const;
const surroundings = (color: string) => {
  const frame = new Volume([0, -1, 0], [3, 0, 3]).add({ from: [0, -1, 0], to: [3, 0, 3], inside: (x, _, z) => Math.floor(x) !== 1 || Math.floor(z) !== 1 }, color);
  const { positions, ...rest } = shellOf(frame, { grounded: true });
  const stretched = positions.map((value, i) => (i % 3 === 1 ? 0 : EDGES[i % 3 ? "z" : "x"][Math.round(value)]!));
  return geometryOf({ ...rest, openness: rest.openness.fill(191), positions: stretched });
};
export const layGround = (design: GroundDesign): THREE.Object3D => {
  const field = new Volume(FIELD.from, FIELD.to);
  PATTERNS[design.pattern](field, design);
  const ground = new THREE.Group();
  const near = cubeMesh(geometryOf(shellOf(field, { grounded: true })), GROUND_CUBE);
  near.castShadow = false;
  near.renderOrder = 1;
  const far = new THREE.Mesh(surroundings(design.color), CUBES);
  far.scale.setScalar(GROUND_CUBE);
  far.position.y = -0.02 * GROUND_CUBE;
  far.renderOrder = 2;
  ground.add(near, far);
  return ground;
};
