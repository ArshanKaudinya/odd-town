/** What happens to a thing while people handle it. Each act takes it from wherever it was, and it stays where it ends up. */
import { clamp, lerp, smooth, type Vec3 } from "./geometry.ts";
import type { Deed } from "./story-spec.ts";

/** `x`, `y` and `z` are the middle of its underside. While somebody holds it, it is wherever their hand is. */
export interface Placement {
  readonly x: number; readonly y: number; readonly z: number; readonly roll: number; readonly scale: number;
  /** Seconds since it broke apart; 0 while whole. */ readonly broken: number;
  readonly holder: string; /** Seconds it has been in that hand. */ readonly heldFor: number;
  readonly moved: boolean;
  /** Seconds since it met the floor or was broken, and below zero while it is still in the air. Left out for whatever never fell. */ readonly landed?: number;
}
export const resting = ([x, y, z]: Vec3, roll = 0): Placement => ({ x, y, z, roll, scale: 1, broken: 0, holder: "", heldFor: 0, moved: false });
export const inHandOf = (holder: string): Placement => ({ ...resting([0, 0, 0]), holder, heldFor: Infinity });

/** One act on one thing, once the stage is set. */
export interface Happening {
  readonly at: number; readonly does: Deed; readonly who: string; readonly to: string;
  /** Which way a push sends it, over the floor. */ readonly away: readonly [x: number, z: number];
  /** Where it leaves whatever it rests on. */ readonly edge: Vec3;
  /** Where it goes when somebody puts it down, and how it lies there. */ readonly slot: Vec3; readonly slotRoll: number;
  /** Where the hand is as it lets go. */ readonly release: Vec3;
  /** Whoever or whatever it is thrown at. A person catches it, and it is gone inside a thing. */ readonly catcher?: { readonly at: Vec3; readonly person: boolean };
}
export interface Body { readonly width: number; readonly height: number; readonly breaks: boolean }

/** How long a hand stays on what it pushes. */
export const SLIDE = 0.34;
const TEETER = 0.16;
export const FLIGHT = 0.55;
/** A little slower than life, so that the eye can follow. */
const GRAVITY = 6.2;
const fallFrom = (height: number) => Math.max(0.18, Math.sqrt((2 * Math.max(0, height)) / GRAVITY));
/** Whatever is held, in the air or already on the floor only slides when it is pushed. */
const canFallOff = ({ holder, y, landed }: Placement) => !holder && y >= 0.05 && landed === undefined;
/** The underside of a thing as a hand lets go of it. */
const droppedFrom = ([, y]: Vec3, { height }: Body) => Math.max(0, y - height * 0.5);

const falling = (from: Placement, [dx, dz]: readonly [number, number], since: number, { width, breaks }: Body): Placement => {
  const seconds = fallFrom(from.y);
  const way = Math.sign(dx) || 1;
  const landed = since - seconds;
  if (landed < 0) return { ...from, landed, x: from.x + dx * since, z: from.z + dz * since, y: from.y - (GRAVITY / 2) * since ** 2 * (from.y / Math.max(from.y, (GRAVITY / 2) * seconds ** 2)), roll: from.roll - way * since * 2.6 };
  const down = { ...from, landed, x: from.x + dx * seconds, z: from.z + dz * seconds };
  if (breaks) return { ...down, y: 0, roll: 0, broken: landed + 0.001 };
  const hop = Math.abs(Math.sin(landed * 8)) * Math.min(0.4, from.y * 0.5) * Math.exp(-landed * 3.4);
  const rolled = 1 - Math.exp(-landed * 3);
  return { ...down, x: down.x + dx * 0.4 * rolled, z: down.z + dz * 0.4 * rolled, y: (width / 2) * rolled + hop, roll: -way * lerp(seconds * 2.6, Math.PI / 2, rolled) };
};

const after = (before: Placement, { does, who, to, away, edge, slot, slotRoll, release, catcher }: Happening, since: number, body: Body): Placement => {
  const loose: Placement = { ...before, holder: "", moved: true };
  /** Whoever gets hold of a thing ends its fall. */
  const caught: Placement = { ...before, moved: true, landed: undefined };
  switch (does) {
    case "tap": return before.holder ? before : { ...loose, x: before.x + away[0] * 0.025 * smooth(since / 0.15), z: before.z + away[1] * 0.025 * smooth(since / 0.15), roll: before.roll + Math.sin(since * 20) * 0.2 * Math.exp(-4.5 * since) };
    case "push-off": {
      if (!canFallOff(before)) return { ...loose, x: before.x + away[0] * 0.6 * smooth(since / 0.4), z: before.z + away[1] * 0.6 * smooth(since / 0.4) };
      const slid = smooth(since / SLIDE);
      const tipping = clamp((since - SLIDE) / TEETER);
      const way = Math.sign(away[0]) || 1;
      const leaving = { ...loose, x: lerp(before.x, edge[0], slid), z: lerp(before.z, edge[2], slid), roll: -way * 0.45 * tipping ** 2 };
      return since < SLIDE + TEETER ? leaving : falling(leaving, [away[0] * 0.55, away[1] * 0.55], since - SLIDE - TEETER, body);
    }
    case "pick-up": return { ...caught, holder: who, heldFor: since };
    case "give": return to ? { ...caught, holder: to, heldFor: since } : before;
    case "put-down": return { ...loose, landed: undefined, x: slot[0], y: slot[1], z: slot[2], roll: slotRoll };
    case "drop": { const [x, , z] = release; return falling({ ...loose, x, y: droppedFrom(release, body), z }, [0, 0.12], since, body); }
    case "throw": {
      const [x, y, z] = release;
      const k = clamp(since / FLIGHT);
      const goal: Vec3 = catcher?.at ?? [x + (away[0] || 1) * 3.4, 0.9, z + 0.2];
      const flying = { ...loose, landed: since - FLIGHT, x: lerp(x, goal[0], k), y: lerp(y, goal[1], k) + Math.sin(k * Math.PI) * 0.35, z: lerp(z, goal[2], k), roll: since * 9 };
      if (since < FLIGHT) return flying;
      if (catcher && !catcher.person) return { ...flying, scale: 0 };
      return to ? { ...caught, holder: to, heldFor: Infinity } : falling(flying, [away[0], 0], since - FLIGHT, body);
    }
    /** The pieces of what was still falling go on down. */
    case "smash": return { ...loose, y: (before.landed ?? 0) < 0 ? Math.max(0, before.y - (GRAVITY / 2) * since ** 2) : before.y, broken: since + 0.001, landed: since };
    case "eat": return { ...before, moved: true, scale: before.scale * (1 - Math.min(3, Math.floor(since / 0.3) + 1) / 3) };
    default: return before;
  }
};

/** These put an end to whatever a thing was doing. The others happen on top of it: a tap does not stop a fall. */
const STOPS: ReadonlySet<Deed> = new Set(["pick-up", "give", "put-down", "drop", "throw", "smash"]);

/** Where a thing is at `t`, given where it was when the shot began. A thing that broke or is gone stays that way. */
export const placementAt = (start: Placement, happenings: readonly Happening[], body: Body, t: number): Placement => {
  const happening = happenings.at(-1);
  if (!happening) return start;
  const { at, does, to } = happening;
  const beforeAt = (moment: number) => placementAt(start, happenings.slice(0, -1), body, moment);
  if (t <= at) return beforeAt(t);
  const stops = STOPS.has(does) && (does !== "give" || to !== "");
  const before = beforeAt(stops ? at : t);
  return before.broken || before.scale < 0.01 ? beforeAt(t) : after(before, happening, t - at, body);
};
