/** How each mood carries itself: its posture, its tempo, what its eyes and hands do while nothing happens, and how it arrives. */
import type { Vec2 } from "../../geometry.ts";
import type { Mood } from "../../story-spec.ts";
import type { Grasp } from "./nuance.ts";

export interface Posture {
  readonly stretch: number; readonly crouch: number; readonly lean: number;
  /** Radians the body and the head tip towards whoever they face. */
  readonly tip: number; readonly headTip: number; readonly headNod: number;
  /** What idle arms do: swing forward, lift sideways, fold at the elbow. */
  readonly arms: Vec2; readonly elbows: number;
  /** Ears: -1 hang, 1 stand on end. */
  readonly perk: number;
}
export interface Temper {
  readonly posture: Posture;
  /** Speed of every part, 1 being normal, and how much it damps: near 0.35 wobbles, 1 stops dead. */
  readonly tempo: number; readonly damping: number;
  /** How far a movement first goes the other way. */
  readonly windUp: number;
  readonly breath: { readonly perSecond: number; readonly depth: number };
  /** The weight changes legs every so many seconds. */
  readonly shift: { readonly every: number; readonly metres: number };
  /** Where the eyes jump to, around where they rest (sideways is towards the other person). The head follows a little. */
  readonly glance: { readonly every: number; readonly rest: Vec2; readonly reach: Vec2; readonly head: number };
  readonly blink: { readonly every: number; readonly seconds: number; readonly twice: number };
  /** Restless hands: turns a second, and radians. */
  readonly fidget: Vec2;
  readonly tremor: number;
  readonly wag: { readonly perSecond: number; readonly radians: number };
  readonly grasp: Grasp;
  /** How the mood takes over: how long it waits, how long it takes, how far it overshoots, how hard it jolts the body, and how long everything then holds still. */
  readonly arrival: { readonly wait: number; readonly seconds: number; readonly overshoot: number; readonly jolt: number; readonly hold: number };
}

