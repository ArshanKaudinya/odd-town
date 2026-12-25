/** The joints that every body has, and how poses move them. */
import { Vector3 } from "three";
import { clamp, lerp, smooth, type Vec2 } from "../../render/src/geometry.ts";
import { CROUCH_DEPTH, type Pose } from "../../render/src/pose.ts";
import type { Look } from "../src/look.ts";
import { ANKLE, type Anatomy } from "./anatomy.ts";
import { type Joint, Puppet } from "./puppet.ts";
import type { Tie } from "./solids.ts";

type Pair<T> = readonly [left: T, right: T];
export const SIDES = [-1, 1] as const;
const both = <T>(make: (side: -1 | 1, i: 0 | 1) => T): Pair<T> => [make(-1, 0), make(1, 1)];

/** Somebody who is being dressed. */
export interface Wearer {
  readonly look: Look; readonly anatomy: Anatomy; readonly puppet: Puppet;
  /** Different for everybody, so that no two sway together. */ readonly seed: number;
  readonly hips: Joint; readonly chest: Joint; readonly head: Joint;
  readonly upperArms: Pair<Joint>; readonly forearms: Pair<Joint>; readonly palms: Pair<Joint>;
  readonly thighs: Pair<Joint>; readonly shins: Pair<Joint>; readonly feet: Pair<Joint>;
  /** For cloth around the torso, for cloth that hangs from it over the legs, and for sleeves and trouser legs. */
  readonly onTorso: Tie; readonly overLegs: Tie; readonly onArm: Pair<Tie>; readonly onLeg: Pair<Tie>;
}

const seedOf = (id: string) => [...id].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) % 997, 7) / 100;
const between = (first: number, second: number, k: number): ReturnType<Tie> => (k <= 0 ? [[first, 1]] : k >= 1 ? [[second, 1]] : [[first, 1 - k], [second, k]]);

const HAND = 0.075;
const SIDEWAYS = 1.45;
/** An arm: how far it swings forward and spreads sideways, and how far its elbow folds. */
interface Bend { readonly swing: number; readonly spread: number; readonly elbow: number }
/** The furthest from `clear` towards `wished` that is still clear. */
const nearest = (clear: Bend, wished: Bend, isInside: (bend: Bend) => boolean): Bend => {
  const between = (k: number): Bend => ({ swing: lerp(clear.swing, wished.swing, k), spread: lerp(clear.spread, wished.spread, k), elbow: lerp(clear.elbow, wished.elbow, k) });
  let [good, bad] = [0, 1];
  for (let i = 0; i < 7; i++) { const k = (good + bad) / 2; if (isInside(between(k))) bad = k; else good = k; }
  return between(good);
};
/** Heads are large and arms are short: an elbow opens, then the arm spreads, and then it sinks, until the hand rests on the head instead of inside it. */
const besideHead = ({ neck, skull: { centre, half, square }, shoulder: [shoulderX, shoulderY], upperArm, forearm }: Anatomy, side: -1 | 1, wished: Bend, { quaternion, scale: { x: grown } }: Joint): Bend => {
  const turnedBack = quaternion.clone().invert();
  const isInside = ({ swing, spread, elbow }: Bend) => [0.1, 0.5, 0.88].some((share) => {
    const [down, ahead] = [upperArm * Math.cos(swing) + forearm * share * Math.cos(swing + elbow), upperArm * Math.sin(swing) + forearm * share * Math.sin(swing + elbow)];
    const there = new Vector3(side * (shoulderX + Math.sin(spread) * down), shoulderY - Math.cos(spread) * down - neck, ahead).applyQuaternion(turnedBack);
    return there.toArray().reduce((sum, one, axis) => sum + Math.abs((one - centre[axis]! * grown) / (half[axis]! * grown + HAND)) ** square, 0) < 1;
  });
  if (!isInside(wished)) return wished;
  const straight = { ...wished, elbow: 0 };
  if (!isInside(straight)) return nearest(straight, wished, isInside);
  const wide = { ...straight, spread: wished.spread > SIDEWAYS ? SIDEWAYS : Math.min(SIDEWAYS, wished.spread + 0.9) };
  if (!isInside(wide)) return nearest(wide, straight, isInside);
  return nearest({ ...wide, swing: 0 }, wide, isInside);
};

