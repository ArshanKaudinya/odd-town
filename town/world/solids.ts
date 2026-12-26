/** Builds things out of simple solids: one mesh for the colours, one for the ink line around it. */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { Block } from "../drawing/block.ts";
import { clamp } from "../drawing/geometry.ts";
import { PALES, receding, THINS } from "./outdoors.ts";

export const INK = "#2b1628";
export const CREAM = "#fbeed8";
const SIGN_FONT = '"Lilita One", sans-serif';
type Triple = readonly [number, number, number];

const steps = new THREE.DataTexture(new Uint8Array([120, 120, 120, 255, 196, 196, 196, 255, 255, 255, 255, 255]), 3, 1);
steps.minFilter = steps.magFilter = THREE.NearestFilter;
steps.needsUpdate = true;
const paint = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: steps });
/** Its own, because a material that goes to and fro between still and bending solids is set up anew each time. */
const paintOnJoints = paint.clone();
/** For shadows, and of their own for the same reason. */
const depthOnJoints = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
/** Lit windows. They keep their colour in the dark. */
export const lamplight = new THREE.MeshBasicMaterial({ vertexColors: true });

/** Shared by every line, so that lines keep one width whatever the size of the picture. */
const lineScale = { value: 0.00045 };
/** Answers with a way to put it back. */
export const setLineScale = (scale: number) => { const before = lineScale.value; lineScale.value = scale; return () => { lineScale.value = before; }; };
/** People, and whatever is picked, are as clear from afar as from nearby. */
const NEVER: typeof receding = { value: new THREE.Vector2(1e4, 2e4) };
const outline = (color: string, width: number, recedes = NEVER) => new THREE.ShaderMaterial({
  side: THREE.BackSide, fog: true, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), ink: { value: new THREE.Color(color) }, width: { value: width }, scale: lineScale, receding: recedes },
  vertexShader: `uniform float width, scale;
${THINS}
#include <fog_pars_vertex>
#include <common>
#include <skinning_pars_vertex>
void main() {
#include <beginnormal_vertex>
#include <skinbase_vertex>
#include <skinnormal_vertex>
#include <begin_vertex>
#include <skinning_vertex>
vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.); mvPosition.xyz += normalize(normalMatrix * objectNormal) * width * thins(-mvPosition.z) * scale * clamp(-mvPosition.z, 2., 70.); gl_Position = projectionMatrix * mvPosition;
#include <fog_vertex>
}`,
  fragmentShader: `uniform vec3 ink; varying float vRecedes;
#include <fog_pars_fragment>
void main() { gl_FragColor = vec4(ink, 1.);
#include <colorspace_fragment>
#include <fog_fragment>
${PALES}
}`,
});
const inkLine = outline(INK, 1.7, receding);
const pickedLine = outline("#FF7DAF", 6);
const inkOnJoints = outline(INK, 1.7);
const isLine = (one: THREE.Object3D): one is THREE.Mesh => one instanceof THREE.Mesh && (one.material === inkLine || one.material === inkOnJoints || one.material === pickedLine);
export const highlight = (root: THREE.Object3D, on: boolean) => root.traverse((one) => { if (isLine(one)) one.material = on ? pickedLine : one instanceof THREE.SkinnedMesh ? inkOnJoints : inkLine; });

/** A surface of triangles, every corner once. */
export interface Skin { readonly position: Float32Array; readonly normal: Float32Array; readonly index: readonly number[] | Uint16Array | Uint32Array }
/** A skin, and what its ink line is drawn from: the same surface with smooth normals, so that the line does not break open at the edges. */
export interface Surface extends Skin { readonly hull: Skin }
/** How it looks from an ordinary distance, and the same with about half as many corners and with twice as many. What has neither looks the same from everywhere. */
export interface Shape extends Surface { readonly far?: () => Skin; readonly closeUp?: () => Surface }

