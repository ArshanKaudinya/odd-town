/** Finer solids than the plain ones: bevelled, turned on a lathe, sawn out of a plank, glazed, and lettered. */
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { box } from "../../render/src/design/block.ts";
import { dusk } from "./ambience.ts";
import { outdoors } from "./outdoors.ts";
import { fromBlocks, Solids, type Placing, type Shape } from "./solids.ts";

export type Triple = readonly [number, number, number];
export type Pair = readonly [number, number];
/** Small parts are left out from further away than this. */
const FINE_WITHIN = 40;
const [middle, eye] = [new THREE.Vector3(), new THREE.Vector3()];
/** Whatever comes after so many corners is only drawn from nearby, and throws no shadow. */
const withFineParts = (mesh: THREE.Mesh, corners: number) => {
  const { geometry } = mesh;
  geometry.computeBoundingSphere();
  geometry.setDrawRange(0, corners);
  mesh.onBeforeRender = (_renderer, _scene, camera) => {
    const away = middle.copy(geometry.boundingSphere!.center).applyMatrix4(mesh.matrixWorld).distanceTo(eye.setFromMatrixPosition(camera.matrixWorld));
    geometry.setDrawRange(0, away < FINE_WITHIN ? Infinity : corners);
  };
  mesh.onBeforeShadow = () => geometry.setDrawRange(0, corners);
};

const corners = (w: number, h: number, d: number, bevel: number) => {
  const [x, y, z] = [w / 2, h / 2, d / 2];
  return (sx: number, sy: number, sz: number, face: 0 | 1 | 2): Triple => [sx * (face === 0 ? x : x - bevel), sy * (face === 1 ? y : y - bevel), sz * (face === 2 ? z : z - bevel)];
};
const BOTH = [-1, 1] as const;
/** Nobody sees the cut edges of what is thinner than this. */
const THIN = 0.17;
/** A box with its edges cut off: 44 triangles. */
export const crateShape = (w: number, h: number, d: number, bevel = Math.min(0.06, w * 0.2, h * 0.2, d * 0.2)) => {
  const corner = corners(w, h, d, bevel);
  const points: number[] = [];
  const face = (...around: readonly Triple[]) => {
    const [a, b, c] = around.map((one) => new THREE.Vector3(...one)) as [THREE.Vector3, THREE.Vector3, THREE.Vector3];
    const isInsideOut = b.clone().sub(a).cross(c.clone().sub(a)).dot(a.clone().add(b).add(c)) < 0;
    const ordered = isInsideOut ? [...around].reverse() : around;
    for (let i = 2; i < ordered.length; i++) points.push(...ordered[0]!, ...ordered[i - 1]!, ...ordered[i]!);
  };
  for (const s of BOTH) {
    face(corner(s, -1, -1, 0), corner(s, 1, -1, 0), corner(s, 1, 1, 0), corner(s, -1, 1, 0));
    face(corner(-1, s, -1, 1), corner(1, s, -1, 1), corner(1, s, 1, 1), corner(-1, s, 1, 1));
    face(corner(-1, -1, s, 2), corner(1, -1, s, 2), corner(1, 1, s, 2), corner(-1, 1, s, 2));
    for (const t of BOTH) {
      face(corner(s, t, -1, 0), corner(s, t, 1, 0), corner(s, t, 1, 1), corner(s, t, -1, 1));
      face(corner(s, -1, t, 0), corner(s, 1, t, 0), corner(s, 1, t, 2), corner(s, -1, t, 2));
      face(corner(-1, s, t, 1), corner(1, s, t, 1), corner(1, s, t, 2), corner(-1, s, t, 2));
      for (const u of BOTH) face(corner(s, t, u, 0), corner(s, t, u, 1), corner(s, t, u, 2));
    }
  }
  const shape = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
  shape.computeVertexNormals();
  return shape;
};
export const turnedShape = (profile: readonly Pair[], sides = 18) => new THREE.LatheGeometry(profile.map(([radius, y]) => new THREE.Vector2(radius, y)), sides);
/** Centred on its thickness. */
const sawnShape = (outline: readonly Pair[] | THREE.Shape, thickness: number) => new THREE.ExtrudeGeometry(outline instanceof THREE.Shape ? outline : new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y))), { depth: thickness, bevelEnabled: false, curveSegments: 6 }).translate(0, 0, -thickness / 2);
/** An opening with a round top, standing on y = 0. */
export const archOutline = (width: number, height: number) => {
  const half = width / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-half, 0); shape.lineTo(half, 0); shape.lineTo(half, height - half); shape.absarc(0, height - half, half, 0, Math.PI, false); shape.lineTo(-half, 0);
  return shape;
};

