/** Block people: a torso, a head and four stiff limbs, with a hinge in each arm. Ported from roblox-reels (MIT), see THIRD_PARTY_NOTICES.md. */
import * as THREE from "three";
import { COLORS, inkOn } from "../../colors.ts";
import { scaled } from "../../design/block.ts";
import { bodyBlocks, headBlocks } from "../../design/costume.ts";
import { faceSpotOf, type ThingDesign } from "../../design/thing.ts";
import type { Performer } from "../../director.ts";
import type { Role } from "../../pose.ts";
import type { Character } from "../../story-spec.ts";
import { addBlocks } from "./blocks.ts";
import { createFace } from "./face.ts";
import { box, boxGeometry, INK, ink, paintedFace, solid, toon } from "./kit.ts";
import { ARM, BLOCKY_PHYSIQUE, HEAD, HIP, LEG, legLengthOf, NECK, UNITS } from "./proportions.ts";

export { BLOCKY_PHYSIQUE };

/** Limbs of a living thing are thinner, so that the thing itself stays the star. */
const THIN = 0.6;
const HAND = 0.5;
/** The sleeve starts a little above the shoulder joint. */
const SHOULDER_CAP = 0.1;
const HINGE = new THREE.CylinderGeometry(0.5, 0.5, 1, 18).rotateZ(Math.PI / 2);
/** Straighter than this, the hinge is hidden inside the sleeve. */
const BENT = 0.06;

class Arm {
  readonly root = new THREE.Group();
  private readonly forearm = new THREE.Group();
  private readonly hinge: THREE.Mesh;

  constructor(sleeve: string, skin: string, width: number, depth: number) {
    const half = ARM.length / 2;
    this.root.rotation.order = "ZXY";
    box(this.root, width, half + SHOULDER_CAP, depth, sleeve, 0, (SHOULDER_CAP - half) / 2, 0);
    this.forearm.position.y = -half;
    box(this.forearm, width, half, depth, sleeve, 0, -half / 2, 0);
    box(this.forearm, width + 0.01, HAND, depth + 0.01, skin, 0, HAND / 2 - half - 0.005, 0, false);
    this.hinge = solid(this.root, HINGE, [1, 1, 1], sleeve, 0, -half, 0);
    this.hinge.scale.set(width * 0.99, depth * 0.99, depth * 0.99);
    this.root.add(this.forearm);
  }

  pose([swing, lift]: readonly [number, number], elbow: number, side: -1 | 1) {
    this.root.rotation.set(-Math.min(BLOCKY_PHYSIQUE.highestReach, swing), 0, side * lift);
    this.forearm.rotation.x = -elbow;
    this.hinge.visible = elbow > BENT;
  }
}

export class Figure {
  readonly root = new THREE.Group();
  /** Everything above the hips. */
  private readonly body = new THREE.Group();
  private readonly head = new THREE.Group();
  private readonly arms: readonly [Arm, Arm];
  private readonly legs: readonly [THREE.Group, THREE.Group] = [new THREE.Group(), new THREE.Group()];
  private readonly face: ReturnType<typeof createFace>;

  constructor({ character, build, alive }: Role) {
    const [skin, top, pants] = [COLORS[character.skin], COLORS[character.top], COLORS[character.legs]];
    const [width, depth] = alive ? [THIN, THIN] : [LEG.width, LEG.depth];
    this.face = createFace(alive ? { skin: "", line: inkOn(faceSpotOf(alive).color) === COLORS.white ? COLORS.white : INK } : { skin, line: INK });
    this.arms = [new Arm(top, skin, width, depth), new Arm(top, skin, width, depth)];
    this.root.rotation.order = "YZX";
    this.root.add(this.body, ...this.legs);
    this.body.add(this.head, ...this.arms.map((arm) => arm.root));
    this.legs.forEach((leg, i) => {
      leg.position.x = i ? LEG.x : -LEG.x;
      box(leg, width, HIP, depth, pants, 0, -HIP / 2, 0);
    });
    const [armX, armY] = build.armJoint;
    this.arms.forEach(({ root }, i) => { root.position.set((i ? armX : -armX) * UNITS, armY * UNITS, 0); });
    if (alive) this.bringToLife(alive);
    else this.dress(character, skin, top);
  }

  private dress(character: Character, skin: string, top: string) {
    const torso = new THREE.Group();
    torso.position.y = HIP;
    box(torso, 2, 2, 1, top, 0, 1, 0);
    addBlocks(torso, scaled(bodyBlocks(character), 2, 2, 1));
    this.head.position.y = NECK;
    const side = toon(skin);
    const skull = new THREE.Mesh(boxGeometry(HEAD, HEAD, HEAD), [side, side, side, side, paintedFace(this.face.texture), side]);
    skull.position.y = HEAD / 2;
    skull.castShadow = true;
    this.head.add(ink(skull, HEAD, HEAD, HEAD, 0.04));
    addBlocks(this.head, scaled(headBlocks(character), HEAD));
    this.body.add(torso);
  }

  private bringToLife(design: ThingDesign) {
    this.head.position.y = HIP;
    addBlocks(this.head, scaled(design.blocks, UNITS));
    const { x, y, z, size } = faceSpotOf(design);
    const mask = new THREE.Mesh(new THREE.PlaneGeometry(size * UNITS, size * UNITS), new THREE.MeshBasicMaterial({ transparent: true, map: this.face.texture }));
    mask.position.set(x * UNITS, y * UNITS, z * UNITS + 0.05);
    this.head.add(mask);
  }

  perform({ pose, mood }: Performer) {
    const wide = pose.size / Math.sqrt(1 + pose.stretch);
    const legLength = legLengthOf(pose.crouch);
    this.root.position.set(pose.x * UNITS, pose.y * UNITS, pose.z * UNITS);
    this.root.rotation.set(pose.lean, pose.yaw, pose.roll);
    this.root.scale.set(wide, pose.size * (1 + pose.stretch), wide);
    this.body.position.y = legLength - HIP;
    this.head.rotation.set(pose.headPitch, pose.headYaw, pose.headRoll, "YXZ");
    this.head.scale.setScalar(pose.headScale);
    this.arms[0].pose(pose.leftArm, pose.elbows[0], -1);
    this.arms[1].pose(pose.rightArm, pose.elbows[1], 1);
    this.legs.forEach((leg, i) => {
      leg.position.y = legLength;
      leg.scale.y = legLength / HIP;
      leg.rotation.x = -pose.legs[i]!;
    });
    this.face.show(pose.expression, mood);
    return this.root;
  }
}
