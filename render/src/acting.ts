/**
 * Turns an action and a mood into a pose. Every character keeps moving, so nobody ever looks frozen.
 * Raised arms lift sideways, never forward, so hands stay off the face.
 */
import { NEUTRAL, type Expression, type Pose } from "./pose.ts";
import { clamp, lerp, noise, smooth } from "./geometry.ts";
import type { Action, Mood } from "./story-spec.ts";

export const spring = (since: number) => (since <= 0 ? 0 : 1 - Math.exp(-7.5 * since) * Math.cos(15 * since));

const MOODS: Record<Mood, Partial<Expression>> = {
  happy: { mouth: "smile", browRaise: 0.2 },
  calm: { mouth: "flat", eyeOpen: 0.9 },
  delighted: { mouth: "grin", browRaise: 0.8, eyeOpen: 1.05 },
  proud: { mouth: "smile", browRaise: 0.7, eyeOpen: 0.72, gaze: [0, 0.4] },
  sly: { mouth: "smile", eyeOpen: 0.62, browRaise: 0.4, browTilt: -0.5, gaze: [0.9, 0] },
  shocked: { mouth: "round", eyeOpen: 1.14, browRaise: 1.1 },
  worried: { mouth: "frown", browRaise: 0.75, browTilt: 0.7 },
  scared: { mouth: "frown", eyeOpen: 1.14, browRaise: 1, browTilt: 1 },
  sad: { mouth: "frown", eyeOpen: 0.75, browRaise: 0.3, browTilt: 1, gaze: [0, -0.5] },
  angry: { mouth: "frown", eyeOpen: 0.85, browRaise: -0.4, browTilt: -1.2 },
  tired: { mouth: "flat", eyeOpen: 0.42, browRaise: -0.1, gaze: [0, -0.4] },
};

/** How long somebody takes to fall over. */
export const TOPPLE_SECONDS = 0.35;

export interface Cue {
  readonly t: number; readonly since: number; readonly sinceHit: number;
  readonly narrating: boolean; readonly seed: number;
  /** Which side the nearest other person is on: -1, 1, or 0 when alone. */
  readonly partner: -1 | 0 | 1;
}
type Acting = { readonly pose?: Partial<Pose>; readonly face?: Partial<Expression> };

export const striding = (t: number, speed: number, reach: number): Partial<Pose> => {
  const swing = Math.sin(t * speed) * reach;
  return { legs: [swing, -swing], leftArm: [-swing * 0.8, 0.12], rightArm: [swing * 0.8, 0.12], y: Math.abs(Math.cos(t * speed)) * 0.05 * reach };
};
/** The arm nearest the partner does the gesture. */
const nearArm = (partner: Cue["partner"], raised: Pose["leftArm"], resting: Pose["leftArm"] = [0, 0.1]): Partial<Pose> =>
  partner < 0 ? { leftArm: raised, rightArm: resting } : { rightArm: raised, leftArm: resting };
const apart = (swing: number): Pose["legs"] => [swing, -swing];
export const chatter = (t: number, seed: number) => 0.2 + 0.8 * Math.abs(Math.sin(t * 16 + seed));

