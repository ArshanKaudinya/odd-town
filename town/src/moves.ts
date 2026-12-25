/** Movements as data: how a body is held at a few moments, with everything in between worked out. Whoever writes a scene can make up new ones, so there is nothing people cannot be made to do. */
import { asId, list, number, oneOf, record } from "./reading.ts";

export const MOVE_NAMES = [
  "punch", "uppercut", "kick", "block", "dodge", "guard", "karate", "reel-back",
  "hug", "high-five", "handshake", "kneel", "offer", "accept", "bow", "tickle", "pat", "waltz", "blow-kiss", "arm-wrestle",
  "spin", "backflip", "cartwheel", "handstand", "moonwalk", "breakdance", "twist", "robot-dance", "headbang", "air-guitar", "chicken-dance", "worm", "catwalk", "conga",
  "push-up", "star-jump", "stretch", "yoga", "flex", "salute", "facepalm", "stomp", "tantrum", "faint", "yawn", "sneeze", "zombie", "tiptoe", "sing",
  "throw", "catch", "juggle", "drink", "eat-up", "read", "write", "knock", "pull-rope", "fish", "row", "swing", "dig", "hammer", "drum", "strum", "conduct", "paint", "peer", "bounce", "toast", "swoon",
  "floss", "disco-point", "tap-dance", "limbo", "hula", "squat-kick", "ballet-leap", "dab", "stadium-wave", "tada", "curtsy", "air-drums",
  "crab-walk", "frog-hop", "kangaroo", "penguin", "elephant", "monkey", "seal", "bull-charge",
  "belly-flop", "cannonball", "slow-motion", "aeroplane", "air-swim", "mime-box", "windy-walk", "sleepwalk", "dizzy", "evil-laugh", "shiver", "statue", "hiccup",
  "rock-paper-scissors", "tug-of-war",
] as const;
export type MoveName = (typeof MOVE_NAMES)[number];
export const MOUTHS = ["smile", "flat", "round", "grin", "frown"] as const;

type Two = readonly [number, number];
/** How somebody is held at one moment. Whatever is left out is as when they just stand there. Angles are in radians, distances in metres for somebody of ordinary height. */
export interface Frame {
  /** From 0 to 1 within the move. */ readonly at: number;
  /** The whole body: forward, sideways, round itself, and head over heels in turns (1 is a somersault forward, -1 one backward). */ readonly lean?: number; readonly roll?: number; readonly turn?: number; readonly flip?: number;
  readonly up?: number; readonly side?: number; /** Towards whoever they do it with, or to the front. */ readonly ahead?: number;
  /** 0 stands, 1 squats. */ readonly crouch?: number; /** -0.4 is flat and wide, 0.5 tall and thin. */ readonly stretch?: number;
  /** Swing to the front, then lift to the side. 1.57 is level and 3 straight up. */ readonly leftArm?: Two; readonly rightArm?: Two;
  /** Left then right: how far each is folded or swung to the front. */ readonly elbows?: Two; readonly legs?: Two;
  /** Turned, bent forward, tilted. */ readonly head?: readonly [number, number, number];
  readonly mouth?: (typeof MOUTHS)[number]; /** 0 is shut. */ readonly eyes?: number; /** Up for wonder, below 0 for anger. */ readonly brows?: number;
}
export interface Move {
  readonly id: string; /** How long it takes once. */ readonly seconds: number; readonly frames: readonly Frame[];
  /** Metres between the two of them, for what is done to somebody. */ readonly near?: number;
  /** What the other one does meanwhile, and when that begins, from 0 to 1. */ readonly answer?: { readonly move: MoveName; readonly at: number };
}

const [SHORTEST, LONGEST] = [0.2, 4];
export const MOST_FRAMES = 12;
const LIMITS = { lean: [-1.6, 1.6], roll: [-1.6, 1.6], turn: [-12.6, 12.6], flip: [-2, 2], up: [0, 3], side: [-1.2, 1.2], ahead: [-1.2, 1.2], crouch: [0, 1], stretch: [-0.4, 0.5], eyes: [0, 1.4], brows: [-1, 1] } as const satisfies Partial<Record<keyof Frame, Two>>;
const within = (value: unknown, [least, most]: Two): number | undefined => { const given = number(value, Number.NaN); return Number.isFinite(given) ? Math.min(most, Math.max(least, given)) : undefined; };
const [ARM, ELBOW, LEG, NECK]: readonly Two[] = [[-1.6, 3.2], [0, 2.6], [-1.6, 1.9], [-1.2, 1.2]];
const several = (value: unknown, limits: Two, count: number) => { const all = list(value).slice(0, count).map((one) => within(one, limits)); return all.length === count && all.every((one) => one !== undefined) ? all : undefined; };
const frameFrom = (value: unknown, nth: number, count: number): Frame => {
  const loose = record(value);
  const read = {
    ...Object.fromEntries(Object.entries(LIMITS).map(([key, limits]) => [key, within(loose[key], limits)])),
    leftArm: several(loose.leftArm, ARM!, 2), rightArm: several(loose.rightArm, ARM!, 2), elbows: several(loose.elbows, ELBOW!, 2), legs: several(loose.legs, LEG!, 2), head: several(loose.head, NECK!, 3),
    mouth: MOUTHS.find((one) => one === loose.mouth),
  };
  return { ...(Object.fromEntries(Object.entries(read).filter(([, one]) => one !== undefined)) as Omit<Frame, "at">), at: within(loose.at, [0, 1]) ?? nth / Math.max(1, count - 1) };
};
/** Reads a movement somebody made up. One without at least two moments is none. */
export const readMove = (value: unknown): Move | undefined => {
  const { id, seconds, frames, near } = record(value);
  const given = list(frames).slice(0, MOST_FRAMES);
  const [name, close] = [asId(id), within(near, [0.3, 3])];
  if (!name || given.length < 2) return undefined;
  return { id: name, seconds: within(seconds, [SHORTEST, LONGEST]) ?? 1, frames: given.map((one, i) => frameFrom(one, i, given.length)).sort((a, b) => a.at - b.at), ...(close !== undefined && { near: close }) };
};
/** One the town knows, or one that came along with a scene. */
export type AnyMove = MoveName | Move;
export const moveNamed = (name: unknown, made: readonly Move[] = []): AnyMove | undefined => { const id = asId(name); return made.find((one) => one.id === id) ?? (MOVE_NAMES.includes(id as never) ? oneOf(MOVE_NAMES, id, "spin") : undefined); };
