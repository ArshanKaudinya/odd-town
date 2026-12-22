/** How each mood sits in a stiff body: how it stands, what it cannot stop doing, and how it arrives. */
import { clamp, smooth } from "../../geometry.ts";
import type { Mood } from "../../story-spec.ts";
import { click, clicks, ring, sinceLast, swell, wave } from "./rhythm.ts";
import { bothArms, type Stance } from "./stance.ts";

export interface Feeling { readonly t: number; /** Since this mood took over. */ readonly felt: number; readonly seed: number }
interface Temper {
  /** Speeds up or slows down whatever the body is doing. */
  readonly tempo: number;
  /** How big everything it does is. */
  readonly vigour: number;
  readonly posture: Stance;
  /** Breathing, fidgets and shakes. */
  readonly restless: (feeling: Feeling) => Stance;
  /** How long the body takes to change into this mood. */
  readonly arrival: number;
  /** What the change itself does to the body. */
  readonly arriving: (felt: number) => Stance;
}

const breath = (t: number, perSecond: number, depth: number, seed: number): Stance => ({ stretch: wave(t, perSecond, seed) * depth });
/** Two quick cracks into a hop, then silence. */
const bounces = (felt: number, height: number): Stance => {
  const second = swell(felt, 0.36, 0.45, 0.54);
  return { y: height * (swell(felt, 0.08, 0.2, 0.32) + 0.4 * second), crouch: 0.35 * swell(felt, -0.14, 0, 0.1) + 0.25 * swell(felt, 0.28, 0.34, 0.42) };
};

