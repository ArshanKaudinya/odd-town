/** What a cube body shows beyond the shared pose. The manner works it out; the figure moves it. */
import type { Pose } from "../../pose.ts";

export interface LivelyPose extends Pose { /** Radians the tail swings. */ readonly wag: number }
/** Passers-by are posed without a manner. */
export const wagOf = (pose: Pose): number => ("wag" in pose ? (pose as LivelyPose).wag : 0);
