/** Keeps a rigid body believable: soles on the floor, hands off the face, arms out of the chest. */
import { clamp, lerp, smooth } from "../../geometry.ts";
import type { Pose } from "../../pose.ts";
import { LEG, UNITS } from "./proportions.ts";
import type { FullStance } from "./stance.ts";

const FURTHEST_ELBOW = 2.2;
/** Past this an arm would swing up in front of the face, so it goes up beside the head instead. */
const FACE_HIGH = 1.1;
const OVERHEAD = 2.7;
/** A hanging arm any closer than this would be inside the chest. One held out in front may cross it. */
const BESIDE_CHEST = 0.06;

const clearArm = (swing: number, lift: number): readonly [number, number] => {
  const raised = smooth((swing - FACE_HIGH) / (OVERHEAD - FACE_HIGH));
  const out = Math.max(lift, raised * OVERHEAD);
  return [lerp(Math.min(swing, FACE_HIGH), 0.2, raised), Math.max(out, BESIDE_CHEST - 0.46 * smooth((swing - 0.3) / 0.6))];
};
export const jointed = (stance: FullStance): FullStance => {
  const [leftSwing, leftLift] = clearArm(stance.leftSwing, stance.leftLift);
  const [rightSwing, rightLift] = clearArm(stance.rightSwing, stance.rightLift);
  return { ...stance, leftSwing, leftLift, rightSwing, rightLift, leftElbow: clamp(stance.leftElbow, 0, FURTHEST_ELBOW), rightElbow: clamp(stance.rightElbow, 0, FURTHEST_ELBOW), crouch: clamp(stance.crouch), stretch: clamp(stance.stretch, -0.45, 0.6) };
};

/** How far a leg of `length`, swung by `angle`, reaches below the hip: the lower edge of its sole. */
const reachBelow = (length: number, angle: number) => length * Math.cos(angle) + (LEG.depth / 2) * Math.abs(Math.sin(angle));
/**
 * Moves a body that would sink into the floor or hover over it. A tipping body turns on the edge of its feet,
 * and swung legs bring the hips down until the lower sole touches.
 */
export const grounded = (pose: Pose, legLength: number): Pose => {
  const hips = Math.max(...pose.legs.map((angle) => reachBelow(legLength, angle)));
  const tilt = (LEG.depth / 2) * Math.abs(Math.sin(pose.lean)) + LEG.spread * Math.abs(Math.sin(pose.roll));
  return { ...pose, y: pose.y + ((tilt - (legLength - hips) * (1 + pose.stretch)) * pose.size) / UNITS };
};