export const TEMPERS: Record<Mood, Temper> = {
  happy: {
    tempo: 1, vigour: 0.9, posture: { headPitch: -0.03, ...bothArms(0, 0.05) },
    restless: ({ t, seed }) => { const side = clicks(t, 0.75, seed); return { ...breath(t, 0.55, 0.008, seed), roll: side * 0.055, headRoll: -clicks(t - 0.09, 0.75, seed) * 0.13, headYaw: clicks(t, 1.3, seed + 4) * 0.24 }; },
    arrival: 0.3, arriving: (felt) => ({ stretch: 0.06 * ring(felt, 3, 6) }),
  },
  calm: {
    tempo: 0.72, vigour: 0.55, posture: {},
    restless: ({ t, seed }) => ({ ...breath(t, 0.24, 0.011, seed), headYaw: clicks(t, 3.4, seed, 0.9) * 0.12, headPitch: wave(t - 0.3, 0.24, seed) * 0.015 }),
    arrival: 0.7, arriving: (felt) => ({ stretch: 0.04 * swell(felt, 0, 0.35, 0.6) - 0.03 * swell(felt, 0.5, 0.9, 1.5) }),
  },
  delighted: {
    tempo: 1.25, vigour: 1.2, posture: { headPitch: -0.1, ...bothArms(0.1, 0.3, 0.35) },
    restless: ({ t, seed }) => {
      const beat = sinceLast(t, 0.62, seed);
      return { y: 0.035 * swell(beat, 0.04, 0.12, 0.2), crouch: 0.1 * swell(beat, -0.02, 0.03, 0.08) + 0.12 * swell(beat, 0.17, 0.21, 0.32), headRoll: clicks(t, 0.62, seed) * 0.12, roll: clicks(t - 0.05, 1.24, seed + 2) * 0.05, leftLift: 0.12 * ring(beat, 4, 7), rightLift: 0.12 * ring(beat - 0.05, 4, 7) };
    },
    arrival: 0.22, arriving: (felt) => bounces(felt, 0.2),
  },
  proud: {
    tempo: 0.82, vigour: 0.95, posture: { lean: -0.07, headPitch: -0.12, stretch: 0.03, ...bothArms(-0.22, 0.16, 0.3) },
    restless: ({ t, seed }) => ({ stretch: 0.018 * wave(t, 0.3, seed), headYaw: clicks(t, 1.9, seed, 0.6) * 0.32, headPitch: -0.03 * swell(sinceLast(t, 1.9, seed), 0.1, 0.3, 0.8) }),
    arrival: 0.55, arriving: (felt) => ({ stretch: -0.05 * swell(felt, -0.1, 0.08, 0.2) + 0.06 * swell(felt, 0.12, 0.4, 0.9) }),
  },
  sly: {
    tempo: 0.68, vigour: 0.6, posture: { lean: 0.09, headPitch: 0.09, headRoll: 0.08, crouch: 0.06 },
    restless: ({ t, seed }) => {
      const glance = sinceLast(t, 2.1, seed);
      const side = clicks(t, 2.1, seed + 1, 0.8);
      return { ...breath(t, 0.2, 0.006, seed), roll: clicks(t - 0.22, 2.1, seed + 1, 1.1) * 0.06, headYaw: side * 0.22, headRoll: side * 0.06, headPitch: 0.05 * swell(glance, 0.5, 0.75, 1.1) };
    },
    arrival: 0.9, arriving: () => ({}),
  },
  shocked: {
    tempo: 1.1, vigour: 1.1, posture: { lean: -0.1, stretch: 0.05, headPitch: -0.05, ...bothArms(0.12, 0.42) },
    // Shock is a held breath: nothing at all moves until it wears off.
    restless: ({ t, felt, seed }) => { const thawed = smooth((felt - 0.95) / 0.3); return { stretch: 0.008 * thawed * wave(t, 1.9, seed), headYaw: thawed * clicks(t, 0.8, seed, 0.2) * 0.1 }; },
    arrival: 0.12, arriving: (felt) => ({ crouch: 0.34 * swell(felt, -0.03, 0.05, 0.13), stretch: -0.12 * swell(felt, -0.03, 0.05, 0.12) + 0.2 * swell(felt, 0.08, 0.17, 0.42), y: 0.13 * swell(felt, 0.09, 0.19, 0.3), headRoll: 0.07 * ring(felt - 0.28, 9, 10) }),
  },
  worried: {
    tempo: 0.95, vigour: 0.7, posture: { lean: 0.05, headPitch: 0.06, crouch: 0.05, ...bothArms(0.5, -0.12, 1.15) },
    restless: ({ t, seed }) => {
      const shift = clicks(t, 1.15, seed + 3, 0.45);
      const fret = sinceLast(t, 0.9, seed);
      return { ...breath(t, 0.8, 0.007, seed), headYaw: clicks(t, 0.7, seed, 0.18) * 0.24, headPitch: clicks(t, 1.1, seed + 6, 0.2) * 0.05, roll: shift * 0.04, leftElbow: 0.18 * ring(fret, 5, 5), rightElbow: -0.18 * ring(fret - 0.06, 5, 5) };
    },
    arrival: 0.4, arriving: (felt) => ({ z: -0.05 * swell(felt, 0, 0.12, 0.6), headPitch: -0.12 * swell(felt, 0, 0.1, 0.4) }),
  },
  scared: {
    tempo: 1.35, vigour: 0.95, posture: { lean: -0.12, headPitch: 0.1, crouch: 0.24, ...bothArms(0.75, -0.14, 1.5) },
    restless: ({ t, seed }) => {
      const fit = 0.35 + 0.65 * swell(sinceLast(t, 1.1, seed), 0, 0.12, 0.7);
      return { x: fit * 0.011 * Math.sin(t * 61 + seed), headRoll: fit * 0.03 * Math.sin(t * 73 + seed), headYaw: clicks(t, 0.55, seed, 0.12) * 0.34, leftElbow: fit * 0.05 * Math.sin(t * 67), rightElbow: fit * 0.05 * Math.sin(t * 59 + 1) };
    },
    arrival: 0.14, arriving: (felt) => ({ y: 0.12 * swell(felt, 0.01, 0.1, 0.2), z: -0.16 * click(felt, 0.25), crouch: 0.3 * swell(felt, 0.17, 0.24, 0.5), leftLift: 0.7 * swell(felt, 0, 0.07, 0.24), rightLift: 0.7 * swell(felt, 0, 0.07, 0.24) }),
  },
  sad: {
    tempo: 0.55, vigour: 0.4, posture: { lean: 0.13, headPitch: 0.24, stretch: -0.035, crouch: 0.07, ...bothArms(0.13, 0.03) },
    restless: ({ t, seed }) => {
      const sigh = sinceLast(t, 2.7, seed);
      const lifted = swell(sigh, 0, 0.45, 1.3);
      return { stretch: 0.04 * lifted - 0.012 * swell(sigh, 1, 1.5, 2.4), headPitch: -0.07 * lifted, headRoll: 0.06 * wave(t, 0.14, seed), leftSwing: 0.05 * wave(t, 0.35, seed), rightSwing: 0.05 * wave(t - 0.4, 0.35, seed) };
    },
    arrival: 1.1, arriving: (felt) => ({ stretch: 0.03 * swell(felt, 0, 0.12, 0.4), headPitch: -0.16 * swell(felt, 0, 0.18, 0.75), leftSwing: 0.12 * ring(felt - 0.7, 0.9, 2), rightSwing: 0.12 * ring(felt - 0.78, 0.9, 2) }),
  },
  angry: {
    tempo: 1.12, vigour: 1.15, posture: { lean: 0.13, headPitch: 0.09, crouch: 0.04, ...bothArms(-0.16, 0.3, 0.5) },
    restless: ({ t, felt, seed }) => {
      const boiling = clamp(felt / 1.8);
      const stamp = sinceLast(t, 1.5, seed);
      return { x: (0.3 + 0.7 * boiling) * 0.006 * Math.sin(t * 83 + seed), headPitch: 0.09 * ring(stamp, 3.5, 6), stretch: 0.012 * wave(t, 1.1, seed) * (0.4 + boiling), headYaw: clicks(t, 1.5, seed, 0.16) * 0.08, rightLeg: 0.42 * swell(stamp, 0.02, 0.13, 0.2), crouch: 0.12 * swell(stamp, 0.18, 0.22, 0.4) };
    },
    arrival: 0.16, arriving: (felt) => ({ leftLeg: 0.6 * swell(felt, -0.16, -0.04, 0.05), y: 0.03 * swell(felt, -0.1, -0.03, 0.03), crouch: 0.3 * swell(felt, 0.02, 0.07, 0.3), lean: 0.1 * swell(felt, 0, 0.08, 0.5), headPitch: 0.16 * ring(felt - 0.04, 4, 7) }),
  },
  tired: {
    tempo: 0.5, vigour: 0.35, posture: { lean: 0.07, headPitch: 0.12, stretch: -0.03, crouch: 0.1, ...bothArms(0.08, 0.04) },
    restless: ({ t, seed }) => {
      const drift = sinceLast(t, 3.1, seed);
      const dozing = smooth(drift / 1.7) * (1 - click(drift - 1.75, 0.22));
      const sway = wave(t, 0.21, seed);
      return { headPitch: 0.32 * dozing, headRoll: 0.13 * dozing + 0.05 * sway, roll: 0.05 * sway, lean: 0.06 * dozing, crouch: 0.1 * dozing, leftSwing: 0.1 * wave(t - 0.5, 0.21, seed), rightSwing: 0.1 * wave(t - 0.7, 0.21, seed) };
    },
    arrival: 1.2, arriving: (felt) => ({ crouch: 0.14 * swell(felt, 0.1, 0.6, 1.4), headRoll: 0.08 * swell(felt, 0.2, 0.7, 1.5) }),
  },
};