const skinOf = (geometry: THREE.BufferGeometry): Skin => {
  const position = geometry.getAttribute("position").array as Float32Array;
  return { position, normal: geometry.getAttribute("normal").array as Float32Array, index: geometry.index?.array as Uint16Array | undefined ?? Array.from({ length: position.length / 3 }, (_, i) => i) };
};
/** Corners in the same place become one. Millimetres are near enough. */
const welded = ({ position, normal, index }: Skin): Skin => {
  const [known, places, normals] = [new Map<number, number>(), [] as number[], [] as number[]];
  const became = Array.from({ length: position.length / 3 }, (_, i) => {
    const [x, y, z] = [position[i * 3]!, position[i * 3 + 1]!, position[i * 3 + 2]!];
    const key = ((Math.round(x * 1000) & 0x1ffff) * 0x20000 + (Math.round(y * 1000) & 0x1ffff)) * 0x20000 + (Math.round(z * 1000) & 0x1ffff);
    let at = known.get(key);
    if (at === undefined) { known.set(key, (at = places.length / 3)); places.push(x, y, z); normals.push(0, 0, 0); }
    for (let axis = 0; axis < 3; axis++) normals[at * 3 + axis]! += normal[i * 3 + axis]!;
    return at;
  });
  const joined: number[] = [];
  for (let i = 0; i < index.length; i += 3) {
    const [a, b, c] = [became[index[i]!]!, became[index[i + 1]!]!, became[index[i + 2]!]!];
    if (a !== b && b !== c && c !== a) joined.push(a, b, c);
  }
  for (let i = 0; i < normals.length; i += 3) { const long = Math.hypot(normals[i]!, normals[i + 1]!, normals[i + 2]!) || 1; normals[i]! /= long; normals[i + 1]! /= long; normals[i + 2]! /= long; }
  return { position: new Float32Array(places), normal: new Float32Array(normals), index: joined };
};
const surfaceOf = (geometry: THREE.BufferGeometry, isSmooth = false): Surface => {
  const skin = skinOf(geometry);
  const hull = welded(skin);
  return { ...(isSmooth ? hull : skin), hull };
};
const once = <Made>(make: () => Made) => { let made: Made | undefined; return () => (made ??= make()); };
const MOST_SHAPES = 900;
const shapes = new Map<string, Shape>();
const known = (key: string, make: () => Shape): Shape => {
  let shape = shapes.get(key);
  if (!shape) { if (shapes.size >= MOST_SHAPES) shapes.clear(); shapes.set(key, (shape = make())); }
  return shape;
};
/** `make` answers with a solid of so many sides. */
const round = (key: string, sides: number, make: (sides: number) => THREE.BufferGeometry, isSmooth: boolean) =>
  known(`${key},${sides}`, () => ({ ...surfaceOf(make(sides), isSmooth), far: once(() => surfaceOf(make(fewer(sides)), isSmooth)), closeUp: once(() => surfaceOf(make(more(sides)), isSmooth)) }));

