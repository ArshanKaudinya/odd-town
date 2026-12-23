/** Turning something flat: it follows part of the way, then flips over to its back so fast that nobody sees its edge. */
import { clamp, smooth } from "../../geometry.ts";

/** Up to here a sheet turns gently with whoever is on it, and leans away from the lens by no more than `FURTHEST`. */
const HOLDS = 1.8;
const FURTHEST = 0.6;
/** The turn on which it goes over, in between the two. */
const FLIPS = 0.3;
/** Nearer to edge-on than this it looks like a splinter, and somebody may stand like that for a whole shot, so it jumps across. */
const EDGE = 0.6;
export const wrapped = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));

interface Shown { /** How far the sheet itself is turned from the lens. */ readonly angle: number; readonly back: boolean }
/** `turn` is how far somebody is turned from the lens. */
export const flipped = (turn: number): Shown => {
  const [away, side] = [Math.abs(wrapped(turn)), wrapped(turn) < 0 ? -1 : 1];
  const rests = (angle: number) => (angle / HOLDS) * FURTHEST;
  const over = away <= HOLDS ? rests(away) : away >= HOLDS + FLIPS ? Math.PI - rests(((Math.PI - away) / (Math.PI - HOLDS - FLIPS)) * HOLDS) : FURTHEST + smooth((away - HOLDS) / FLIPS) * (Math.PI - 2 * FURTHEST);
  const back = over > Math.PI / 2;
  const visible = back ? Math.max(over, Math.PI / 2 + EDGE) : Math.min(over, Math.PI / 2 - EDGE);
  return { angle: side * visible, back };
};
/** How far a head is turned from the lens. Whoever faces it shows their face, however far they look round: only a whole body turns away. */
export const headTurn = (body: number, onNeck: number) => (flipped(body).back ? body + onNeck : clamp(body + onNeck, -HOLDS, HOLDS));
