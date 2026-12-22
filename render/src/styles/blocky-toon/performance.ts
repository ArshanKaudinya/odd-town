/**
 * What each action looks like in rigid blocks. Tempo and size come from the mood, and `take` belongs to one moment of one story,
 * so the same action is never performed the same way twice. Whatever is left out is at rest.
 */
import { clamp, lerp, noise, smooth } from "../../geometry.ts";
import type { Action, Mood } from "../../story-spec.ts";
import { click, clicks, hopAt, ring, sinceLast, swell, wave } from "./rhythm.ts";
import { between, bothArms, oneArm, times, type Stance } from "./stance.ts";

export interface Part {
  readonly t: number; readonly since: number; readonly sinceHit: number;
  /** Since this mood took over, already sped up or slowed down by it. */
  readonly at: number;
  readonly mood: Mood; readonly vigour: number; readonly seed: number;
  /** 0 to 1, different for every moment of every story. */
  readonly take: number;
  /** Which side the other person or thing is on. */
  readonly side: -1 | 1;
  /** How far along the floor the director has them, `since` seconds after the cut. */
  readonly travelled: (since: number) => number;
}
const pick = <Choice>(choices: readonly Choice[], take: number) => choices[Math.floor(take * choices.length) % choices.length]!;
const another = (take: number, salt: number) => noise(take * 97 + salt);

interface Gait { readonly every: number; readonly air: number; readonly height: number; readonly waddle: number; readonly lean: number; readonly stride: number; readonly crouch: number; readonly give: number; /** Arms: how much they answer the legs, then how they are held. */ readonly swing: number; readonly held: readonly [swing: number, lift: number, elbow: number] }
const GAITS: Record<Mood, Gait> = {
  happy: { every: 0.3, air: 0.6, height: 0.09, waddle: 0.1, lean: 0, stride: 0.42, crouch: 0, give: 0.14, swing: 1, held: [0, 0.12, 0.2] },
  calm: { every: 0.4, air: 0.5, height: 0.035, waddle: 0.06, lean: 0, stride: 0.36, crouch: 0, give: 0.05, swing: 0.7, held: [0, 0.08, 0] },
  delighted: { every: 0.34, air: 0.74, height: 0.2, waddle: 0.13, lean: -0.04, stride: 0.5, crouch: 0, give: 0.26, swing: 0.6, held: [0.2, 0.9, 0.3] },
  proud: { every: 0.42, air: 0.55, height: 0.03, waddle: 0.03, lean: -0.1, stride: 0.72, crouch: 0, give: 0.03, swing: 1.1, held: [0, 0.14, 0] },
  sly: { every: 0.52, air: 0.7, height: 0.05, waddle: 0.05, lean: 0.12, stride: 0.5, crouch: 0.32, give: 0.12, swing: 0, held: [0.55, -0.02, 1.9] },
  shocked: { every: 0.24, air: 0.5, height: 0.04, waddle: 0.08, lean: -0.1, stride: 0.34, crouch: 0, give: 0.08, swing: 0.2, held: [0.1, 0.55, 0] },
  worried: { every: 0.23, air: 0.45, height: 0.02, waddle: 0.05, lean: 0.07, stride: 0.22, crouch: 0.08, give: 0.04, swing: 0, held: [0.55, -0.12, 1.3] },
  scared: { every: 0.17, air: 0.5, height: 0.04, waddle: 0.07, lean: -0.14, stride: 0.34, crouch: 0.2, give: 0.05, swing: 0, held: [0.8, -0.1, 1.5] },
  sad: { every: 0.66, air: 0.4, height: 0.006, waddle: 0.07, lean: 0.12, stride: 0.17, crouch: 0.08, give: 0.05, swing: 0.4, held: [0.12, 0.03, 0] },
  angry: { every: 0.36, air: 0.55, height: 0.07, waddle: 0.05, lean: 0.14, stride: 0.6, crouch: 0, give: 0.3, swing: 0.9, held: [0, 0.2, 0.7] },
  tired: { every: 0.74, air: 0.35, height: 0.004, waddle: 0.14, lean: 0.14, stride: 0.16, crouch: 0.12, give: 0.08, swing: 0.3, held: [0.1, 0.05, 0] },
};
const SETTLING = 0.34;
const SHORTEST_STEP = 0.02;
/** Far enough round to read as walking somewhere, not so far that the face is lost. */
const FACING = 0.72;
/** Units a second, at the quickest moment of getting there. */
const quickestOf = (travelled: Part["travelled"]) => Math.max(...[0, 1, 2, 3, 4].map((i) => Math.abs(travelled((i + 1) * 0.2) - travelled(i * 0.2)) / 0.2));
/** Legs only reach so far, however slow the mood would like its steps to be. */
const longestStep = (stride: number) => 0.5 + 0.6 * stride;
/** One planted step or hop after another. The body only moves along while its feet are off the floor. */
const going = ({ since, mood, travelled }: Part, hurry: number): Stance => {
  const { every: unhurried, air, height, waddle: unhurriedWaddle, lean, stride, crouch, give, swing, held } = GAITS[mood];
  const wanted = unhurried / lerp(1, 1.5, hurry);
  const waddle = unhurriedWaddle * lerp(1, 0.4, hurry);
  const every = Math.min(wanted, longestStep(stride) / quickestOf(travelled));
  const { index, flown, height: up, squash } = hopAt(since, every, lerp(air, 0.75, Math.max(hurry, 1 - every / wanted)));
  const gains = (step: number) => Math.abs(travelled((step + 1) * every) - travelled(step * every)) > SHORTEST_STEP;
  if (!gains(index)) {
    let steps = index;
    while (steps > 0 && !gains(steps - 1)) steps--;
    const stopped = since - steps * every;
    return { x: travelled(steps * every), yaw: steps ? FACING * (1 - click(stopped, SETTLING)) : 0, crouch: 0.2 * swell(stopped, -0.01, 0.06, 0.24), lean: -0.09 * ring(stopped, 2.4, 6) };
  }
  const lead = index % 2 ? 1 : -1;
  const reach = stride * lerp(1, 1.5, hurry) * lerp(-lead, lead, smooth(flown));
  const arms = -reach * swing * lerp(1, 1.3, hurry);
  return {
    x: lerp(travelled(index * every), travelled((index + 1) * every), smooth(flown)), y: height * lerp(1, 1.7, hurry) * up, crouch: crouch + give * squash, yaw: FACING, lean: lean + 0.1 * hurry,
    roll: lead * waddle * swell(flown, 0, 0.5, 1), headRoll: -lead * waddle * 0.8 * swell(flown, 0.15, 0.65, 1.15), headPitch: 0.1 * give * squash, leftLeg: reach, rightLeg: -reach,
    leftSwing: held[0] + arms, rightSwing: held[0] - arms, leftLift: held[1] + 0.12 * up, rightLift: held[1] + 0.12 * up, leftElbow: held[2] + 0.5 * hurry, rightElbow: held[2] + 0.5 * hurry,
  };
};

