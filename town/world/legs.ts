/** How legs fold under a body, worked out without drawing anything. */
import { clamp, lerp, smooth, type Vec2 } from "../../render/src/geometry.ts";
import { CROUCH_DEPTH, type Pose } from "../../render/src/pose.ts";
import { ANKLE } from "./anatomy.ts";

/** Turned about the hip and about the knee, in radians to the back. `reach` is how far below the hips its foot is. */
export interface Leg { readonly thigh: number; readonly knee: number; readonly reach: number }
export interface Legs { /** How high the hips are. */ readonly hips: number; readonly folded: number; readonly standing: number; readonly each: readonly [Leg, Leg] }

/** Knees fold as far as the hips come down, so that feet stay where they are. */
export const legsOf = (hip: number, { crouch, legs }: Pick<Pose, "crouch" | "legs">): Legs => {
  const [leg, half] = [hip - ANKLE, (hip - ANKLE) / 2];
  const folded = Math.acos(clamp((leg - hip * CROUCH_DEPTH * crouch) / leg, 0.05, 1));
  const isLow = smooth((crouch - 0.4) / 0.2);
  const one = (swing: number): Leg => {
    const thigh = -swing - folded;
    const lifted = Math.max(0, -swing) * 1.15 + (swing > 1 ? 0.12 : 0);
    /** Close to the ground, a leg that is in front or behind still has its foot on it. */
    const kneeling = Math.acos(clamp(2 * Math.cos(folded) - Math.cos(thigh), -1, 1)) - thigh;
    const knee = lerp(folded * 2 + lifted, kneeling, isLow);
    return { thigh, knee, reach: half * (Math.cos(thigh) + Math.cos(thigh + knee)) };
  };
  const each = [one(legs[0]), one(legs[1])] as const;
  const standing = 1 - smooth((Math.max(...legs.map(Math.abs)) - 0.95) / 0.3);
  return { hips: lerp(hip, Math.max(...each.map(({ reach }) => reach)) + ANKLE, standing), folded, standing, each };
};
/** Where a foot is, with the middle of the ground under somebody as [0, 0]. */
export const footOf = (hip: number, { hips, each }: Legs, i: 0 | 1): Vec2 => {
  const [half, { thigh, knee }] = [(hip - ANKLE) / 2, each[i]];
  return [hips - half * (Math.cos(thigh) + Math.cos(thigh + knee)), -half * (Math.sin(thigh) + Math.sin(thigh + knee))];
};
