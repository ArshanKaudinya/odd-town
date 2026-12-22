/** Light, sky, fog and lens. Ported from roblox-reels (MIT), see THIRD_PARTY_NOTICES.md. */
import * as THREE from "three";
import { scaled } from "../../design/block.ts";
import type { PlaceDesign } from "../../design/place.ts";
import type { ThingDesign } from "../../design/thing.ts";
import type { Staged, StagedThing } from "../../director.ts";
import type { Transform } from "../../geometry.ts";
import type { Role } from "../../pose.ts";
import { fragmentAt } from "../../motion.ts";
import { HEIGHT, WIDTH } from "../../timing.ts";
import type { Drawing } from "../browser-style.ts";
import { createStore } from "../store.ts";
import { addBlocks } from "./blocks.ts";
import { Figure, UNITS } from "./figure.ts";
import { createBlockyPlace, type BlockyPlace } from "./places.ts";

const skyMaterial = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { top: { value: new THREE.Color() }, low: { value: new THREE.Color() } },
  vertexShader: "varying vec3 direction; void main() { direction = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
  fragmentShader: "uniform vec3 top; uniform vec3 low; varying vec3 direction; void main() { gl_FragColor = vec4(mix(low, top, pow(clamp(direction.y * 1.6 + 0.02, 0.0, 1.0), 0.8)), 1.0); }",
});

const matrixOf = (at: Transform) => new THREE.Matrix4().set(
  at[0]!, at[1]!, at[2]!, at[3]! * UNITS, at[4]!, at[5]!, at[6]!, at[7]! * UNITS, at[8]!, at[9]!, at[10]!, at[11]! * UNITS, 0, 0, 0, 1,
);
class Model {
  readonly root = new THREE.Group();
  private readonly blocks: ThingDesign["blocks"];
  private readonly meshes: readonly THREE.Mesh[];
  constructor({ blocks }: ThingDesign) {
    this.blocks = blocks;
    this.root.matrixAutoUpdate = false;
    this.meshes = addBlocks(this.root, scaled(blocks, UNITS));
  }
  show({ at, broken }: StagedThing) {
    this.root.matrix.copy(matrixOf(at));
    this.root.matrixWorldNeedsUpdate = true;
    this.meshes.forEach((mesh, i) => {
      const block = this.blocks[i]!;
      const { x, y, z, tilt } = fragmentAt(block, i, broken);
      mesh.position.set(x * UNITS, (y + block.height / 2) * UNITS, z * UNITS);
      mesh.rotation.z = tilt;
    });
    return this.root;
  }
}

export const createBlockyWorld = (renderer: THREE.WebGLRenderer) => {
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), skyMaterial);
  sky.renderOrder = -10;
  const sun = new THREE.DirectionalLight("#fff3dc", 2.4);
  sun.position.set(28, 60, 42);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -60, right: 60, top: 70, bottom: -50, near: 1, far: 220 });
  sun.shadow.bias = -0.0008;
  sun.shadow.normalBias = 0.04;
  scene.add(sky, new THREE.HemisphereLight("#dfeeff", "#b49f80", 1.15), sun);
  const fog = new THREE.Fog("#ffffff", 70, 320);
  scene.fog = fog;
  const lens = new THREE.PerspectiveCamera(50, WIDTH / HEIGHT, 0.2, 1500);

  const places = new Map<PlaceDesign, BlockyPlace>();
  const placeFor = (design: PlaceDesign) => {
    let place = places.get(design);
    if (!place) places.set(design, (place = createBlockyPlace(design)));
    return place;
  };
  const models = createStore((design: ThingDesign) => new Model(design));
  const figures = createStore((role: Role) => new Figure(role));

  return ({ camera, performers, things, place: design, t }: Staged): Drawing => {
    const place = placeFor(design);
    place.animate(t);
    skyMaterial.uniforms.top!.value.set(design.sky.top);
    skyMaterial.uniforms.low!.value.set(design.sky.low);
    fog.color.set(design.sky.low);
    lens.fov = camera.fovDegrees;
    lens.position.set(camera.eye[0] * UNITS, camera.eye[1] * UNITS, camera.eye[2] * UNITS);
    lens.lookAt(camera.target[0] * UNITS, camera.target[1] * UNITS, camera.target[2] * UNITS);
    lens.rotateZ(camera.roll);
    lens.updateProjectionMatrix();
    const onStage = [place.root, ...performers.map((performer) => figures.borrow(performer.role).perform(performer)), ...things.map((thing) => models.borrow(thing.design).show(thing))];
    scene.add(...onStage);
    renderer.render(scene, lens);
    scene.remove(...onStage);
    figures.returnAll();
    models.returnAll();
    return { tint: design.sky.tint };
  };
};
