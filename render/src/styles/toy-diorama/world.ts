/** The desk, the lamp above it and the lens in front of it. */
import * as THREE from "three";
import type { PlaceDesign } from "../../design/place.ts";
import type { ThingDesign } from "../../design/thing.ts";
import type { Performer, Staged, StagedThing } from "../../director.ts";
import { normalize, scaleVec, sub, type Vec3 } from "../../geometry.ts";
import { handAt, type Role } from "../../pose.ts";
import { HEIGHT, WIDTH } from "../../timing.ts";
import type { Drawing } from "../browser-style.ts";
import { createStore } from "../store.ts";
import { createLens, type Focus } from "./lens.ts";
import { Model } from "./models.ts";
import { moodLight } from "./mood-light.ts";
import { Puppet, type Held } from "./puppet.ts";
import { buildSet, type ModelSet } from "./sets.ts";
import { LAMP, LIGHT } from "./shading.ts";

/** What stays sharp around whoever and whatever the shot is about, in metres before and behind them. */
const MARGIN = { before: 0.7, behind: 0.9 } as const;
const focusOn = (camera: THREE.PerspectiveCamera, spots: readonly THREE.Vector3[]): Focus => {
  const ahead = camera.getWorldDirection(new THREE.Vector3());
  const distances = spots.map((spot) => spot.sub(camera.position).dot(ahead)).filter((distance) => distance > 0.2);
  return { near: Math.max(0.2, Math.min(...distances) - MARGIN.before), far: Math.max(...distances) + MARGIN.behind };
};

/** Nobody reaches round something deeper than this: the hand stays behind it. */
const GRASPABLE = 0.68;
/** What is held is brought this much nearer to the lens, so that a flat head never cuts into it. */
const LIFTED = 0.16;
/** Nobody puts a hand over words or a screen. */
const isShown = ({ blocks, width }: ThingDesign) => blocks.some((block) => block.text || (block.glow > 0 && block.width > width / 2));
/** The director hangs what is carried just in front of the hand. Whatever is anywhere else is only being touched. */
const NEARLY = 0.02;
/** A hand on something small lies on the side that can be seen. */
const SMALL = 0.9;
const NEARBY = 0.06;
interface InHand extends Held { readonly carried?: StagedThing }
const heldBy = ({ role: { build }, pose }: Performer, things: readonly StagedThing[]): InHand[] => ([-1, 1] as const).flatMap((side) => {
  const hand = handAt(build, pose, side);
  const held = things.flatMap((thing): InHand[] => {
    const { design, at } = thing;
    const size = Math.hypot(at[1]!, at[5]!, at[9]!);
    const [x, y, z] = [hand[0] - at[3]!, hand[1] - at[7]!, hand[2] - at[11]!];
    const [height, depth] = [design.height * size, design.depth * size];
    const [aside, behind] = [x * Math.cos(pose.yaw) - z * Math.sin(pose.yaw), -x * Math.sin(pose.yaw) - z * Math.cos(pose.yaw)];
    const isCarried = Math.abs(aside) < NEARLY && y > -NEARLY && y < height + NEARLY && [depth / 2 + 0.05, 0.04].some((distance) => Math.abs(behind - distance) < NEARLY);
    const isTouched = Math.max(design.width * size, height) < SMALL && Math.abs(x) < (design.width * size) / 2 + NEARBY && y > -NEARBY && y < height + NEARBY && Math.abs(z) < depth / 2 + NEARBY;
    const front = depth < GRASPABLE && !isShown(design) ? Math.max(0, depth / 2 - z) + 0.03 : 0;
    return isCarried ? [{ carried: thing, side, front: front && front + LIFTED }] : isTouched ? [{ side, front }] : [];
  });
  return held.sort((a, b) => Number(!a.carried) - Number(!b.carried)).slice(0, 1);
});
const nearerTo = (eye: Vec3, { at, ...thing }: StagedThing): StagedThing => {
  const [x, y, z] = scaleVec(normalize(sub(eye, [at[3]!, at[7]!, at[11]!])), LIFTED);
  return { ...thing, at: at.map((value, i) => value + (i === 3 ? x : i === 7 ? y : i === 11 ? z : 0)) as unknown as StagedThing["at"] };
};

const GIANT = 2;
export const createToyWorld = (renderer: THREE.WebGLRenderer) => {
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene();
  const lamp = new THREE.DirectionalLight("#ffffff", 1);
  lamp.position.copy(LAMP);
  lamp.castShadow = true;
  lamp.shadow.mapSize.set(2048, 2048);
  lamp.shadow.bias = -0.0006;
  lamp.shadow.normalBias = 0.02;
  scene.add(lamp);
  /** The shadows of a giant reach far; those of everybody else deserve finer edges. */
  const reachShadows = (reach: number) => {
    const { camera: view } = lamp.shadow;
    if (view.right === reach) return;
    Object.assign(view, { left: -reach, right: reach, top: reach * 1.3, bottom: -reach, near: 1, far: 70 });
    view.updateProjectionMatrix();
  };
  const camera = new THREE.PerspectiveCamera(50, WIDTH / HEIGHT, 0.1, 120);
  const photograph = createLens(renderer);

  const sets = new Map<PlaceDesign, ModelSet>();
  const setFor = (design: PlaceDesign) => {
    let set = sets.get(design);
    if (!set) sets.set(design, (set = buildSet(design)));
    return set;
  };
  const models = createStore((design: ThingDesign) => new Model(design));
  const puppets = createStore((role: Role) => new Puppet(role));

  return ({ camera: { eye, target, fovDegrees, roll }, performers, things, place, t }: Staged): Drawing => {
    const set = setFor(place);
    const { spread, ...development } = moodLight(performers);
    set.animate(t, spread);
    reachShadows(performers.some(({ pose: { size } }) => size > GIANT) ? 13 : 8.5);
    camera.fov = fovDegrees;
    camera.position.set(...eye);
    camera.lookAt(...target);
    camera.rotateZ(roll);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    const distance = Math.hypot(eye[0] - target[0], eye[2] - target[2]);
    LIGHT.pool.value.set(target[0], target[2], Math.min(5, distance * 0.3), Math.min(16, distance * 1.3));
    const spots = [...performers.map(({ pose }) => new THREE.Vector3(pose.x, pose.y + 0.6, pose.z)), ...(performers.length ? [] : [new THREE.Vector3(...target)])];
    const away = ({ pose: { x, z } }: Performer) => Math.hypot(eye[0] - x, eye[2] - z);
    const acting = [...performers].sort((a, b) => away(b) - away(a)).map((performer) => ({ performer, held: heldBy(performer, things) }));
    const cast = acting.flatMap(({ performer, held }, i) => puppets.borrow(performer.role).perform(performer, camera, held, i));
    const inHands = new Set(acting.flatMap(({ held }) => held.map(({ carried }) => carried)));
    const onStage = [set.root, ...cast, ...things.map((thing) => models.borrow(thing.design).show(inHands.has(thing) ? nearerTo(eye, thing) : thing))];
    scene.add(...onStage);
    photograph(scene, camera, focusOn(camera, spots), development);
    scene.remove(...onStage);
    models.returnAll();
    puppets.returnAll();
    return { tint: place.sky.tint };
  };
};
