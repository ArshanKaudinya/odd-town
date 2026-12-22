/** How an animator would handle a paper puppet in each mood. Everything here is data; `manner.ts` plays it. */
import type { Mood } from "../../story-spec.ts";

/** Changes to a pose, in radians except for `crouch` and `stretch`. Arms are changed alike, then varied per side. */
export interface Bearing {
  readonly lean: number; readonly roll: number; readonly yaw: number;
  readonly headYaw: number; readonly headRoll: number; readonly headPitch: number;
  readonly armsForward: number; readonly armsOut: number; readonly elbows: number;
  readonly crouch: number; readonly stretch: number;
}
export interface Temperament {
  /** How the mood stands. */
  readonly posture: Partial<Bearing>;
  /** How far each new attitude may stray from that. */
  readonly range: Partial<Bearing>;
  /** Seconds before the puppet is given another attitude. */
  readonly restless: number;
  /** Frames one pose is held while nothing happens. */
  readonly rest: number;
  /** Breaths a second, and how far the card bows with each. */
  readonly breath: readonly [rate: number, depth: number];
  /** Share of a coming move taken in the opposite direction first. */
  readonly windUp: number;
  /** Share of a move carried past its end, which also sets how much loose card rattles afterwards. */
  readonly followThrough: number;
  /** Clumsiness of the hand that places the puppet. */
  readonly slip: number;
  /** How far the body sinks while an attitude lasts. */
  readonly sag: number;
}

export const TEMPERAMENTS: Record<Mood, Temperament> = {
  happy: {
    posture: { headRoll: 0.05, armsOut: 0.06 }, range: { headRoll: 0.13, headYaw: 0.2, roll: 0.035, yaw: 0.14, armsForward: 0.25, elbows: 0.25 },
    restless: 0.95, rest: 4, breath: [0.8, 0.018], windUp: 0.25, followThrough: 0.35, slip: 0.8, sag: 0,
  },
  calm: { posture: {}, range: { headYaw: 0.16, headRoll: 0.04 }, restless: 2.4, rest: 10, breath: [0.24, 0.012], windUp: 0.08, followThrough: 0.05, slip: 0.3, sag: 0 },
  delighted: {
    posture: { headPitch: -0.1, armsOut: 0.3, elbows: 0.5, stretch: 0.03 }, range: { headRoll: 0.17, headYaw: 0.2, roll: 0.07, yaw: 0.22, armsOut: 0.3, armsForward: 0.3, crouch: 0.14 },
    restless: 0.55, rest: 2, breath: [1.7, 0.03], windUp: 0.4, followThrough: 0.6, slip: 1, sag: 0,
  },
  proud: { posture: { lean: -0.07, headPitch: -0.16, armsOut: 0.26, stretch: 0.05 }, range: { headYaw: 0.32, yaw: 0.1 }, restless: 1.7, rest: 12, breath: [0.3, 0.022], windUp: 0.3, followThrough: 0.1, slip: 0.3, sag: 0 },
  sly: {
    posture: { lean: 0.06, headPitch: 0.08, headRoll: 0.08, armsForward: 0.55, elbows: 0.95, crouch: 0.14 }, range: { headYaw: 0.3, headRoll: 0.08, roll: 0.05, armsForward: 0.22, elbows: 0.3 },
    restless: 1.4, rest: 8, breath: [0.28, 0.01], windUp: 0.15, followThrough: 0.05, slip: 0.3, sag: 0,
  },
  shocked: { posture: { lean: -0.1, headPitch: -0.08, armsOut: 0.36, stretch: 0.08 }, range: { headRoll: 0.05 }, restless: 9, rest: 14, breath: [0, 0], windUp: 0, followThrough: 0.8, slip: 0.2, sag: 0 },
  worried: {
    posture: { headPitch: 0.05, armsForward: 0.5, elbows: 0.85, crouch: 0.1 }, range: { headYaw: 0.38, headRoll: 0.06, yaw: 0.16, elbows: 0.35 },
    restless: 0.8, rest: 4, breath: [0.9, 0.014], windUp: 0.1, followThrough: 0.15, slip: 0.9, sag: 0,
  },
  scared: {
    posture: { lean: -0.05, armsForward: 0.65, armsOut: -0.05, elbows: 1.35, crouch: 0.3, stretch: -0.04 }, range: { headYaw: 0.42, headRoll: 0.08, armsForward: 0.15, crouch: 0.12 },
    restless: 0.45, rest: 2, breath: [2.6, 0.02], windUp: 0.05, followThrough: 0.3, slip: 2.2, sag: 0,
  },
  sad: { posture: { lean: 0.09, headPitch: 0.22, armsOut: -0.04, crouch: 0.08, stretch: -0.04 }, range: { headRoll: 0.08, headYaw: 0.08 }, restless: 2.8, rest: 6, breath: [0.2, 0.03], windUp: 0.05, followThrough: 0, slip: 0.3, sag: 0.1 },
  angry: {
    posture: { lean: 0.12, headPitch: 0.09, armsOut: 0.28, elbows: 0.4, stretch: -0.02 }, range: { headYaw: 0.12, roll: 0.045, armsForward: 0.3, armsOut: 0.12, crouch: 0.08 },
    restless: 0.7, rest: 4, breath: [1.1, 0.035], windUp: 0.45, followThrough: 0.5, slip: 0.9, sag: 0,
  },
  tired: { posture: { lean: 0.07, headPitch: 0.14, headRoll: 0.09, crouch: 0.12 }, range: { headRoll: 0.13, roll: 0.06 }, restless: 2, rest: 10, breath: [0.22, 0.03], windUp: 0.02, followThrough: 0.25, slip: 0.5, sag: 0.2 },
};
