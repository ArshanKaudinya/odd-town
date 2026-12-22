/** Finds where a pose puts every joint on the card, and bends the body along a line of action between them. In metres at the body's own size. */
import type * as THREE from "three";
import { apply, clamp, lerp, smooth, type Vec2, type Vec3 } from "../../geometry.ts";
import { armTransform, bodyTransform, CROUCH_DEPTH, handAt, headTransform, type Build, type Pose } from "../../pose.ts";
import { areaAround, flattener, type Area } from "./card.ts";
import type { Nuance } from "./nuance.ts";
import { bent, type Warp } from "./pen.ts";

/** How a body is turned: `turn` is -1 to 1 towards a side, `facing` is 1 towards the viewer and -1 away. `side` is where lopsided things go, the same for a whole shot. */
export interface Bearing { readonly turn: number; readonly facing: number; readonly side: -1 | 1 }
export const bearingAt = (angle: number, yaw: number): Bearing => ({ turn: Math.sin(angle), facing: Math.cos(angle), side: yaw < 0 ? -1 : 1 });

interface Limb { readonly points: readonly Vec2[]; readonly end: Vec2; /** The way its last bone points. */ readonly heading: number; readonly closer: number }
export interface Arm extends Limb { readonly side: -1 | 1; readonly towardsViewer: boolean }
export interface Leg extends Limb { readonly side: -1 | 1; /** 1 when the sole faces the viewer, as in sitting on the floor. */ readonly soleShown: number }
export interface Skeleton {
  /** Takes the upright drawing of a body to where the pose has it. */
  readonly spine: Warp;
  readonly head: { readonly at: Vec2; readonly turn: number; readonly scale: Vec2 };
  readonly arms: readonly Arm[]; readonly legs: readonly Leg[];
  readonly area: Area;
  /** How far the card must come forward to keep whatever reaches out over the floor from sinking into it. */
  readonly advance: number;
}

const SIDES = [-1, 1] as const;
const ANKLE = 0.035;
const SLACK = 0.055;
/** Small bounces lift the heels; anything higher leaves the floor. */
const TIPTOE = 0.07;
/** Up to this lean a body bends at the hips over its feet. Beyond it, it topples in one piece. */
const TOPPLING = [0.6, 1.25] as const;
const SITTING = [0.8, 1.25] as const;
const ramp = (value: number, [from, to]: readonly [number, number]) => smooth((value - from) / (to - from));

/** Two bones with a soft joint between them. */
const jointed = (from: Vec2, joint: Vec2, to: Vec2): Vec2[] => {
  const along = (a: Vec2, b: Vec2, k: number): Vec2 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
  return [from, ...bent(along(from, joint, 0.35), joint, along(joint, to, 0.65)), to];
};
const headingOf = (from: Vec2, to: Vec2) => Math.atan2(-(to[0] - from[0]), to[1] - from[1]);