type Step = (beat: number, part: Part) => Stance;
/** Every step is danced to a count: whole numbers of `beat` are the beats of the music. */
const STEPS: readonly Step[] = [
  // Right angles, one joint a beat.
  (beat, { seed }) => {
    const arm = (salt: number) => clicks(beat, 1, seed + salt, 0.35);
    return { leftSwing: 0.5 + 0.5 * arm(1), leftElbow: 0.8 + 0.8 * arm(2), leftLift: 0.2, rightSwing: 0.5 + 0.5 * arm(3), rightElbow: 0.8 + 0.8 * arm(4), rightLift: 0.2, headYaw: 0.5 * arm(5), yaw: 0.3 * clicks(beat, 2, seed + 6, 0.4) };
  },
  // Foot to foot like a metronome, head left behind.
  (beat) => {
    const { index, flown, height, squash } = hopAt(beat, 1, 0.5);
    const lead = index % 2 ? 1 : -1;
    const tip = lerp(-lead, lead, smooth(flown));
    return { roll: 0.2 * tip, headRoll: -0.24 * tip, y: 0.05 * height, crouch: 0.16 * squash, ...bothArms(0.1, 0.55 + 0.2 * height, 0), leftLeg: Math.max(0, tip) * 0.2, rightLeg: Math.max(0, -tip) * 0.2 };
  },
  // The twist: hips one way, head the other, sinking and rising.
  (beat) => {
    const turn = Math.sin(Math.PI * beat);
    return { yaw: 0.6 * turn, headYaw: -0.6 * turn, crouch: 0.3 - 0.28 * Math.cos((Math.PI * beat) / 4), leftSwing: 0.7 * turn, rightSwing: -0.7 * turn, leftElbow: 1.3, rightElbow: 1.3, leftLift: 0.3, rightLift: 0.3 };
  },
  // Three bounces and one full spin.
  (beat, { side }) => {
    const count = beat % 4;
    const { height, squash } = hopAt(beat, 1, 0.6);
    const spun = smooth((count - 3) / 0.95);
    return { yaw: side * spun * 2 * Math.PI, y: 0.13 * height, crouch: 0.22 * squash, ...bothArms(0.2, count > 3 ? 1.5 : 0.7 + 0.5 * height, 0.2) };
  },
  // One arm conducts, one leg kicks out on the off beat.
  (beat, { side }) => {
    const kick = swell(beat % 2, 1, 1.25, 1.7);
    return { ...oneArm(side, 0.3, 2.2 + 0.4 * Math.sin(Math.PI * 2 * beat), 0.4), ...oneArm(side < 0 ? 1 : -1, 0.2, 0.4, 1.4), roll: side * 0.14 * kick, leftLeg: side < 0 ? 0 : kick * 0.8, rightLeg: side < 0 ? kick * 0.8 : 0, headPitch: 0.12 * swell(beat % 1, -0.1, 0.1, 0.5) };
  },
  // A step to the side and back, both arms swept along behind.
  (beat) => {
    const there = (index: number) => (Math.floor(index / 2) % 2 ? -1 : 1) * (index % 2 ? 1 : 0.35);
    const index = Math.floor(beat);
    const across = lerp(there(index - 1), there(index), smooth((beat % 1) / 0.55));
    return { x: 0.16 * across, y: 0.03 * swell(beat % 1, 0, 0.28, 0.55), roll: -0.1 * across, crouch: 0.12 + 0.16 * swell(beat % 1, 0.45, 0.65, 1), leftLift: 0.6 - 0.45 * across, rightLift: 0.6 + 0.45 * across, leftSwing: 0.3, rightSwing: 0.3, headYaw: 0.4 * across };
  },
  // A deep bow with the arms thrown back, then bolt upright with them flung up.
  (beat) => {
    const bowing = swell(beat % 2, -0.1, 0.55, 1.05);
    const up = swell(beat % 2, 0.95, 1.2, 1.9);
    return { lean: 0.55 * bowing - 0.12 * up, headPitch: 0.25 * bowing - 0.2 * up, y: 0.09 * up, stretch: 0.08 * up, ...bothArms(0.2 - 1 * bowing, 0.2 + 2.3 * up, 0) };
  },
  // Running flat out and getting nowhere.
  (beat) => {
    const stride = Math.sin(Math.PI * beat);
    return { leftLeg: 0.75 * stride, rightLeg: -0.75 * stride, leftSwing: -0.7 * stride + 0.3, rightSwing: 0.7 * stride + 0.3, leftElbow: 1.5, rightElbow: 1.5, leftLift: 0.12, rightLift: 0.12, lean: 0.1, y: 0.07 * Math.abs(Math.cos(Math.PI * beat)), headRoll: 0.1 * stride };
  },
  // Arms up, then dropping lower with every beat until it all springs back.
  (beat) => {
    const down = Math.floor(beat % 4) + click(beat % 1, 0.4) - 1;
    return { crouch: clamp(down * 0.24), ...bothArms(0.25, 2.5 - 0.5 * Math.max(0, down), 0), headRoll: 0.16 * (Math.floor(beat) % 2 ? 1 : -1) * click(beat % 1, 0.4) };
  },
];
const PHRASE = 4;
const CHANGEOVER = 0.5;
const FULL_TURN = 2 * Math.PI;
/** A dance is two steps a story keeps going back and forth between. A heavy heart barely marks the beat, and never spins. */
const danced = (part: Part): Stance => {
  const { at, take, vigour } = part;
  const beat = at * lerp(1.9, 2.7, another(take, 1));
  const first = Math.floor(take * STEPS.length);
  const second = (first + 1 + Math.floor(another(take, 2) * (STEPS.length - 1))) % STEPS.length;
  const phrase = Math.floor(beat / PHRASE);
  const danceAt = (inPhrase: number, when: number): Stance => {
    const { yaw = 0, ...step } = STEPS[inPhrase % 2 ? second : first]!(when, part);
    return { ...times(step, Math.min(1.1, 0.25 + vigour * 0.75)), yaw: vigour > 0.5 ? yaw - FULL_TURN * Math.round(yaw / FULL_TURN) : 0 };
  };
  const started = beat - phrase * PHRASE;
  const now = danceAt(phrase, beat);
  return phrase && started < CHANGEOVER ? between(danceAt(phrase - 1, phrase * PHRASE - 0.001), now, smooth(started / CHANGEOVER)) : now;
};

