/**
 * How a body moves: it gathers itself, goes in an arc, runs on a little and settles, and nothing arrives at the same time.
 * Everything is worked out from where the body is planned to be around this moment, so any moment can be drawn on its own.
 */
import { clamp, noise, type Vec2 } from "./geometry.ts";
import type { Pose, Role } from "./pose.ts";
import type { Action, Mood } from "./vocabulary.ts";
import { TEMPERS } from "./temper.ts";

interface Playing {
  readonly t: number; readonly role: Role; readonly action: Action; readonly mood: Mood;
  /** The pose that is planned `seconds` from now, before any manner. */
  readonly poseIn: (seconds: number) => Pose;
}

const AHEAD = 0.13;
const BLUR = 0.03;
const RUN_ON = 0.11;
/** Actions that swing to and fro: gathering up for each swing would only blur them. */
const SWINGING: ReadonlySet<Action> = new Set(["walk", "run", "dance", "clap", "panic", "wave", "cheer", "jump", "shiver", "laugh", "work", "swim", "nod", "refuse", "eat", "cry", "walk-in"]);
/** How much of a mood's own stance shows through an action. Whatever is not listed leaves the body free. */
const SPOKEN_FOR: Partial<Record<Action, number>> = { "fall-over": 0, sleep: 0.1, swim: 0.1, sit: 0.5, run: 0.3, dance: 0.3, panic: 0.3, jump: 0.3, cheer: 0.4, clap: 0.4, laugh: 0.4, cry: 0.5, "walk-in": 0.6, walk: 0.6, shiver: 0.5, sulk: 0.5 };
const FREE_HANDED: ReadonlySet<Action> = new Set(["stand", "walk-in", "look-up", "look-down", "nod"]);
/** Arms far from the body are doing something, and are not given another resting place. */
const idleArm = ([swing, lift]: Vec2) => 1 - clamp((Math.abs(swing) + Math.max(0, lift - 0.15)) / 0.7);
const SEATED_LEGS = 1.1;
const MOST_TURNED = 0.45;
const SHUT = 0.1;

export const withManner = ({ t, role: { seed, alive }, action, mood, poseIn }: Playing): Pose => {
  const known = new Map<number, Pose>();
  const at = (seconds: number) => { const key = Math.round(seconds * 1000); let pose = known.get(key); if (!pose) known.set(key, (pose = poseIn(seconds))); return pose; };
  const planned = at(0);
  const temper = TEMPERS[mood];
  const windUp = SWINGING.has(action) ? 0 : temper.windUp;

  const blurred = (part: (pose: Pose) => number, late: number) => (part(at(BLUR - late)) + 2 * part(at(-late)) + part(at(-late - BLUR))) / 4;
  /** Late by as much as it weighs, past its goal by as much as it was thrown, and first of all the other way. */
  const drawnOut = (part: (pose: Pose) => number, late: number, limit: number) => {
    const now = blurred(part, late);
    const thrown = now - blurred(part, late + RUN_ON);
    return now + clamp(thrown * temper.carry * 0.55, -limit, limit) - clamp((part(at(AHEAD)) - part(planned)) * windUp, -limit, limit);
  };

  const free = SPOKEN_FOR[action] ?? 1;
  const seated = Math.min(...planned.legs) > SEATED_LEGS;
  const [breaths, depth] = temper.breath;
  const breath = Math.sin((t * breaths + noise(seed)) * Math.PI * 2) * depth;
  const [every, tip] = temper.sway;
  const sway = Math.sin((t / every + noise(seed + 3)) * Math.PI) * tip * free * (seated ? 0.4 : 1);
  const wander = Math.sin((t * 1.9) / every + seed * 2.3) * temper.glance * free;
  const shake = temper.tremble * Math.sin(t * 52 + seed) * 0.012;
  const [rising, falling] = [clamp((at(0.04).y - at(-0.04).y) * 0.9, -0.13, 0.13), clamp((at(-0.09).y - planned.y) * 1.3, 0, 0.17) * (planned.y - at(0.08).y < 0.02 ? 1 : 0)];

  const resting = FREE_HANDED.has(action);
  const arm = (key: "leftArm" | "rightArm", side: -1 | 1): Vec2 => {
    const idle = idleArm(planned[key]) * (resting ? 1 : 0.35);
    const uneven = 1 + 0.14 * side * (noise(seed + 7) > 0.5 ? 1 : -1);
    return [
      drawnOut((pose) => pose[key][0], temper.drag * 0.5, 0.5) + temper.arms[0] * idle * uneven - sway * side * 0.8,
      drawnOut((pose) => pose[key][1], temper.drag * 0.5, 0.4) + temper.arms[1] * idle * uneven + breath * 1.4,
    ];
  };
  const [leftArm, rightArm] = [arm("leftArm", -1), arm("rightArm", 1)];
  const elbow = (i: 0 | 1, key: "leftArm" | "rightArm") => {
    const idle = idleArm(planned[key]) * (resting ? 1 : 0.35);
    /** A forearm is dragged along by the arm above it. */
    const dragged = clamp((blurred((pose) => pose[key][0], temper.drag) - blurred((pose) => pose[key][0], temper.drag + 0.08)) * -0.8, -0.35, 0.6);
    return clamp(drawnOut((pose) => pose.elbows[i], temper.drag, 0.3) + temper.elbows * idle + 0.12 * (1 - idle) + dragged + shake * 2, 0, 2.5);
  };

  const lean = drawnOut((pose) => pose.lean, 0.02, 0.2) + temper.lean * free * (seated ? 0.4 : 1);
  const roll = drawnOut((pose) => pose.roll, 0.02, 0.15) + sway;
  const towards = noise(seed + 9) > 0.5 ? 1 : -1;
  const headYaw = drawnOut((pose) => pose.headYaw, 0.05, 0.3) + wander;
  /** A living thing has its face on its front, so it never turns that away. */
  const [bodyTurn, headTurn] = alive ? [clamp(planned.yaw, -MOST_TURNED, MOST_TURNED), clamp(planned.yaw + headYaw, -MOST_TURNED, MOST_TURNED) - clamp(planned.yaw, -MOST_TURNED, MOST_TURNED)] : [planned.yaw, headYaw];

  /** Shock never blinks. */
  const staring = mood === "shocked" && action !== "sleep" && action !== "cry" && planned.expression.eyeOpen < SHUT;

  return {
    ...planned,
    x: blurred((pose) => pose.x, 0.02) + shake, lean, roll, yaw: bodyTurn, headYaw: headTurn,
    headRoll: drawnOut((pose) => pose.headRoll, 0.06, 0.2) + temper.headTip * towards * free - sway * 0.7 + shake,
    headPitch: drawnOut((pose) => pose.headPitch, 0.05, 0.2) + temper.headNod * free - breath * 1.6 - (lean > 0.3 ? (lean - 0.3) * 0.6 : 0),
    leftArm, rightArm, elbows: [elbow(0, "leftArm"), elbow(1, "rightArm")],
    crouch: seated ? 0 : clamp(planned.crouch + temper.crouch * free + clamp((at(AHEAD).y - planned.y) * 1.4 * windUp, 0, 0.35)),
    stretch: clamp(planned.stretch + temper.stretch * free + breath + Math.max(0, rising) - falling, -0.35, 0.4),
    expression: staring ? { ...planned.expression, eyeOpen: at(0.15).expression.eyeOpen } : planned.expression,
  };
};
