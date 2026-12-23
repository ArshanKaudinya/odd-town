/** How each mood carries itself: its beat, its posture, where its eyes go, and what it does when it takes over. */
import type { Vec2 } from "../../geometry.ts";
import type { Mood } from "../../story-spec.ts";

export interface Posture {
  readonly lean: number; readonly crouch: number; readonly stretch: number; readonly headNod: number;
  /** Radians the head cocks to one side. */
  readonly headTip: number;
  /** What free arms do: swing forward, lift sideways, fold at the elbow. */
  readonly arms: Vec2; readonly elbows: number;
}
export interface Temper {
  /** Seconds a joint takes from one click to the next, and how far it overshoots each of them. */
  readonly click: number; readonly overshoot: number;
  readonly posture: Posture;
  /** Keeping time while nothing happens: beats a second, how far the body dips on each, and how far the head rocks from beat to beat. */
  readonly beat: { readonly perSecond: number; readonly dip: number; readonly rock: number };
  /** The eyes jump somewhere new every so many seconds, at most this far; the head clicks after them. */
  readonly glance: { readonly every: number; readonly reach: Vec2; readonly head: number };
  readonly blinkEvery: number;
  readonly tremor: number;
  readonly wag: { readonly perSecond: number; readonly radians: number };
  /** Taking over: how high the body hops, how far it squashes, and how long it then stays perfectly still. */
  readonly arrival: { readonly hop: number; readonly squash: number; readonly hold: number };
}

const posture = (own: Partial<Posture>): Posture => ({ lean: 0, crouch: 0, stretch: 0, headNod: 0, headTip: 0, arms: [0, 0.05], elbows: 0.15, ...own });
export const TEMPERS: Record<Mood, Temper> = {
  calm: {
    click: 0.13, overshoot: 0.05, posture: posture({}), beat: { perSecond: 0.8, dip: 0.012, rock: 0.02 }, glance: { every: 2.2, reach: [0.4, 0.15], head: 0.06 },
    blinkEvery: 3.1, tremor: 0, wag: { perSecond: 0.4, radians: 0.15 }, arrival: { hop: 0, squash: 0.04, hold: 0.8 },
  },
  happy: {
    click: 0.11, overshoot: 0.14, posture: posture({ headTip: 0.06, elbows: 0.4 }), beat: { perSecond: 1.8, dip: 0.028, rock: 0.05 }, glance: { every: 1.3, reach: [0.55, 0.25], head: 0.1 },
    blinkEvery: 2.3, tremor: 0, wag: { perSecond: 1.8, radians: 0.4 }, arrival: { hop: 0.09, squash: 0.07, hold: 0 },
  },
  delighted: {
    click: 0.09, overshoot: 0.24, posture: posture({ lean: -0.03, stretch: 0.03, headNod: -0.08, arms: [0.5, 0.35], elbows: 1.4 }), beat: { perSecond: 3, dip: 0.05, rock: 0.09 }, glance: { every: 0.8, reach: [0.55, 0.3], head: 0.14 },
    blinkEvery: 1.9, tremor: 0, wag: { perSecond: 3.6, radians: 0.65 }, arrival: { hop: 0.2, squash: 0.12, hold: 0 },
  },
  proud: {
    click: 0.15, overshoot: 0.08, posture: posture({ lean: -0.1, stretch: 0.05, headNod: -0.14, arms: [-0.2, 0.26], elbows: 0.3 }), beat: { perSecond: 0.7, dip: 0.018, rock: 0.02 }, glance: { every: 2.5, reach: [0.4, 0.15], head: 0.08 },
    blinkEvery: 3.4, tremor: 0, wag: { perSecond: 0.8, radians: 0.25 }, arrival: { hop: 0.04, squash: 0.05, hold: 0.6 },
  },
  sly: {
    click: 0.16, overshoot: 0.04, posture: posture({ lean: 0.08, crouch: 0.08, headNod: 0.08, headTip: 0.13, arms: [0.45, 0.08], elbows: 1.5 }), beat: { perSecond: 0.9, dip: 0.012, rock: 0.03 }, glance: { every: 1.1, reach: [0.9, 0.05], head: 0.05 },
    blinkEvery: 3.6, tremor: 0, wag: { perSecond: 0.6, radians: 0.5 }, arrival: { hop: 0, squash: 0.03, hold: 0.5 },
  },
  shocked: {
    click: 0.07, overshoot: 0.2, posture: posture({ lean: -0.1, stretch: 0.05, arms: [0.1, 0.5], elbows: 0.7 }), beat: { perSecond: 0.5, dip: 0, rock: 0 }, glance: { every: 1.7, reach: [0.12, 0.1], head: 0 },
    blinkEvery: 9, tremor: 0, wag: { perSecond: 0, radians: 0 }, arrival: { hop: 0.24, squash: 0.13, hold: 0.9 },
  },
  worried: {
    click: 0.09, overshoot: 0.06, posture: posture({ lean: 0.05, crouch: 0.07, headNod: 0.05, headTip: 0.05, arms: [0.55, 0.02], elbows: 1.6 }), beat: { perSecond: 1.4, dip: 0.012, rock: 0.03 }, glance: { every: 0.7, reach: [0.8, 0.3], head: 0.12 },
    blinkEvery: 1.2, tremor: 0.15, wag: { perSecond: 0, radians: 0 }, arrival: { hop: 0.03, squash: 0.06, hold: 0.3 },
  },
  scared: {
    click: 0.07, overshoot: 0.1, posture: posture({ lean: -0.08, crouch: 0.2, stretch: -0.05, headNod: 0.06, arms: [0.95, 0.05], elbows: 1.9 }), beat: { perSecond: 0.5, dip: 0, rock: 0 }, glance: { every: 0.5, reach: [0.8, 0.35], head: 0.1 },
    blinkEvery: 2.6, tremor: 1, wag: { perSecond: 0, radians: 0 }, arrival: { hop: 0.17, squash: 0.15, hold: 0.25 },
  },
  sad: {
    click: 0.19, overshoot: 0, posture: posture({ lean: 0.1, crouch: 0.08, stretch: -0.05, headNod: 0.1, headTip: 0.05, elbows: 0.05 }), beat: { perSecond: 0.5, dip: 0.022, rock: 0.02 }, glance: { every: 2.9, reach: [0.25, 0.2], head: 0.04 },
    blinkEvery: 2.7, tremor: 0, wag: { perSecond: 0, radians: 0 }, arrival: { hop: 0, squash: 0.09, hold: 0.7 },
  },
  angry: {
    click: 0.08, overshoot: 0.16, posture: posture({ lean: 0.11, crouch: 0.05, headNod: 0.07, arms: [-0.15, 0.3], elbows: 0.8 }), beat: { perSecond: 2.4, dip: 0.02, rock: 0 }, glance: { every: 2, reach: [0.15, 0.05], head: 0.03 },
    blinkEvery: 4, tremor: 0.35, wag: { perSecond: 2.2, radians: 0.2 }, arrival: { hop: 0.08, squash: 0.14, hold: 0.2 },
  },
  tired: {
    click: 0.21, overshoot: 0, posture: posture({ lean: 0.08, crouch: 0.1, stretch: -0.03, headNod: 0.07, headTip: 0.09, elbows: 0.02 }), beat: { perSecond: 0.4, dip: 0.035, rock: 0.07 }, glance: { every: 3.2, reach: [0.25, 0.15], head: 0.05 },
    blinkEvery: 1.8, tremor: 0, wag: { perSecond: 0.2, radians: 0.1 }, arrival: { hop: 0, squash: 0.06, hold: 0.4 },
  },
};
