/** Light, sky, fog and lens. Ported from roblox-reels (MIT), see THIRD_PARTY_NOTICES.md. */
import * as THREE from "three";
import { scaled } from "../../design/block.ts";
import type { PlaceDesign } from "../../design/place.ts";
import type { ThingDesign } from "../../design/thing.ts";
import type { Performer, Staged, StagedThing } from "../../director.ts";
import { apply, clamp, smooth, type Transform } from "../../geometry.ts";
import { headTransform, type Role } from "../../pose.ts";
import { fragmentAt } from "../../motion.ts";
import { HEIGHT, WIDTH } from "../../timing.ts";
import type { Drawing } from "../browser-style.ts";
import { createStore } from "../store.ts";
import { atmosphereOf } from "./atmosphere.ts";
import { addBlocks } from "./blocks.ts";
import { Figure } from "./figure.ts";
import { createGrade } from "./grade.ts";
import { setInkWeight } from "./kit.ts";
import { createBlockyPlace, type BlockyPlace } from "./places.ts";
import { UNITS } from "./proportions.ts";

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

const SHADOW_PIXELS = 2048;
const SUN_DISTANCE = 120;
/** A sun whose shadow map covers just what the camera sees, so close shots get shadows as crisp as their ink. */
const createSun = () => {
  const light = new THREE.DirectionalLight();
  light.castShadow = true;
  light.shadow.mapSize.set(SHADOW_PIXELS, SHADOW_PIXELS);
  light.shadow.bias = -0.0006;
  const [right, up, towards] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  return {
    light,
    shineOn: (middle: THREE.Vector3, distance: number, from: THREE.Vector3) => {
      // Sizes and places come in steps, or the edges of shadows would crawl as the camera glides.
      const half = 1.3 ** Math.ceil(Math.log(clamp(distance * 1.15, 15, 90)) / Math.log(1.3));
      const pixel = (2 * half) / SHADOW_PIXELS;
      towards.copy(from);
      right.set(0, 1, 0).cross(towards).normalize();
      up.crossVectors(towards, right);
      const stepped = (axis: THREE.Vector3) => axis.multiplyScalar(Math.round(middle.dot(axis) / (pixel * 64)) * pixel * 64);
      light.target.position.copy(towards).multiplyScalar(middle.dot(towards)).add(stepped(right)).add(stepped(up));
      light.position.copy(light.target.position).addScaledVector(from, SUN_DISTANCE);
      Object.assign(light.shadow.camera, { left: -half, right: half, top: half, bottom: -half, near: 1, far: SUN_DISTANCE * 2 });
      light.shadow.camera.updateProjectionMatrix();
      light.shadow.normalBias = pixel * 2.5;
    },
  };
};

/** Lines are drawn for the picture, not for the world: a wide shot gets a bolder pen than a close one. */
const penFor = (distance: number) => clamp((distance / 15) ** 0.55, 0.75, 2.1);

/** From here on in, a shock gets its burst of ink lines. */
const CLOSE = 13;

export const createBlockyWorld = (renderer: THREE.WebGLRenderer) => {
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene();
  const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), skyMaterial);
  /** After everything solid, so that only the part of it that shows is drawn. */
  sky.renderOrder = 1;
  const sun = createSun();
  const fill = new THREE.HemisphereLight();
  const grade = createGrade();
  scene.add(sky, fill, sun.light, sun.light.target, grade.glass);
  const fog = new THREE.Fog("#ffffff", 70, 320);
  scene.fog = fog;
  const lens = new THREE.PerspectiveCamera(50, WIDTH / HEIGHT, 0.2, 1500);

  const aim = new THREE.Vector3();
  const faceOf = ({ role: { build }, pose }: Performer) => new THREE.Vector3(...apply(headTransform(build, pose), [0, build.headHeight / 2, 0])).multiplyScalar(UNITS);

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
    lens.updateMatrixWorld();
    aim.set(camera.target[0] * UNITS, camera.target[1] * UNITS, camera.target[2] * UNITS);
    const distance = lens.position.distanceTo(aim);

    const [lead] = performers;
    const atmosphere = atmosphereOf(design, lead?.mood ?? "calm");
    sun.light.color.copy(atmosphere.sun);
    sun.shineOn(aim, distance, atmosphere.sunFrom);
    fill.color.copy(atmosphere.sky);
    fill.groundColor.copy(atmosphere.floor);
    const face = lead ? faceOf(lead).project(lens) : new THREE.Vector3();
    grade.set(face.x, face.y, { ...atmosphere, burst: atmosphere.burst * smooth((CLOSE - distance) / 4) }, t);

    const onStage = [place.root, ...performers.map((performer) => figures.borrow(performer.role).perform(performer)), ...things.map((thing) => models.borrow(thing.design).show(thing))];
    // Whatever has just been built needs its lines too.
    setInkWeight(penFor(distance));
    scene.add(...onStage);
    renderer.render(scene, lens);
    scene.remove(...onStage);
    figures.returnAll();
    models.returnAll();
    return { tint: design.sky.tint };
  };
};