export const bodyFor = (look: Look, anatomy: Anatomy, isCloseUp: boolean): Wearer => {
  const { hip, neck, headSize, upperArm, forearm, shoulder: [shoulderX, shoulderY], stance, torso, alive } = anatomy;
  const puppet = new Puppet(isCloseUp);
  const hips = puppet.joint(puppet.body, [0, hip, 0]);
  /** A living thing is stiff: its body does not turn at the waist. */
  const chest = alive ? hips : puppet.joint(hips, [0, torso.at(0.3) - hip, 0]);
  const [, chestY] = puppet.restOf(chest);
  const head = puppet.joint(chest, [0, neck - chestY, 0]);
  const upperArms = both((side) => puppet.joint(chest, [side * shoulderX, shoulderY - chestY, 0]));
  const forearms = both((_, i) => puppet.joint(upperArms[i], [0, -upperArm, 0]));
  const palms = both((_, i) => puppet.joint(forearms[i], [0, -forearm, 0]));
  const thighs = both((side) => puppet.joint(hips, [side * stance, 0, 0]));
  const half = (hip - ANKLE) / 2;
  const shins = both((_, i) => puppet.joint(thighs[i], [0, -half, 0]));
  const feet = both((_, i) => puppet.joint(shins[i], [0, -half, 0]));
  /** Cloth over the legs goes along with a leg that comes through it, in front or behind. */
  const fronts = both((side) => puppet.joint(hips, [side * stance, 0, 0]));
  const backs = both((side) => puppet.joint(hips, [side * stance, 0, 0]));
  head.scale.setScalar(headSize);

  const number = (joint: Joint) => puppet.numberOf(joint);
  const [hipsNumber, chestNumber, front, back] = [number(hips), number(chest), fronts.map(number), backs.map(number)];
  const [upper, fore, thigh, shin] = [upperArms, forearms, thighs, shins].map((pair) => pair.map(number)) as [number[], number[], number[], number[]];
  const onTorso: Tie = (_x, y) => between(hipsNumber, chestNumber, smooth((torso.shareOf(y) - 0.1) / 0.45));
  const overLegs: Tie = (x, y, z) => {
    const down = smooth((hip + 0.05 - y) / 0.2);
    if (down <= 0) return onTorso(x, y, z);
    const [right, forward] = [smooth(x / 0.3 + 0.5), smooth(z / 0.24 + 0.5)];
    const [near, far, share] = z > 0 ? [front, back, forward] : [back, front, 1 - forward];
    return [[hipsNumber, 1 - down], [near[0]!, down * share * (1 - right)], [near[1]!, down * share * right], [far[x < 0 ? 0 : 1]!, down * (1 - share)]];
  };
  const onArm = both((_, i): Tie => (_x, y) => between(upper[i]!, fore[i]!, smooth((shoulderY - upperArm + 0.07 - y) / 0.14)));
  const onLeg = both((_, i): Tie => (_x, y) => between(thigh[i]!, shin[i]!, smooth((ANKLE + half + 0.09 - y) / 0.18)));

  /** Arms hang beside whatever somebody wears and however round they are. */
  let hanging: number | undefined;
  const hangs = () => (hanging ??= alive ? 0 : clamp(Math.max(...[0.06, 0.3, 0.5].map((share) => { const y = torso.at(share); return Math.atan2(torso.halfWidth(y) + 0.045 - shoulderX, shoulderY - y); })), 0, 1.1));

  const leg = 2 * half;
  puppet.moves(({ seated, pose: { crouch, legs, leftArm, rightArm, elbows, headPitch, headYaw, headRoll, headScale } }) => {
    /** Knees fold as far as the hips come down, so that feet stay where they are. */
    const folded = Math.acos(clamp((leg - hip * CROUCH_DEPTH * crouch) / leg, 0.05, 1));
    const reaches = thighs.map((joint, i) => {
      const swing = legs[i as 0 | 1];
      const lifted = Math.max(0, -swing) * 1.15 + (swing > 1 ? 0.12 : 0);
      const knee = folded * 2 + lifted;
      joint.rotation.x = -swing - folded;
      shins[i]!.rotation.x = knee;
      feet[i]!.rotation.x = -folded + clamp(swing * 0.35, -0.25, 0.2) + Math.max(0, -swing) * 0.25;
      fronts[i]!.rotation.x = -Math.max(0, swing * (swing > 1 ? 0.92 : 1) + folded * 0.8);
      fronts[i]!.position.y = -0.1 * smooth((swing - 0.5) / 0.9);
      backs[i]!.rotation.x = Math.max(0, -swing) * 0.95 + folded * 0.2 + seated * 1.3;
      return half * (Math.cos(swing + folded) + Math.cos(swing + folded - knee));
    });
    const standing = 1 - smooth((Math.max(...legs.map(Math.abs)) - 0.95) / 0.3);
    hips.position.y = lerp(hip, Math.max(...reaches) + ANKLE, standing);
    const twist = clamp((legs[0] - legs[1]) * 0.1, -0.12, 0.12) * standing;
    if (chest !== hips) { hips.rotation.y = -twist * 0.6; chest.rotation.y = twist * 1.6; }
    head.rotation.set(headPitch, headYaw - (chest === hips ? 0 : twist), headRoll, "YXZ");
    head.scale.setScalar(headScale * headSize);
    [leftArm, rightArm].forEach(([swing, lift]: Vec2, i) => {
      const away = Math.max(lift, lift + hangs() * (1 - clamp(lift / 1.1)) * (1 - clamp(Math.abs(swing) / 1.6)) - 0.06);
      const forward = Math.min(lift > 1 ? 2.1 : 2.7, swing);
      const wished = { swing: forward, spread: away, elbow: elbows[i]! };
      const { swing: raised, spread, elbow } = alive ? wished : besideHead(anatomy, SIDES[i]!, wished, head);
      upperArms[i]!.rotation.set(-raised, 0, SIDES[i]! * spread, "ZXY");
      forearms[i]!.rotation.x = -elbow;
    });
  });
  return { look, anatomy, puppet, seed: seedOf(look.id), hips, chest, head, upperArms, forearms, palms, thighs, shins, feet, onTorso, overLegs, onArm, onLeg };
};
/** Stands the whole body somewhere. */
export const place = ({ root, body }: Puppet, { x, y, z, yaw, lean, roll, size, stretch }: Pose) => {
  const wide = 1 / Math.sqrt(1 + stretch);
  root.position.set(x, y, z);
  root.rotation.set(0, yaw, 0);
  root.scale.setScalar(size);
  body.rotation.set(lean, 0, roll, "YZX");
  body.scale.set(wide, 1 + stretch, wide);
};
