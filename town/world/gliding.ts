/** Where the town has somebody can change from one picture to the next, when they make way for others. They are seen to go there. */
import type { Pose } from "../../render/src/pose.ts";

/** What nobody covers between two pictures: this many metres, and this many more a second. */
const [LEAPS, AT_MOST] = [0.35, 16];
/** Somebody this much further on has not walked there: the picture went elsewhere, or time did. */
const ELSEWHERE = 14;
/** Seconds until most of the way is behind them. */
const GLIDES_FOR = 0.28;
const FORGETS_AFTER = 0.5;
interface Known { readonly x: number; readonly z: number; readonly behindX: number; readonly behindZ: number; readonly at: number }

export const createGliding = () => {
  let known = new Map<string, Known>();
  let now = 0;
  return <T extends { readonly key: string; readonly id: string; readonly pose: Pose }>(people: readonly T[], seconds: number, /** They really are that fast. */ flying: ReadonlySet<string>): readonly T[] => {
    now += seconds;
    const next = new Map<string, Known>();
    const seen = people.map((one): T => {
      const { key, id, pose: { x, z } } = one;
      const before = known.get(key);
      let [behindX, behindZ] = [0, 0];
      if (before && now - before.at < FORGETS_AFTER) {
        const left = Math.exp(-seconds / GLIDES_FOR);
        [behindX, behindZ] = [before.behindX * left, before.behindZ * left];
        const [dx, dz] = [before.x - x, before.z - z];
        const far = Math.hypot(dx, dz);
        if (!flying.has(id) && far > LEAPS + AT_MOST * seconds && far < ELSEWHERE) { behindX += dx; behindZ += dz; }
        if (Math.hypot(behindX, behindZ) < 0.01) [behindX, behindZ] = [0, 0];
      }
      next.set(key, { x, z, behindX, behindZ, at: now });
      return behindX || behindZ ? { ...one, pose: { ...one.pose, x: x + behindX, z: z + behindZ } } : one;
    });
    known = next;
    return seen;
  };
};
