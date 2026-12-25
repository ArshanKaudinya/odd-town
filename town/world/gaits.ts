/** How a body gets from one place to another. Feet follow the ground: the pose comes from how far somebody has gone, never from the clock alone, so nobody slides. */
import { clamp, lerp, smooth } from "../../render/src/geometry.ts";
import type { Expression, Pose } from "../../render/src/pose.ts";
import { DROPS_FROM, type Manner } from "./blocking.ts";
import { bump } from "./layers.ts";

export interface Travelling {
  readonly manner: Manner; /** Metres they have gone, and metres a second. */ readonly gone: number; readonly far: number; readonly speed: number;
  /** From 0 to 1, in time. */ readonly share: number; readonly seconds: number; readonly t: number; readonly size: number; readonly seed: number; readonly flaps: boolean;
}
export interface Carried {
  readonly pose: Partial<Omit<Pose, "expression">>; readonly face?: Partial<Expression>;
  /** How much of the body is given to it, from 0 to 1. */ readonly weight: number;
  /** Turned head over heels about a point this high above the feet. */ readonly spin?: { readonly angle: number; readonly height: number };
}
/** Metres from one step of a foot to its next. */
export const CYCLES = { walk: 1.25, run: 2.3, sneak: 1.15 } as const;
/** Metres from one landing to the next, for dust and for sounds. */
export const STRIDES: Partial<Record<Manner, number>> = { run: CYCLES.run / 2, hop: 0.95 };
const TUCKED = 0.55;

/** How much somebody is under way, for a soft start and end. */
const under = (share: number, seconds: number, comes = 0.14, goes = 0.16) => { const all = share > 0 ? seconds / share : 1; return smooth(seconds / comes) * smooth((all - seconds) / goes); };