/** Which joints hold a point, and how firmly: pairs of a joint and its share, at most four. */
export type Tie = (x: number, y: number, z: number) => readonly (readonly [joint: number, share: number])[];
/** Where solids are put together, and which joints they hang on. */
interface Bench { readonly at: THREE.Matrix4; readonly tie?: Tie | number }
interface Part { readonly position: Float32Array; readonly normal: Float32Array; readonly index: Uint32Array; readonly color?: Float32Array; readonly joints?: Uint8Array; readonly shares?: Uint16Array }
const WHOLE = 65535;
const tied = (position: Float32Array, tie: Tie | number): Pick<Part, "joints" | "shares"> => {
  const count = position.length / 3;
  const [joints, shares] = [new Uint8Array(count * 4), new Uint16Array(count * 4)];
  for (let i = 0; i < count; i++) {
    if (typeof tie === "number") { joints[i * 4] = tie; shares[i * 4] = WHOLE; continue; }
    let left = WHOLE;
    const holders = tie(position[i * 3]!, position[i * 3 + 1]!, position[i * 3 + 2]!);
    holders.forEach(([joint, share], k) => { const part = k === holders.length - 1 ? left : Math.min(left, Math.round(share * WHOLE)); joints[i * 4 + k] = joint; shares[i * 4 + k] = part; left -= part; });
  }
  return { joints, shares };
};
const [spot, facing] = [new THREE.Vector3(), new THREE.Vector3()];
const placed = ({ position, normal, index }: Skin, matrix: THREE.Matrix4): Part => {
  const [places, normals, corners] = [new Float32Array(position.length), new Float32Array(normal.length), new Uint32Array(index)];
  const upright = new THREE.Matrix3().getNormalMatrix(matrix);
  for (let i = 0; i < position.length; i += 3) {
    spot.fromArray(position, i).applyMatrix4(matrix).toArray(places, i);
    facing.fromArray(normal, i).applyMatrix3(upright).normalize().toArray(normals, i);
  }
  /** Mirrored solids would be inside out. */
  if (matrix.determinant() < 0) for (let i = 0; i < corners.length; i += 3) { const corner = corners[i]!; corners[i] = corners[i + 1]!; corners[i + 1] = corner; }
  return { position: places, normal: normals, index: corners };
};
/** Lays rows of parts behind each other in one geometry. A part that is in several rows has its corners there once. */
const joined = (rows: readonly (readonly Part[])[]) => {
  const firsts = new Map<Part, number>();
  let count = 0;
  for (const row of rows) for (const part of row) if (!firsts.has(part)) { firsts.set(part, count); count += part.position.length / 3; }
  const geometry = new THREE.BufferGeometry();
  const together = <T extends Float32Array | Uint8Array | Uint16Array>(all: T, each: number, of: (part: Part) => T | undefined) => { for (const [part, first] of firsts) { const own = of(part); if (own) all.set(own, first * each); } return all; };
  const [some] = firsts.keys();
  geometry.setAttribute("position", new THREE.BufferAttribute(together(new Float32Array(count * 3), 3, (part) => part.position), 3));
  geometry.setAttribute("normal", new THREE.BufferAttribute(together(new Float32Array(count * 3), 3, (part) => part.normal), 3));
  if (some?.color) geometry.setAttribute("color", new THREE.BufferAttribute(together(new Float32Array(count * 3), 3, (part) => part.color), 3));
  if (some?.joints) {
    geometry.setAttribute("skinIndex", new THREE.BufferAttribute(together(new Uint8Array(count * 4), 4, (part) => part.joints), 4));
    geometry.setAttribute("skinWeight", new THREE.BufferAttribute(together(new Uint16Array(count * 4), 4, (part) => part.shares), 4, true));
  }
  const corners = rows.reduce((sum, row) => row.reduce((all, { index }) => all + index.length, sum), 0);
  const index = count > 65535 ? new Uint32Array(corners) : new Uint16Array(corners);
  let at = 0;
  /** Where each row ends. */
  const ends = rows.map((row) => { for (const part of row) { const first = firsts.get(part)!; for (const corner of part.index) index[at++] = corner + first; } return at; });
  return { geometry: geometry.setIndex(new THREE.BufferAttribute(index, 1)), ends };
};

export interface Placing { readonly turn?: Triple; readonly size?: Triple; /** Without the ink line, for what lies on something else. */ readonly bare?: boolean; readonly lit?: boolean; /** The colour of the second half of its corners: the inside of a sheet. */ readonly lining?: string }
interface Rounded extends Placing { readonly radius?: number }
interface Tube extends Placing { /** How many sides it has around. */ readonly sides?: number; readonly isOpen?: boolean }
/** What is flat has its outline from its rows, or from its sides if it lies. */
interface Ball extends Placing { readonly sides?: number; readonly rows?: number }

