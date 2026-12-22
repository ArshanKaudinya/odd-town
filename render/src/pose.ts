/** The one body every style and every action shares: two legs, two arms and a head that can be anything. */
import { aliveDesign, faceSpotOf, type ThingDesign, type Things } from "./design/thing.ts";
import { apply, compose, rotateX, rotateY, rotateZ, scale, translate, type Transform, type Vec2, type Vec3 } from "./geometry.ts";
import type { Character } from "./story-spec.ts";

export type Mouth = "smile" | "flat" | "round" | "grin" | "frown";
export interface Expression {
  readonly mouth: Mouth; readonly mouthOpen: number; readonly eyeOpen: number; readonly gaze: Vec2; readonly browRaise: number;
  /** Positive lifts the inner ends (worry), negative drops them (anger). */
  readonly browTilt: number;
}
export interface Pose {
  readonly x: number; readonly z: number; readonly y: number; readonly yaw: number;
  /** Tips the whole body forward, or sideways. */
  readonly lean: number; readonly roll: number;
  /** Scales the whole body. `headScale` multiplies on top. */
  readonly size: number;
  readonly headScale: number; readonly headYaw: number; readonly headRoll: number; readonly headPitch: number;
  /** Radians: swing forward, then lift sideways. */
  readonly leftArm: Vec2; readonly rightArm: Vec2;
  /** How far each elbow folds the forearm forward, left then right. */
  readonly elbows: Vec2;
  /** 0 stands tall, 1 squats on the floor: the hips come down by `CROUCH_DEPTH` of their height while the feet stay put. */
  readonly crouch: number;
  /** Squash and stretch from the feet: -0.4 is flattened and wide, 0.5 tall and thin. */
  readonly stretch: number;
  /** How far each leg swings forward, left then right. */
  readonly legs: Vec2;
  readonly expression: Expression;
}
export const NEUTRAL: Expression = { mouth: "smile", mouthOpen: 0, eyeOpen: 1, gaze: [0, 0], browRaise: 0, browTilt: 0 };
export const STANDING: Pose = {
  x: 0, y: 0, z: 0, yaw: 0, lean: 0, roll: 0, size: 1, headScale: 1, headYaw: 0, headRoll: 0, headPitch: 0,
  leftArm: [0, 0.08], rightArm: [0, 0.08], elbows: [0, 0], crouch: 0, stretch: 0, legs: [0, 0], expression: NEUTRAL,
};

/** One style's body proportions. A grown-up is about 1.7 units tall in every style, so all styles share the same camera. */
export interface Physique {
  readonly hip: number; readonly neck: number; readonly headWidth: number; readonly headHeight: number;
  /** Half the width of the body, arms included. */
  readonly shoulder: number;
  readonly armJoint: Vec2; readonly armLength: number;
  /** The furthest an arm swings forward before the hand covers the face. */
  readonly highestReach: number;
  /** How much bigger the head gets per level of the big-head effect. */
  readonly headGrowth: number;
  /** Where the tallest hair, ear or hat of a character ends above the chin, in heads. */
  readonly crownOf: (character: Character) => number;
}
/** A physique once it belongs to someone: hats, ears and living things change what the camera must fit in. */
export interface Build extends Physique { /** Top of the hat or hair above the chin, in heads. */ readonly crown: number }
/** A character with their body, the same object in every frame. */
export interface Role {
  readonly character: Character; readonly build: Build; readonly seed: number;
  /** What a character of the species "thing" is made of. */
  readonly alive?: ThingDesign;
}
export const castRole = (physique: Physique, character: Character, seed: number, things: Things): Role => {
  if (character.species !== "thing") return { character, seed, build: { ...physique, crown: physique.crownOf(character) } };
  const alive = aliveDesign(things(character.madeOf));
  const { width, height } = alive;
  const armAt = Math.min(width / 2, faceSpotOf(alive).edge + 0.12) + 0.06;
  return { character, seed, alive, build: { ...physique, neck: physique.hip, headWidth: width, headHeight: height, shoulder: Math.max(width / 2, armAt + 0.14), armJoint: [armAt, physique.hip + height * 0.5], crown: 1 } };
};
export const headCenter = ({ neck, headHeight }: Build, headScale: number) => neck + (headHeight / 2) * headScale;
export const headTop = ({ neck, headHeight, crown }: Build, headScale: number) => neck + headHeight * crown * headScale;

/** How far the hips drop in the deepest crouch, as a share of their height. */
export const CROUCH_DEPTH = 0.6;
/** Everything above the hips. Legs stay on the floor, so each style folds them itself. */
export const bodyTransform = ({ hip }: Physique, pose: Pose): Transform => {
  const wide = 1 / Math.sqrt(1 + pose.stretch);
  return compose(translate(pose.x, pose.y, pose.z), rotateY(pose.yaw), rotateZ(pose.roll), rotateX(pose.lean), scale(pose.size * wide, pose.size * (1 + pose.stretch), pose.size * wide), translate(0, -hip * CROUCH_DEPTH * pose.crouch, 0));
};
/** From the chin upwards, in the head's own unscaled units. */
export const headTransform = (build: Build, pose: Pose): Transform =>
  compose(bodyTransform(build, pose), translate(0, build.neck, 0), rotateY(pose.headYaw), rotateX(pose.headPitch), rotateZ(pose.headRoll), scale(pose.headScale));
export const armTransform = (build: Build, pose: Pose, side: -1 | 1): Transform => {
  const { armJoint: [x, y], highestReach } = build;
  const [swing, lift] = side < 0 ? pose.leftArm : pose.rightArm;
  return compose(bodyTransform(build, pose), translate(side * x, y, 0), rotateZ(side * lift), rotateX(-Math.min(highestReach, swing)));
};
/** Where a hand is, in the scene. */
export const handAt = (build: Build, pose: Pose, side: -1 | 1): Vec3 => {
  const half = build.armLength / 2;
  return apply(compose(armTransform(build, pose, side), translate(0, -half, 0), rotateX(-pose.elbows[side < 0 ? 0 : 1])), [0, -half, 0]);
};
