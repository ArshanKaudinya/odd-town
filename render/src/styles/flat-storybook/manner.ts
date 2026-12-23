/**
 * How a drawn body moves: it gathers itself, goes in an arc, runs on a little and settles, and nothing arrives at the same time.
 * Everything is worked out from where the director puts the body around this moment, so any frame can be drawn on its own.
 */
import type { Camera } from "../../camera.ts";
import { clamp, lerp, noise, smooth, type Vec2 } from "../../geometry.ts";
import type { Manner, Moment, Playing } from "../../manner.ts";
import type { Pose } from "../../pose.ts";
import type { Action, BodyPart, Mood } from "../../story-spec.ts";
import type { Grip } from "./body.ts";
import { TEMPERS, type Temper } from "./temper.ts";

/** What only this look draws. Passers-by do without. */
export interface StorybookPose extends Pose {
  /** Where loose hair and cloth have been left behind, in metres. */ readonly trailing?: Vec2;
  /** What empty hands do, left then right. */ readonly hands?: readonly [Grip, Grip];
}

const AHEAD = 0.13;
const BLUR = 0.03;
const RUN_ON = 0.11;
/** Actions that swing to and fro: gathering up for each swing would only blur them. */
const SWINGING: ReadonlySet<Action> = new Set(["walk", "run", "dance", "clap", "panic", "wave", "cheer", "jump", "shiver", "laugh", "work", "swim", "nod", "refuse", "eat", "cry", "walk-in"]);
/** How much of a mood's own stance shows through an action. Whatever is not listed leaves the body free. */
const SPOKEN_FOR: Partial<Record<Action, number>> = { "fall-over": 0, sleep: 0.1, swim: 0.1, sit: 0.5, run: 0.3, dance: 0.3, panic: 0.3, jump: 0.3, cheer: 0.4, clap: 0.4, laugh: 0.4, cry: 0.5, "walk-in": 0.6, walk: 0.6, shiver: 0.5, sulk: 0.5 };
const ARM_PARTS: ReadonlySet<BodyPart> = new Set(["near-arm-forward", "near-arm-out", "near-elbow", "far-arm-forward", "far-arm-out", "far-elbow"]);
const FREE_HANDED: ReadonlySet<Action> = new Set(["stand", "walk-in", "look-up", "look-down", "nod"]);
const OPEN_HANDED: ReadonlySet<Action> = new Set(["talk", "shrug", "present", "wave", "clap", "push", "refuse", "panic", "cheer", "laugh", "jump", "swim", "dance", "fall-over", "whisper"]);
const CLENCHED: ReadonlySet<Mood> = new Set(["angry", "scared"]);
const WIDE_OPEN: ReadonlySet<Mood> = new Set(["shocked", "delighted"]);
/** Arms far from the body are doing something, and are not given another resting place. */
const idleArm = ([swing, lift]: Vec2) => 1 - clamp((Math.abs(swing) + Math.max(0, lift - 0.15)) / 0.7);
const SEATED_LEGS = 1.1;
const MOST_TURNED = 0.45;

const gripFor = ({ member: { action }, mood }: Playing, arm: Vec2): Grip => {
  if (action === "point" && arm[0] > 0.6) return "point";
  if (OPEN_HANDED.has(action) || WIDE_OPEN.has(mood)) return "open";
  return CLENCHED.has(mood) || action === "run" || action === "work" ? "fist" : "relaxed";
};

/** The mood's stance takes over in an arc: a little past itself, then back. */
const settling = (sinceHit: number) => smooth(sinceHit / 0.28) + 0.35 * Math.sin(Math.PI * clamp((sinceHit - 0.12) / 0.5)) * (1 - clamp((sinceHit - 0.12) / 0.5));
const between = (from: Temper, to: Temper, k: number) => {
  const at = (part: "lean" | "crouch" | "stretch" | "headNod" | "headTip" | "elbows" | "glance" | "tremble") => lerp(from[part], to[part], k);
  return { lean: at("lean"), crouch: at("crouch"), stretch: at("stretch"), headNod: at("headNod"), headTip: at("headTip"), elbows: at("elbows"), glance: at("glance"), tremble: at("tremble"), arms: [lerp(from.arms[0], to.arms[0], k), lerp(from.arms[1], to.arms[1], k)] as const };
};

