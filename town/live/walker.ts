/** One's own character on foot. It gets going and slows down, and turns through a curve, whatever the keys do. */
import { clamp } from "../drawing/geometry.ts";
import { FASTEST, FASTEST_EVER } from "../src/footing.ts";
import type { Point, Terrain } from "../world/terrain.ts";
import type { Wish } from "../world/world.ts";

/** How somebody gets about. */
export interface Gait {
  /** Metres a second. */ readonly strolls: number; readonly runs: number; /** Metres a second, each second. */ readonly getsGoing: number; readonly slowsDown: number;
  /** Radians a second, and how eagerly the last bit is turned. */ readonly turnsAtMost: number; readonly turns: number; /** The share of their speed that is left while they turn right round. */ readonly slowest: number;
}
export const ON_FOOT: Gait = { strolls: 3.6, runs: FASTEST * 0.95, getsGoing: 16, slowsDown: 17.5, turnsAtMost: 8.5, turns: 11, slowest: 0.22 };
/** Radians off their way from which somebody slows down to turn. */
const SLOWS_FROM = 1.1;
/** Nobody gets through anything between two pictures. */
const STRIDE = 0.12;
/** A corner on the way is passed this closely. */
const [ROUNDS_CORNERS, ARRIVED] = [0.45, 0.06];
/** Seconds without getting any nearer. */
const GIVES_UP_AFTER = 0.8;
/** Further than this they run. */
const RUNS_FROM = 9;
/** Down a slide: metres a second gained each second for each metre down in a metre on, and how far and how quickly one can lean to either side. */
const [GAINS, LEANS_TO, LEANS] = [13, 0.62, 2.2];

export const turnedTo = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from));

export const createWalker = (start: Point, facing = 0) => {
  let [x, z, heading, speed, vx, vz] = [start.x, start.z, facing, 0, 0, 0];
  let way: readonly Point[] = [];
  /** The way they turn to while they stand. */
  let turnsTo: number | undefined;
  let [nearest, stuckFor, neverRuns] = [Infinity, 0, false];
  let gait = ON_FOOT;
  const halt = () => { way = []; };
  return {
    now: () => ({ x, z, heading, vx, vz }),
    isUnderWay: () => way.length > 0,
    /** Where they come to a stop if they are told nothing else. */
    stopsAt: (): Point => { const on = speed ** 2 / (2 * gait.slowsDown); return { x: x + Math.sin(heading) * on, z: z + Math.cos(heading) * on }; },
    goal: () => way.at(-1),
    /** Along these corners, to the last of them, at a run if that is far and nobody would mind. */
    follow: (next: readonly Point[], strolls = false) => { way = next; neverRuns = strolls; turnsTo = undefined; [nearest, stuckFor] = [Infinity, 0]; },
    halt,
    /** Turns on the spot, a little with every step. */
    turn: (to: number) => { turnsTo = to; },
    /** Carried there by something else. */
    put: (at: Point, faces: number) => { turnsTo = undefined; [x, z, heading, speed, vx, vz] = [at.x, at.z, faces, 0, 0, 0]; },
    /** Steps aside without turning. */
    shift: (dx: number, dz: number, terrain: Pick<Terrain, "settle">) => { ({ x, z } = terrain.settle({ x: x + dx, z: z + dz })); },
    /** Goes on for so many seconds, and answers how many metres that was. */
    step: (wish: Wish | undefined, seconds: number, terrain: Pick<Terrain, "settle" | "slideAt">, now: Gait = ON_FOOT): number => {
      gait = now;
      const { strolls, runs, getsGoing, slowsDown, turnsAtMost, turns, slowest } = gait;
      const slide = terrain.slideAt({ x, z });
      if (wish || slide) { halt(); turnsTo = undefined; }
      if (slide && seconds > 0) {
        const { dx, dz, drops } = slide;
        const before = { x, z };
        speed = Math.min(FASTEST_EVER, speed + (GAINS * drops + 1) * seconds);
        heading += turnedTo(heading, Math.atan2(dx, dz)) * (1 - Math.exp(-turns * seconds));
        const asked = wish ? wish.x * -dz + wish.z * dx : 0;
        const [leaning, most] = [(x - slide.x) * -dz + (z - slide.z) * dx, LEANS * seconds];
        /** Whoever comes onto it at its edge is not thrown to the middle. */
        const aside = leaning + clamp(clamp(leaning + asked * most, -LEANS_TO, LEANS_TO) - leaning, -most, most);
        const far = speed * seconds;
        x = slide.x + dx * far - dz * aside; z = slide.z + dz * far + dx * aside;
        [vx, vz] = [(x - before.x) / seconds, (z - before.z) / seconds];
        return far;
      }
      const next = way[0];
      const ahead = next && Math.hypot(next.x - x, next.z - z);
      if (next && ahead !== undefined) {
        stuckFor = ahead < nearest - 0.02 ? 0 : stuckFor + seconds;
        nearest = Math.min(nearest, ahead);
        if (ahead < (way.length > 1 ? ROUNDS_CORNERS : ARRIVED) || stuckFor > GIVES_UP_AFTER) { way = stuckFor > GIVES_UP_AFTER ? [] : way.slice(1); [nearest, stuckFor] = [Infinity, 0]; }
      }
      const to = way[0];
      const left = to ? way.reduce((sum, one, i) => sum + Math.hypot(one.x - (i ? way[i - 1]!.x : x), one.z - (i ? way[i - 1]!.z : z)), 0) : 0;
      const [dx, dz] = to ? [to.x - x, to.z - z] : [wish?.x ?? 0, wish?.z ?? 0];
      const long = Math.hypot(dx, dz);
      const isGoing = long > 0.02;
      const top = to ? Math.min(!neverRuns && (left > RUNS_FROM || speed > strolls + 0.4) ? runs : strolls, Math.sqrt(2 * slowsDown * 0.45 * left)) : (wish?.runs ? runs : strolls) * Math.min(1, long);
      const turn = isGoing ? turnedTo(heading, Math.atan2(dx, dz)) : turnsTo === undefined ? 0 : turnedTo(heading, turnsTo);
      if (turn) heading += clamp(turn * (1 - Math.exp(-turns * seconds)), -turnsAtMost * seconds, turnsAtMost * seconds);
      const off = Math.abs(turn);
      const wanted = isGoing ? top * (off < SLOWS_FROM ? 1 : Math.max(slowest, 1 - (off - SLOWS_FROM) / 1.2)) : 0;
      speed += clamp(wanted - speed, -slowsDown * seconds, getsGoing * seconds);
      const far = speed * seconds;
      const before = { x, z };
      for (let gone = 0; gone < far; gone += STRIDE) {
        const by = Math.min(STRIDE, far - gone);
        ({ x, z } = terrain.settle({ x: x + Math.sin(heading) * by, z: z + Math.cos(heading) * by }));
      }
      const moved = Math.hypot(x - before.x, z - before.z);
      /** Being let out of something they stood in is no walk. */
      const real = moved > far ? far / moved : 1;
      if (seconds > 0) [vx, vz] = [((x - before.x) / seconds) * real, ((z - before.z) / seconds) * real];
      /** Whoever runs into a wall is as fast as they get along it. */
      if (far > 0) speed = Math.min(speed, moved / seconds + getsGoing * seconds);
      return moved;
    },
  };
};
export type Walker = ReturnType<typeof createWalker>;
