/** A pose as a flat list of numbers, so that whole performances can be added together, mixed and compared. */
import { lerp } from "../../geometry.ts";
import type { Pose } from "../../pose.ts";
import type { BodyPart, CastMember } from "../../story-spec.ts";

const PARTS_OF = {
  x: ["sideways"], y: ["up"], z: ["forward"], yaw: ["turn"], roll: ["tip"], lean: ["lean"], headYaw: ["head-turn"], headRoll: ["head-tilt"], headPitch: ["head-nod"], crouch: ["crouch"], stretch: ["stretch"],
  leftSwing: ["near-arm-forward", "far-arm-forward"], leftLift: ["near-arm-out", "far-arm-out"], leftElbow: ["near-elbow", "far-elbow"],
  rightSwing: ["near-arm-forward", "far-arm-forward"], rightLift: ["near-arm-out", "far-arm-out"], rightElbow: ["near-elbow", "far-elbow"],
  leftLeg: ["near-leg", "far-leg"], rightLeg: ["near-leg", "far-leg"],
} as const satisfies Record<string, readonly BodyPart[]>;
export type Channel = keyof typeof PARTS_OF;
export type FullStance = Record<Channel, number>;
export type Stance = Partial<FullStance>;
const CHANNELS = Object.keys(PARTS_OF) as Channel[];
export const ARMS: ReadonlySet<Channel> = new Set(["leftSwing", "leftLift", "leftElbow", "rightSwing", "rightLift", "rightElbow"]);

export const stanceOf = ({ leftArm, rightArm, elbows, legs, x, y, z, yaw, roll, lean, headYaw, headRoll, headPitch, crouch, stretch }: Pose): FullStance => ({
  x, y, z, yaw, roll, lean, headYaw, headRoll, headPitch, crouch, stretch,
  leftSwing: leftArm[0], leftLift: leftArm[1], leftElbow: elbows[0], rightSwing: rightArm[0], rightLift: rightArm[1], rightElbow: elbows[1], leftLeg: legs[0], rightLeg: legs[1],
});
export const inStance = (pose: Pose, { leftSwing, leftLift, leftElbow, rightSwing, rightLift, rightElbow, leftLeg, rightLeg, ...body }: FullStance): Pose =>
  ({ ...pose, ...body, leftArm: [leftSwing, leftLift], rightArm: [rightSwing, rightLift], elbows: [leftElbow, rightElbow], legs: [leftLeg, rightLeg] });

/** Written or not, these are only ever added to: they say how far a body has moved from its spot. */
export const DISPLACED: ReadonlySet<Channel> = new Set(["x", "y", "z"]);
/** The channels a style must leave to the story. Whoever carries something keeps their arms where the director put them. */
export const writtenBy = ({ beats = [], holds }: CastMember): ReadonlySet<Channel> => {
  const parts = new Set<BodyPart>(beats.map(({ part }) => part));
  return new Set(CHANNELS.filter((channel) => !DISPLACED.has(channel) && ((holds && ARMS.has(channel)) || PARTS_OF[channel].some((part) => parts.has(part)))));
};
export const except = (stance: Stance, channels: ReadonlySet<Channel>): Stance => Object.fromEntries(Object.entries(stance).filter(([channel]) => !channels.has(channel as Channel)));

export const plus = (stance: FullStance, ...changes: readonly Stance[]): FullStance => {
  const sum = { ...stance };
  for (const change of changes) for (const channel of Object.keys(change) as Channel[]) sum[channel] += change[channel]!;
  return sum;
};
export const times = (stance: Stance, amount: number): Stance => Object.fromEntries(Object.entries(stance).map(([channel, value]) => [channel, value * amount]));
export const mix = (from: FullStance, to: FullStance, amount: number): FullStance => {
  const mixed = { ...from };
  for (const channel of CHANNELS) mixed[channel] = lerp(from[channel], to[channel], amount);
  return mixed;
};
/** Like `mix`, for stances that leave things out: those are at 0. */
export const between = (from: Stance, to: Stance, amount: number): Stance => {
  const mixed: Stance = times(from, 1 - amount);
  for (const channel of Object.keys(to) as Channel[]) mixed[channel] = (mixed[channel] ?? 0) + to[channel]! * amount;
  return mixed;
};
export const bothArms = (swing: number, lift: number, elbow = 0): Stance => ({ leftSwing: swing, leftLift: lift, leftElbow: elbow, rightSwing: swing, rightLift: lift, rightElbow: elbow });
/** One arm by side: -1 is the left. */
export const oneArm = (side: -1 | 1, swing: number, lift: number, elbow = 0): Stance => (side < 0 ? { leftSwing: swing, leftLift: lift, leftElbow: elbow } : { rightSwing: swing, rightLift: lift, rightElbow: elbow });