/** Arms that talk: each goes somewhere new, at its own times, and one always does less. */
const gesturing = ({ at, take, vigour, seed, side }: Part): Stance => {
  const arm = (salt: number, share: number) => {
    const place = (part: number) => (0.5 + 0.5 * clicks(at, 0.62 + 0.3 * another(take, salt), seed * 5 + take * 40 + salt * 11 + part, 0.32)) * share;
    return [0.15 + 0.85 * vigour * place(1), 0.1 + 0.75 * vigour * place(2), 1.5 * place(3)] as const;
  };
  return { ...oneArm(side, ...arm(1, 1)), ...oneArm(side < 0 ? 1 : -1, ...arm(2, 0.45)), headRoll: 0.09 * clicks(at, 0.8, seed + take), headPitch: 0.06 * clicks(at + 0.06, 0.62, seed + take * 9), lean: 0.04 * vigour * clicks(at, 1.3, seed + take * 3) };
};

/** The other moods already know what to do with their arms. */
const AT_EASE: ReadonlySet<Mood> = new Set(["happy", "calm", "proud", "sly"]);
const RESTING_ARMS: readonly Stance[] = [bothArms(0, 0.1), { leftSwing: 0.42, leftLift: -0.06, leftElbow: 1.35, rightSwing: 0, rightLift: 0.1 }, bothArms(-0.36, 0.06), { leftSwing: 0, leftLift: 0.14, rightSwing: 0.2, rightLift: 0.42, rightElbow: 1.2 }];
const atMouth = (side: -1 | 1): Stance => oneArm(side, 1.05, -0.2, 2);
/** Feet only ever kick up from the floor, or the seat would rise and fall with them. */
const sat = (kicking: number): Stance => ({ leftLeg: 1.54 + 0.24 * Math.max(0, kicking), rightLeg: 1.54 + 0.24 * Math.max(0, -kicking) });

