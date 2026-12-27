/** Through the air: up and down for as long as it is asked for, over whatever stands in the way, and softly onto the ground. Everybody's page works it out alike, from how high somebody is headed. */
import { clamp } from "../drawing/geometry.ts";
import { CEILING, FASTEST } from "../src/footing.ts";
import type { Powers } from "../src/shop.ts";
import type { Clearance } from "../world/skyline.ts";
import type { Point, Terrain } from "../world/terrain.ts";
import { ON_FOOT, type Gait } from "./walker.ts";

/** Metres above the streets, and how fast that changes, in metres a second. */
export interface Loft { altitude: number; climbs: number; /** Not on their feet. */ isAloft: boolean }

/** Metres a second. */
const [RISES, SINKS] = [7, 7.5];
/** How eagerly the last bit is climbed, and how quickly they get up to speed. Together they never swing past where they are headed. */
const [EASES, PICKS_UP] = [1.8, 7.5];
/** Metres a second at which somebody comes out of what they turned out to be in. */
const COMES_OUT = 18;
/** Metres under the ground that somebody aims for, so that they touch it with a little speed left. */
const TOUCHES_DOWN = 0.5;
/** Metres. Nobody flies lower over the ground than this. */
export const LOWEST = 1;
/** Seconds of the way ahead that has to be clear. */
const LOOKS_AHEAD = [0.1, 0.4, 0.8, 1.2] as const;
/** A leap in metres a second, and how high above the ground it takes them, over the roofs. */
export const TAKE_OFF = { climbs: 6.5, metres: 11 } as const;
/** Metres that somebody still climbs or sinks for each metre a second, once nobody asks for it any more. */
const CARRIES_ON = 0.25;

const ON_THE_WING = { strolls: FASTEST * 0.8, getsGoing: 11, slowsDown: 7, turnsAtMost: 2.9, turns: 4.5, slowest: 0.5 } as const;
export const gaitOf = ({ pace, flight }: Powers, isAloft: boolean): Gait => (isAloft ? { ...ON_THE_WING, runs: FASTEST * (flight ?? 1) * 0.95 } : { ...ON_FOOT, strolls: ON_FOOT.strolls * pace, runs: ON_FOOT.runs * pace });

/** Where they come to rest if they let go now. */
export const restsAt = ({ altitude, climbs }: Loft) => Math.round(Math.min(CEILING, altitude + climbs * CARRIES_ON) * 10) / 10;
interface Air { readonly clearance: Clearance; readonly ground: Pick<Terrain, "heightAt"> }
/** Goes on for so many seconds towards `to`, or down to the ground without it. `heads` is which way they are off, in metres a second. Answers whether they have just touched the ground. */
export const soar = (one: Loft, to: number | undefined, at: Point, heads: Point, { clearance, ground }: Air, seconds: number): boolean => {
  const floor = ground.heightAt(at);
  if (!one.isAloft) { [one.altitude, one.climbs] = [floor, 0]; return false; }
  const clear = clearance(at);
  const canStand = clear <= floor;
  const isComingDown = to === undefined && canStand;
  let wanted = isComingDown ? floor - TOUCHES_DOWN : Math.max(to ?? clear, clear + LOWEST);
  if (!isComingDown) for (const ahead of LOOKS_AHEAD) wanted = Math.max(wanted, clearance({ x: at.x + heads.x * ahead, z: at.z + heads.z * ahead }) + LOWEST);
  one.climbs += (clamp((wanted - one.altitude) * EASES, -SINKS, RISES) - one.climbs) * (1 - Math.exp(-seconds * PICKS_UP));
  one.altitude += one.climbs * seconds;
  if (one.altitude < clear) one.altitude = Math.max(floor, Math.min(clear, one.altitude + COMES_OUT * seconds));
  if (!isComingDown || one.altitude > floor) return false;
  [one.altitude, one.climbs, one.isAloft] = [floor, 0, false];
  return true;
};