const acted = (planned: Pose, playing: Playing): StorybookPose => {
  const { t, sinceHit, role: { seed, alive }, mood, member, poseIn } = playing;
  const known = new Map<number, Pose>([[0, planned]]);
  const at = (seconds: number) => { const key = Math.round(seconds * 1000); let pose = known.get(key); if (!pose) known.set(key, (pose = poseIn(seconds))); return pose; };
  const temper = TEMPERS[mood];
  const changes = member.moodAfter !== undefined && member.moodAfter !== member.mood;
  const stance = changes ? between(TEMPERS[member.mood], TEMPERS[member.moodAfter!], settling(sinceHit)) : between(temper, temper, 0);
  const windUp = SWINGING.has(member.action) ? 0 : temper.windUp;

  const blurred = (part: (pose: Pose) => number, late: number) => (part(at(BLUR - late)) + 2 * part(at(-late)) + part(at(-late - BLUR))) / 4;
  /** Late by as much as it weighs, past its goal by as much as it was thrown, and first of all the other way. */
  const drawnOut = (part: (pose: Pose) => number, late: number, limit: number) => {
    const now = blurred(part, late);
    const thrown = now - blurred(part, late + RUN_ON);
    return now + clamp(thrown * temper.carry * 0.55, -limit, limit) - clamp((part(at(AHEAD)) - part(planned)) * windUp, -limit, limit);
  };

  const free = SPOKEN_FOR[member.action] ?? 1;
  const seated = Math.min(...planned.legs) > SEATED_LEGS;
  const [breaths, depth] = temper.breath;
  const breath = Math.sin((t * breaths + noise(seed)) * Math.PI * 2) * depth;
  const [every, tip] = temper.sway;
  const sway = Math.sin((t / every + noise(seed + 3)) * Math.PI) * tip * free * (seated ? 0.4 : 1);
  const wander = Math.sin((t * 1.9) / every + seed * 2.3) * stance.glance * free;
  const shake = stance.tremble * Math.sin(t * 52 + seed) * 0.012;
  /** A new mood is a jolt: down into it, then up out of it. */
  const jolt = changes ? Math.sin(Math.PI * clamp((sinceHit + 0.12) / 0.16)) * -0.09 + Math.sin(Math.PI * clamp((sinceHit - 0.02) / 0.3)) * 0.07 : 0;
  const [rising, falling] = [clamp((at(0.04).y - at(-0.04).y) * 0.9, -0.13, 0.13), clamp((at(-0.09).y - planned.y) * 1.3, 0, 0.17) * (planned.y - at(0.08).y < 0.02 ? 1 : 0)];

  const resting = FREE_HANDED.has(member.action) && !member.beats?.some(({ part }) => ARM_PARTS.has(part));
  const arm = (key: "leftArm" | "rightArm", side: -1 | 1): Vec2 => {
    const idle = idleArm(planned[key]) * (resting ? 1 : 0.35);
    const uneven = 1 + 0.14 * side * (noise(seed + 7) > 0.5 ? 1 : -1);
    return [
      drawnOut((pose) => pose[key][0], temper.drag * 0.5, 0.5) + stance.arms[0] * idle * uneven - sway * side * 0.8,
      drawnOut((pose) => pose[key][1], temper.drag * 0.5, 0.4) + stance.arms[1] * idle * uneven + breath * 1.4 + Math.abs(jolt) * 1.2,
    ];
  };
  const [leftArm, rightArm] = [arm("leftArm", -1), arm("rightArm", 1)];
  const elbow = (i: 0 | 1, key: "leftArm" | "rightArm") => {
    const idle = idleArm(planned[key]) * (resting ? 1 : 0.35);
    /** A forearm is dragged along by the arm above it. */
    const dragged = clamp((blurred((pose) => pose[key][0], temper.drag) - blurred((pose) => pose[key][0], temper.drag + 0.08)) * -0.8, -0.35, 0.6);
    return clamp(drawnOut((pose) => pose.elbows[i], temper.drag, 0.3) + stance.elbows * idle + 0.12 * (1 - idle) + dragged + shake * 2, 0, 2.5);
  };

  const lean = drawnOut((pose) => pose.lean, 0.02, 0.2) + stance.lean * free * (seated ? 0.4 : 1);
  const roll = drawnOut((pose) => pose.roll, 0.02, 0.15) + sway;
  const towards = noise(seed + 9) > 0.5 ? 1 : -1;
  const speed = (part: (pose: Pose) => number) => part(at(-0.02)) - part(at(-0.12));
  const [across, up, turned] = [speed((pose) => pose.x) / planned.size, speed((pose) => pose.y) / planned.size, speed((pose) => pose.yaw + pose.headYaw) - speed((pose) => pose.roll + pose.headRoll)];

  const headYaw = drawnOut((pose) => pose.headYaw, 0.05, 0.3) + wander;
  /** A living thing has its face on its front, so it never turns that away. */
  const [bodyTurn, headTurn] = alive ? [clamp(planned.yaw, -MOST_TURNED, MOST_TURNED), clamp(planned.yaw + headYaw, -MOST_TURNED, MOST_TURNED) - clamp(planned.yaw, -MOST_TURNED, MOST_TURNED)] : [planned.yaw, headYaw];

  return {
    ...planned,
    x: blurred((pose) => pose.x, 0.02) + shake, lean, roll, yaw: bodyTurn, headYaw: headTurn,
    headRoll: drawnOut((pose) => pose.headRoll, 0.06, 0.2) + stance.headTip * towards * free - sway * 0.7 + shake,
    headPitch: drawnOut((pose) => pose.headPitch, 0.05, 0.2) + stance.headNod * free - breath * 1.6 - jolt * 0.9 - (lean > 0.3 ? (lean - 0.3) * 0.6 : 0),
    leftArm, rightArm, elbows: [elbow(0, "leftArm"), elbow(1, "rightArm")],
    crouch: seated ? 0 : clamp(planned.crouch + stance.crouch * free + clamp((at(AHEAD).y - planned.y) * 1.4 * windUp, 0, 0.35)),
    stretch: clamp(planned.stretch + stance.stretch * free + breath + jolt + Math.max(0, rising) - falling, -0.35, 0.4),
    trailing: [clamp(-across * 1.5 - turned * 0.35 + Math.sin(t * 1.7 + seed) * 0.012, -0.3, 0.3), clamp(-up * 1.1, -0.12, 0.3)],
    hands: [gripFor(playing, planned.leftArm), gripFor(playing, planned.rightArm)],
  };
};

