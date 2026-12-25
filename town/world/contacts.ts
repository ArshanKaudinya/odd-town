/** Where two people touch: hands are pulled to a face, a back or each other, whatever the sizes of the two. */
import { apply, applyInverse, clamp, compose, lerp, lerpVec, rotateX, rotateY, rotateZ, scale, translate, type Transform, type Vec3 } from "../../render/src/geometry.ts";
import type { Build, Pose } from "../../render/src/pose.ts";
import type { MoveName } from "../src/moves.ts";
import { FOREARM, UPPER_ARM } from "./anatomy.ts";
import { armTo } from "./grips.ts";
import { legsOf } from "./legs.ts";

export type Side = -1 | 1;
export interface Body { readonly build: Build; readonly pose: Pose }
/** "between" is halfway between the hands of the two. */
type Aim = "face" | "chin" | "chest" | "back" | "crown" | "ribs" | "between";
export interface Contact {
  readonly at: Aim; /** Shares of the movement. */ readonly from: number; readonly until: number;
  /** The one that acts, the one that acts and the other at the partner's back, both, or a foot. */ readonly with: "hand" | "dance" | "hands" | "foot";
  /** A blow stuns, a clap only sparks. */ readonly lands?: "blow" | "clap";
}
export const CONTACTS: Partial<Record<MoveName, Contact>> = {
  punch: { at: "face", from: 0.42, until: 0.54, with: "hand", lands: "blow" }, uppercut: { at: "chin", from: 0.45, until: 0.5, with: "hand", lands: "blow" }, kick: { at: "chest", from: 0.45, until: 0.55, with: "foot", lands: "blow" },
  hug: { at: "back", from: 0.24, until: 0.82, with: "hands" }, tickle: { at: "ribs", from: 0, until: 1, with: "hands" }, pat: { at: "crown", from: 0.32, until: 0.62, with: "hand" },
  "high-five": { at: "between", from: 0.42, until: 0.52, with: "hand", lands: "clap" }, handshake: { at: "between", from: 0, until: 1, with: "hand" }, "arm-wrestle": { at: "between", from: 0, until: 1, with: "hand" },
  waltz: { at: "between", from: 0, until: 1, with: "dance" }, offer: { at: "between", from: 0.4, until: 0.6, with: "hand" },
};

/** Everything above the hips. */
const chestOf = ({ build, pose }: Body): Transform => {
  const wide = 1 / Math.sqrt(1 + pose.stretch);
  return compose(translate(pose.x, pose.y, pose.z), rotateY(pose.yaw), rotateZ(pose.roll), rotateX(pose.lean), scale(pose.size * wide, pose.size * (1 + pose.stretch), pose.size * wide), translate(0, legsOf(build.hip, pose).hips - build.hip, 0));
};
export const handOf = (body: Body, side: Side): Vec3 => {
  const { build: { armJoint: [x, y], armLength }, pose } = body;
  const [[swing, lift], elbow] = side < 0 ? [pose.leftArm, pose.elbows[0]] : [pose.rightArm, pose.elbows[1]];
  const [upper, fore] = [UPPER_ARM, FOREARM].map((part) => (armLength * part) / (UPPER_ARM + FOREARM)) as [number, number];
  return apply(compose(chestOf(body), translate(side * x, y, 0), rotateZ(side * lift), rotateX(-swing), translate(0, -upper, 0), rotateX(-elbow)), [0, -fore, 0]);
};
/** Puts a hand to a point, as far as `weight` tells. */
const reachingFor = ({ build, pose }: Body, side: Side, point: Vec3, weight: number): Pose => {
  if (weight <= 0) return pose;
  const [x, y, z] = applyInverse(chestOf({ build, pose }), point);
  const { arm, elbow } = armTo(build, [x * side, y, z]);
  const [now, folded] = side < 0 ? [pose.leftArm, pose.elbows[0]] : [pose.rightArm, pose.elbows[1]];
  const [next, bent] = [[lerp(now[0], arm[0], weight), lerp(now[1], arm[1], weight)] as const, lerp(folded, elbow, weight)];
  return side < 0 ? { ...pose, leftArm: next, elbows: [bent, pose.elbows[1]] } : { ...pose, rightArm: next, elbows: [pose.elbows[0], bent] };
};
const HAND = 0.09;
/** A spot on somebody, as whoever stands before them reaches it. `side` is which of the two hands. */
export const spotOn = (aim: Exclude<Aim, "between">, whom: Body, by: Pose, side: Side = 1): Vec3 => {
  const { build: { neck, headWidth, headHeight, shoulder }, pose } = whom;
  const chest = chestOf(whom);
  const headAt = (share: number) => apply(chest, [0, neck + headHeight * share * pose.headScale, 0]);
  const away = Math.hypot(by.x - pose.x, by.z - pose.z) || 1;
  const [dx, dz] = [(by.x - pose.x) / away, (by.z - pose.z) / away];
  /** So far to whoever reaches, and so far to their side. */
  const off = ([x, y, z]: Vec3, near: number, across = 0): Vec3 => [x + (dx * near - dz * across) * pose.size, y, z + (dz * near + dx * across) * pose.size];
  switch (aim) {
    case "face": return off(headAt(0.4), headWidth / 2 + HAND * 0.6);
    case "chin": return off(headAt(0.04), headWidth / 2);
    case "chest": return off(apply(chest, [0, neck * 0.8, 0]), 0.24);
    case "crown": return off(headAt(1), 0.05);
    case "back": return off(apply(chest, [0, neck - 0.28 - side * 0.05, 0]), -0.2, side * 0.12);
    case "ribs": return off(apply(chest, [0, neck * 0.74, 0]), 0.08, side * (shoulder * 0.55));
  }
};
const between = (a: Vec3, b: Vec3) => lerpVec(a, b, 0.5);

const TAKES_HOLD = 0.09;
/** How much of a contact there is at a share of a movement that takes so many seconds. */
export const weightAt = ({ from, until }: Contact, share: number, seconds: number) => clamp(Math.min(from <= 0 ? 1 : 1 + ((share - from) * seconds) / TAKES_HOLD, until >= 1 ? 1 : 1 - ((share - until) * seconds) / TAKES_HOLD));
/** The two as they are once they touch. */
export const touching = (one: Body, other: Body, { at, with: by }: Contact, [side, otherSide]: readonly [Side, Side], weight: number): readonly [Pose, Pose] => {
  if (weight <= 0 || by === "foot") return [one.pose, other.pose];
  if (at === "between") {
    const point = between(handOf(one, side), handOf(other, otherSide));
    const [a, b] = [reachingFor(one, side, point, weight), reachingFor(other, otherSide, point, weight)];
    if (by !== "dance") return [a, b];
    const holds = (body: Body, pose: Pose, whom: Body, free: Side) => reachingFor({ ...body, pose }, free, spotOn("back", whom, body.pose, 1), weight);
    return [holds(one, a, other, -side as Side), holds(other, b, one, -otherSide as Side)];
  }
  if (by === "hand") return [reachingFor(one, side, spotOn(at, other, one.pose), weight), other.pose];
  const first = reachingFor(one, 1, spotOn(at, other, one.pose, 1), weight);
  return [reachingFor({ ...one, pose: first }, -1, spotOn(at, other, one.pose, -1), weight), other.pose];
};
