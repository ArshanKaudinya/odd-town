/**
 * How one style moves. The director works out what happens; a style's manner decides how that feels in its own material,
 * such as paper hinges that click into place or a drawn body that overshoots.
 */
import type { Camera } from "./camera.ts";
import type { Pose, Role } from "./pose.ts";
import type { CastMember, Mood, Shot } from "./story-spec.ts";

export interface Moment {
  readonly t: number; readonly since: number; readonly sinceHit: number;
  /** 0 as the shot starts, 1 as it ends. */
  readonly progress: number;
  readonly shot: Shot; readonly shotIndex: number;
}
export interface Playing extends Moment { readonly role: Role; readonly mood: Mood; readonly member: CastMember;
  /** The pose the director gives this member `seconds` from now, before any manner. Never earlier than the cut. */
  readonly poseIn: (seconds: number) => Pose;
}
export interface Manner {
  readonly pose: (pose: Pose, playing: Playing) => Pose;
  readonly camera: (camera: Camera, moment: Moment) => Camera;
}
