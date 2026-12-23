/** Things built from cubes, whole or fallen apart. A design is cut into cubes once and then only moved. */
import * as THREE from "three";
import type { Block } from "../../design/block.ts";
import type { ThingDesign } from "../../design/thing.ts";
import type { StagedThing } from "../../director.ts";
import { channels } from "../../colors.ts";
import { apply, noise, type Transform } from "../../geometry.ts";
import { cubesOf } from "./carving.ts";
import { crumbsOf, tumbleOf, type Crumb, type Ledge } from "./crumble.ts";
import { letteringOn } from "./lettering.ts";
import { CUBES, geometryOf } from "./material.ts";
import { shellOf } from "./mesher.ts";
import { CUBE } from "./proportions.ts";

export const setTransform = ({ matrix }: THREE.Object3D, at: Transform) => matrix.set(at[0]!, at[1]!, at[2]!, at[3]!, at[4]!, at[5]!, at[6]!, at[7]!, at[8]!, at[9]!, at[10]!, at[11]!, 0, 0, 0, 1);

export const cubeMesh = (geometry: THREE.BufferGeometry, cube: number, material = CUBES) => {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.scale.setScalar(cube);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
};
interface Part { readonly geometry: THREE.BufferGeometry; readonly cube: number; readonly at: readonly [number, number, number]; readonly tilt: number }
export const lettersOf = (blocks: readonly Block[], boardCube: number): Part[] => blocks.filter(({ text }) => text).map((block) => {
  const { volume, cube, at } = letteringOn(block, boardCube);
  return { geometry: geometryOf(shellOf(volume)), cube, at, tilt: block.tilt };
});
export const partMesh = ({ geometry, cube, at, tilt }: Part) => {
  const mesh = cubeMesh(geometry, cube);
  mesh.position.set(...at);
  mesh.rotation.z = tilt;
  return mesh;
};

/** Small things get smaller cubes, or nobody could tell what they are. */
const cubeFor = ({ width, height }: Pick<ThingDesign, "width" | "height">) => { const longest = Math.max(width, height); return longest < 0.44 ? CUBE / 2 : longest < 3.2 ? CUBE : CUBE * 2; };
export const sculptureOf = (design: ThingDesign) => cubesOf(design.blocks, cubeFor(design));
/** Only the finished shapes are kept: the cubes inside them take far more memory. */
const sculpted = new WeakMap<ThingDesign, readonly Part[]>();
export const partsOf = (design: ThingDesign): readonly Part[] => {
  let parts = sculpted.get(design);
  if (!parts) {
    const { volume, cube } = sculptureOf(design);
    sculpted.set(design, (parts = [{ geometry: geometryOf(shellOf(volume)), cube, at: [0, 0, 0], tilt: 0 }, ...lettersOf(design.blocks, cube)]));
  }
  return parts;
};