export interface Stance { readonly build: Build; readonly pose: Pose; readonly nuance: Nuance; readonly bearing: Bearing; /** Living things are solid, so they can't bend; their arms start this far under the surface. */ readonly solid: { readonly tucked: number } | undefined }
export const skeletonOf = (lens: THREE.PerspectiveCamera, { build, pose, nuance, bearing, solid }: Stance): Skeleton => {
  const { size, stretch } = pose;
  const { hip, neck } = build;
  const { turn, facing } = bearing;
  const flatten = flattener(lens, [pose.x, pose.y, pose.z]);
  const flat = (point: Vec3) => { const { at: [x, y], closer } = flatten(point); return { at: [x / size, y / size] as Vec2, closer }; };
  const body = bodyTransform(build, pose);
  const onBody = (point: Vec3) => flat(apply(body, point));
  const wide = 1 / Math.sqrt(1 + stretch);

  const collar = onBody([0, neck, 0]);
  const seat = onBody([0, hip, 0]);
  const slant = Math.atan2(collar.at[0], Math.max(0.01, collar.at[1]));
  const bending = solid ? 0 : 0.6 * (1 - ramp(Math.abs(slant), TOPPLING));
  const hips: Vec2 = [seat.at[0] * (1 - bending) + nuance.hips, seat.at[1]];
  const legLength = Math.max(0.05, Math.hypot(...hips));
  const upright: Vec2 = Math.abs(slant) > TOPPLING[1] ? [hips[0] / legLength, hips[1] / legLength] : [Math.sin(slant * 0.3), Math.cos(slant * 0.3)];
  const torso = neck - hip;
  const reach = Math.hypot(collar.at[0] - hips[0], collar.at[1] - hips[1]) || torso;
  const middle: Vec2 = [hips[0] + upright[0] * reach * 0.55, hips[1] + upright[1] * reach * 0.55];
  const under = clamp(hips[1] / hip, 0.15, 1);
  const spine: Warp = ([x, y]) => {
    const s = torso ? (y - hip) / torso : 0;
    const k = clamp(s);
    const [ax, ay] = [middle[0] - hips[0], middle[1] - hips[1]];
    const [bx, by] = [collar.at[0] - middle[0], collar.at[1] - middle[1]];
    const [tx, ty] = [lerp(ax, bx, k), lerp(ay, by, k)];
    const length = Math.hypot(tx, ty) || 1;
    const [ux, uy] = [tx / length, ty / length];
    const beyond = s < 0 ? s * torso * under : s > 1 ? (s - 1) * torso * (1 + stretch) : 0;
    const [cx, cy] = [hips[0] + 2 * k * (1 - k) * ax + k * k * (ax + bx), hips[1] + 2 * k * (1 - k) * ay + k * k * (ay + by)];
    return [cx + ux * beyond + uy * x * wide, cy + uy * beyond - ux * x * wide];
  };

  const chin = headTransform(build, pose);
  const [low, high] = [flat(apply(chin, [0, 0, 0])), flat(apply(chin, [0, build.headHeight / 2, 0]))];
  const growth = pose.headScale * lerp(low.closer, high.closer, 0.5);
  const head = { at: low.at, turn: headingOf(low.at, high.at), scale: [growth * wide, growth * (1 + stretch)] as Vec2 };

  const arms = SIDES.map((side): Arm => {
    const { armJoint: [x, y], armLength } = build;
    const fold = pose.elbows[side < 0 ? 0 : 1];
    const upper = armTransform(build, pose, side);
    const hand = flat(handAt(build, pose, side));
    const elbow = flat(apply(upper, [0, -armLength / 2, 0])).at;
    const from = solid ? onBody([side * (x - solid.tucked), y, 0]).at : spine([side * x * facing, y]);
    const [dx, dy] = [hand.at[0] - from[0], hand.at[1] - from[1]];
    const steep = Math.abs(dy) / (Math.hypot(dx, dy) || 1);
    // An arm held straight still curves a little: away from the body when it hangs, downwards when it reaches.
    const slack = SLACK * (1 - clamp(fold / 0.9));
    const outwards = clamp(2 * side * facing - turn * (1 - Math.abs(facing)), -1, 1);
    const joint: Vec2 = [elbow[0] + slack * steep * outwards, elbow[1] - slack * (1 - steep) * 0.6];
    return { side, points: jointed(from, joint, hand.at), end: hand.at, heading: headingOf(joint, hand.at), closer: hand.closer, towardsViewer: hand.closer > (solid ? 1.03 : 1.004) };
  });

  const planted = bodyTransform(build, { ...pose, crouch: 0 });
  const [first, second] = pose.legs;
  /** Legs that swing against each other are walking, so one of them always carries the body. */
  const striding = 1 - Math.min(1, Math.abs(first + second) / (Math.abs(first) + Math.abs(second) + 0.001));
  const upstanding = 1 - ramp(Math.abs(slant), TOPPLING);
  const tiptoe = (clamp(pose.y, 0, TIPTOE) / size) * upstanding;
  const length = hip - ANKLE;
  const legs = SIDES.map((side): Leg => {
    const i = side < 0 ? 0 : 1;
    const swing = pose.legs[i];
    const sitting = ramp(swing, SITTING);
    const step = lerp(hip - Math.cos(swing) * length + Math.max(0, swing) * 0.1 * (1 - Math.abs(turn)) * (1 - sitting), ANKLE + nuance.steps[i], striding * (1 - ramp(Math.abs(swing), SITTING)));
    const local: Vec3 = [side * (0.09 + 0.09 * pose.crouch + 0.17 * sitting), step - tiptoe, Math.sin(swing) * length];
    const foot = flat(apply(planted, local));
    const from: Vec2 = solid ? onBody([side * 0.09, hip + 0.03, 0]).at : spine([side * 0.085 * facing, hip + 0.03]);
    const span = Math.hypot(local[0] - side * 0.085, local[1] - hip * (1 - CROUCH_DEPTH * pose.crouch), local[2]);
    const fold = Math.sqrt(Math.max(0, (length / 2) ** 2 - (Math.min(length, span) / 2) ** 2));
    const across = clamp(turn * 1.3 + side * facing * (1 - Math.abs(turn)) * 0.9, -1, 1);
    const [dx, dy] = [foot.at[0] - from[0], foot.at[1] - from[1]];
    const drop = Math.hypot(dx, dy) || 1;
    const joint: Vec2 = [(from[0] + foot.at[0]) / 2 + (-dy / drop) * fold * across * 1.35, (from[1] + foot.at[1]) / 2 + (dx / drop) * fold * across * 1.35];
    return { side, points: jointed(from, joint, foot.at), end: foot.at, heading: headingOf(foot.at, joint), closer: foot.closer, soleShown: sitting * Math.max(0, facing) };
  });

  const [headWide, headHigh] = [0.86 * build.headWidth * Math.abs(head.scale[0]), (build.headHeight * build.crown + 0.12) * head.scale[1]];
  const around = ([x, y]: Vec2, r: number): Vec2[] => [[x - r, y - r], [x + r, y + r]];
  const onHead = ([x, y]: Vec2): Vec2 => [head.at[0] + x * Math.cos(head.turn) - y * Math.sin(head.turn), head.at[1] + x * Math.sin(head.turn) + y * Math.cos(head.turn)];
  const area = areaAround([
    ...(solid ? [] : ([[-0.64, 0.22], [0.64, 0.22], [-0.64, 1.24], [0.64, 1.24]] as Vec2[]).map(spine)),
    ...(solid ? [] : ([[-headWide, -0.12], [headWide, -0.12], [-headWide, headHigh], [headWide, headHigh]] as Vec2[]).map(onHead)),
    ...arms.flatMap(({ points, end, closer }) => [...points.flatMap((p) => around(p, 0.05)), ...around(end, 0.17 * closer)]),
    ...legs.flatMap(({ points, end, closer }) => [...points.flatMap((p) => around(p, 0.05)), ...around(end, 0.13 * closer)]),
  ], 0.02);
  const floor = lens.position.y;
  /** Long clothes reach this low, and lower than the feet when their wearer sits. */
  const hem = solid ? 0 : spine([0, 0.22])[1];
  const lowest = pose.y + size * Math.min(hem, ...legs.map(({ end, closer }) => end[1] - 0.05 * closer));
  return {
    spine, head, arms, legs, advance: lowest < 0 ? clamp(-lowest / (floor - lowest), 0, 0.4) : 0,
    area: { left: area.left * size, right: area.right * size, bottom: area.bottom * size, top: area.top * size },
  };
};
