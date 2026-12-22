/** What a drawn body shows beyond the shared pose. The manner works it out; the figure draws it. */
import type { Performer } from "../../director.ts";
import type { Vec2 } from "../../geometry.ts";
import type { Pose } from "../../pose.ts";
import type { Mood } from "../../story-spec.ts";

export type Grasp = "relaxed" | "open" | "point" | "fist";
/** A face on its way from one mood to another. The eyes change first, then the brows, then the mouth; past 1 is an overshoot. */
export interface Change { readonly from: Mood; readonly to: Mood; readonly eyes: number; readonly brows: number; readonly mouth: number }
export interface Nuance {
  readonly t: number;
  readonly change: Change;
  /** 0 to 1: eyes squeezed shut, as before a shock or in a belly laugh. */
  readonly squeeze: number;
  /** -1 is a small round mouth, 1 a wide one: the shape of the syllable being said. */
  readonly syllable: number;
  /** How far loose ends trail behind the head, sideways and up, in head widths. */
  readonly drag: Vec2;
  /** -1 hangs down, 1 stands on end. */
  readonly perk: number;
  /** Radians the tail swings. */
  readonly wag: number;
  /** Metres the hips are pushed to a side by the leg that carries the weight. */
  readonly hips: number;
  readonly hands: readonly [Grasp, Grasp];
  /** Metres each foot is lifted in a step. */
  readonly steps: Vec2;
}
export interface NuancedPose extends Pose { readonly nuance: Nuance }
export const isNuanced = (pose: Pose): pose is NuancedPose => "nuance" in pose;

const plain = (mood: Mood): Nuance => ({
  t: 0, change: { from: mood, to: mood, eyes: 1, brows: 1, mouth: 1 }, squeeze: 0, syllable: 0, drag: [0, 0], perk: 0, wag: 0, hips: 0, hands: ["relaxed", "relaxed"], steps: [0, 0],
});
/** Passers-by are posed without a manner. */
export const nuanceOf = ({ pose, mood }: Performer): Nuance => (isNuanced(pose) ? pose.nuance : plain(mood));
