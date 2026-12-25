/** Small movements that are laid over whatever somebody is doing: habits while nothing happens, starts at a bang, and turning towards whatever is worth looking at. */
import { clamp, lerp, noise, smooth, type Vec2 } from "../../render/src/geometry.ts";
import type { Expression, Pose } from "../../render/src/pose.ts";

const NUMBERS = ["x", "y", "z", "yaw", "lean", "roll", "size", "headScale", "headYaw", "headRoll", "headPitch", "crouch", "stretch"] as const;
const PAIRS = ["leftArm", "rightArm", "elbows", "legs"] as const;
type Movable = Partial<Omit<Pose, "expression" | "size" | "headScale">>;
/** What is added to a pose. The face is replaced. */
export interface Layer extends Movable { readonly face?: Partial<Expression> }

const mixedPair = (a: Vec2, b: Vec2, k: number): Vec2 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
/** From one pose to another. The face changes at once. */
export const flowing = (a: Pose, b: Pose, k: number): Pose => {
  if (k >= 1) return b;
  if (k <= 0) return { ...a, expression: b.expression };
  const now: { -readonly [Part in keyof Pose]: Pose[Part] } = { ...b };
  for (const part of NUMBERS) now[part] = lerp(a[part], b[part], k);
  for (const part of PAIRS) now[part] = mixedPair(a[part], b[part], k);
  return now;
};
export const laidOver = (pose: Pose, { face, ...moves }: Layer, share = 1): Pose => {
  if (share <= 0) return pose;
  const next: Record<string, unknown> = { ...pose };
  for (const part of NUMBERS) if (part in moves) next[part] = pose[part] + (moves[part as keyof typeof moves] as number) * share;
  for (const part of PAIRS) { const by = moves[part]; if (by) next[part] = [pose[part][0] + by[0] * share, pose[part][1] + by[1] * share]; }
  if (face && share > 0.5) next.expression = { ...pose.expression, ...face };
  return next as unknown as Pose;
};

/** Up and down again within one, with soft ends. */
export const bump = (k: number) => (k <= 0 || k >= 1 ? 0 : Math.sin(Math.PI * k) ** 2);
/** In quickly, held, and out softly. */
const held = (k: number, comes = 0.18, goes = 0.25) => smooth(k / comes) * (1 - smooth((k - 1 + goes) / goes));
const wave = (t: number, every: number) => Math.sin((t / every) * Math.PI * 2);

type Habit = (k: number, t: number, side: -1 | 1) => Layer;
const HABITS: readonly Habit[] = [
  /** Looks about. */
  (k) => ({ headYaw: 0.62 * bump(k / 0.5) - 0.55 * bump((k - 0.42) / 0.55), face: { gaze: [k < 0.45 ? 0.9 : -0.9, 0.1] } }),
  /** Shifts from one leg to the other. */
  (k, _, side) => { const by = held(k); return { roll: side * 0.075 * by, x: side * 0.05 * by, headRoll: -side * 0.09 * by, legs: side > 0 ? [0.22 * by, -0.05 * by] : [-0.05 * by, 0.22 * by] }; },
  /** Taps a foot. */
  (k, t, side) => { const by = held(k); const tap = Math.max(0, wave(t, 0.36)) * 0.26 * by; return { legs: side > 0 ? [0, 0.12 * by + tap] : [0.12 * by + tap, 0], lean: -0.03 * by, elbows: [0.9 * by, 0.9 * by], leftArm: [0.35 * by, 0.25 * by], rightArm: [0.35 * by, 0.25 * by] }; },
  /** Scratches their head. */
  (k, t, side) => { const by = held(k); const scratch = wave(t, 0.21) * 0.14 * by; return { [side > 0 ? "rightArm" : "leftArm"]: [0.3 * by, 1.9 * by], elbows: side > 0 ? [0, 1.5 * by + scratch] : [1.5 * by + scratch, 0], headRoll: side * 0.14 * by, face: { gaze: [-side * 0.5, 0.8] } }; },
  /** Rises on their toes and comes down again. */
  (k) => ({ y: 0.05 * bump(k / 0.4) + 0.05 * bump((k - 0.4) / 0.4), stretch: 0.05 * bump(k / 0.4) + 0.05 * bump((k - 0.4) / 0.4), leftArm: [-0.45 * held(k), 0.05], rightArm: [-0.45 * held(k), 0.05], elbows: [0.5 * held(k), 0.5 * held(k)] }),
  /** Stretches with a yawn. */
  (k) => { const by = held(k, 0.35, 0.3); return { stretch: 0.09 * by, leftArm: [0.1 * by, 2.3 * by], rightArm: [0.1 * by, 2.1 * by], elbows: [0.7 * by, 0.9 * by], headPitch: -0.2 * by, face: by > 0.6 ? { mouth: "round", mouthOpen: 0.8, eyeOpen: 0.05 } : {} }; },
  /** Looks at their shoes. */
  (k, _, side) => { const by = held(k); return { headPitch: 0.3 * by, legs: side > 0 ? [0, 0.4 * by] : [0.4 * by, 0], lean: 0.06 * by, face: { gaze: [0, -1] } }; },
];
const HABIT_SECONDS = 3.4;
/** What somebody does while nothing happens, at their own pace and in their own order. */
export const habitAt = (t: number, seed: number): Layer => {
  const every = HABIT_SECONDS + noise(seed + 1) * 2.2;
  const at = t + noise(seed + 2) * every;
  const turn = Math.floor(at / every);
  const luck = noise(seed * 3.7 + turn * 1.31);
  return luck < 0.25 ? {} : HABITS[Math.floor(((luck - 0.25) / 0.75) * HABITS.length)]!((at / every - turn) * 1.15 - 0.08, t, noise(seed + turn) > 0.5 ? 1 : -1);
};

