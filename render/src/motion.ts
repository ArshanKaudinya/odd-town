/** How a thing on stage moves. Everything it does lands on the shot's hit word. */
import { spring } from "./acting.ts";
import type { Block } from "./design/block.ts";
import { clamp, noise, smooth } from "./geometry.ts";
import type { Motion } from "./story-spec.ts";

export interface Moment { readonly t: number; readonly since: number; readonly sinceHit: number; /** Height and depth of whatever it rests on. */ readonly perch: number; readonly perchDepth: number; /** Which way it leaves: -1 or 1. */ readonly side: -1 | 1; readonly height: number }
export interface Movement { readonly x: number; readonly y: number; readonly z: number; readonly yaw: number; readonly roll: number; readonly scale: number; /** Seconds since it broke apart; 0 while whole. */ readonly broken: number }
const STILL: Movement = { x: 0, y: 0, z: 0, yaw: 0, roll: 0, scale: 1, broken: 0 };
const GONE = 0.001;
const FALL_SECONDS = 0.32;
/** Falls for `FALL_SECONDS` and lands at 0 with one small bounce. */
const landing = (sinceLanding: number, from: number) => (sinceLanding < 0 ? from * (1 - clamp(1 + sinceLanding / FALL_SECONDS) ** 2) : Math.max(0, Math.sin(sinceLanding * 14)) * 0.16 * Math.exp(-sinceLanding * 9));

const TIP_SECONDS = 0.4;
/** How long after the hit word each of these meets the floor. */
export const MOTION_LANDS: Partial<Record<Motion, number>> = { "drop-in": 0, "tip-over": TIP_SECONDS, "fall-off": TIP_SECONDS, break: 0 };

const MOTIONS: Record<Motion, (moment: Moment) => Partial<Movement>> = {
  still: () => ({}),
  "pop-in": ({ sinceHit }) => ({ scale: Math.max(GONE, spring(sinceHit)) }),
  "drop-in": ({ sinceHit }) => ({ y: landing(sinceHit, 6), scale: sinceHit < -FALL_SECONDS ? GONE : 1 }),
  "slide-in": ({ sinceHit, side }) => ({ x: side * 6 * (1 - smooth((sinceHit + 0.35) / 0.55)) }),
  "tip-over": ({ sinceHit, side, height }) => { const k = sinceHit <= 0 ? 0 : clamp((sinceHit / TIP_SECONDS) ** 2); return { roll: -side * k * 1.5, x: side * k * height * 0.4, y: k >= 1 ? landing(sinceHit - TIP_SECONDS, 0) : 0 }; },
  "fall-off": ({ sinceHit, side, perch, perchDepth, height }) => { const k = Math.max(0, sinceHit); const out = clamp(k / 0.35); return { x: side * out * 0.35, z: out * (perchDepth / 2 + height * 0.6), y: k < TIP_SECONDS ? -perch * (k / TIP_SECONDS) ** 2 : -perch + landing(k - TIP_SECONDS, 0), roll: -side * Math.min(1.57, k * 4) }; },
  "fly-away": ({ sinceHit, side }) => { const k = Math.max(0, sinceHit); return { x: side * k * k * 1.6, y: k * k * 5, roll: -side * k * 0.9 }; },
  grow: ({ sinceHit }) => ({ scale: 0.5 + 0.9 * spring(sinceHit) }),
  shrink: ({ sinceHit }) => ({ scale: 1.15 - 0.75 * spring(sinceHit) }),
  spin: ({ t }) => ({ yaw: t * 2.4, y: 0.08 + Math.sin(t * 3) * 0.05 }),
  bounce: ({ t }) => ({ y: Math.abs(Math.sin(t * 6)) * 0.3 }),
  shake: ({ t, sinceHit }) => ({ roll: sinceHit < 0 ? 0 : Math.sin(t * 38) * 0.07, x: sinceHit < 0 ? 0 : Math.sin(t * 31) * 0.04 }),
  break: ({ sinceHit }) => ({ broken: Math.max(0, sinceHit) }),
  vanish: ({ sinceHit }) => ({ scale: sinceHit <= 0 ? 1 : Math.max(GONE, 1 - smooth(sinceHit / 0.25)) }),
};
/** Even a still thing breathes a little, so no picture ever freezes. */
export const move = (motion: Motion, moment: Moment): Movement => {
  const moved = { ...STILL, ...MOTIONS[motion](moment) };
  return { ...moved, roll: moved.roll + Math.sin(moment.t * 2.1) * 0.012 };
};

/** Where one block of a broken thing has flown, relative to where it belongs. */
export const fragmentAt = (block: Block, index: number, seconds: number): Pick<Block, "x" | "y" | "z" | "tilt"> => {
  if (seconds <= 0) return block;
  /** Splinters of a glass stay near where it fell; planks fly. */
  const force = clamp(3.2 * Math.max(block.width, block.height, block.depth), 0.3, 1);
  const outward = force * Math.sign(block.x || noise(index) - 0.5) * (0.8 + noise(index) * 1.6);
  return {
    x: block.x + outward * Math.min(seconds, 0.7), z: block.z + force * (noise(index + 9) - 0.2) * 1.6 * Math.min(seconds, 0.7),
    y: Math.max(0, block.y + force * (2 + noise(index + 5) * 2.2) * seconds - 5.5 * seconds * seconds), tilt: block.tilt + (noise(index + 3) - 0.5) * 9 * Math.min(seconds, 0.7),
  };
};