/** Enough sides to stay within a few millimetres of the true curve, and no more. */
const TOLERANCE = 0.006;
export const sidesFor = (radius: number) => clamp(Math.ceil(Math.PI / Math.acos(1 - Math.min(1, TOLERANCE / radius))), 4, 20);
/** What is small loses more of them than what is large. */
export const fewer = (sides: number) => clamp(Math.round(sides * 0.75 - 1.6), 3, 12);
export const more = (sides: number) => Math.min(sides * 2, Math.max(sides + 4, 28));
/** A box with its edges cut off: they look round, because light runs smoothly over them. */
const cutBox = (size: Triple, radius: number) => {
  const signs = Array.from({ length: 8 }, (_, i) => [i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1] as const);
  const [places, normals, index]: [number[], number[], number[]] = [[], [], []];
  for (const corner of signs) for (const face of [0, 1, 2]) for (const axis of [0, 1, 2]) { places.push(corner[axis]! * (size[axis]! / 2 - (axis === face ? 0 : radius))); normals.push(axis === face ? corner[axis]! : 0); }
  const turned = (a: number, b: number, c: number) => {
    const [p, q, r] = [a, b, c].map((one) => new THREE.Vector3().fromArray(places, one * 3)) as [THREE.Vector3, THREE.Vector3, THREE.Vector3];
    const isOutside = q.clone().sub(p).cross(r.clone().sub(p)).dot(p.add(q).add(r)) > 0;
    index.push(a, ...(isOutside ? [b, c] : [c, b]));
  };
  const flat = (a: number, b: number, c: number, d: number) => { turned(a, b, c); turned(b, c, d); };
  for (let corner = 0; corner < 8; corner++) {
    turned(corner * 3, corner * 3 + 1, corner * 3 + 2);
    for (const along of [0, 1, 2]) {
      const [left, right] = [(along + 1) % 3, (along + 2) % 3];
      const [next, across] = [corner | (1 << along), corner | (1 << left)];
      if (next === corner) continue;
      flat(corner * 3 + left, corner * 3 + right, next * 3 + left, next * 3 + right);
      if (across !== corner) flat(corner * 3 + right, next * 3 + right, across * 3 + right, (next | across) * 3 + right);
    }
  }
  return new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(places, 3)).setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3)).setIndex(index);
};
const boxOf = (size: Triple, radius: number) => {
  /** Only large, soft edges need more than one cut. */
  const rounded = (cuts: number) => surfaceOf(cuts > 1 ? new RoundedBoxGeometry(...size, cuts - 1, radius) : cutBox(size, radius), true);
  return known(["box", ...size, radius].join(), () => ({ ...rounded(radius > 0.05 ? 2 : 1), far: once(() => (radius > 0.05 ? rounded(1) : surfaceOf(new THREE.BoxGeometry(...size), true))), closeUp: once(() => rounded(radius > 0.05 ? 4 : 3)) }));
};

interface Parts { readonly solid: Part[]; readonly lit: Part[]; readonly hull: Part[]; /** The coarser ones, only for what bends: what casts shadows and has an ink line, and what only lies on it. */ readonly far: Part[]; readonly farPrints: Part[] }
/** How thin, wide and long something is, whichever way it lies. */
const extentOf = ({ position }: Part) => {
  const [low, high] = [[Infinity, Infinity, Infinity], [-Infinity, -Infinity, -Infinity]];
  for (let i = 0; i < position.length; i++) { const axis = i % 3; if (position[i]! < low[axis]!) low[axis] = position[i]!; if (position[i]! > high[axis]!) high[axis] = position[i]!; }
  return high.map((one, axis) => one - low[axis]!).sort((a, b) => a - b) as [thin: number, wide: number, long: number];
};
type Extent = ReturnType<typeof extentOf>;
/** From afar a dot or a hair is not there at all, and what is small or a thin disc has no line and no shadow. */
const isSeenFromAfar = ([, wide, long]: Extent) => long > 0.045 && wide > 0.014;
const isLinedFromAfar = ([thin, wide, long]: Extent) => long > 0.4 || (long > 0.115 && (thin > 0.055 || wide < long / 2));
export type Nearness = "near" | "far";

