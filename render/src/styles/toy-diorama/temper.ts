/** How each mood moves a sheet of paper that somebody rocks, slides and flips by hand. */
import type { Vec2 } from "../../geometry.ts";
import type { Mood } from "../../story-spec.ts";
import type { Grasp } from "./bodies.ts";

export interface Posture {
  readonly crouch: number; readonly stretch: number; readonly lean: number; readonly nod: number;
  /** Radians the whole sheet and the head tip towards whoever they face. */
  readonly tip: number; readonly headTip: number;
  /** What idle arms do: swing forward, lift sideways, fold at the elbow. */
  readonly arms: Vec2; readonly elbows: number;
}
export interface Temper {
  readonly posture: Posture;
  /** How fast parts follow, 1 being normal, and how long they dangle after a move: 0.2 swings on and on, 1 stops dead. */
  readonly tempo: number; readonly damping: number;
  /** The sheet rocks on its lower edge. */
  readonly rock: { readonly perSecond: number; readonly radians: number };
  /** Little hops, as if somebody tapped the sheet on the table. */
  readonly hop: { readonly perSecond: number; readonly metres: number };
  readonly flutter: number;
  readonly glance: { readonly every: number; readonly rest: Vec2; readonly reach: Vec2 };
  readonly blinkEvery: number;
  readonly grasp: Grasp;
  /** How a face arrives. Loud ones spin in on the pin of the neck; the others change behind a blink. */
  readonly arrival: { readonly spins: boolean; readonly seconds: number; readonly knock: number };
}
const posture = (p: Partial<Posture>): Posture => ({ crouch: 0, stretch: 0, lean: 0, nod: 0, tip: 0, headTip: 0, arms: [0, 0.1], elbows: 0.12, ...p });
const quietly = { spins: false, seconds: 0.2, knock: 0 } as const;
const spinning = (seconds: number, knock: number) => ({ spins: true, seconds, knock }) as const;
export const TEMPERS: Record<Mood, Temper> = {
  calm: { posture: posture({}), tempo: 1, damping: 0.6, rock: { perSecond: 0.22, radians: 0.012 }, hop: { perSecond: 0, metres: 0 }, flutter: 0, glance: { every: 2.6, rest: [0.1, 0], reach: [0.4, 0.1] }, blinkEvery: 3.2, grasp: "relaxed", arrival: quietly },
  happy: { posture: posture({ headTip: 0.05, elbows: 0.35, arms: [0.05, 0.2] }), tempo: 1.1, damping: 0.42, rock: { perSecond: 0.75, radians: 0.035 }, hop: { perSecond: 0.75, metres: 0.012 }, flutter: 0, glance: { every: 1.5, rest: [0.3, 0.05], reach: [0.5, 0.2] }, blinkEvery: 2.4, grasp: "relaxed", arrival: quietly },
  delighted: { posture: posture({ stretch: 0.03, nod: -0.05, arms: [0.3, 0.7], elbows: 1.1 }), tempo: 1.3, damping: 0.26, rock: { perSecond: 1.5, radians: 0.06 }, hop: { perSecond: 1.5, metres: 0.05 }, flutter: 0, glance: { every: 0.9, rest: [0.2, 0.1], reach: [0.4, 0.2] }, blinkEvery: 2.6, grasp: "open", arrival: spinning(0.34, 0.5) },
  proud: { posture: posture({ stretch: 0.05, lean: -0.05, nod: -0.12, headTip: -0.05, arms: [-0.15, 0.42], elbows: 0.9 }), tempo: 0.8, damping: 0.7, rock: { perSecond: 0.3, radians: 0.022 }, hop: { perSecond: 0, metres: 0 }, flutter: 0, glance: { every: 2.8, rest: [0, 0.2], reach: [0.4, 0.1] }, blinkEvery: 3.6, grasp: "fist", arrival: spinning(0.5, 0) },
  sly: { posture: posture({ lean: 0.05, tip: 0.05, headTip: 0.12, nod: 0.05, arms: [0.55, -0.04], elbows: 1.35 }), tempo: 0.75, damping: 0.8, rock: { perSecond: 0.28, radians: 0.03 }, hop: { perSecond: 0, metres: 0 }, flutter: 0, glance: { every: 1.7, rest: [0.7, 0], reach: [0.35, 0.1] }, blinkEvery: 4, grasp: "relaxed", arrival: spinning(0.56, 0) },
  shocked: { posture: posture({ stretch: 0.07, lean: -0.1, nod: -0.06, arms: [0.1, 0.85], elbows: 0.5 }), tempo: 1.6, damping: 0.2, rock: { perSecond: 0.3, radians: 0.008 }, hop: { perSecond: 0, metres: 0 }, flutter: 0.12, glance: { every: 2.4, rest: [0, 0.05], reach: [0.12, 0.08] }, blinkEvery: 6, grasp: "open", arrival: spinning(0.24, 1) },
  worried: { posture: posture({ crouch: 0.05, lean: 0.03, tip: -0.03, headTip: -0.08, nod: 0.04, arms: [0.65, -0.12], elbows: 1.25 }), tempo: 1, damping: 0.4, rock: { perSecond: 0.9, radians: 0.026 }, hop: { perSecond: 0, metres: 0 }, flutter: 0.1, glance: { every: 0.8, rest: [0.2, -0.05], reach: [0.8, 0.25] }, blinkEvery: 1.6, grasp: "fist", arrival: quietly },
  scared: { posture: posture({ crouch: 0.18, lean: -0.09, tip: -0.06, arms: [0.95, -0.06], elbows: 1.6 }), tempo: 1.5, damping: 0.22, rock: { perSecond: 0.8, radians: 0.02 }, hop: { perSecond: 0, metres: 0 }, flutter: 0.55, glance: { every: 0.6, rest: [0.1, 0], reach: [0.7, 0.3] }, blinkEvery: 4, grasp: "open", arrival: spinning(0.24, 0.8) },
  sad: { posture: posture({ crouch: 0.07, stretch: -0.03, lean: 0.1, tip: 0.03, headTip: 0.1, nod: 0.16, arms: [0.12, 0.02] }), tempo: 0.6, damping: 0.75, rock: { perSecond: 0.2, radians: 0.03 }, hop: { perSecond: 0, metres: 0 }, flutter: 0, glance: { every: 3, rest: [0, -0.5], reach: [0.3, 0.15] }, blinkEvery: 2.6, grasp: "relaxed", arrival: quietly },
  angry: { posture: posture({ lean: 0.1, nod: 0.09, arms: [0.1, 0.3], elbows: 0.55 }), tempo: 1.4, damping: 0.45, rock: { perSecond: 1.9, radians: 0.03 }, hop: { perSecond: 1.9, metres: 0.014 }, flutter: 0.2, glance: { every: 2.4, rest: [0.35, 0], reach: [0.1, 0.06] }, blinkEvery: 5, grasp: "fist", arrival: spinning(0.28, 0.9) },
  tired: { posture: posture({ crouch: 0.09, stretch: -0.04, lean: 0.07, tip: 0.06, headTip: 0.15, nod: 0.12, arms: [0.05, 0.02] }), tempo: 0.5, damping: 0.6, rock: { perSecond: 0.16, radians: 0.05 }, hop: { perSecond: 0, metres: 0 }, flutter: 0, glance: { every: 3.2, rest: [0, -0.3], reach: [0.25, 0.1] }, blinkEvery: 1.9, grasp: "relaxed", arrival: quietly },
};
