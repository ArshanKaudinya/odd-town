/** What a paper person does beyond the shared pose. The manner works it out; the puppet shows it. */
import type { Performer } from "../../director.ts";
import type { Pose } from "../../pose.ts";
import type { Mood } from "../../story-spec.ts";
import type { Grasp } from "./bodies.ts";

export interface Feeling { readonly from: Mood; readonly to: Mood; /** From 0 to 1. */ readonly arrived: number }
export interface PaperPose extends Pose { readonly paper: {
  /** Radians the head has spun on its pin on the way to a new face. */
  readonly spin: number;
  readonly feeling: Feeling;
  /** The face that is printed on the side being shown. */
  readonly face: Mood;
  readonly hands: readonly [Grasp, Grasp];
  /** Radians the tail swings. */
  readonly wag: number;
} }
const isPaper = (pose: Pose): pose is PaperPose => "paper" in pose;
/** Passers-by are posed without a manner. */
export const paperOf = ({ pose, mood }: Performer): Omit<PaperPose["paper"], "feeling"> => (isPaper(pose) ? pose.paper : { spin: 0, face: mood, hands: ["relaxed", "relaxed"], wag: 0 });
export const feelingOf = (pose: Pose) => (isPaper(pose) ? pose.paper.feeling : undefined);
