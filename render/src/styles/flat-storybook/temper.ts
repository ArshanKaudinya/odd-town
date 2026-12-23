/** How each mood stands, breathes and moves once somebody draws it by hand. Everything here is data; `manner.ts` plays it. */
import type { Vec2 } from "../../geometry.ts";
import type { Mood } from "../../story-spec.ts";

export interface Temper {
  /** Radians added to a resting body; `crouch` and `stretch` as in a pose. */
  readonly lean: number; readonly crouch: number; readonly stretch: number; readonly headNod: number; readonly headTip: number;
  /** Where free arms hang, forwards and out, and how far their elbows fold. */ readonly arms: Vec2; readonly elbows: number;
  /** Breaths a second, and how much the body stretches with each. */ readonly breath: Vec2;
  /** Seconds from one foot to the other, and how far the body tips over it. */ readonly sway: Vec2;
  /** How far the head wanders by itself. */ readonly glance: number;
  /** Share of a coming move that is taken the other way first, and of a finished one that is carried on past its end. */ readonly windUp: number; readonly carry: number;
  /** Seconds the hands trail behind the body. */ readonly drag: number;
  readonly tremble: number;
}
export const TEMPERS: Record<Mood, Temper> = {
  happy: { lean: 0, crouch: 0, stretch: 0.01, headNod: -0.03, headTip: 0.06, arms: [0.12, 0.03], elbows: 0.3, breath: [0.5, 0.012], sway: [1.5, 0.035], glance: 0.12, windUp: 0.3, carry: 0.7, drag: 0.07, tremble: 0 },
  calm: { lean: 0, crouch: 0, stretch: 0, headNod: 0, headTip: 0.02, arms: [0.05, -0.02], elbows: 0.14, breath: [0.26, 0.011], sway: [3.4, 0.022], glance: 0.09, windUp: 0.12, carry: 0.35, drag: 0.09, tremble: 0 },
  delighted: { lean: -0.05, crouch: 0, stretch: 0.045, headNod: -0.1, headTip: 0.08, arms: [0.55, 0.3], elbows: 1.05, breath: [1.1, 0.022], sway: [0.7, 0.06], glance: 0.14, windUp: 0.45, carry: 1, drag: 0.07, tremble: 0 },
  proud: { lean: -0.1, crouch: 0, stretch: 0.05, headNod: -0.16, headTip: 0, arms: [-0.2, 0.3], elbows: 0.9, breath: [0.3, 0.02], sway: [3, 0.03], glance: 0.18, windUp: 0.3, carry: 0.45, drag: 0.08, tremble: 0 },
  sly: { lean: 0.09, crouch: 0.12, stretch: 0, headNod: 0.09, headTip: 0.1, arms: [0.62, -0.08], elbows: 1.25, breath: [0.28, 0.01], sway: [2.2, 0.045], glance: 0.24, windUp: 0.2, carry: 0.3, drag: 0.1, tremble: 0 },
  shocked: { lean: -0.13, crouch: 0, stretch: 0.07, headNod: -0.06, headTip: 0, arms: [0.3, 0.42], elbows: 0.7, breath: [0, 0], sway: [6, 0.01], glance: 0.02, windUp: 0.1, carry: 1.2, drag: 0.06, tremble: 0.3 },
  worried: { lean: 0.05, crouch: 0.08, stretch: -0.01, headNod: 0.05, headTip: 0.06, arms: [0.72, -0.12], elbows: 1.15, breath: [0.7, 0.014], sway: [1.1, 0.03], glance: 0.26, windUp: 0.12, carry: 0.35, drag: 0.07, tremble: 0.15 },
  scared: { lean: -0.08, crouch: 0.26, stretch: -0.03, headNod: 0.07, headTip: 0.03, arms: [0.95, -0.16], elbows: 1.5, breath: [1.9, 0.014], sway: [0.8, 0.02], glance: 0.3, windUp: 0.05, carry: 0.4, drag: 0.05, tremble: 1 },
  sad: { lean: 0.11, crouch: 0.1, stretch: -0.035, headNod: 0.24, headTip: 0.08, arms: [0.12, -0.02], elbows: 0.08, breath: [0.2, 0.024], sway: [4, 0.03], glance: 0.05, windUp: 0.03, carry: 0.15, drag: 0.14, tremble: 0 },
  angry: { lean: 0.12, crouch: 0.03, stretch: -0.01, headNod: 0.1, headTip: 0, arms: [0.15, 0.24], elbows: 0.7, breath: [0.9, 0.026], sway: [1.3, 0.03], glance: 0.05, windUp: 0.45, carry: 0.55, drag: 0.05, tremble: 0.35 },
  tired: { lean: 0.1, crouch: 0.12, stretch: -0.02, headNod: 0.17, headTip: 0.12, arms: [0.18, -0.03], elbows: 0.06, breath: [0.2, 0.03], sway: [4.5, 0.06], glance: 0.06, windUp: 0.02, carry: 0.2, drag: 0.15, tremble: 0 },
};