/** Lids close for a moment while a feeling changes, so that the new face opens its eyes on the word. Shock never blinks. */
const CHANGING = 0.09;
const STARING = 0.45;
const SHUT = 0.1;
const reopened = (pose: StorybookPose, { sinceHit, mood, member, poseIn }: Playing): StorybookPose => {
  const changes = member.moodAfter !== undefined && member.moodAfter !== member.mood;
  const { expression } = pose;
  if (changes && sinceHit < 0 && sinceHit > -CHANGING) return { ...pose, expression: { ...expression, eyeOpen: 0.05 } };
  const staring = member.action !== "sleep" && member.action !== "cry" && (mood === "shocked" || (changes && sinceHit >= 0 && sinceHit < STARING));
  return staring && expression.eyeOpen < SHUT ? { ...pose, expression: { ...expression, eyeOpen: poseIn(0.15).expression.eyeOpen } } : pose;
};

/** Where each mood puts the camera: tipped a little, and higher or lower, as a share of its distance. */
const VIEWS: Partial<Record<Mood, Vec2>> = { proud: [0, -0.06], angry: [0.025, -0.05], sly: [-0.03, -0.02], scared: [0.045, 0.07], sad: [0, 0.08], shocked: [-0.02, 0], tired: [0.02, 0.03], delighted: [0.012, -0.02] };
const LEVEL: Vec2 = [0, 0];
/** Slides sideways through every shot, because near things passing far ones is what gives a flat page its depth. */
const SLIDE = 0.05;
const travelling = (camera: Camera, { shot: { cast: [lead], camera: beats, framing }, shotIndex, sinceHit, progress }: Moment): Camera => {
  if (beats?.length || framing === "giant") return camera;
  const side = shotIndex % 2 ? -1 : 1;
  const [before, after] = lead ? [VIEWS[lead.mood] ?? LEVEL, VIEWS[lead.moodAfter ?? lead.mood] ?? LEVEL] : [LEVEL, LEVEL];
  const k = smooth(sinceHit / 0.35);
  const { eye, target } = camera;
  const distance = Math.hypot(eye[0] - target[0], eye[1] - target[1], eye[2] - target[2]);
  return { ...camera, eye: [eye[0] + side * SLIDE * distance * (progress * 2 - 1), Math.max(0.4, eye[1] + lerp(before[1], after[1], k) * distance), eye[2]], roll: camera.roll + lerp(before[0], after[0], k) * side };
};

export const STORYBOOK_MANNER: Manner = { pose: (pose, playing) => reopened(acted(pose, playing), playing), camera: travelling };