const STARTLED_FOR = 0.75;
/** Down, up off the ground, and back, with everything flung out. */
export const startled = (since: number, strength: number): Layer => {
  if (since <= 0 || since >= STARTLED_FOR) return {};
  const [duck, leap] = [bump(since / 0.16), bump((since - 0.1) / 0.36)];
  const flung = smooth(since / 0.12) * (1 - smooth((since - 0.32) / 0.43)) * strength;
  return {
    y: 0.24 * leap * strength, crouch: 0.22 * duck * strength, stretch: (0.13 * leap - 0.08 * duck) * strength, lean: -0.16 * flung, headPitch: -0.12 * flung,
    leftArm: [0.35 * flung, 1.25 * flung], rightArm: [0.35 * flung, 1.1 * flung], elbows: [0.5 * flung, 0.5 * flung], legs: [0.3 * leap * strength, -0.2 * leap * strength],
    face: { eyeOpen: 1.15, browRaise: 1.2, mouth: "round", mouthOpen: 0.5 * strength },
  };
};
export const nodded = (since: number): Layer => ({ headPitch: 0.17 * (bump(since / 0.36) + 0.7 * bump((since - 0.34) / 0.36)) });
export const WINDS_UP = 0.26;
/** Gathers themselves before setting off, away from where they are going, and springs out of it as they go. */
export const windingUp = (since: number): Layer => { const by = bump(clamp(1 + since / WINDS_UP) * 0.6) * (1 - smooth(since / 0.16)); return { crouch: 0.4 * by, stretch: -0.1 * by, lean: -0.2 * by, leftArm: [-0.7 * by, 0.2 * by], rightArm: [-0.7 * by, 0.2 * by], elbows: [0.8 * by, 0.8 * by] }; };
/** A blow that swings out. It takes a moment to arrive, so that nothing snaps. */
const swinging = (since: number, fades: number, often: number) => (since < 0 || since > 1 ? 0 : smooth(since / 0.07) * Math.exp(-since * fades) * Math.cos(since * often));
/** Comes to a stop a little too late. */
export const pullingUp = (since: number, speed: number): Layer => { const by = Math.min(1, speed / 4) * swinging(since, 6, 13); return { lean: -0.2 * by, stretch: -0.07 * by, crouch: 0.12 * Math.max(0, by), leftArm: [0.5 * by, 0.3 * Math.abs(by)], rightArm: [0.5 * by, 0.3 * Math.abs(by)] }; };
export const landed = (since: number, strength = 1): Layer => { const by = swinging(since, 6.5, 17) * strength; return { crouch: 0.55 * Math.max(0, by), stretch: -0.24 * by, leftArm: [0.2 * by, 0.9 * Math.max(0, by)], rightArm: [0.2 * by, 0.9 * Math.max(0, by)] }; };

/** Changes clothes with a whirl: they gather, spin round twice, and stop in front of whoever watches. `since` is counted from the moment they look different. */
const WHIRL = { before: 0.42, after: 0.55 } as const;
export const whirling = (since: number): Layer => {
  const k = (since + WHIRL.before) / (WHIRL.before + WHIRL.after);
  if (k <= 0 || k >= 1) return {};
  const [gather, spun] = [bump(k / 0.3), smooth(k)];
  return { yaw: spun * Math.PI * 4, y: 0.42 * bump((k - 0.12) / 0.76), crouch: 0.35 * gather, stretch: 0.14 * bump((k - 0.2) / 0.6) - 0.1 * gather, leftArm: [0, 1.5 * bump((k - 0.1) / 0.85)], rightArm: [0, 1.5 * bump((k - 0.1) / 0.85)] };
};

export interface Glance { /** From the front of somebody, to their left or right. */ readonly turn: number; readonly up: number }
/** How far somebody turns for something beside them. As on a stage, their face stays open to whoever watches, and their eyes do the rest. */
const openTo = (turn: number) => turn * 0.58 + Math.sign(turn) * Math.max(0, Math.abs(turn) - Math.PI / 2) * 0.6;
export const standingYaw = ({ turn }: Glance) => openTo(turn) * 0.62;
/** Eyes go first, then the head, and the body last. Nobody shows whoever watches their back for that. */
export const lookingAt = (pose: Pose, eyes: Glance, head: Glance): Pose => {
  const turned = clamp(openTo(head.turn) - pose.yaw, -0.85, 0.85);
  const raised = clamp(head.up, -0.45, 0.65) * 0.72;
  const [across, up] = [clamp((eyes.turn - pose.yaw - turned - pose.headYaw * 0.4) * 1.9, -1, 1), clamp((eyes.up - raised) * 2.4, -1, 1)];
  const { expression } = pose;
  return { ...pose, headYaw: clamp(pose.headYaw * 0.4 + turned, -1.1, 1.1), headPitch: pose.headPitch - raised, expression: { ...expression, gaze: [clamp(expression.gaze[0] * 0.3 + across, -1, 1), clamp(expression.gaze[1] * 0.4 + up, -1, 1)] } };
};
