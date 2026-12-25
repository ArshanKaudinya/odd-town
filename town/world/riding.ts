/** Sitting on somebody or something that goes somewhere. */
import { clamp, compose, lerp, smooth, translate } from "../../render/src/geometry.ts";
import { headTransform, type Pose, type Role } from "../../render/src/pose.ts";
import type { ThingDesign } from "../../render/src/design/thing.ts";
import { MOUNTS, type Cue, type Step } from "../src/script.ts";
import type { Place } from "./blocking.ts";

export interface Ride { readonly who: string; readonly on: string; /** They leap up between these two. */ readonly from: number; readonly sits: number; readonly until: number }
const GETS_OFF: ReadonlySet<Step["kind"]> = new Set(["move", "arrive", "leave", "brawl", "give", "ride"]);
/** Whoever sits on a thing takes it along wherever they go. Off somebody's head they climb when they have to be elsewhere. */
export const getsOff = (step: Step, who: string, isOnThing: boolean) => "who" in step && step.who === who && (isOnThing ? step.kind === "ride" : GETS_OFF.has(step.kind) || (step.kind === "perform" && step.with !== undefined));
export const ridesOf = (cues: readonly Cue[], isThing: (id: string) => boolean): readonly Ride[] => cues.flatMap(({ step, from }, i): Ride[] =>
  (step.kind === "ride" ? [{ who: step.who, on: step.on, from, sits: from + MOUNTS, until: cues.slice(i + 1).find((cue) => getsOff(cue.step, step.who, isThing(step.on)))?.from ?? Infinity }] : []));

/** How deep somebody sits in what they ride, as a share of its height, and how high they leap to get there. */
const [SITS_AT, LEAP] = [0.82, 0.55];
const [ASTRIDE, REINS]: readonly (readonly [number, number])[] = [[1.42, 1.42], [1.05, 0.16]];
interface Seat extends Place { readonly y: number; readonly yaw: number }
export const onHead = ({ build }: Pick<Role, "build">, pose: Pose): Seat => { const top = compose(headTransform(build, pose), translate(0, build.headHeight * Math.max(0.9, build.crown * 0.94), 0)); return { x: top[3]!, y: top[7]!, z: top[11]!, yaw: pose.yaw }; };
export const onThing = ({ height }: Pick<ThingDesign, "height">, { x, z, yaw }: Place & { readonly yaw: number }, floor: number): Seat => ({ x, z, yaw, y: floor + height * SITS_AT });
/** Things that are longer than they are deep go lengthwise. */
export const lengthwise = ({ width, depth }: Pick<ThingDesign, "width" | "depth">) => (width > depth * 1.2 ? -Math.PI / 2 : 0);
/** Gets up there in one leap, and then sits. `speed` is how fast it goes, which shakes them. */
export const seated = (pose: Pose, { build }: Pick<Role, "build">, seat: Seat, into: number, { from, sits }: Pick<Ride, "from" | "sits">, { speed, t, keepsArms }: { readonly speed: number; readonly t: number; readonly keepsArms: boolean }): Pose => {
  const k = smooth(clamp((into - from) / (sits - from)));
  if (k <= 0) return pose;
  const shakes = Math.abs(Math.sin(t * 9)) * 0.05 * Math.min(1, speed / 2);
  const mixed = (a: readonly [number, number], b: readonly [number, number]) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)] as const;
  return {
    ...pose, x: lerp(pose.x, seat.x, k), z: lerp(pose.z, seat.z, k), y: lerp(pose.y, seat.y - build.hip * pose.size + shakes, k) + 4 * k * (1 - k) * LEAP, yaw: pose.yaw + Math.atan2(Math.sin(seat.yaw - pose.yaw), Math.cos(seat.yaw - pose.yaw)) * k,
    crouch: lerp(pose.crouch, 0, k), legs: [...mixed(pose.legs, ASTRIDE!)], ...(!keepsArms && { leftArm: [...mixed(pose.leftArm, REINS!)], rightArm: [...mixed(pose.rightArm, REINS!)] }),
  };
};
