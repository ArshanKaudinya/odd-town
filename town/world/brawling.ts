/** Two people in one cloud of dust. */
import { clamp, compose, noise, rotateX, rotateZ, scale, smooth, translate, type Transform } from "../../render/src/geometry.ts";
import type { Pose } from "../../render/src/pose.ts";
import type { Piece, Thing } from "../../render/src/story-spec.ts";
import type { Move } from "../src/moves.ts";
import type { Place } from "./blocking.ts";

/** How they stand there afterwards. */
export const DAZED: Move = { id: "dazed", seconds: 1.8, frames: [
  { at: 0, roll: 0.3, crouch: 0.25, stretch: -0.1, legs: [0.3, -0.3], leftArm: [0.2, 1], rightArm: [0.5, 0.7], elbows: [0.6, 0.2], head: [0.3, 0.1, 0.4], eyes: 0.35, brows: 0.6, mouth: "round" },
  { at: 0.2, roll: -0.2, turn: 0.2, crouch: 0.08, legs: [-0.2, 0.25], leftArm: [0.4, 0.5], rightArm: [0, 0.9], elbows: [0.2, 0.7], head: [-0.2, 0.15, -0.4], eyes: 0.35, brows: 0.6, mouth: "frown" },
  { at: 0.42, roll: 0.16, turn: -0.1, crouch: 0.05, legs: [0.25, -0.15], leftArm: [0.1, 0.6], rightArm: [0.3, 0.4], elbows: [0.4, 0.3], head: [0.2, 0.15, 0.35], eyes: 0.4, brows: 0.6, mouth: "frown" },
  { at: 0.64, roll: -0.1, legs: [-0.1, 0.15], leftArm: [0.1, 0.35], rightArm: [0.1, 0.45], elbows: [0.3, 0.3], head: [-0.1, 0.12, -0.3], eyes: 0.5, brows: 0.5, mouth: "flat" },
  { at: 0.82, roll: 0.05, leftArm: [0, 0.2], rightArm: [0, 0.2], elbows: [0.2, 0.2], head: [0.4, 0, 0.15], eyes: 0.15, brows: 0.4, mouth: "flat" },
  { at: 1 },
] };

const TURNS = 7.4;
/** `nth` tells the two apart. They go round each other and stick out of the cloud wherever they please. */
export const brawlingPose = (pose: Pose, middle: Place, since: number, lasts: number, nth: 0 | 1): Pose => {
  const within = smooth(since / 0.18) * (1 - smooth((since - lasts + 0.2) / 0.2));
  const angle = since * TURNS + nth * Math.PI;
  const kicks = (salt: number) => Math.sin(since * (17 + salt * 3.1) + salt * 2 + nth * 1.7);
  const wild: Pose = {
    ...pose, x: middle.x + Math.cos(angle) * 0.34, z: middle.z + Math.sin(angle) * 0.22, y: pose.y + (0.34 + 0.3 * Math.sin(since * 9 + nth * 2.4)) * pose.size, yaw: pose.yaw + Math.sin(since * 5 + nth) * 1.2, roll: Math.sin(since * 6.1 + nth * Math.PI) * 1.15, lean: 0.35 + kicks(4) * 0.35,
    leftArm: [1.4 + kicks(0) * 1.1, 0.9 + kicks(1) * 0.7], rightArm: [1.4 + kicks(2) * 1.1, 0.9 + kicks(3) * 0.7], elbows: [0.5 + kicks(5) * 0.5, 0.5 + kicks(6) * 0.5], legs: [kicks(1) * 1.1, kicks(4) * 1.1], headRoll: kicks(2) * 0.4,
    expression: { ...pose.expression, mouth: "round", mouthOpen: 0.7, eyeOpen: kicks(0) > 0 ? 0.05 : 1.2, browTilt: -0.9 },
  };
  const at = (a: number, b: number) => a + (b - a) * within;
  const pair = (a: readonly [number, number], b: readonly [number, number]) => [at(a[0], b[0]), at(a[1], b[1])] as const;
  return { ...wild, x: at(pose.x, wild.x), y: at(pose.y, wild.y), z: at(pose.z, wild.z), yaw: at(pose.yaw, wild.yaw), roll: at(pose.roll, wild.roll), lean: at(pose.lean, wild.lean), headRoll: at(pose.headRoll, wild.headRoll), leftArm: pair(pose.leftArm, wild.leftArm), rightArm: pair(pose.rightArm, wild.rightArm), elbows: pair(pose.elbows, wild.elbows), legs: pair(pose.legs, wild.legs) };
};

const piece = (shape: Piece["shape"], color: Piece["color"], [width, height, depth]: readonly [number, number, number], [x, y, z]: readonly [number, number, number]): Piece => ({ shape, color, width, height, depth, x, y, z, facing: "up", tilt: 0, text: "" });
const made = (id: string, pieces: readonly Piece[]): Thing => ({ id, base: "custom", color: "natural", text: "", pieces: [...pieces] });
/** What comes flying out. Nobody knows whose it was. */
const LOST = [
  made("lost-hat", [piece("cylinder", "dark-brown", [0.62, 0.05, 0.62], [0, 0, 0]), piece("cylinder", "dark-brown", [0.38, 0.28, 0.38], [0, 0.04, 0]), piece("cylinder", "red", [0.4, 0.07, 0.4], [0, 0.05, 0])]),
  made("lost-boot", [piece("cylinder", "brown", [0.17, 0.3, 0.17], [0, 0, -0.06]), piece("box", "brown", [0.17, 0.13, 0.34], [0, 0, 0.03]), piece("box", "black", [0.18, 0.04, 0.36], [0, 0, 0.03])]),
  made("lost-umbrella", [piece("cylinder", "brown", [0.05, 0.7, 0.05], [0, 0, 0]), piece("cone", "navy", [0.2, 0.55, 0.2], [0, 0.16, 0])]),
];
const LEAPS = 0.85;
/** Things that hop out of the cloud and fall back into it, one after the other. */
export const lostIn = (middle: Place, since: number, lasts: number, seed: number): readonly { readonly thing: Thing; readonly at: Transform }[] => LOST.flatMap((thing, i) => {
  const now = since - 0.35 - i * 0.55;
  if (now <= 0 || now >= LEAPS || since > lasts) return [];
  const k = now / LEAPS;
  const side = noise(seed + i * 5.3) * 2 - 1;
  return [{ thing, at: compose(translate(middle.x + side * 1.1 * Math.sin(k * Math.PI), 0.9 + 1.75 * 4 * k * (1 - k) * 0.95, middle.z + 0.3), rotateZ(now * 7 * (side < 0 ? 1 : -1)), rotateX(now * 3), scale(clamp(Math.min(k, 1 - k) * 9))) }];
});
