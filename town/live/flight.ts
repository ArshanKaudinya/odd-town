/** Up and down for whoever has wings. */
import { clamp } from "../../render/src/geometry.ts";
import { FASTEST, LEVELS } from "../src/footing.ts";
import type { Powers } from "../src/shop.ts";
import { ON_FOOT, type Paces } from "./walker.ts";

/** Metres a second, and how eagerly the last bit is climbed. */
const [CLIMBS, EASES] = [7, 3.4];
/** Metres. Above this nothing stands in the way, and below that somebody is as good as on the ground. */
const [ROOFS, LANDED] = [7.4, 0.25];
/** Without hurrying, in shares of the fastest run. */
const GLIDES = 0.8;

export const risen = (height: number, to: number, seconds: number) => { const next = height + clamp((to - height) * EASES, -CLIMBS, CLIMBS) * seconds; return Math.abs(to - next) < 0.01 ? to : next; };
export const isOverRoofs = (height: number) => height > ROOFS;
export const isUp = (height: number) => height > LANDED;
export const higher = (level: number) => LEVELS.find((one) => one > level + 0.1) ?? LEVELS.at(-1)!;
export const pacesOf = ({ pace, flight }: Powers, height: number): Paces =>
  flight && isUp(height) ? { strolls: FASTEST * GLIDES, runs: FASTEST * flight * 0.95 } : { strolls: ON_FOOT.strolls * pace, runs: ON_FOOT.runs * pace };