export class Solids {
  private readonly parts: Parts;
  private readonly bench?: Bench;
  private readonly isCloseUp: boolean;
  /** Close up everything is made of finer solids, and its coarse version of ordinary ones. */
  constructor({ parts = { solid: [], lit: [], hull: [], far: [], farPrints: [] }, bench, isCloseUp = false }: { readonly parts?: Parts; readonly bench?: Bench; readonly isCloseUp?: boolean } = {}) { this.parts = parts; this.bench = bench; this.isCloseUp = isCloseUp; }

  /** The same solids, put together somewhere else and hung on joints. */
  on(bench: Bench) { return new Solids({ parts: this.parts, bench, isCloseUp: this.isCloseUp }); }
  add(shape: THREE.BufferGeometry | Shape, color: string, at: Triple, { turn = [0, 0, 0], size = [1, 1, 1], bare = false, lit = false, lining }: Placing = {}) {
    const ordinary: Shape = shape instanceof THREE.BufferGeometry ? surfaceOf(shape) : shape;
    const skin = (this.isCloseUp && ordinary.closeUp?.()) || ordinary;
    const { hull } = skin;
    const matrix = new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)), new THREE.Vector3(...size));
    if (this.bench) matrix.premultiply(this.bench.at);
    const { tie } = this.bench ?? {};
    const put = (one: Skin) => { const part = placed(one, matrix); return tie === undefined ? part : { ...part, ...tied(part.position, tie) }; };
    const [outside, inside] = [color, lining ?? color].map((one) => new THREE.Color(one).toArray());
    const painted = (one: Skin): Part => {
      const part = put(one);
      const colors = new Float32Array(part.position.length);
      for (let i = 0; i < colors.length; i += 3) colors.set(i * 2 < colors.length ? outside! : inside!, i);
      return { ...part, color: colors };
    };
    const solid = painted(skin);
    this.parts[lit ? "lit" : "solid"].push(solid);
    if (!bare) this.parts.hull.push(hull.position === skin.position && hull.normal === skin.normal ? solid : put(hull));
    if (tie === undefined || lit) return this;
    const coarse = this.isCloseUp ? ordinary : ordinary.far?.() ?? ordinary;
    const far = coarse === skin ? solid : painted(coarse);
    const extent = extentOf(far);
    if (isSeenFromAfar(extent)) this.parts[bare || !isLinedFromAfar(extent) ? "farPrints" : "far"].push(far);
    return this;
  }
  box(color: string, size: Triple, at: Triple, { radius = Math.min(0.07, ...size.map((one) => one * 0.3)), ...placing }: Rounded = {}) { return this.add(boxOf(size, radius), color, at, placing); }
  ball(color: string, size: Triple, at: Triple, { sides = sidesFor(Math.max(...size) / 2), rows = Math.max(2, Math.round(sides / 2)), ...placing }: Ball = {}) { return this.add(round(`ball,${rows}`, sides, (n) => new THREE.SphereGeometry(0.5, n, Math.max(2, Math.round((rows * n) / sides))), true), color, at, { size, ...placing }); }
  /** The front half of a ball, for what lies on a face. */
  lens(color: string, size: Triple, at: Triple, placing?: Placing) { return this.add(round("lens", sidesFor(Math.max(...size) / 2) + 2, (n) => new THREE.SphereGeometry(0.5, n, n > 6 ? 2 : 1, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2), true), color, at, { size, bare: true, ...placing }); }
  /** An open one has no lids, because something goes through it. */
  tube(color: string, [top, bottom, height]: Triple, at: Triple, { sides = sidesFor(Math.max(top, bottom)), isOpen = false, ...placing }: Tube = {}) { return this.add(round(["tube", top, bottom, height, isOpen].join(), sides, (n) => new THREE.CylinderGeometry(top, bottom, height, n, 1, isOpen), false), color, at, placing); }
  cone(color: string, [radius, height, sides = sidesFor(radius)]: readonly [number, number, number?], at: Triple, placing?: Placing) { return this.add(round(["cone", radius, height].join(), sides, (n) => new THREE.ConeGeometry(radius, height, n), false), color, at, placing); }
  pill(color: string, [radius, length]: readonly [number, number], at: Triple, placing?: Placing) { return this.add(round(["pill", radius, length].join(), sidesFor(radius), (n) => new THREE.CapsuleGeometry(radius, length, n < 7 ? 1 : 2, n), true), color, at, placing); }
  ring(color: string, [radius, thickness, arc = Math.PI * 2]: readonly [number, number, number?], at: Triple, placing?: Placing) { return this.add(round(["ring", radius, thickness, arc].join(), sidesFor(radius), (n) => new THREE.TorusGeometry(radius, thickness, Math.min(n, sidesFor(thickness)), Math.max(3, Math.ceil(n * Math.min(1, arc / 2))), arc), true), color, at, placing); }
  roof(color: string, [w, h, d]: Triple, at: Triple, placing?: Placing) {
    const [x, z, ridgeX, ridgeZ] = [w / 2, d / 2, w * 0.37, d * 0.1];
    const corners = [[-x, 0, z], [x, 0, z], [x, 0, -z], [-x, 0, -z], [-ridgeX, h, ridgeZ], [ridgeX, h, ridgeZ], [ridgeX, h, -ridgeZ], [-ridgeX, h, -ridgeZ]];
    const faces = [[0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7], [4, 5, 6, 7], [3, 2, 1, 0]];
    const points = faces.flatMap(([a, b, c, e]) => [a, b, c, a, c, e].flatMap((corner) => corners[corner!]!));
    const shape = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
    shape.computeVertexNormals();
    return this.add(shape, color, at, placing);
  }
  done(shadow = true) {
    const group = new THREE.Group();
    const mesh = (parts: readonly Part[], material: THREE.Material) => { if (!parts.length) return undefined; const one = new THREE.Mesh(joined([parts]).geometry, material); group.add(one); return one; };
    const { solid, lit, hull } = this.parts;
    const body = mesh(solid, paint);
    if (body) body.castShadow = body.receiveShadow = shadow;
    mesh(lit, lamplight);
    mesh(hull, inkLine);
    return group;
  }
  /** Everything as one skin that joints bend, in two versions of which one is shown. Shadows always come from the coarse one. */
  doneOn(skeleton: THREE.Skeleton) {
    const { solid, lit, hull, far, farPrints } = this.parts;
    const { geometry, ends: [casts = 0, seen = 0, close = 0, all = 0] } = joined([far, farPrints, solid, hull]);
    const outline = new THREE.BufferGeometry().setIndex(geometry.index);
    for (const [name, one] of Object.entries(geometry.attributes)) outline.setAttribute(name, one);
    /** Room for every pose: whatever falls, stretches or raises its arms stays about as near to its feet as it is tall. */
    const reach = far.reduce((most, { position }) => { for (let i = 0; i < position.length; i += 3) most = Math.max(most, Math.hypot(position[i]!, position[i + 1]!, position[i + 2]!)); return most; }, 0);
    const room = new THREE.Sphere(new THREE.Vector3(0, reach / 2, 0), reach * 1.4);
    const group = new THREE.Group();
    const mesh = (one: THREE.BufferGeometry, material: THREE.Material) => { const skin = new THREE.SkinnedMesh(one, material); skin.bind(skeleton, new THREE.Matrix4()); skin.boundingSphere = room; group.add(skin); return skin; };
    const body = mesh(geometry, paintOnJoints);
    mesh(outline, inkOnJoints);
    if (lit.length) mesh(joined([lit]).geometry, lamplight);
    const showAs = (nearness: Nearness) => {
      if (nearness === "near") { geometry.setDrawRange(seen, close - seen); outline.setDrawRange(close, all - close); } else { geometry.setDrawRange(0, seen); outline.setDrawRange(0, casts); }
    };
    body.castShadow = body.receiveShadow = true;
    body.customDepthMaterial = depthOnJoints;
    let shown = geometry.drawRange;
    body.onBeforeShadow = () => { shown = { ...geometry.drawRange }; geometry.setDrawRange(0, casts); };
    body.onAfterShadow = () => geometry.setDrawRange(shown.start, shown.count);
    showAs("near");
    return { group, showAs };
  }
}

