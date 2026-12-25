/** Where the town has somebody can change from one picture to the next, when they make way for others. They are seen to go there. */
import { clamp } from "../drawing/geometry.ts";
import type { Pose } from "../drawing/pose.ts";

/** What nobody covers between two pictures: this many metres, and this many more a second. */
const [LEAPS, AT_MOST] = [0.35, 16];
/** Somebody this much further on has not walked there: the picture went elsewhere, or time did. */
const ELSEWHERE = 14;
/** Seconds until most of the way is behind them. */
const GLIDES_FOR = 0.28;
const FORGETS_AFTER = 0.5;
/** Radians a second. */
const TURNS_AT_MOST = 7;
interface Known { readonly x: number; readonly z: number; readonly behindX: number; readonly behindZ: number; readonly behindYaw: number; readonly yaw: number; readonly led: Led; readonly at: number }
/** Whose word they go by just now: that of whoever walks them, of a scene or of the town. */
export type Led = "hand" | "scene" | "town";

export const createGliding = () => {
  let known = new Map<string, Known>();
  let now = 0;
  return <T extends { readonly key: string; readonly id: string; readonly pose: Pose; readonly led: Led }>(people: readonly T[], seconds: number, /** They really are that fast. */ flying: ReadonlySet<string>): readonly T[] => {
    now += seconds;
    const next = new Map<string, Known>();
    const seen = people.map((one): T => {
      const { key, id, led, pose: { x, z, yaw } } = one;
      const before = known.get(key);
      let [behindX, behindZ, behindYaw] = [0, 0, 0];
      if (before && now - before.at < FORGETS_AFTER) {
        const left = Math.exp(-seconds / GLIDES_FOR);
        [behindX, behindZ, behindYaw] = [before.behindX * left, before.behindZ * left, before.behindYaw - clamp(before.behindYaw * (1 - left), -TURNS_AT_MOST * seconds, TURNS_AT_MOST * seconds)];
        /** The shorter way round, and only once. */
        if (before.led !== led) behindYaw += Math.atan2(Math.sin(before.yaw - yaw), Math.cos(before.yaw - yaw));
        const [dx, dz] = [before.x - x, before.z - z];
        const far = Math.hypot(dx, dz);
        if (!flying.has(id) && far > LEAPS + AT_MOST * seconds && far < ELSEWHERE) { behindX += dx; behindZ += dz; }
        if (Math.hypot(behindX, behindZ) < 0.01) [behindX, behindZ] = [0, 0];
        if (Math.abs(behindYaw) < 0.01) behindYaw = 0;
      }
      next.set(key, { x, z, behindX, behindZ, behindYaw, yaw, led, at: now });
      return behindX || behindZ || behindYaw ? { ...one, pose: { ...one.pose, x: x + behindX, z: z + behindZ, yaw: yaw + behindYaw } } : one;
    });
    known = next;
    return seen;
  };
};
