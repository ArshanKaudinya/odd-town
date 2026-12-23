/** Keeps feet on the floor: folds each leg between the hip, wherever the body has taken it, and the spot its foot stands on. */
import { clamp, smooth } from "../../geometry.ts";
import { CROUCH_DEPTH, type Pose } from "../../pose.ts";
import { CUBE, LEG } from "./proportions.ts";

const LENGTH = LEG.length * CUBE;
/** Swung this far, a leg is stuck out in front by someone who sits, and its foot points up with it. */
const SEATED = 1.15;
export const isSeated = ({ legs }: Pick<Pose, "legs">) => legs.every((swing) => swing > 1);
/** Lifts the legs of someone who sits, so that their heels lie on the seat and not in it. */
const HEEL = 3.4 * CUBE;

/** Turns about x in radians, 0 hanging straight down and minus going forward. `hip` is in metres, in the frame the feet stand in. */
export interface Footing { readonly hip: readonly [x: 0, y: number, z: number]; readonly thigh: number; readonly shin: number; readonly sole: number }
export const footingOf = ({ lean, crouch, legs }: Pick<Pose, "lean" | "crouch" | "legs">, side: 0 | 1): Footing => {
  const swing = legs[side];
  const raised = LENGTH * (1 - CROUCH_DEPTH * crouch);
  const hip = [0, raised * Math.cos(lean), raised * Math.sin(lean)] as const;
  const seated = smooth((swing - 0.85) / (SEATED - 0.85));
  const foot = { y: LENGTH - LENGTH * Math.cos(swing) - seated * (LENGTH - hip[1] - HEEL), z: LENGTH * Math.sin(swing) + seated * hip[2] };
  const [down, forward] = [hip[1] - foot.y, foot.z - hip[2]];
  const reach = clamp(Math.hypot(down, forward), LENGTH * 0.12, LENGTH * 0.999);
  const towards = Math.atan2(forward, down);
  /** Knees only ever bend forwards. */
  const fold = Math.acos(reach / LENGTH);
  return { hip, thigh: -(towards + fold), shin: -(towards - fold), sole: -swing * (seated + (1 - seated) * 0.45) };
};
