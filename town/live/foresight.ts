/** Shows one's own character do as it is told at once. The town, which everybody shares, hears of it a moment later, and once it has caught up it is right again. */
import { alongTheWay, paceOf } from "../src/day.ts";
import { onGround, type Spot, WALKABLE } from "../src/street.ts";
import { onTheWayFor, type Scene } from "../src/town.ts";
import type { Whoabouts } from "../world/staging.ts";

export interface Way { readonly x: number; readonly z: number }
/** How far ahead somebody who is steered is sent, so that they go on while the town hears of the next bit, and from what share of it on. */
const [REACH, RENEWED] = [22, 0.6];
/** This near to the edge of the ground one goes along it. */
const EDGE = 0.25;
/** Seconds between two things the town is told, because everybody hears each of them. */
const TOLD_EVERY = 1.1;
/** As a cosine: a turn smaller than this can wait until the next bit. */
const SAME_WAY = 0.995;
/** Seconds the town has to catch up, and metres it may be off by then. */
const [CAUGHT_UP_WITHIN, CLOSE] = [5, 0.4];

interface Leg { readonly from: Spot; readonly to: Spot; readonly began: number; readonly seconds: number }
const spotOn = ({ from, to, began, seconds }: Leg, time: number): Spot => (time >= began + seconds ? to : alongTheWay(from, to, Math.max(0, (time - began) / seconds)));
const legTo = (from: Spot, to: Spot, began: number): Leg => ({ from, to, began, seconds: Math.max(0.01, onTheWayFor(from, to)) });
/** Where somebody gets who goes on that way: to the edge of the ground, and from there along it. */
export const reached = (from: Way, { x, z }: Way): Spot => {
  const edge = z > 0 ? onGround(from.x, WALKABLE.front + 99).z : onGround(from.x, -99).z;
  const room = Math.abs(z) < 0.05 ? Infinity : (edge - from.z) / z;
  if (room < EDGE) return onGround(from.x + Math.sign(Math.abs(x) < 0.3 ? 0 : x) * REACH, from.z);
  const far = Math.min(REACH, room);
  return onGround(from.x + x * far, from.z + z * far);
};

/** `tell` sends one's own character somewhere for everybody, and answers whether it was taken. */
export const createForesight = (tell: (to: Way) => Promise<boolean>) => {
  let leg: Leg | undefined;
  let way: Way | undefined;
  /** What the town still has to hear, and when it last heard something. */
  let untold: Spot | undefined;
  let toldAt = -Infinity;
  /** When the character was last told something, so that whatever the town had it do before is over. */
  let decidedAt = -Infinity;
  let here: Spot | undefined;
  const drop = () => { [leg, way, untold] = [undefined, undefined, undefined]; };
  const set = (to: Spot, time: number) => { if (!here || here.inside) return false; leg = legTo(here, to, time); decidedAt = time; return true; };
  const pass = (time: number) => {
    if (!untold || time - toldAt < TOLD_EVERY) return;
    const to = untold;
    [untold, toldAt] = [undefined, time];
    void tell({ x: to.x, z: to.z }).then((isTaken) => { if (!isTaken && !way) drop(); });
  };
  return {
    /** Somebody pressed the ground. */
    walkTo: (to: Way, time: number) => { const spot = onGround(to.x, to.z); way = undefined; set(spot, time); untold = spot; toldAt = -Infinity; pass(time); },
    /** They were told to do something over there, which the town already knows of. */
    expectAt: (to: Way, time: number) => { way = undefined; untold = undefined; set({ ...to, inside: false }, time); },
    /** Which way the keys point now, along the road and out from the houses, with a length of one. */
    steer: (next: Way | undefined, time: number) => {
      const before = way;
      way = next;
      if (!next) {
        if (!before || !here) return;
        const stop = onGround(here.x, here.z);
        if (set(stop, time)) untold = stop;
      } else if (!before || !leg || before.x * next.x + before.z * next.z < SAME_WAY || time - leg.began > leg.seconds * RENEWED) {
        const to = here && reached(here, next);
        if (to && (!leg || Math.hypot(to.x - leg.to.x, to.z - leg.to.z) > 0.05) && set(to, time)) untold = to;
      }
    },
    /** What is to be seen of the town, with one's own character ahead of it. */
    ahead: (places: readonly Whoabouts[], scenes: readonly Scene[], own: string, time: number): { readonly places: readonly Whoabouts[]; readonly scenes: readonly Scene[] } => {
      const known = places.find(({ resident }) => resident.id === own);
      if (!known) { here = undefined; drop(); return { places, scenes }; }
      const scene = scenes.find(({ script }) => script.cast.includes(own));
      /** Nobody walks out on others, and what they were told to do has begun. */
      if (scene && (scene.script.cast.length > 1 || scene.from > decidedAt)) drop();
      pass(time);
      if (leg) {
        const isOver = time > leg.began + leg.seconds;
        const isBehind = known.walking !== undefined || Math.hypot(known.spot.x - leg.to.x, known.spot.z - leg.to.z) > CLOSE;
        if (isOver && !way && !untold && (!isBehind || time - Math.max(toldAt, leg.began + leg.seconds) > CAUGHT_UP_WITHIN)) drop();
      }
      if (!leg) { here = known.spot; return { places, scenes }; }
      const { from, to, began, seconds } = leg;
      here = spotOn(leg, time);
      const share = Math.min(1, (time - began) / seconds);
      const one: Whoabouts = {
        ...known, scene: undefined, spot: here, since: share < 1 ? time - began : time - began - seconds, says: undefined, pastime: { action: "stand", mood: "happy", told: "is out and about", ...(known.pastime.holds && { holds: known.pastime.holds }) },
        walking: share < 1 ? { from, to, share, ...paceOf(from, to, seconds) } : undefined,
      };
      return { places: places.map((other) => (other === known ? one : other)), scenes: scenes.filter((other) => other !== scene) };
    },
    drop,
    /** Where they can be seen while the town has not caught up. */
    spot: () => (leg ? here : undefined),
  };
};
export type Foresight = ReturnType<typeof createForesight>;