const DUST: Crumb["paint"] = { color: "#fff6e4", glow: 0.25 };
const DUST_CUBES = 26;
const DUST_SECONDS = 0.55;
const unitCube = new THREE.BoxGeometry(1, 1, 1);
/** Everything a broken thing leaves behind, with a puff of pale cubes at the start. */
class Rubble {
  readonly mesh: THREE.InstancedMesh;
  private readonly crumbs: readonly Crumb[];
  private readonly extent: number;
  constructor(design: ThingDesign) {
    const { volume, cube } = sculptureOf(design);
    this.crumbs = crumbsOf(volume, cube);
    this.extent = Math.max(design.width, design.height);
    const count = this.crumbs.length + DUST_CUBES;
    const geometry = unitCube.clone();
    const inks = new Uint8Array(count * 4);
    Array.from({ length: count }, (_, i) => this.crumbs[i]?.paint ?? DUST).forEach(({ color, glow }, i) => inks.set([...channels(color), glow * 255], i * 4));
    geometry.setAttribute("ink", new THREE.InstancedBufferAttribute(inks, 4, true));
    geometry.setAttribute("openness", new THREE.InstancedBufferAttribute(new Uint8Array(count).fill(200), 1, true));
    this.mesh = new THREE.InstancedMesh(geometry, CUBES, count);
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = this.mesh.receiveShadow = true;
  }
  private readonly matrix = new THREE.Matrix4();
  private readonly turning = new THREE.Euler();
  private readonly turned = new THREE.Quaternion();
  private readonly standing = new THREE.Quaternion();
  private readonly leant = new THREE.Quaternion();
  /** `leaning` goes from 1, turned the way the whole thing was, to 0. */
  private place(i: number, x: number, y: number, z: number, turn: number, tip: number, width: number, leaning = 0) {
    this.turned.setFromEuler(this.turning.set(tip, turn, 0, "YXZ")).multiply(this.leant.identity().slerp(this.standing, leaning));
    this.mesh.setMatrixAt(i, this.matrix.compose(new THREE.Vector3(x, y, z), this.turned, new THREE.Vector3(width, width, width)));
  }
  /** `at` is where the thing stood when it broke, and how it leant. */
  show(seconds: number, at: Transform, ledge: Ledge | undefined) {
    const scale = Math.hypot(at[0]!, at[4]!, at[8]!);
    const [x, y, z] = apply(at, [0, 0, 0]);
    const extent = this.extent * scale;
    this.matrix.set(at[0]!, at[1]!, at[2]!, 0, at[4]!, at[5]!, at[6]!, 0, at[8]!, at[9]!, at[10]!, 0, 0, 0, 0, 1).scale(new THREE.Vector3(1 / scale, 1 / scale, 1 / scale));
    this.standing.setFromRotationMatrix(this.matrix);
    this.crumbs.forEach((crumb, i) => {
      const [startX, startY, startZ] = apply(at, [crumb.x, crumb.y, crumb.z]);
      const tumble = tumbleOf({ ...crumb, x: startX, y: startY, z: startZ, width: crumb.width * scale }, i, { x, y, z, extent, ledge }, seconds);
      this.place(i, tumble.x, tumble.y, tumble.z, tumble.turn, tumble.tip, crumb.width * scale * tumble.size, 1 - tumble.settled);
    });
    for (let i = 0; i < DUST_CUBES; i++) {
      const k = Math.min(1, seconds / (DUST_SECONDS * (0.6 + 0.4 * noise(i))));
      const angle = (i / DUST_CUBES) * Math.PI * 2 + noise(i + 5);
      const out = extent * (0.3 + (0.35 + 0.5 * noise(i + 9)) * (1 - (1 - k) ** 3));
      const width = Math.max(0.0001, extent * 0.13 * (0.5 + 0.5 * noise(i + 3)) * Math.sin(Math.PI * Math.min(1, 0.25 + 0.75 * k)));
      this.place(this.crumbs.length + i, x + Math.cos(angle) * out, y + width / 2 + extent * 0.22 * noise(i + 7) * k, z + Math.sin(angle) * out * 0.8, angle, k * 2, width);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

export class Model {
  private readonly root = new THREE.Group();
  private readonly whole = new THREE.Group();
  private readonly design: ThingDesign;
  private rubble?: Rubble;
  constructor(design: ThingDesign) {
    this.design = design.whole ?? design;
    this.whole.matrixAutoUpdate = false;
    this.whole.add(...partsOf(this.design).map(partMesh));
    this.root.add(this.whole);
  }
  show({ at, broken }: Pick<StagedThing, "at" | "broken">, ledge?: Ledge) {
    if (broken > 0) {
      if (!this.rubble) this.root.add((this.rubble = new Rubble(this.design)).mesh);
      this.rubble.show(broken, at, ledge);
    }
    if (this.rubble) this.rubble.mesh.visible = broken > 0;
    this.whole.visible = broken <= 0;
    setTransform(this.whole, at);
    this.whole.matrixWorldNeedsUpdate = true;
    return this.root;
  }
}
