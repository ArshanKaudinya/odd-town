/** Builds things out of simple solids: one mesh for the colours, one for the ink line around it. */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries, mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Block } from "../../render/src/design/block.ts";

export const INK = "#2b1628";
export const CREAM = "#fbeed8";
const SIGN_FONT = '"Lilita One", sans-serif';
type Triple = readonly [number, number, number];

const steps = new THREE.DataTexture(new Uint8Array([120, 120, 120, 255, 196, 196, 196, 255, 255, 255, 255, 255]), 3, 1);
steps.minFilter = steps.magFilter = THREE.NearestFilter;
steps.needsUpdate = true;
const paint = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: steps });
/** Lit windows. They keep their colour in the dark. */
export const lamplight = new THREE.MeshBasicMaterial({ vertexColors: true });

/** Shared by every line, so that lines keep one width whatever the size of the picture. */
const lineScale = { value: 0.00045 };
/** Answers with a way to put it back. */
export const setLineScale = (scale: number) => { const before = lineScale.value; lineScale.value = scale; return () => { lineScale.value = before; }; };
const outline = (color: string, width: number) => new THREE.ShaderMaterial({
  side: THREE.BackSide, uniforms: { ink: { value: new THREE.Color(color) }, width: { value: width }, scale: lineScale },
  vertexShader: "uniform float width, scale; void main() { vec4 p = modelViewMatrix * vec4(position, 1.); p.xyz += normalize(normalMatrix * normal) * width * scale * clamp(-p.z, 2., 70.); gl_Position = projectionMatrix * p; }",
  fragmentShader: "uniform vec3 ink; void main() { gl_FragColor = vec4(ink, 1.);\n#include <colorspace_fragment>\n}",
});
const inkLine = outline(INK, 1.7);
const pickedLine = outline("#FF7DAF", 6);
const isLine = (one: THREE.Object3D): one is THREE.Mesh => one instanceof THREE.Mesh && (one.material === inkLine || one.material === pickedLine);
export const highlight = (root: THREE.Object3D, on: boolean) => root.traverse((one) => { if (isLine(one)) one.material = on ? pickedLine : inkLine; });

const painted = (geometry: THREE.BufferGeometry, color: string) => {
  const { r, g, b } = new THREE.Color(color);
  const count = geometry.getAttribute("position").count;
  const colors = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) colors.set([r, g, b], i * 3);
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  return geometry.deleteAttribute("uv");
};
/** Smooth normals, so that the line does not break open at the edges. */
const hullOf = (geometry: THREE.BufferGeometry) => {
  const bare = new THREE.BufferGeometry().setAttribute("position", geometry.getAttribute("position").clone());
  const joined = mergeVertices(bare, 0.001);
  joined.computeVertexNormals();
  return joined;
};

export interface Placing { readonly turn?: Triple; readonly size?: Triple; /** Without the ink line, for what lies on something else. */ readonly bare?: boolean; readonly lit?: boolean }
interface Rounded extends Placing { readonly radius?: number }
interface Ball extends Placing { /** How many sides it has around. */ readonly sides?: number }

export class Solids {
  private readonly solid: THREE.BufferGeometry[] = [];
  private readonly lit: THREE.BufferGeometry[] = [];
  private readonly hull: THREE.BufferGeometry[] = [];

