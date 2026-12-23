/** Puts hands where the story needs them: how far a body must bend and step, and how its arm folds. */
import { applyInverse, clamp, length, lerp, sub, type Vec2, type Vec3 } from "./geometry.ts";
import { bodyTransform, type Build, type Pose } from "./pose.ts";

export type Side = -1 | 1;
/** How far a body may be turned before its face is lost to the viewer. */
const FURTHEST_TURN = 1.05;
const DEEPEST_LEAN = 0.85;
/** Arms look better with a little bend left in them. */
const COMFORTABLE = 0.88;

export const turnedTo = ({ x, z }: Pick<Pose, "x" | "z">, [tx, , tz]: Vec3) => clamp(Math.atan2(tx - x, tz - z), -FURTHEST_TURN, FURTHEST_TURN);
/** The hand nearest to a target. */
export const handFor = (pose: Pose, target: Vec3): Side => (Math.sin(Math.atan2(target[0] - pose.x, target[2] - pose.z) - pose.yaw) < 0 ? -1 : 1);

/** Turns, bends and steps until the target is within arm's length. `k` is how far along that movement is. */
export const approaching = (pose: Pose, { armJoint, armLength, hip }: Build, target: Vec3, furthestStep: number, k: number): Pose => {
  if (k <= 0) return pose;
  const arm = armLength * pose.size * COMFORTABLE;
  const [away, across] = [target[2] - pose.z, target[0] - pose.x];
  const distance = Math.hypot(away, across) || 1;
  const shoulderAt = (bend: number) => {
    const [folded, lean] = [hip * 0.6 * bend, DEEPEST_LEAN * bend];
    return { up: pose.y + pose.size * (armJoint[1] - folded) * Math.cos(lean), forward: pose.size * armJoint[1] * Math.sin(lean) };
  };
  let bend = 0;
  while (bend < 1 && shoulderAt(bend).up - target[1] > arm * 0.8) bend += 0.05;
  const { up, forward } = shoulderAt(bend);
  /** The shoulder is off to one side of whatever the body faces. */
  const aside = armJoint[0] * pose.size;
  const level = Math.sqrt(Math.max(0, arm ** 2 - (up - target[1]) ** 2 - aside ** 2));
  const step = clamp(distance - forward - level, 0, furthestStep);
  return {
    ...pose, yaw: lerp(pose.yaw, turnedTo(pose, target), k * 0.8), lean: lerp(pose.lean, DEEPEST_LEAN * bend, k), crouch: lerp(pose.crouch, bend, k),
    x: pose.x + (across / distance) * step * k, z: pose.z + (away / distance) * step * k,
  };
};

/** Folds one arm so that its hand is on the target, or as close as it gets. */
export const reaching = (pose: Pose, build: Build, side: Side, target: Vec3, k: number): Pose => {
  if (k <= 0) return pose;
  const [x, y] = build.armJoint;
  const from = sub(applyInverse(bodyTransform(build, pose), target), [side * x, y, 0]);
  const distance = clamp(length(from), build.armLength * 0.3, build.armLength * 0.995);
  const elbow = 2 * Math.acos(distance / build.armLength);
  const forward = Math.asin(clamp(from[2] / (length(from) || 1), -1, 1));
  const wanted: Vec2 = [forward - elbow / 2, side * Math.atan2(from[0], -from[1])];
  const index = side < 0 ? 0 : 1;
  const current = index ? pose.rightArm : pose.leftArm;
  const arm: Vec2 = [lerp(current[0], wanted[0], k), lerp(current[1], wanted[1], k)];
  const bent = lerp(pose.elbows[index], elbow, k);
  return { ...pose, ...(index ? { rightArm: arm } : { leftArm: arm }), elbows: index ? [pose.elbows[0], bent] : [bent, pose.elbows[1]] };
};