const ACTING: Record<Action, (cue: Cue) => Acting> = {
  stand: ({ t, seed }) => ({ pose: { leftArm: [Math.sin(t * 2 + seed) * 0.06, 0.1], rightArm: [Math.sin(t * 2.2 + seed) * 0.06, 0.1] } }),
  talk: ({ t, seed, narrating }) => ({
    pose: { leftArm: [0.5 + Math.sin(t * 5 + seed) * 0.35, 0.3], rightArm: [0.5 + Math.sin(t * 4.3 + seed + 2) * 0.35, 0.3], headRoll: Math.sin(t * 3.4) * 0.05 },
    face: { mouthOpen: narrating ? chatter(t, seed) : 0 },
  }),
  "walk-in": ({ t, since }) => {
    const arrived = smooth(since / 0.8);
    return { pose: { ...striding(t, 11, 0.55 * (1 - arrived)), x: lerp(-2.2, 0, arrived) } };
  },
  whisper: ({ t, seed, partner }) => ({
    pose: { ...nearArm(partner, [2.35, 0.05]), headRoll: -partner * 0.1, headYaw: partner * 0.3 },
    face: { mouthOpen: 0.25 + 0.4 * Math.abs(Math.sin(t * 12 + seed)), gaze: [partner || 0.9, 0] },
  }),
  shrug: ({ sinceHit }) => {
    const k = sinceHit < 0 ? 0 : Math.sin(Math.PI * clamp(sinceHit / 1.1)) * 0.8 + 0.2;
    return { pose: { leftArm: [0.7 * k, 0.1 + 0.8 * k], rightArm: [0.7 * k, 0.1 + 0.8 * k], headRoll: 0.14 * k } };
  },
  point: ({ since, t, partner }) => ({ pose: nearArm(partner, [lerp(0, 1.45, spring(since)) + Math.sin(t * 9) * 0.05, 0.35]), face: { gaze: [partner || 0.8, 0.1] } }),
  cheer: ({ t, seed }) => ({ pose: { leftArm: [0.15, 2.45 + Math.sin(t * 12) * 0.22], rightArm: [0.15, 2.45 + Math.sin(t * 12 + 1) * 0.22], y: Math.abs(Math.sin(t * 7 + seed)) * 0.16 } }),
  panic: ({ t, seed }) => ({ pose: { leftArm: [0.2, 2.25 + Math.sin(t * 21) * 0.4], rightArm: [0.2, 2.25 + Math.sin(t * 21 + 2) * 0.4], legs: apart(Math.sin(t * 17 + seed) * 0.45), headYaw: Math.sin(t * 8) * 0.3, y: Math.abs(Math.sin(t * 17)) * 0.05 }, face: { mouthOpen: 0.8 } }),
  think: ({ t }) => ({ pose: { rightArm: [2.05, -0.12], leftArm: [0.55, 0.05], headRoll: 0.1 + Math.sin(t * 1.7) * 0.04 }, face: { gaze: [Math.sin(t * 1.3), 0.8], browRaise: 0.6 } }),
  run: ({ t, since }) => ({ pose: { ...striding(t, 17, 0.85), x: -0.5 + Math.min(1.1, since * 0.55), lean: 0.12 } }),
  wave: ({ t }) => ({ pose: { rightArm: [0.1, 2.4 + Math.sin(t * 13) * 0.35], leftArm: [0, 0.12] } }),
  "look-up": ({ t }) => ({ pose: { headPitch: -0.32, leftArm: [0, 0.25 + Math.sin(t * 2) * 0.05], rightArm: [0, 0.25] }, face: { gaze: [0, 1] } }),
  sulk: ({ t }) => ({ pose: { headPitch: 0.2, headRoll: Math.sin(t * 1.2) * 0.05, lean: 0.07, leftArm: [0.12, 0.02], rightArm: [0.12, 0.02] }, face: { gaze: [0, -0.8], eyeOpen: 0.7 } }),
  walk: ({ t, since }) => ({ pose: { ...striding(t, 10, 0.5), x: -0.35 + Math.min(0.7, since * 0.25) } }),
  present: ({ t, since, partner }) => ({ pose: nearArm(partner, [lerp(0, 0.9, spring(since)) + Math.sin(t * 3) * 0.05, 0.75]), face: { gaze: [partner * 0.5, 0] } }),
  clap: ({ t }) => { const k = Math.abs(Math.sin(t * 11)); return { pose: { leftArm: [1.1, -0.1 - 0.3 * k], rightArm: [1.1, -0.1 - 0.3 * k], y: k * 0.03 } }; },
  jump: ({ t, seed }) => { const k = Math.abs(Math.sin(t * 5 + seed)); return { pose: { leftArm: [0.1, 0.4 + 1.6 * k], rightArm: [0.1, 0.4 + 1.6 * k], y: k * 0.55, legs: apart(0.35 * k) } }; },
  shiver: ({ t }) => ({ pose: { x: Math.sin(t * 46) * 0.018, leftArm: [1, -0.25], rightArm: [1, -0.25], headRoll: Math.sin(t * 41) * 0.03, headPitch: 0.06 } }),
  "look-down": () => ({ pose: { headPitch: 0.3 }, face: { gaze: [0, -1] } }),
  nod: ({ t }) => ({ pose: { headPitch: 0.06 + Math.sin(t * 9) * 0.16 } }),
  refuse: ({ t }) => ({ pose: { headYaw: Math.sin(t * 10) * 0.4, leftArm: [0.8, -0.2], rightArm: [0.8, -0.2] } }),
  laugh: ({ t }) => { const k = Math.abs(Math.sin(t * 12)); return { pose: { headPitch: -0.14 - k * 0.08, y: k * 0.05, leftArm: [0.8, -0.1], rightArm: [0.8, -0.1] }, face: { mouth: "grin", mouthOpen: 0.5 + 0.5 * k } }; },
  cry: ({ t }) => ({ pose: { headPitch: 0.2, y: Math.abs(Math.sin(t * 9)) * 0.03, leftArm: [1.1, -0.2], rightArm: [1.1, -0.2] }, face: { eyeOpen: 0.05, mouthOpen: 0.4 + 0.3 * Math.sin(t * 9) } }),
  push: ({ sinceHit, partner, t }) => { const k = clamp(1 - Math.abs(sinceHit) / 0.3); return { pose: { ...nearArm(partner, [0.7 + 0.45 * k, 0.5 + 0.5 * k]), x: partner * 0.22 * k, roll: -partner * 0.1 * k, headYaw: partner * (0.2 + Math.sin(t * 2) * 0.05) }, face: { gaze: [partner || 0.8, -0.2] } }; },
  work: ({ t, seed }) => ({ pose: { leftArm: [1 + Math.sin(t * 19 + seed) * 0.1, 0], rightArm: [1 + Math.sin(t * 19 + seed + 2) * 0.1, 0], headPitch: 0.12 }, face: { gaze: [0, -0.6] } }),
  eat: ({ t }) => ({ pose: { rightArm: [0.95 + 0.3 * Math.max(0, Math.sin(t * 5)), -0.2] }, face: { mouthOpen: 0.3 + 0.6 * Math.abs(Math.sin(t * 10)) } }),
  sit: ({ t, seed }) => ({ pose: { legs: [1.42, 1.42], leftArm: [0.35, 0.08], rightArm: [0.35 + Math.sin(t * 2 + seed) * 0.06, 0.08] } }),
  sleep: ({ t }) => ({ pose: { legs: [1.42, 1.42], headPitch: 0.26 + Math.sin(t * 1.6) * 0.05, headRoll: 0.16, leftArm: [0.3, 0.02], rightArm: [0.3, 0.02] }, face: { eyeOpen: 0.05, mouth: "round", mouthOpen: 0 } }),
  "fall-over": ({ sinceHit, partner, t }) => { const k = sinceHit <= 0 ? 0 : clamp((sinceHit / TOPPLE_SECONDS) ** 2); return { pose: { roll: (partner || -1) * k * 1.45, y: k * 0.32, leftArm: [0.1, 0.3 + 1.6 * k], rightArm: [0.1, 0.3 + 1.6 * k], legs: apart(Math.sin(t * 14) * 0.25 * k) } }; },
  swim: ({ t }) => { const k = Math.sin(t * 5); return { pose: { y: 0.45 + k * 0.08, lean: 0.35, leftArm: [0.6, 1 + 0.6 * k], rightArm: [0.6, 1 + 0.6 * k], legs: apart(Math.sin(t * 13) * 0.4) } }; },
  dance: ({ t, seed }) => {
    const beat = t * 8.5 + seed;
    return { pose: { leftArm: [1.5 + Math.sin(beat) * 1.1, 0.4], rightArm: [1.5 - Math.sin(beat) * 1.1, 0.4], legs: apart(Math.sin(beat) * 0.35), headRoll: Math.sin(beat) * 0.13, y: Math.abs(Math.sin(beat)) * 0.1 } };
  },
};

const blink = (t: number, seed: number) => ((t + noise(seed) * 2.7) % 2.7 < 0.12 ? 0.05 : 1);

export const act = (action: Action, mood: Mood, cue: Cue): Partial<Pose> & { readonly expression: Expression } => {
  const { pose = {}, face = {} } = ACTING[action](cue);
  const felt = { ...NEUTRAL, ...MOODS[mood], ...face };
  return {
    headRoll: Math.sin(cue.t * 1.9 + cue.seed * 2) * 0.025, headPitch: Math.sin(cue.t * 2.4 + cue.seed) * 0.02, ...pose,
    expression: { ...felt, eyeOpen: blink(cue.t, cue.seed) < 1 ? 0.05 : felt.eyeOpen },
  };
};

/** These sit on the floor, so the hips come down to it. */
export const SEATED: ReadonlySet<Action> = new Set(["sit", "sleep"]);
/** An arm carrying something comes forward, but never so high that the thing covers a face. */
export const carrying = ([swing, lift]: Pose["rightArm"]): Pose["rightArm"] => (lift > 1 ? [swing, lift] : [clamp(swing, 0.85, 1.05), Math.max(lift, 0.12)]);