/** Blue with a shine by day, warm by night, except where nobody is up. */
const glass = new THREE.ShaderMaterial({
  fog: true, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), dusk },
  vertexShader: `attribute float awake; varying vec2 vUv; varying float vAwake;
#include <fog_pars_vertex>
void main() { vUv = uv; vAwake = awake; vec4 at = vec4(position, 1.);
#ifdef USE_INSTANCING
at = instanceMatrix * at;
#endif
vec4 mvPosition = modelViewMatrix * at; gl_Position = projectionMatrix * mvPosition;
#include <fog_vertex>
}`,
  fragmentShader: `uniform float dusk; varying vec2 vUv; varying float vAwake;
#include <fog_pars_fragment>
void main() {
  float across = vUv.x + vUv.y * .8;
  float shine = step(.62, across) * step(across, .84) + step(.94, across) * step(across, 1.02);
  vec3 day = mix(vec3(.17, .42, .52), vec3(.36, .67, .74), step(.45, vUv.y)) + shine * .22;
  vec3 warm = mix(vec3(1., .62, .2), vec3(1., .84, .44), smoothstep(1., .1, distance(vUv, vec2(.5, .4)) * 1.5));
  vec3 night = mix(vec3(.13, .13, .27) + shine * .06, warm, vAwake);
  gl_FragColor = vec4(mix(day, night, smoothstep(.15, .6, dusk)), 1.);
#include <colorspace_fragment>
#include <fog_fragment>
}`,
});

/** What gets no line needs nothing to draw it from. */
const withoutHull = (geometry: THREE.BufferGeometry): Shape => {
  const position = geometry.getAttribute("position").array as Float32Array;
  const skin = { position, normal: geometry.getAttribute("normal").array as Float32Array, index: Uint32Array.from({ length: position.length / 3 }, (_, i) => i) };
  return { ...skin, hull: skin, far: () => skin };
};
interface Carved extends Placing { /** Left out when seen from far away. */ readonly fine?: boolean }
interface Bevelled extends Carved { readonly bevel?: number }
interface Glazing { readonly shape?: "square" | "arched" | "round" | "triangle"; readonly awake?: boolean; readonly frame?: string; readonly bars?: boolean }

interface Parts { readonly solids: { readonly isFine: boolean; readonly add: (to: Solids) => void }[]; readonly panes: THREE.BufferGeometry[]; readonly words: (() => THREE.Object3D)[]; readonly marks: THREE.Object3D[] }
/** What takes several steps, so that a picture can be drawn in between. */
export type Steps<Made> = Generator<undefined, Made>;
export const inOneGo = <Made>(steps: Steps<Made>): Made => { for (;;) { const step = steps.next(); if (step.done) return step.value; } };

/** Everything is placed within the frame of the part it belongs to, and nothing is built before it is all known. */
export class Carving {
  private readonly frame: THREE.Matrix4;
  private readonly parts: Parts;
  private constructor(frame: THREE.Matrix4, parts: Parts) { this.frame = frame; this.parts = parts; }
  static start() { return new Carving(new THREE.Matrix4(), { solids: [], panes: [], words: [], marks: [] }); }

