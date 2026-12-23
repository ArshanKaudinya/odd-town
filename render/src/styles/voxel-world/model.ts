/** Things built from cubes, whole or fallen apart. A design is cut into cubes once and then only moved. */
import * as THREE from "three";
import type { Block } from "../../design/block.ts";
import type { ThingDesign } from "../../design/thing.ts";
import type { StagedThing } from "../../director.ts";
import { noise, type Transform } from "../../geometry.ts";
import { cubesOf } from "./carving.ts";
import { crumbsOf, tumbleOf, type Crumb } from "./crumble.ts";
import { letteringOn } from "./lettering.ts";
import { CUBES, geometryOf } from "./material.ts";
import { shellOf } from "./mesher.ts";
import { CUBE } from "./proportions.ts";
import type { Volume } from "./volume.ts";

export const setTransform = ({ matrix }: THREE.Object3D, at: Transform) => matrix.set(at[0]!, at[1]!, at[2]!, at[3]!, at[4]!, at[5]!, at[6]!, at[7]!, at[8]!, at[9]!, at[10]!, at[11]!, 0, 0, 0, 1);

export const cubeMesh = (geometry: THREE.BufferGeometry, cube: number) => {
  const mesh = new THREE.Mesh(geometry, CUBES);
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
interface Cut { readonly volume: Volume; readonly cube: number; readonly parts: readonly Part[] }
const cuts = new WeakMap<ThingDesign, Cut>();
export const cutOf = (design: ThingDesign): Cut => {
  let cut = cuts.get(design);
  if (!cut) {
    const cube = cubeFor(design);
    const volume = cubesOf(design.blocks, cube);
    cuts.set(design, (cut = { volume, cube, parts: [{ geometry: geometryOf(shellOf(volume)), cube, at: [0, 0, 0], tilt: 0 }, ...lettersOf(design.blocks, cube)] }));
  }
  return cut;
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
    const { volume, cube } = cutOf(design);
    this.crumbs = crumbsOf(volume, cube);
    this.extent = Math.max(design.width, design.height);
    const count = this.crumbs.length + DUST_CUBES;
    const geometry = unitCube.clone();
    const inks = new Uint8Array(count * 4);
    Array.from({ length: count }, (_, i) => this.crumbs[i]?.paint ?? DUST).forEach(({ color, glow }, i) => inks.set([...[1, 3, 5].map((at) => Number.parseInt(color.slice(at, at + 2), 16)), glow * 255], i * 4));
    geometry.setAttribute("ink", new THREE.InstancedBufferAttribute(inks, 4, true));
    geometry.setAttribute("openness", new THREE.InstancedBufferAttribute(new Uint8Array(count).fill(200), 1, true));
    this.mesh = new THREE.InstancedMesh(geometry, CUBES, count);
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = this.mesh.receiveShadow = true;
  }
  private readonly matrix = new THREE.Matrix4();
  private readonly turning = new THREE.Euler();
  private readonly turned = new THREE.Quaternion();
  private place(i: number, x: number, y: number, z: number, turn: number, tip: number, width: number) {
    this.turned.setFromEuler(this.turning.set(tip, turn, 0, "YXZ"));
    this.mesh.setMatrixAt(i, this.matrix.compose(new THREE.Vector3(x, y, z), this.turned, new THREE.Vector3(width, width, width)));
  }
  show(seconds: number) {
    this.crumbs.forEach((crumb, i) => { const { x, y, z, turn, tip, size } = tumbleOf(crumb, i, this.extent, seconds); this.place(i, x, y, z, turn, tip, crumb.width * size); });
    for (let i = 0; i < DUST_CUBES; i++) {
      const k = Math.min(1, seconds / (DUST_SECONDS * (0.6 + 0.4 * noise(i))));
      const angle = (i / DUST_CUBES) * Math.PI * 2 + noise(i + 5);
      const out = this.extent * (0.3 + (0.35 + 0.5 * noise(i + 9)) * (1 - (1 - k) ** 3));
      const width = Math.max(0.0001, this.extent * 0.13 * (0.5 + 0.5 * noise(i + 3)) * Math.sin(Math.PI * Math.min(1, 0.25 + 0.75 * k)));
      this.place(this.crumbs.length + i, Math.cos(angle) * out, width / 2 + this.extent * 0.22 * noise(i + 7) * k, Math.sin(angle) * out * 0.8, angle, k * 2, width);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    return this.mesh;
  }
}

export class Model {
  private readonly root = new THREE.Group();
  private readonly whole = new THREE.Group();
  private readonly design: ThingDesign;
  private rubble?: Rubble;
  constructor(design: ThingDesign) {
    this.design = design.whole ?? design;
    this.root.matrixAutoUpdate = false;
    this.whole.add(...cutOf(this.design).parts.map(partMesh));
    this.root.add(this.whole);
  }
  show({ at, broken }: Pick<StagedThing, "at" | "broken">) {
    this.whole.visible = broken <= 0;
    if (broken > 0) {
      if (!this.rubble) this.root.add((this.rubble = new Rubble(this.design)).mesh);
      this.rubble.show(broken);
      /** Loose cubes fall straight down, however the thing leant as it broke. */
      const size = Math.hypot(at[0]!, at[4]!, at[8]!);
      setTransform(this.root, [size, 0, 0, at[3]!, 0, size, 0, at[7]!, 0, 0, size, at[11]!]);
    } else setTransform(this.root, at);
    if (this.rubble) this.rubble.mesh.visible = broken > 0;
    this.root.matrixWorldNeedsUpdate = true;
    return this.root;
  }
}