export const carriedBy = ({ manner, gone, far, speed, share, seconds, t, size, seed, flaps }: Travelling): Carried => {
  const weight = under(share, seconds);
  switch (manner) {
    case "walk": {
      const phase = (gone / (CYCLES.walk * size)) * Math.PI * 2;
      const [swing, reach] = [Math.sin(phase), Math.min(0.72, 0.3 + speed * 0.14)];
      const lift = Math.abs(Math.cos(phase));
      return { weight, pose: { legs: [swing * reach, -swing * reach], leftArm: [-swing * reach * 1.1, 0.14], rightArm: [swing * reach * 1.1, 0.14], elbows: [0.35 + Math.max(0, -swing) * 0.35, 0.35 + Math.max(0, swing) * 0.35], y: lift * 0.07 * size, stretch: lift * 0.05 - 0.025, roll: Math.cos(phase) * 0.055, lean: 0.05 + speed * 0.012, headRoll: -Math.cos(phase) * 0.06, headPitch: 0.03 - lift * 0.05, headYaw: swing * 0.05, crouch: 0 } };
    }
    case "run": {
      const phase = (gone / (CYCLES.run * size)) * Math.PI * 2;
      const [swing, up] = [Math.sin(phase), Math.abs(Math.cos(phase))];
      return { weight, face: { mouthOpen: 0.25 + 0.25 * up }, pose: { legs: [swing * 1.12, -swing * 1.12], leftArm: [-swing * 1.25 + 0.15, 0.2], rightArm: [swing * 1.25 + 0.15, 0.2], elbows: [1.45, 1.45], y: up * 0.17 * size, stretch: up * 0.09 - 0.07, roll: Math.cos(phase) * 0.05, lean: 0.3, headPitch: -0.17 - up * 0.06, headRoll: -Math.cos(phase) * 0.05, headYaw: 0, crouch: (1 - up) * 0.1 } };
    }
    case "hop": {
      const hops = Math.max(1, Math.round(far / (STRIDES.hop! * Math.max(0.7, size))));
      const at = ((gone / far) * hops) % 1;
      const air = clamp((at - 0.2) / 0.72);
      const height = 4 * air * (1 - air);
      const pressed = at < 0.2 ? Math.sin((at / 0.2) * Math.PI) : at > 0.92 ? (at - 0.92) / 0.16 : 0;
      return { weight, pose: { y: height * 0.52 * size, crouch: pressed * 0.6 + bump(air) * 0.22, stretch: height * 0.16 - pressed * 0.22, legs: [lerp(-0.5, 0.95, air) * Math.min(1, height * 2), lerp(-0.7, 0.8, air) * Math.min(1, height * 2)], leftArm: [lerp(-0.8, 0.9, smooth(air)) + height * 1.1, 0.3 + height * 0.55], rightArm: [lerp(-0.8, 0.9, smooth(air)) + height * 1.1, 0.3 + height * 0.55], elbows: [0.5, 0.5], lean: 0.08 + 0.16 * Math.cos(air * Math.PI * 2), headPitch: -0.12 * Math.cos(air * Math.PI * 2), roll: 0, headRoll: 0, headYaw: 0 } };
    }
    case "sneak": {
      /** Each foot hangs in the air before it dares to come down. */
      const turns = gone / (CYCLES.sneak * size / 2);
      const foot = Math.floor(turns);
      const k = turns - foot;
      const [side, lifted] = [foot % 2 ? -1 : 1, bump(clamp(k * 1.05))];
      const swing = lerp(-1, 1, smooth(k)) * side * 0.42;
      return { weight, face: { mouth: "flat", browTilt: -0.4, gaze: [Math.sin(t * 2.1 + seed), 0.1] }, pose: { legs: [swing + (side > 0 ? lifted * 0.75 : 0), -swing + (side < 0 ? lifted * 0.75 : 0)], crouch: 0.3 - lifted * 0.16, stretch: lifted * 0.05, y: lifted * 0.05 * size, lean: 0.24, leftArm: [1.05 + lifted * 0.16, -0.05], rightArm: [1.05 - lifted * 0.16, -0.05], elbows: [1.75, 1.75], roll: side * lifted * 0.07, headYaw: Math.sin(t * 2.1 + seed) * 0.6, headPitch: -0.12, headRoll: 0 } };
    }
    case "fly": {
      const aloft = smooth(share / 0.2) * (1 - smooth((share - 0.8) / 0.2));
      const beat = Math.sin(t * (flaps ? 19 : 9) + seed);
      return {
        weight, face: { mouth: "grin", browRaise: 0.6 }, spin: { angle: 1.12 * aloft, height: 0.95 * size },
        pose: { y: (1.45 * aloft + Math.sin(t * 3.1 + seed) * 0.12 * aloft - 0.1 * bump(share / 0.12)) * size, crouch: 0.5 * bump(share / 0.16), leftArm: flaps ? [0.2, 1.35 + beat * 0.75] : [lerp(0, 2.6, aloft), 0.1], rightArm: flaps ? [0.2, 1.35 + beat * 0.75] : [lerp(0, 1.9, aloft), 0.12], elbows: [0.1, flaps ? 0.1 : 0.5], legs: [-0.12 + beat * 0.12, -0.12 - beat * 0.12], headPitch: -0.75 * aloft, roll: Math.sin(t * 2.2 + seed) * 0.12 * aloft, headRoll: 0, headYaw: 0, stretch: 0.07 * aloft, lean: 0 },
      };
    }
    case "roll": {
      const turns = Math.max(1, Math.round(far / (TUCKED * 2 * Math.PI * size * 0.75)));
      const angle = (gone / far) * turns * Math.PI * 2;
      const rolling = smooth(share / 0.12) * (1 - smooth((share - 0.86) / 0.14));
      return { weight: rolling, face: { eyeOpen: 0.05, mouth: "round", mouthOpen: 0.4 }, spin: { angle, height: TUCKED * size }, pose: { crouch: 0.75, stretch: -0.1, legs: [1.9, 1.75], leftArm: [1.5, -0.1], rightArm: [1.5, -0.1], elbows: [1.4, 1.4], headPitch: 0.62, headYaw: 0, headRoll: 0, lean: 0, roll: 0, /** Heads are bigger than feet, so the middle rises while they are below. */ y: ((1 - Math.cos(angle)) * 0.27 - 0.12) * size } };
    }
    case "drop": {
      const [falls, lands] = [clamp((share - 0.12) / 0.4), 0.52];
      const isDown = share >= lands;
      return { weight: 1 - smooth((share - lands) / 0.12), face: { mouth: "round", mouthOpen: 0.7, eyeOpen: 1.15 }, pose: { y: isDown ? 0 : DROPS_FROM * (1 - (flaps ? smooth(falls) : falls * falls)), stretch: isDown ? 0 : 0.2 * falls, leftArm: [0.2, 2.3 + Math.sin(t * 26) * 0.35], rightArm: [0.2, 2.3 + Math.sin(t * 26 + 1) * 0.35], legs: [Math.sin(t * 22) * 0.4, -Math.sin(t * 22) * 0.4], headPitch: 0.15, lean: 0, roll: Math.sin(t * 9) * 0.1, crouch: 0, elbows: [0.2, 0.2], headYaw: 0, headRoll: 0 } };
    }
    case "lift-off": {
      const goes = clamp((share - 0.25) / 0.75);
      return { weight: smooth(share / 0.12), face: { mouth: "grin" }, pose: { y: DROPS_FROM * goes ** 2.2, crouch: 0.7 * bump(share / 0.3), stretch: 0.22 * Math.min(1, goes * 4) - 0.14 * bump(share / 0.3), leftArm: flaps ? [0.2, 1.3 + Math.sin(t * 21) * 0.8] : [2.6, 0.1], rightArm: flaps ? [0.2, 1.3 + Math.sin(t * 21) * 0.8] : [0, 0.12], legs: [-0.1, 0.25], elbows: [0.1, 0.4], headPitch: -0.3, lean: 0, roll: 0, headYaw: 0, headRoll: 0 } };
    }
  }
};
/** The part of a drop at which the feet meet the ground. */
export const DROP_LANDS = 0.52;

/** Turns a body about its middle and leaves the middle where it is. */
export const tumbled = (pose: Pose, { angle, height }: NonNullable<Carried["spin"]>): Pose => {
  const [before, after] = [pose.lean, pose.lean + angle];
  const [back, down] = [(Math.sin(after) - Math.sin(before)) * height, (Math.cos(before) - Math.cos(after)) * height];
  return { ...pose, lean: after, x: pose.x - Math.sin(pose.yaw) * back, z: pose.z - Math.cos(pose.yaw) * back, y: pose.y + down };
};
