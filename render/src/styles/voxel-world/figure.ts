/** Cube people: sculpted once, then moved as rigid parts on joints. Only the face is built again, and only when it changes. */
import * as THREE from "three";
import { COLORS, inkOn, shade } from "../../colors.ts";
import { faceSpotOf, type ThingDesign } from "../../design/thing.ts";
import type { Performer } from "../../director.ts";
import { compose, rotateX, rotateY, rotateZ, scale, translate, type Transform, type Vec3 } from "../../geometry.ts";
import { armTransform, bodyTransform, headTransform, type Build, type Physique, type Pose, type Role } from "../../pose.ts";
import { bodyOf, limbsOfThing } from "./body.ts";
import { drawFace, eyesOf, FACE_REGION, inksOn, simplified, type FaceGround } from "./face.ts";
import { headOf } from "./head.ts";
import { footingOf, isSeated } from "./legs.ts";
import { wagOf } from "./liveliness.ts";
import { CALM_CUBES, geometryOf } from "./material.ts";
import { shellOf } from "./mesher.ts";
import { cubeMesh, partMesh, partsOf, sculptureOf, setTransform } from "./model.ts";
import { ARM, CUBE, HEAD, HIP, LEG, NECK } from "./proportions.ts";
import { rod, Volume, type Cell } from "./volume.ts";

export const VOXEL_PHYSIQUE: Physique = {
  hip: HIP * CUBE, neck: NECK * CUBE, headWidth: HEAD.width * CUBE, headHeight: HEAD.height * CUBE, shoulder: 0.42,
  armJoint: [ARM.x * CUBE, ARM.y * CUBE], armLength: ARM.length * CUBE, highestReach: 1.5, headGrowth: 0.55, crownOf: (character) => headOf(character).crown,
};

/** Room around the face that still shades it. */
const MARGIN = 3;
const widened = ([x, y, z]: readonly number[], by: number): Cell => [x! + by, y! + by, z! + by];
interface FaceBase { readonly volume: Volume; readonly ground: FaceGround; readonly cube: number; readonly at: Vec3 }
interface Parts {
  readonly head: readonly THREE.Mesh[]; readonly face: FaceBase;
  readonly torso: THREE.BufferGeometry; readonly seatedTorso: THREE.BufferGeometry; readonly tail?: THREE.BufferGeometry; readonly upperArm: THREE.BufferGeometry; readonly forearms: readonly [THREE.BufferGeometry, THREE.BufferGeometry];
  readonly thigh: THREE.BufferGeometry; readonly shin: THREE.BufferGeometry; readonly foot: THREE.BufferGeometry;
}

const FACE_WIDTH = 19;
/** A face for something that never had one: features that reach back into whatever shape is behind them. */
const wornFace = (alive: ThingDesign): FaceBase => {
  const { color, x, y, z, size } = faceSpotOf(alive);
  const cube = size / FACE_WIDTH;
  const chin = Math.min(y - 10 * cube, Math.max(0, alive.height - 18 * cube));
  const dark = inkOn(color) === COLORS.white;
  const front = () => 9;
  const eyes = eyesOf("thing");
  return {
    volume: new Volume(widened(FACE_REGION.from, -MARGIN), widened(FACE_REGION.to, MARGIN)), cube, at: [x, chin, z - 9 * cube],
    ground: { inks: { ...inksOn(color, dark ? COLORS.cream : shade(color, 0.36)), lid: shade(eyes.white, 0.6), blush: undefined }, front, outermost: front, ceiling: Math.floor((alive.height - chin) / cube), depth: Math.max(2, Math.min(8, Math.round(0.12 / cube))), eyes, shaded: false },
  };
};

/** Something round is narrower at its shoulders than where the arms hang, so a peg on each side bridges the gap. */
const pegsOf = (alive: ThingDesign, { armJoint: [out, up], hip }: Build, color: string) => {
  const { volume, cube } = sculptureOf(alive);
  const pegs = new Volume([-Math.ceil(out / CUBE) - 4, Math.floor(up / CUBE) - 4, -4], [Math.ceil(out / CUBE) + 4, Math.ceil(up / CUBE) + 4, 4]);
  for (const side of [-1, 1]) {
    let across = out;
    while (across > 0 && !volume.at(Math.floor((side * across) / cube), Math.floor((up - hip) / cube), 0)) across -= cube;
    pegs.add(rod([(side * out) / CUBE, up / CUBE, 0], [(side * across) / CUBE, up / CUBE, 0], 1.9), color);
  }
  return pegs;
};

const built = new WeakMap<Role, Parts>();
/** Copies of a character share their geometry. */
const bodyPartsOf = (role: Role): Parts => {
  let parts = built.get(role);
  if (!parts) {
    const { character, alive, build } = role;
    const { upperArm, forearms, thigh, shin, foot, torso, seatedTorso, tail } = alive ? { ...limbsOfThing(character), torso: pegsOf(alive, build, COLORS[character.skin]), seatedTorso: undefined, tail: undefined } : bodyOf(character);
    const whole = (volume: Volume) => geometryOf(shellOf(volume));
    const standing = whole(torso);
    const limbs = { torso: standing, seatedTorso: seatedTorso ? whole(seatedTorso) : standing, tail: tail && whole(tail), upperArm: whole(upperArm), forearms: [whole(forearms[0]), whole(forearms[1])] as const, thigh: whole(thigh), shin: whole(shin), foot: whole(foot) };
    if (alive) parts = { ...limbs, head: partsOf(alive).map(partMesh), face: wornFace(alive) };
    else {
      const { volume, ground } = headOf(character);
      parts = { ...limbs, head: [cubeMesh(geometryOf(shellOf(volume, { except: FACE_REGION })), CUBE, CALM_CUBES)], face: { volume: volume.window(widened(FACE_REGION.from, -MARGIN), widened(FACE_REGION.to, MARGIN)), ground, cube: CUBE, at: [0, 0, 0] } };
    }
    built.set(role, parts);
  }
  return parts;
};