export const PERFORMANCES: Record<Action, (part: Part) => Stance> = {
  stand: ({ take, mood }) => (AT_EASE.has(mood) ? pick(RESTING_ARMS, take) : {}),
  talk: gesturing,
  "walk-in": (part) => going(part, 0.35),
  walk: (part) => going(part, 0),
  run: (part) => going(part, 1),
  whisper: ({ at, side, seed }) => ({ ...atMouth(side), roll: -side * 0.1 * click(at, 0.5), headRoll: -side * 0.12, headYaw: side * (0.3 + 0.35 * -swell(sinceLast(at, 1.6, seed), 0, 0.12, 0.5)), crouch: 0.07 }),
  shrug: ({ sinceHit, side }) => {
    const up = sinceHit < 0 ? 0.15 * swell(sinceHit, -0.35, -0.1, 0) : click(sinceHit, 0.3) - click(sinceHit - 0.85, 0.7);
    return { ...bothArms(0.55 * up, 0.1 + 0.75 * up, 1.1 * up), stretch: 0.05 * up, headRoll: side * 0.2 * up, roll: -side * 0.05 * up };
  },
  point: ({ since, side, vigour, at, seed }) => {
    const out = click(since - 0.12, 0.3) - 0.35 * swell(since, 0, 0.09, 0.16);
    const jab = swell(sinceLast(at, 0.9, seed), 0, 0.07, 0.24) * vigour;
    return { ...oneArm(side, 0.75 * out + 0.12 * jab, 0.1 + 1.05 * out + 0.1 * jab, 0.7 * jab), roll: -side * (0.06 * out + 0.05 * jab), headYaw: side * 0.35 * click(since, 0.25), lean: 0.05 * out };
  },
  present: ({ since, side, at }) => {
    const open = click(since - 0.1, 0.55);
    return { ...oneArm(side, 0.45 * open, 0.1 + 1.05 * open, 0.35 * open), ...oneArm(side < 0 ? 1 : -1, -0.2 * open, 0.12, 0.6 * open), roll: side * 0.09 * open, headRoll: -side * 0.08 * open, headYaw: side * 0.4 * swell(at % 2.4, 0, 0.25, 1.2), crouch: 0.12 * swell(since, 0.1, 0.4, 0.9) };
  },
  cheer: ({ at, take, vigour, side }) => {
    const { height, squash, index } = hopAt(at, 0.52 + 0.12 * another(take, 3), 0.62);
    const pumped = oneArm(index % 2 ? 1 : -1, 0.2, 2.5, 0.9 * squash);
    return { y: 0.24 * vigour * height, crouch: 0.4 * squash * vigour, stretch: 0.07 * height, headPitch: -0.12, roll: (index % 2 ? 1 : -1) * 0.07 * height, ...pick([bothArms(0.2, 1.7 + 0.85 * height + 0.2 * vigour, 0.6 * squash), { ...bothArms(0.3, 0.9, 1.6), ...pumped }, { ...bothArms(-0.2, 0.3, 0.8), ...oneArm(side, 0.2, 2 + 0.7 * height, 0.8 * squash) }], take) };
  },
  wave: ({ at, side, take, vigour }) => {
    const flap = Math.sin(at * lerp(9, 15, take));
    const small = vigour < 0.6;
    return { ...oneArm(side, small ? 0.7 : 0.1, (small ? 0.9 : 2.25) + 0.3 * flap * Math.max(0.4, vigour), small ? 1 : 0), roll: -side * (0.06 + 0.03 * flap * vigour), headRoll: side * 0.12 };
  },
  clap: ({ at, take, mood, vigour }) => {
    const slow = mood === "sly" || mood === "angry" || mood === "tired" || mood === "sad";
    const every = slow ? 0.85 : lerp(0.2, 0.32, take);
    const phase = (at % every) / every;
    const apart = slow ? 1 - swell(phase, 0.55, 0.75, 1.05) : Math.abs(Math.cos(Math.PI * phase));
    return { ...bothArms(1.05, -0.36 + 0.42 * apart, 0.55), headPitch: 0.05 * (1 - apart), y: slow ? 0 : 0.03 * vigour * apart, roll: slow ? 0 : 0.04 * clicks(at, 0.7, take * 50) };
  },
  dance: danced,
  jump: ({ at, take, vigour, seed }) => {
    const { index, flown, height, squash } = hopAt(at, 0.66, 0.6);
    const higher = 0.65 + 0.7 * noise(index * 5.3 + seed + take * 60);
    return { y: 0.52 * vigour * higher * height, crouch: 0.55 * squash, stretch: 0.12 * swell(flown, 0, 0.12, 0.6), ...bothArms(0.1 - 0.4 * squash, 0.35 + 1.7 * swell(flown, -0.1, 0.35, 1.05), 0), leftLeg: 0.5 * height * noise(index + seed), rightLeg: 0.5 * height * noise(index + seed + 9), roll: 0.12 * height * (noise(index * 3 + seed) - 0.5) };
  },
  panic: ({ at, t, take, seed, side }) => {
    const looking = clicks(at, 0.42, seed + take * 30, 0.16);
    const { height } = hopAt(at, 0.19, 0.6);
    const flailing = 0.45 * Math.sin(t * 23 + seed);
    const legs = 0.4 * Math.sin(t * 17 + seed);
    return { headYaw: 0.75 * looking, yaw: 0.4 * clicks(at - 0.07, 0.42, seed + take * 30, 0.2), y: 0.07 * height, leftLeg: legs, rightLeg: -legs, ...pick([bothArms(0.2, 2.2 + flailing), { ...oneArm(side, 0.9, -0.15, 2.1), ...oneArm(side < 0 ? 1 : -1, 0.2, 2.1 + flailing) }, bothArms(1, -0.1 + 0.1 * flailing, 1.9 + 0.3 * flailing)], take) };
  },
  shiver: ({ t, at, seed }) => {
    const fit = 0.3 + 0.7 * swell(sinceLast(at, 0.95, seed), 0, 0.1, 0.6);
    return { x: 0.016 * fit * Math.sin(t * 58), roll: 0.012 * fit * Math.sin(t * 47), ...bothArms(0.75, -0.24, 1.7 + 0.07 * fit * Math.sin(t * 66)), headPitch: 0.12, headRoll: 0.035 * fit * Math.sin(t * 71), crouch: 0.16 + 0.05 * fit };
  },
  think: ({ at, since, side, seed, take }) => {
    const settled = click(since, 0.45);
    const tap = swell(sinceLast(at, 1.3, seed), 0, 0.06, 0.16);
    return { ...oneArm(side, settled * 0.95, -0.24 * settled, (1.95 - 0.25 * tap) * settled), ...oneArm(side < 0 ? 1 : -1, 0.5 * settled, -0.16 * settled, 1.5 * settled), headRoll: -side * (0.12 + 0.1 * clicks(at, 1.4, seed + take * 20, 0.6)), headYaw: side * 0.22 + 0.24 * clicks(at, 1.8, seed + take * 9, 0.7), headPitch: -0.09, roll: -side * 0.04 };
  },
  "look-up": ({ since, at }) => {
    const up = click(since - 0.08, 0.6);
    return { headPitch: -0.36 * up, lean: -0.13 * click(since - 0.22, 0.7), ...bothArms(-0.12 * up, 0.1 + 0.16 * up), headYaw: 0.12 * wave(at, 0.18) };
  },
  "look-down": ({ since }) => ({ headPitch: 0.36 * click(since - 0.05, 0.5), lean: 0.12 * click(since - 0.2, 0.7), ...bothArms(-0.18 * click(since - 0.25, 0.6), 0.1) }),
  nod: ({ at, vigour, take }) => {
    const nodding = sinceLast(at, 1.25, take * 30);
    return { headPitch: 0.04 + (0.17 + 0.12 * vigour) * (swell(nodding, 0, 0.1, 0.24) + 0.7 * swell(nodding, 0.24, 0.33, 0.48)), lean: 0.05 * swell(nodding, 0.05, 0.2, 0.6) };
  },
  refuse: ({ at, vigour, side, take }) => {
    const shaking = at % 1.7;
    return { headYaw: side * (0.25 + 0.3 * vigour) * Math.sin(shaking * 11) * (1 - smooth((shaking - 0.6) / 0.5)), yaw: -side * 0.3 * click(at, 0.4), headPitch: -0.08, ...pick([bothArms(0.8, -0.26, 1.35), oneArm(side, 0.75, 0.25, 0.9 + 0.2 * Math.sin(shaking * 11)), bothArms(-0.1, 0.35, 1.2)], take) };
  },
  laugh: ({ at, vigour, seed, take }) => {
    const fit = sinceLast(at, 1.25, seed + take * 9);
    const strength = (0.35 + 0.65 * swell(fit, -0.05, 0.14, 1.2)) * vigour;
    const ha = Math.abs(Math.sin(at * 14));
    return { headPitch: -0.1 - 0.2 * strength - 0.1 * strength * ha, lean: (take > 0.5 ? -0.2 : 0.3) * strength, crouch: 0.3 * strength * ha, headRoll: 0.14 * clicks(at, 0.8, seed), ...bothArms(0.75, -0.24, 1.35 - 0.12 * strength * ha) };
  },
  cry: ({ at, seed }) => {
    const sob = sinceLast(at, 1.45, seed);
    const gasp = 0.34 * (click(sob, 0.12) + click(sob - 0.17, 0.12) + click(sob - 0.34, 0.12)) * (1 - smooth((sob - 0.55) / 0.35));
    return { headPitch: 0.3 - 0.26 * gasp, stretch: 0.06 * gasp - 0.03, lean: 0.1 - 0.1 * gasp, ...bothArms(1, -0.28, 1.9), crouch: 0.1 + 0.05 * ring(sob - 0.8, 4, 4) };
  },
  sulk: ({ at, side, seed, take }) => {
    const kick = swell(sinceLast(at, 1.9, seed), 0.05, 0.22, 0.6);
    return { yaw: -side * 0.42 * click(at, 0.9), headPitch: 0.07, headRoll: side * 0.08, ...pick([bothArms(0.7, -0.26, 1.3), bothArms(-0.3, 0.05)], take), rightLeg: 0.4 * kick, leftLeg: 0, headYaw: side * 0.35 * swell(sinceLast(at, 2.6, seed + 3), 0.4, 0.6, 1.1) };
  },
  push: ({ sinceHit, side, at }) => {
    const wound = swell(sinceHit, -0.45, -0.12, 0.02);
    const shoved = click(sinceHit + 0.06, 0.22) * (1 - smooth((sinceHit - 0.3) / 0.5));
    const strain = sinceHit < 0 ? 0.025 * Math.sin(at * 30) : 0;
    return { x: side * (0.24 * shoved - 0.1 * wound), roll: -side * (0.2 * shoved - 0.1 * wound) + strain, ...oneArm(side, 0.5 + 0.3 * shoved, 0.65 + 0.75 * shoved - 0.3 * wound, 1.1 * wound), ...oneArm(side < 0 ? 1 : -1, 1.05, -0.2, 0.3 + wound), crouch: 0.25 * wound + 0.1, headYaw: side * 0.35 };
  },
  work: ({ at, seed, take, vigour }) => {
    const pausing = swell(sinceLast(at, 2.2, seed + take * 8), 0, 0.12, 0.7);
    const busy = 1 - pausing;
    const tapping = (offset: number) => Math.abs(Math.sin(at * lerp(11, 17, take) + offset)) * busy;
    return { leftSwing: 0.6, rightSwing: 0.6, leftLift: 0, rightLift: 0, leftElbow: 0.75 + 0.45 * tapping(0), rightElbow: 0.75 + 0.45 * tapping(1.6), headPitch: 0.2 * busy - 0.06 * pausing, headYaw: 0.45 * pausing * (take > 0.5 ? 1 : -1), lean: 0.09 * busy, crouch: 0.03 * vigour * tapping(0) };
  },
  eat: ({ at, side, vigour }) => {
    const bite = at % 1.1;
    const lifted = swell(bite, 0, 0.22, 0.55);
    const chewing = bite > 0.4 ? Math.abs(Math.sin(at * 14)) : 0;
    return { ...oneArm(side, 0.6 + 0.4 * lifted, -0.18 * lifted, 0.7 + 1.3 * lifted), headPitch: 0.16 * lifted * vigour + 0.05 * chewing, headRoll: 0.04 * chewing * side, lean: 0.07 * lifted };
  },
  sit: ({ at, seed, take, side }) => ({ ...sat(wave(at, 0.5, seed) * swell(sinceLast(at, 2.4, seed), 0, 0.4, 1.8)), ...pick([bothArms(0.45, 0.02, 0.5), bothArms(-0.45, 0.28), { ...bothArms(0.45, 0, 0.4), ...oneArm(side, 0.8, -0.2, 1.9) }], take), lean: take > 0.5 ? -0.08 : 0.04 }),
  sleep: ({ at, side, take }) => {
    const snore = at % 3.1;
    const drawn = swell(snore, 0, 1.3, 2.5);
    return { ...sat(0), headPitch: 0.14 - 0.14 * drawn, headRoll: side * (0.12 + 0.12 * take), stretch: 0.045 * drawn, roll: side * 0.05, ...bothArms(0.35, 0.02, 0.3), rightElbow: 0.3 + 0.5 * swell(snore, 2.5, 2.58, 2.9) };
  },
  "fall-over": ({ sinceHit, side, take }) => {
    const teetering = swell(sinceHit, -0.7, -0.08, 0.05);
    const landed = sinceHit - 0.42;
    const down = clamp(sinceHit / 0.42) ** 3;
    return { roll: side * (1.5 * down - 0.17 * teetering * Math.cos(sinceHit * 17) - 0.16 * Math.abs(ring(landed, 2.4, 6))), ...bothArms(0.1, 0.12 + 1.1 * teetering * Math.abs(Math.sin(sinceHit * 14)) + 1.4 * down - 0.5 * swell(landed, 0, 0.12, 0.6), 0), leftLeg: 0.5 * swell(landed, 0, 0.1, 0.45), rightLeg: -0.35 * swell(landed, 0.02, 0.14, 0.5), headRoll: side * 0.22 * swell(landed, -0.05, 0.05, 0.4), headYaw: take > 0.5 ? side * 0.4 * smooth((landed - 0.6) / 0.4) : 0 };
  },
  swim: ({ at }) => {
    const stroke = at % 1.15;
    const pull = swell(stroke, 0, 0.28, 0.75);
    return { y: 0.45 + 0.13 * swell(stroke, 0.1, 0.5, 1.15), lean: 0.42 - 0.14 * pull, headPitch: -0.24, ...bothArms(0.75 - 0.5 * pull, 0.3 + 1.25 * pull, 0.9 * (1 - pull)), leftLeg: 0.3 * Math.sin(at * 11), rightLeg: -0.3 * Math.sin(at * 11) };
  },
};