  within(at: Triple, turn: Triple = [0, 0, 0], size: Triple = [1, 1, 1]) {
    const inner = new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn, "YXZ")), new THREE.Vector3(...size));
    return new Carving(inner.premultiply(this.frame), this.parts);
  }
  put(shape: THREE.BufferGeometry, color: string, at: Triple = [0, 0, 0], { fine = false, turn = [0, 0, 0], size = [1, 1, 1], ...placing }: Carved = {}) {
    const place = new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)), new THREE.Vector3(...size)).premultiply(this.frame);
    this.parts.solids.push({ isFine: fine, add: (to) => { const placed = (shape.index ? shape.toNonIndexed() : shape).applyMatrix4(place); to.add(placing.bare ? withoutHull(placed) : placed, color, [0, 0, 0], placing); } });
    return this;
  }
  crate(color: string, [w, h, d]: Triple, at: Triple, { bevel, ...placing }: Bevelled = {}) { return this.put(bevel === undefined && Math.min(w, h, d) < THIN ? new THREE.BoxGeometry(w, h, d) : crateShape(w, h, d, bevel), color, at, placing); }
  slab(color: string, [w, h, d]: Triple, at: Triple, placing: Carved = {}) { return this.put(new THREE.BoxGeometry(w, h, d), color, at, placing); }
  tube(color: string, [top, bottom, height]: Triple, at: Triple, { sides = 14, ...placing }: Carved & { readonly sides?: number } = {}) { return this.put(new THREE.CylinderGeometry(top, bottom, height, sides), color, at, placing); }
  ball(color: string, size: Triple, at: Triple, { sides = 12, ...placing }: Carved & { readonly sides?: number } = {}) { return this.put(new THREE.SphereGeometry(0.5, sides, Math.round(sides * 0.58)), color, at, { size, ...placing }); }
  turned(color: string, profile: readonly Pair[], at: Triple = [0, 0, 0], { sides = 18, ...placing }: Carved & { readonly sides?: number } = {}) { return this.put(turnedShape(profile, sides), color, at, placing); }
  sawn(color: string, outline: readonly Pair[] | THREE.Shape, thickness: number, at: Triple = [0, 0, 0], placing: Carved = {}) { return this.put(sawnShape(outline, thickness), color, at, placing); }
  cone(color: string, [radius, height, sides]: Triple, at: Triple, placing: Carved = {}) { return this.put(new THREE.ConeGeometry(radius, height, sides), color, at, placing); }
  ring(color: string, [radius, thickness, arc = Math.PI * 2]: readonly [number, number, number?], at: Triple, { sides = 18, ...placing }: Carved & { readonly sides?: number } = {}) { return this.put(new THREE.TorusGeometry(radius, thickness, thickness < 0.09 ? 4 : 6, sides, arc), color, at, placing); }
  /** A pipe, a rope or a stalk through these points. */
  bent(color: string, through: readonly Triple[], thickness: number, { segments = 10, sides = 6, ...placing }: Carved & { readonly segments?: number; readonly sides?: number } = {}) {
    return this.put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(through.map((one) => new THREE.Vector3(...one))), segments, thickness, sides), color, [0, 0, 0], placing);
  }
  /** Glass in the plane z = 0, seen from the front. `at` is its middle. */
  pane([w, h]: Pair, at: Triple, { shape = "square", awake = true }: Pick<Glazing, "shape" | "awake"> = {}) {
    const flat = shape === "round" ? new THREE.CircleGeometry(0.5, 16).scale(w, h, 1) : shape === "triangle" ? new THREE.CircleGeometry(0.5, 3, Math.PI / 2).scale(w, h, 1) : shape === "arched" ? new THREE.ShapeGeometry(archOutline(w, h), 8).translate(0, -h / 2, 0) : new THREE.PlaneGeometry(w, h);
    const [points, uv] = [flat.getAttribute("position"), flat.getAttribute("uv")];
    for (let i = 0; i < points.count; i++) uv.setXY(i, points.getX(i) / w + 0.5, points.getY(i) / h + 0.5);
    const placed = flat.toNonIndexed().translate(...at).applyMatrix4(this.frame);
    this.parts.panes.push(placed.setAttribute("awake", new THREE.BufferAttribute(new Float32Array(placed.getAttribute("position").count).fill(Number(awake)), 1)));
    return this;
  }
  window([w, h]: Pair, at: Triple, { shape = "square", awake, frame = "#fbfaf6", bars = true }: Glazing = {}) {
    const [x, y, z] = at;
    const rim = 0.17;
    if (shape === "round") this.put(new THREE.CylinderGeometry((w + rim) / 2, (w + rim) / 2, 0.14, 16), frame, at, { turn: [Math.PI / 2, 0, 0] });
    else if (shape === "arched") this.sawn(frame, archOutline(w + rim, h + rim), 0.14, [x, y - (h + rim) / 2, z]);
    else this.slab(frame, [w + rim, h + rim, 0.14], at);
    this.pane([w, h], [x, y, z + 0.08], { shape, awake });
    if (bars) this.slab(frame, [0.055, h, 0.03], [x, y, z + 0.09], { bare: true, fine: true }).slab(frame, [w, 0.055, 0.03], [x, y, z + 0.09], { bare: true, fine: true });
    if (shape !== "round") this.slab(frame, [w + 0.3, 0.09, 0.24], [x, y - (h + rim) / 2, z + 0.05], { fine: true });
    return this;
  }
  /** A board with words on it, facing the front. */
  board(text: string, color: string, [w, h, d]: Triple, at: Triple) {
    const place = new THREE.Matrix4().makeTranslation(...at).premultiply(this.frame);
    this.parts.words.push(() => {
      const words = fromBlocks([box(color, [w, h, d], [0, -h / 2, 0], { text })]).children.at(-1)!;
      words.updateMatrix();
      words.applyMatrix4(place);
      return words;
    });
    return this.crate(color, [w, h, d], at);
  }
  /** Something to find again in what gets built: where smoke comes out, say. */
  mark(name: string, at: Triple) {
    const spot = new THREE.Object3D();
    spot.name = name;
    spot.position.set(...at).applyMatrix4(this.frame);
    this.parts.marks.push(spot);
    return this;
  }
  marked(name: string) { return this.parts.marks.find((one) => one.name === name)?.position; }
  *steps(shadow = true): Steps<THREE.Group> {
    const { solids, panes, words, marks } = this.parts;
    const [whole, fine] = [new Solids(), new Solids()];
    for (const { isFine, add } of solids) { add(isFine ? fine : whole); yield; }
    const root = whole.done(shadow);
    yield;
    for (const extra of fine.done(shadow).children.slice() as THREE.Mesh[]) {
      const mesh = root.children.find((one): one is THREE.Mesh => one instanceof THREE.Mesh && one.material === extra.material);
      if (!mesh) { withFineParts(extra, 0); extra.castShadow = false; root.add(extra); continue; }
      const corners = mesh.geometry.index!.count;
      mesh.geometry = mergeGeometries([mesh.geometry, extra.geometry]);
      withFineParts(mesh, corners);
      yield;
    }
    outdoors(root);
    if (panes.length) root.add(new THREE.Mesh(mergeGeometries(panes), glass));
    for (const write of words) { root.add(write()); yield; }
    if (marks.length) root.add(...marks);
    return root;
  }
  done(shadow = true) { return inOneGo(this.steps(shadow)); }
}