class Face {
  readonly mesh = new THREE.Mesh(new THREE.BufferGeometry(), CALM_CUBES);
  private readonly base: FaceBase;
  private shown = "";
  constructor(base: FaceBase) {
    this.base = base;
    this.mesh.scale.setScalar(base.cube);
    this.mesh.position.set(...base.at);
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false;
  }
  show({ pose, mood }: Performer) {
    const look = simplified({ ...pose.expression, mood });
    const wanted = JSON.stringify(look);
    if (wanted === this.shown) return;
    const head = this.base.volume.copy();
    drawFace(head, this.base.ground, look);
    this.mesh.geometry.dispose();
    this.mesh.geometry = geometryOf(shellOf(head, { region: FACE_REGION }));
    this.shown = wanted;
  }
}

class Limb {
  readonly mesh: THREE.Mesh;
  constructor(geometry: THREE.BufferGeometry) {
    this.mesh = new THREE.Mesh(geometry, CALM_CUBES);
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.mesh.matrixAutoUpdate = false;
  }
  place(at: Transform) {
    setTransform(this.mesh, compose(at, scale(CUBE)));
    this.mesh.matrixWorldNeedsUpdate = true;
  }
}

export class Figure {
  readonly root = new THREE.Group();
  private readonly role: Role;
  private readonly head = new THREE.Group();
  private readonly face: Face;
  private readonly torso: Limb;
  private readonly torsos: { readonly standing: THREE.BufferGeometry; readonly seated: THREE.BufferGeometry };
  private readonly tail?: Limb;
  private readonly arms: readonly { readonly upper: Limb; readonly fore: Limb }[];
  private readonly legs: readonly { readonly thigh: Limb; readonly shin: Limb; readonly foot: Limb }[];

  constructor(role: Role) {
    this.role = role;
    const parts = bodyPartsOf(role);
    this.head.matrixAutoUpdate = false;
    this.face = new Face(parts.face);
    this.head.add(...parts.head.map((mesh) => mesh.clone()), this.face.mesh);
    this.torsos = { standing: parts.torso, seated: parts.seatedTorso };
    this.torso = new Limb(parts.torso);
    if (parts.tail) this.tail = new Limb(parts.tail);
    this.arms = parts.forearms.map((forearm) => ({ upper: new Limb(parts.upperArm), fore: new Limb(forearm) }));
    this.legs = [0, 1].map(() => ({ thigh: new Limb(parts.thigh), shin: new Limb(parts.shin), foot: new Limb(parts.foot) }));
    this.root.add(this.head, ...[this.torso, this.tail, ...this.arms.flatMap(({ upper, fore }) => [upper, fore]), ...this.legs.flatMap(({ thigh, shin, foot }) => [thigh, shin, foot])].flatMap((limb) => (limb ? [limb.mesh] : [])));
  }

  perform(performer: Performer) {
    const { pose } = performer;
    const { build } = this.role;
    const body = bodyTransform(build, pose);
    setTransform(this.head, headTransform(build, pose));
    this.head.matrixWorldNeedsUpdate = true;
    this.face.show(performer);
    this.torso.mesh.geometry = isSeated(pose) ? this.torsos.seated : this.torsos.standing;
    this.torso.place(this.role.alive ? body : compose(body, translate(0, HIP * CUBE, 0)));
    this.tail?.place(compose(body, translate(0, (HIP + 3) * CUBE, -5 * CUBE), rotateY(wagOf(pose))));
    this.arms.forEach(({ upper, fore }, i) => {
      const shoulder = armTransform(build, pose, i ? 1 : -1);
      upper.place(shoulder);
      fore.place(compose(shoulder, translate(0, -build.armLength / 2, 0), rotateX(-pose.elbows[i]!)));
    });
    this.legs.forEach((leg, i) => {
      const { hip, thigh, shin, sole } = footingOf(pose, i as 0 | 1);
      const from = compose(this.standing(pose), translate((i ? 1 : -1) * LEG.x * CUBE, hip[1], hip[2]), rotateX(thigh));
      const knee = compose(from, translate(0, (-LEG.length / 2) * CUBE, 0), rotateX(shin - thigh));
      leg.thigh.place(from);
      leg.shin.place(knee);
      leg.foot.place(compose(knee, translate(0, (-LEG.length / 2) * CUBE, 0), rotateX(sole - shin)));
    });
    return this.root;
  }
  /** The body's frame before it leans or crouches: what the feet stand in. */
  private standing({ x, y, z, yaw, roll, size, stretch }: Pose): Transform {
    const wide = size / Math.sqrt(1 + stretch);
    return compose(translate(x, y, z), rotateY(yaw), rotateZ(roll), scale(wide, size * (1 + stretch), wide));
  }
}