  add(shape: THREE.BufferGeometry, color: string, at: Triple, { turn = [0, 0, 0], size = [1, 1, 1], bare = false, lit = false }: Placing = {}) {
    const geometry = shape.index ? shape.toNonIndexed() : shape;
    geometry.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)), new THREE.Vector3(...size)));
    if (!bare) this.hull.push(hullOf(geometry));
    (lit ? this.lit : this.solid).push(painted(geometry, color));
    return this;
  }
  box(color: string, [w, h, d]: Triple, at: Triple, { radius = Math.min(0.07, w * 0.3, h * 0.3, d * 0.3), ...placing }: Rounded = {}) { return this.add(new RoundedBoxGeometry(w, h, d, 2, radius), color, at, placing); }
  ball(color: string, size: Triple, at: Triple, { sides = 20, ...placing }: Ball = {}) { return this.add(new THREE.SphereGeometry(0.5, sides, Math.ceil(sides * 0.7)), color, at, { size, ...placing }); }
  tube(color: string, [top, bottom, height]: Triple, at: Triple, { sides = 18, ...placing }: Ball = {}) { return this.add(new THREE.CylinderGeometry(top, bottom, height, sides), color, at, placing); }
  cone(color: string, [radius, height, sides]: Triple, at: Triple, placing?: Placing) { return this.add(new THREE.ConeGeometry(radius, height, sides), color, at, placing); }
  pill(color: string, [radius, length]: readonly [number, number], at: Triple, placing?: Placing) { return this.add(new THREE.CapsuleGeometry(radius, length, 5, 12), color, at, placing); }
  ring(color: string, [radius, thickness, arc = Math.PI * 2]: readonly [number, number, number?], at: Triple, placing?: Placing) { return this.add(new THREE.TorusGeometry(radius, thickness, 8, 22, arc), color, at, placing); }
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
    const mesh = (parts: THREE.BufferGeometry[], material: THREE.Material) => { if (!parts.length) return undefined; const one = new THREE.Mesh(mergeGeometries(parts), material); parts.forEach((part) => part.dispose()); group.add(one); return one; };
    const body = mesh(this.solid, paint);
    if (body) body.castShadow = body.receiveShadow = shadow;
    mesh(this.lit, lamplight);
    mesh(this.hull, inkLine);
    return group;
  }
}

/** Frees what a group holds, except the materials and shapes that others share. */
const shared = new WeakSet<THREE.BufferGeometry>();
export const discard = (root: THREE.Object3D) => {
  root.removeFromParent();
  root.traverse((one) => {
    if (!(one instanceof THREE.Mesh)) return;
    if (!shared.has(one.geometry)) one.geometry.dispose();
    if (one.material instanceof THREE.MeshToonMaterial && one.material.map) { one.material.map.dispose(); one.material.dispose(); }
  });
};
const kept = new Map<string, THREE.Group>();
/** A part that looks the same on everybody is made once. */
export const reused = (key: string, build: (solids: Solids) => void): THREE.Object3D => {
  let made = kept.get(key);
  if (!made) {
    const solids = new Solids();
    build(solids);
    kept.set(key, (made = solids.done(false)));
    made.traverse((one) => { if (one instanceof THREE.Mesh) shared.add(one.geometry); });
  }
  return made.clone();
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
/** The blocks that reels are drawn from, as solids. */
export const fromBlocks = (blocks: readonly Block[]) => {
  const solids = new Solids();
  const signs: THREE.Mesh[] = [];
  for (const { shape, color, width, height, depth, x, y, z, facing, tilt, matter, glow, panels, text } of blocks) {
    const [middle, size] = [[x, y + height / 2, z], [width, height, depth]] as const;
    const turn: Triple = [0, 0, -tilt];
    const lit = glow > 0.5;
    if (shape === "roof") solids.roof(color, size, [x, y, z]);
    else if (matter === "leaf") solids.ball(color, [width * 1.22, height * 1.28, depth * 1.22], middle, { sides: 12 });
    else if (shape === "ball") solids.ball(color, size, middle, { turn, lit });
    else if (shape === "box") solids.box(color, size, middle, { turn, lit });
    else solids.add(shape === "cone" ? new THREE.ConeGeometry(0.5, 1, 18) : new THREE.CylinderGeometry(0.5, 0.5, 1, 20), color, middle, {
      lit, turn: facing === "front" ? [Math.PI / 2, 0, 0] : facing === "side" ? [0, 0, Math.PI / 2] : turn,
      size: facing === "front" ? [width, depth, height] : facing === "side" ? [height, width, depth] : size,
    });
    panels.forEach((one, i) => solids.box(one.color, [one.width, one.height, 0.05 + Math.min(i, 3) * 0.006], [x + one.x, middle[1] + one.y, z + depth / 2 + 0.012 + (i % 4) * 0.012], { bare: true, radius: 0.012, lit: one.glow > 0 }));
    if (text) { const board = sign(text, width * 0.94, height * 0.86, color); board.position.set(x, middle[1], z + depth / 2 + 0.012); signs.push(board); }
  }
  const root = solids.done();
  signs.forEach((sign) => root.add(sign));
  return root;
};