/** Frees what a group holds, except the materials that others share. */
export const discard = (root: THREE.Object3D) => {
  root.removeFromParent();
  root.traverse((one) => {
    if (!(one instanceof THREE.Mesh)) return;
    one.geometry.dispose();
    if (one instanceof THREE.SkinnedMesh) one.skeleton.dispose();
    if (one.material instanceof THREE.MeshToonMaterial && one.material.map) { one.material.map.dispose(); one.material.dispose(); }
  });
};
const sign = (text: string, width: number, height: number, color: string) => {
  const canvas = Object.assign(document.createElement("canvas"), { width: 512, height: Math.max(8, Math.round((512 * height) / width)) });
  const pen = canvas.getContext("2d")!;
  pen.fillStyle = color; pen.fillRect(0, 0, canvas.width, canvas.height);
  const size = canvas.height * 0.74;
  pen.font = `${size}px ${SIGN_FONT}`;
  pen.font = `${size * Math.min(1, (canvas.width * 0.9) / pen.measureText(text).width)}px ${SIGN_FONT}`;
  const { r, g, b } = new THREE.Color(color).convertLinearToSRGB();
  pen.fillStyle = r * 0.3 + g * 0.59 + b * 0.11 > 0.45 ? "#26242e" : "#fff6e2";
  pen.textAlign = "center"; pen.textBaseline = "middle"; pen.fillText(text, canvas.width / 2, canvas.height * 0.54);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const board = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshToonMaterial({ map, gradientMap: steps }));
  board.receiveShadow = true;
  return board;
};
/** Adds the blocks that things are made of. Answers with their signs, which are pictures and therefore no solids. */
export const layBlocks = (solids: Solids, blocks: readonly Block[]) => {
  const signs: THREE.Mesh[] = [];
  for (const { shape, color, width, height, depth, x, y, z, facing, tilt, matter, glow, panels, text } of blocks) {
    const [middle, size] = [[x, y + height / 2, z], [width, height, depth]] as const;
    const turn: Triple = [0, 0, -tilt];
    const lit = glow > 0.5;
    if (shape === "roof") solids.roof(color, size, [x, y, z]);
    else if (matter === "leaf") solids.ball(color, [width * 1.22, height * 1.28, depth * 1.22], middle, { sides: 12 });
    else if (shape === "ball") solids.ball(color, size, middle, { turn, lit });
    else if (shape === "box") solids.box(color, size, middle, { turn, lit });
    else {
      const across: Triple = facing === "front" ? [width, depth, height] : facing === "side" ? [height, width, depth] : size;
      const towards: Triple = facing === "front" ? [Math.PI / 2, 0, 0] : facing === "side" ? [0, 0, Math.PI / 2] : turn;
      const placing = { lit, turn: towards, size: across };
      const sides = sidesFor(Math.max(across[0], across[2]) / 2);
      if (shape === "cone") solids.cone(color, [0.5, 1, sides], middle, placing); else solids.tube(color, [0.5, 0.5, 1], middle, { sides, ...placing });
    }
    panels.forEach((one, i) => solids.box(one.color, [one.width, one.height, 0.05 + Math.min(i, 3) * 0.006], [x + one.x, middle[1] + one.y, z + depth / 2 + 0.012 + (i % 4) * 0.012], { bare: true, radius: 0.012, lit: one.glow > 0 }));
    if (text) { const board = sign(text, width * 0.94, height * 0.86, color); board.position.set(x, middle[1], z + depth / 2 + 0.012); signs.push(board); }
  }
  return signs;
};
export const fromBlocks = (blocks: readonly Block[]) => {
  const solids = new Solids();
  const signs = layBlocks(solids, blocks);
  const root = solids.done();
  return signs.length ? root.add(...signs) : root;
};