const posture = (p: Partial<Posture>): Posture => ({ stretch: 0, crouch: 0, lean: 0, tip: 0, headTip: 0, headNod: 0, arms: [0, 0.06], elbows: 0.15, perk: 0, ...p });
export const TEMPERS: Record<Mood, Temper> = {
  calm: {
    posture: posture({}), tempo: 0.95, damping: 0.72, windUp: 0.1,
    breath: { perSecond: 0.3, depth: 0.008 }, shift: { every: 3.6, metres: 0.02 }, glance: { every: 2.4, rest: [0.1, 0], reach: [0.35, 0.12], head: 0.05 },
    blink: { every: 3.4, seconds: 0.14, twice: 0 }, fidget: [0, 0], tremor: 0, wag: { perSecond: 0.35, radians: 0.12 }, grasp: "relaxed",
    arrival: { wait: 0.04, seconds: 0.2, overshoot: 0, jolt: 0, hold: 1.1 },
  },
  happy: {
    posture: posture({ stretch: 0.01, headTip: 0.05, elbows: 0.35, perk: 0.5 }), tempo: 1, damping: 0.5, windUp: 0.18,
    breath: { perSecond: 0.5, depth: 0.012 }, shift: { every: 1.7, metres: 0.035 }, glance: { every: 1.3, rest: [0.3, 0.05], reach: [0.5, 0.25], head: 0.12 },
    blink: { every: 2.3, seconds: 0.13, twice: 0.2 }, fidget: [0.8, 0.12], tremor: 0, wag: { perSecond: 1.6, radians: 0.32 }, grasp: "relaxed",
    arrival: { wait: 0, seconds: 0.35, overshoot: 0.1, jolt: 0.25, hold: 0 },
  },
  delighted: {
    posture: posture({ stretch: 0.03, lean: -0.03, headNod: -0.08, arms: [0.5, 0.35], elbows: 1.5, perk: 1 }), tempo: 1.1, damping: 0.36, windUp: 0.28,
    breath: { perSecond: 1.5, depth: 0.028 }, shift: { every: 0.8, metres: 0.045 }, glance: { every: 0.8, rest: [0.3, 0.2], reach: [0.5, 0.3], head: 0.16 },
    blink: { every: 2, seconds: 0.12, twice: 0.4 }, fidget: [3, 0.22], tremor: 0, wag: { perSecond: 3.4, radians: 0.55 }, grasp: "fist",
    arrival: { wait: 0, seconds: 0.16, overshoot: 0.35, jolt: 0.8, hold: 0 },
  },
  proud: {
    posture: posture({ stretch: 0.045, lean: -0.09, headNod: -0.13, headTip: -0.05, arms: [-0.22, 0.24], elbows: 0.25, perk: 0.6 }), tempo: 0.8, damping: 0.62, windUp: 0.16,
    breath: { perSecond: 0.36, depth: 0.022 }, shift: { every: 3.2, metres: 0.03 }, glance: { every: 2.6, rest: [0, 0.25], reach: [0.4, 0.15], head: 0.08 },
    blink: { every: 3.6, seconds: 0.3, twice: 0 }, fidget: [0, 0], tremor: 0, wag: { perSecond: 0.7, radians: 0.2 }, grasp: "fist",
    arrival: { wait: 0.05, seconds: 0.75, overshoot: 0.12, jolt: 0, hold: 0.6 },
  },
  sly: {
    posture: posture({ crouch: 0.07, lean: 0.07, tip: 0.05, headTip: 0.12, headNod: 0.07, arms: [0.5, 0.02], elbows: 1.45, perk: 0.25 }), tempo: 0.8, damping: 0.66, windUp: 0.14,
    breath: { perSecond: 0.34, depth: 0.01 }, shift: { every: 2.6, metres: 0.045 }, glance: { every: 1.7, rest: [0.55, 0], reach: [0.75, 0.05], head: 0.03 },
    blink: { every: 4, seconds: 0.24, twice: 0 }, fidget: [1.3, 0.16], tremor: 0, wag: { perSecond: 0.55, radians: 0.42 }, grasp: "relaxed",
    arrival: { wait: 0.22, seconds: 0.45, overshoot: 0, jolt: 0, hold: 0.5 },
  },
  shocked: {
    posture: posture({ stretch: 0.055, lean: -0.13, headNod: -0.05, arms: [0.15, 0.5], elbows: 0.7, perk: 1 }), tempo: 1.4, damping: 0.42, windUp: 0.3,
    breath: { perSecond: 0, depth: 0 }, shift: { every: 9, metres: 0 }, glance: { every: 9, rest: [0.25, 0], reach: [0.03, 0.03], head: 0 },
    blink: { every: 5, seconds: 0.1, twice: 1 }, fidget: [0, 0], tremor: 0.15, wag: { perSecond: 0, radians: 0 }, grasp: "open",
    arrival: { wait: 0, seconds: 0.1, overshoot: 0.3, jolt: 1, hold: 0.9 },
  },
  worried: {
    posture: posture({ stretch: -0.015, crouch: 0.05, lean: 0.03, tip: -0.03, headTip: -0.07, headNod: 0.05, arms: [0.55, -0.06], elbows: 1.55, perk: -0.45 }), tempo: 1.05, damping: 0.52, windUp: 0.16,
    breath: { perSecond: 0.7, depth: 0.012 }, shift: { every: 1.1, metres: 0.035 }, glance: { every: 0.7, rest: [0.2, -0.1], reach: [0.95, 0.3], head: 0.1 },
    blink: { every: 1.3, seconds: 0.12, twice: 0.6 }, fidget: [1.9, 0.14], tremor: 0.1, wag: { perSecond: 0.9, radians: 0.1 }, grasp: "fist",
    arrival: { wait: 0, seconds: 0.4, overshoot: 0, jolt: 0.1, hold: 0 },
  },
  scared: {
    posture: posture({ stretch: -0.03, crouch: 0.16, lean: -0.12, tip: -0.05, headNod: 0.02, arms: [0.85, -0.1], elbows: 1.9, perk: -1 }), tempo: 1.35, damping: 0.42, windUp: 0.26,
    breath: { perSecond: 2.4, depth: 0.014 }, shift: { every: 0.6, metres: 0.02 }, glance: { every: 0.38, rest: [0.3, 0], reach: [1, 0.35], head: 0.06 },
    blink: { every: 6, seconds: 0.1, twice: 1 }, fidget: [0, 0], tremor: 1, wag: { perSecond: 0, radians: 0 }, grasp: "fist",
    arrival: { wait: 0, seconds: 0.12, overshoot: 0.25, jolt: 1, hold: 0.25 },
  },
  sad: {
    posture: posture({ stretch: -0.035, crouch: 0.07, lean: 0.09, headTip: 0.09, headNod: 0.2, arms: [0.1, 0], elbows: 0.08, perk: -0.9 }), tempo: 0.62, damping: 0.88, windUp: 0.05,
    breath: { perSecond: 0.24, depth: 0.02 }, shift: { every: 4.6, metres: 0.02 }, glance: { every: 2.8, rest: [0.05, -0.2], reach: [0.3, 0.3], head: 0.07 },
    blink: { every: 2.9, seconds: 0.36, twice: 0.2 }, fidget: [0, 0], tremor: 0, wag: { perSecond: 0, radians: 0 }, grasp: "relaxed",
    arrival: { wait: 0.12, seconds: 1.05, overshoot: 0, jolt: 0, hold: 0 },
  },
  angry: {
    posture: posture({ stretch: -0.02, crouch: 0.04, lean: 0.12, headNod: 0.09, arms: [0.12, 0.42], elbows: 0.6, perk: -0.25 }), tempo: 1.3, damping: 0.6, windUp: 0.24,
    breath: { perSecond: 1.05, depth: 0.026 }, shift: { every: 2.1, metres: 0.03 }, glance: { every: 2.6, rest: [0.6, 0], reach: [0.12, 0.05], head: 0.02 },
    blink: { every: 5.5, seconds: 0.1, twice: 0 }, fidget: [0, 0], tremor: 0.35, wag: { perSecond: 2.2, radians: 0.38 }, grasp: "fist",
    arrival: { wait: 0, seconds: 0.18, overshoot: 0.22, jolt: 0.6, hold: 0.35 },
  },
  tired: {
    posture: posture({ stretch: -0.03, crouch: 0.1, lean: 0.1, headTip: 0.13, headNod: 0.17, arms: [0.14, 0.01], elbows: 0.06, perk: -0.7 }), tempo: 0.55, damping: 0.95, windUp: 0.04,
    breath: { perSecond: 0.2, depth: 0.03 }, shift: { every: 5, metres: 0.05 }, glance: { every: 3.4, rest: [0, -0.15], reach: [0.2, 0.2], head: 0.1 },
    blink: { every: 1.9, seconds: 0.55, twice: 0 }, fidget: [0, 0], tremor: 0, wag: { perSecond: 0.15, radians: 0.06 }, grasp: "relaxed",
    arrival: { wait: 0.1, seconds: 0.9, overshoot: 0, jolt: 0, hold: 0 },
  },
};
