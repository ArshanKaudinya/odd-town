/** Turning something flat: it follows part of the way, then flips over to its back so fast that nobody sees its edge. */
import { smooth } from "../../geometry.ts";

/** Up to here a sheet turns gently with whoever is on it, and leans away from the lens by no more than `FURTHEST`. */
const HOLDS = 1.45;
const FURTHEST = 0.6;
/** The turn on which it goes over, in between the two. */
const FLIPS = 0.34;
/** Nearer to edge-on than this it is a line, so it jumps across. */
const EDGE = 0.24;
export const wrapped = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));

export interface Shown { /** How far the sheet itself is turned from the lens. */ readonly angle: number; readonly back: boolean }
/** `turn` is how far somebody is turned from the lens. */
export const flipped = (turn: number): Shown => {
  const [away, side] = [Math.abs(wrapped(turn)), wrapped(turn) < 0 ? -1 : 1];
  const rests = (angle: number) => (angle / HOLDS) * FURTHEST;
  const over = away <= HOLDS ? rests(away) : away >= HOLDS + FLIPS ? Math.PI - rests(((Math.PI - away) / (Math.PI - HOLDS - FLIPS)) * HOLDS) : FURTHEST + smooth((away - HOLDS) / FLIPS) * (Math.PI - 2 * FURTHEST);
  const back = over > Math.PI / 2;
  const visible = back ? Math.max(over, Math.PI / 2 + EDGE) : Math.min(over, Math.PI / 2 - EDGE);
  return { angle: side * visible, back };
};
