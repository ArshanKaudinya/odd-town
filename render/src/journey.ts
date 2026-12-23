/** What happens to a thing while people handle it. Each act takes it from wherever it was, and it stays where it ends up. */
import { clamp, lerp, smooth, type Vec3 } from "./geometry.ts";
import type { Deed } from "./story-spec.ts";

/** `x`, `y` and `z` are the middle of its underside. While somebody holds it, it is wherever their hand is. */
export interface Placement {
  readonly x: number; readonly y: number; readonly z: number; readonly roll: number; readonly scale: number;
  /** Seconds since it broke apart; 0 while whole. */ readonly broken: number;
  readonly holder: string; /** Seconds it has been in that hand. */ readonly heldFor: number;
  readonly moved: boolean;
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
/** How long after the act itself the thing meets the floor, for the sound of it. */
export const landsAfter = (does: Deed, height: number): number | undefined =>
  does === "push-off" ? SLIDE + TEETER + fallFrom(height) : does === "drop" ? fallFrom(height) : does === "smash" ? 0.01 : undefined;

const falling = (from: Placement, [dx, dz]: readonly [number, number], since: number, { width, breaks }: Body): Placement => {
  const seconds = fallFrom(from.y);
  const way = Math.sign(dx) || 1;
  if (since < seconds) return { ...from, x: from.x + dx * since, z: from.z + dz * since, y: from.y - (GRAVITY / 2) * since ** 2 * (from.y / Math.max(from.y, (GRAVITY / 2) * seconds ** 2)), roll: from.roll - way * since * 2.6 };
  const landed = { ...from, x: from.x + dx * seconds, z: from.z + dz * seconds };
  const after = since - seconds;
  if (breaks) return { ...landed, y: 0, roll: 0, broken: after + 0.001 };
  const hop = Math.abs(Math.sin(after * 8)) * Math.min(0.4, from.y * 0.5) * Math.exp(-after * 3.4);
  const rolled = 1 - Math.exp(-after * 3);
  return { ...landed, x: landed.x + dx * 0.4 * rolled, z: landed.z + dz * 0.4 * rolled, y: (width / 2) * rolled + hop, roll: -way * lerp(seconds * 2.6, Math.PI / 2, rolled) };
};

const after = (before: Placement, { does, who, to, away, edge, slot, slotRoll, release, catcher }: Happening, since: number, body: Body): Placement => {
  const loose: Placement = { ...before, holder: "", moved: true };
  switch (does) {
    case "tap": return before.holder ? before : { ...loose, x: before.x + away[0] * 0.025 * smooth(since / 0.15), z: before.z + away[1] * 0.025 * smooth(since / 0.15), roll: before.roll + Math.sin(since * 20) * 0.2 * Math.exp(-4.5 * since) };
    case "push-off": {
      if (before.holder || before.y < 0.05) return { ...loose, x: before.x + away[0] * 0.6 * smooth(since / 0.4), z: before.z + away[1] * 0.6 * smooth(since / 0.4) };
      const slid = smooth(since / SLIDE);
      const tipping = clamp((since - SLIDE) / TEETER);
      const way = Math.sign(away[0]) || 1;
      const leaving = { ...loose, x: lerp(before.x, edge[0], slid), z: lerp(before.z, edge[2], slid), roll: -way * 0.45 * tipping ** 2 };
      return since < SLIDE + TEETER ? leaving : falling(leaving, [away[0] * 0.55, away[1] * 0.55], since - SLIDE - TEETER, body);
    }
    case "pick-up": return { ...before, holder: who, heldFor: since, moved: true };
    case "give": return to ? { ...before, holder: to, heldFor: since, moved: true } : before;
    case "put-down": return { ...loose, x: slot[0], y: slot[1], z: slot[2], roll: slotRoll };
    case "drop": { const [x, y, z] = release; return falling({ ...loose, x, y: Math.max(0, y - body.height * 0.5), z }, [0, 0.12], since, body); }
    case "throw": {
      const [x, y, z] = release;
      const k = clamp(since / FLIGHT);
      const goal: Vec3 = catcher?.at ?? [x + (away[0] || 1) * 3.4, 0.9, z + 0.2];
      const flying = { ...loose, x: lerp(x, goal[0], k), y: lerp(y, goal[1], k) + Math.sin(k * Math.PI) * 0.35, z: lerp(z, goal[2], k), roll: since * 9 };
      if (since < FLIGHT) return flying;
      if (catcher && !catcher.person) return { ...flying, scale: 0 };
      return to ? { ...before, holder: to, heldFor: Infinity, moved: true } : falling(flying, [away[0], 0], since - FLIGHT, body);
    }
    case "smash": return { ...loose, broken: since + 0.001 };
    case "eat": return { ...before, moved: true, scale: before.scale * (1 - Math.min(3, Math.floor(since / 0.3) + 1) / 3) };
    default: return before;
  }
};

/** Where a thing is at `t`, given where it was when the shot began. A thing that broke or is gone stays that way. */
export const placementAt = (start: Placement, happenings: readonly Happening[], body: Body, t: number): Placement =>
  happenings.reduce((placement, happening) => (t <= happening.at || placement.broken || placement.scale < 0.01 ? placement : after(placement, happening, t - happening.at, body)), start);
