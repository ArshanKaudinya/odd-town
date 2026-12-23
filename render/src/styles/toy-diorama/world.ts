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
import { focusOn } from "./focus.ts";
import { createLens } from "./lens.ts";
import { forgetLabels, Model } from "./models.ts";
import { moodLight } from "./mood-light.ts";
import { Puppet, type Held, type Wall } from "./puppet.ts";
import { buildSet } from "./sets.ts";
import { LAMP, LIGHT, SHADOW_SIZE } from "./shading.ts";
import { PrintShop } from "./sheet.ts";
import { forgetSolids } from "./solids.ts";

/** Nobody reaches round something deeper than this: the hand stays behind it. */
const GRASPABLE = 0.68;
/** What is held is brought this much nearer to the lens, so that a flat head never cuts into it. */
const LIFTED = 0.16;
/** Nobody puts a hand over words or a screen. */
const isShown = ({ blocks, width }: ThingDesign) => blocks.some((block) => block.text || (block.glow > 0 && block.width > width / 2));
/** A hand on something small lies on the side that can be seen. */
const SMALL = 0.9;
const NEARBY = 0.06;
interface InHand extends Held { readonly carried?: StagedThing }
const heldBy = (performer: Performer, things: readonly StagedThing[]): InHand[] => ([-1, 1] as const).flatMap((side) => {
  const hand = handAt(performer.role.build, performer.pose, side);
  const held = things.flatMap((thing): InHand[] => {
    const { design, at } = thing;
    const size = Math.hypot(at[1]!, at[5]!, at[9]!);
    const [x, y, z] = [hand[0] - at[3]!, hand[1] - at[7]!, hand[2] - at[11]!];
    const [height, depth] = [design.height * size, design.depth * size];
    const isCarried = thing.inHand?.performer === performer && thing.inHand.side === side;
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

/** Whatever stands unturned in the set may have sides that stretched legs would go through. */
const wallsOf = ({ design: { blocks }, at, broken, inHand }: StagedThing): Wall[] => (broken || inHand || Math.abs(at[0]! - 1) > 0.01 ? [] : blocks.map(({ x, y, z, width, height, depth }) => ({
  left: at[3]! + x - width / 2, right: at[3]! + x + width / 2, bottom: at[7]! + y, top: at[7]! + y + height, back: at[11]! + z - depth / 2,
})));

const GIANT = 2;
export const createToyWorld = (renderer: THREE.WebGLRenderer) => {
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  /** The usual order depends on what was made first, and so on the pictures drawn before. What is equally far stays in the order of the scene. */
  renderer.setOpaqueSort((a, b) => a.renderOrder - b.renderOrder || a.z - b.z);
  renderer.setTransparentSort((a, b) => a.renderOrder - b.renderOrder || b.z - a.z);
  const scene = new THREE.Scene();
  const lamp = new THREE.DirectionalLight("#ffffff", 1);
  lamp.position.copy(LAMP);
  lamp.castShadow = true;
  lamp.shadow.mapSize.set(SHADOW_SIZE, SHADOW_SIZE);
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

  const shop = new PrintShop(renderer);
  const furnish = (place: PlaceDesign) => ({ place, set: buildSet(place), models: createStore((design: ThingDesign) => new Model(design)), puppets: createStore((role: Role) => new Puppet(role, shop)) });
  let desk: ReturnType<typeof furnish> | undefined;
  /** Only one place stands on the desk at a time. */
  const deskFor = (place: PlaceDesign) => {
    if (desk?.place === place) return desk;
    desk?.set.putAway();
    forgetSolids();
    forgetLabels();
    return (desk = furnish(place));
  };

  return (staged: Staged): Drawing => {
    const { camera: { eye, target, fovDegrees, roll }, performers, things, place, t } = staged;
    const { set, models, puppets } = deskFor(place);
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
    const walls = things.flatMap(wallsOf);
    const away = ({ pose: { x, z } }: Performer) => Math.hypot(eye[0] - x, eye[2] - z);
    const acting = [...performers].sort((a, b) => away(b) - away(a)).map((performer) => ({ performer, held: heldBy(performer, things) }));
    const cast = acting.flatMap(({ performer, held }, i) => puppets.borrow(performer.role).perform(performer, { lens: camera, held, walls, depthOrder: i }));
    const inHands = new Set(acting.flatMap(({ held }) => held.map(({ carried }) => carried)));
    const onStage = [set.root, ...cast, ...things.map((thing) => models.borrow(thing.design).show(inHands.has(thing) ? nearerTo(eye, thing) : thing))];
    scene.add(...onStage);
    photograph(scene, camera, focusOn(staged), development);
    scene.remove(...onStage);
    models.returnAll();
    puppets.returnAll();
    shop.tidy();
    return { tint: place.sky.tint };
  };
};
