/** Plays movements that are given as key frames: any moment of one, on any body. Nothing is remembered from one picture to the next. */
import { clamp, lerp, smooth, type Vec2 } from "../../render/src/geometry.ts";
import type { Build, Expression, Mouth, Pose } from "../../render/src/pose.ts";
import type { Frame, Move } from "../src/moves.ts";
import { tumbled } from "./gaits.ts";
import { flowing } from "./layers.ts";
import { footOf, legsOf } from "./legs.ts";

/** Everything about a frame that is a number, and what it is while somebody just stands there. */
const PARTS = {
  lean: [({ lean }: Frame) => lean, 0], roll: [({ roll }: Frame) => roll, 0], turn: [({ turn }: Frame) => turn, 0], flip: [({ flip }: Frame) => flip, 0], up: [({ up }: Frame) => up, 0], side: [({ side }: Frame) => side, 0], ahead: [({ ahead }: Frame) => ahead, 0],
  crouch: [({ crouch }: Frame) => crouch, 0], stretch: [({ stretch }: Frame) => stretch, 0],
  leftSwing: [({ leftArm }: Frame) => leftArm?.[0], 0], leftLift: [({ leftArm }: Frame) => leftArm?.[1], 0.08], rightSwing: [({ rightArm }: Frame) => rightArm?.[0], 0], rightLift: [({ rightArm }: Frame) => rightArm?.[1], 0.08],
  leftElbow: [({ elbows }: Frame) => elbows?.[0], 0.1], rightElbow: [({ elbows }: Frame) => elbows?.[1], 0.1], leftLeg: [({ legs }: Frame) => legs?.[0], 0], rightLeg: [({ legs }: Frame) => legs?.[1], 0],
  headTurn: [({ head }: Frame) => head?.[0], 0], headNod: [({ head }: Frame) => head?.[1], 0], headTip: [({ head }: Frame) => head?.[2], 0], eyes: [({ eyes }: Frame) => eyes, 1], brows: [({ brows }: Frame) => brows, 0],
} as const satisfies Record<string, readonly [(frame: Frame) => number | undefined, number]>;
type Part = keyof typeof PARTS;
const NAMES = Object.keys(PARTS) as Part[];
/** Forearms and heads are heavy, so they come a little after what they hang on. In seconds. */
const LATE: Partial<Record<Part, number>> = { leftElbow: 0.03, rightElbow: 0.03, headTurn: 0.03, headNod: 0.04, headTip: 0.045 };
/** Going all the way round ends where it began. */
const FULL: Partial<Record<Part, number>> = { turn: Math.PI * 2, flip: 1 };

/** A smooth line through all of its points. It keeps its speed where it goes on, rests where it turns back, and never runs past a point. */
interface Curve { readonly at: readonly number[]; readonly values: readonly number[]; readonly slopes: readonly number[] }
const curveThrough = (at: readonly number[], values: readonly number[], goesRound: boolean): Curve => {
  const steps = at.slice(1).map((time, i) => { const wide = Math.max(1e-4, time - at[i]!); return { wide, steep: (values[i + 1]! - values[i]!) / wide }; });
  const between = (a: (typeof steps)[number] | undefined, b: (typeof steps)[number] | undefined) => {
    if (!a || !b || a.steep * b.steep <= 0) return 0;
    const [first, second] = [2 * b.wide + a.wide, b.wide + 2 * a.wide];
    return (first + second) / (first / a.steep + second / b.steep);
  };
  return { at, values, slopes: values.map((_, i) => (i && i < values.length - 1 ? between(steps[i - 1], steps[i]) : goesRound ? between(steps.at(-1), steps[0]) : 0)) };
};
const on = ({ at, values, slopes }: Curve, time: number) => {
  const last = at.length - 1;
  if (time <= at[0]!) return values[0]!;
  if (time >= at[last]!) return values[last]!;
  const i = at.findLastIndex((one) => one <= time);
  const wide = Math.max(1e-4, at[i + 1]! - at[i]!);
  const k = (time - at[i]!) / wide;
  const [square, cube] = [k * k, k * k * k];
  return values[i]! * (2 * cube - 3 * square + 1) + slopes[i]! * wide * (cube - 2 * square + k) + values[i + 1]! * (3 * square - 2 * cube) + slopes[i + 1]! * wide * (cube - square);
};

interface Score { readonly curves: Readonly<Record<Part, Curve>>; /** It ends as it begins, so it can go on and on. */ readonly loops: boolean; /** It begins with somebody who just stands there, so it needs no time to begin. */ readonly fromRest: boolean; readonly turns: number; readonly flips: number; readonly opensEyes: boolean; readonly mouths: readonly { readonly at: number; readonly mouth?: Mouth }[] }
const scores = new WeakMap<Move, Score>();
const scoreOf = (move: Move): Score => {
  let score = scores.get(move);
  if (!score) {
    const { frames } = move;
    const [first, last] = [frames[0]!, frames.at(-1)!];
    const valueIn = (part: Part, frame: Frame) => PARTS[part][0](frame) ?? PARTS[part][1];
    const isAlike = (part: Part) => { const [away, full] = [valueIn(part, last) - valueIn(part, first), FULL[part]]; return Math.abs(full ? away - Math.round(away / full) * full : away) < 0.02; };
    const loops = NAMES.every(isAlike);
    const at = frames.map((frame) => frame.at);
    scores.set(move, (score = {
      loops, fromRest: NAMES.every((part) => Math.abs(valueIn(part, first) - PARTS[part][1]) < 0.02), turns: loops ? valueIn("turn", last) - valueIn("turn", first) : 0, flips: Math.round(valueIn("flip", last)), opensEyes: frames.some(({ eyes }) => eyes !== undefined), mouths: frames.map(({ at: from, mouth }) => ({ at: from, mouth })),
      curves: Object.fromEntries(NAMES.map((part) => [part, curveThrough(at, frames.map((frame) => valueIn(part, frame)), loops)])) as Record<Part, Curve>,
    }));
  }
  return score;
};
/** Whether somebody is back where they were at the end of it. */
export const leadsBack = (move: Move) => scoreOf(move).loops;

/** A movement on its way through time. */
export interface Playing { readonly move: Move; readonly from: number; readonly until: number; /** How long it takes once. */ readonly each: number }
/** Whoever does not come back from it does it only once. */
export const playingOf = (move: Move, from: number, until: number): Playing => (leadsBack(move) ? { move, from, until, each: (until - from) / Math.max(1, Math.round((until - from) / move.seconds)) } : { move, from, until: from + move.seconds, each: move.seconds });
/** A face changes a little before its frame is reached. */
const FACE_FIRST = 0.12;
/** Every part of it at a moment. Before it began it is at its start, and once it is over it stays at its end. */
export const momentOf = ({ move, from, until, each }: Playing, time: number): Readonly<Record<Part, number>> & { readonly mouth?: Mouth; readonly opensEyes: boolean } => {
  const { curves, loops: goesRound, turns, mouths, opensEyes } = scoreOf(move);
  const lasts = until - from;
  const shareAt = (late: number) => {
    const into = clamp(time - from - late, 0, lasts);
    const round = Math.min(Math.round(lasts / each) - 1, Math.floor(into / each));
    return { round, share: into / each - round };
  };
  const now = shareAt(0);
  const parts = Object.fromEntries(NAMES.map((part) => {
    const { round, share } = LATE[part] ? shareAt(goesRound || time < until ? LATE[part] : 0) : now;
    return [part, on(curves[part], share) + (part === "turn" ? round * turns : 0)];
  })) as Record<Part, number>;
  return { ...parts, opensEyes, mouth: mouths.findLast(({ at }) => at <= now.share + FACE_FIRST / move.seconds)?.mouth };
};
type Moment = ReturnType<typeof momentOf>;

const armsSwapped = (moment: Moment): Moment => ({ ...moment, leftSwing: moment.rightSwing, leftLift: moment.rightLift, rightSwing: moment.leftSwing, rightLift: moment.leftLift, leftElbow: moment.rightElbow, rightElbow: moment.leftElbow });
/** In a mirror, for whoever has their partner on the other side. */
const mirrored = (moment: Moment): Moment => ({ ...armsSwapped(moment), roll: -moment.roll, turn: -moment.turn, side: -moment.side, headTurn: -moment.headTurn, headTip: -moment.headTip, leftLeg: moment.rightLeg, rightLeg: moment.leftLeg });

const SPEAKS: Record<Mouth, number> = { smile: 0, flat: 0, frown: 0, round: 0.6, grin: 0.45 };
const BLINKING = 0.1;
const faceIn = ({ mouth, eyes, brows, opensEyes }: Moment, face: Expression): Expression => ({
  ...face, ...(mouth && { mouth, mouthOpen: SPEAKS[mouth] }), gaze: [face.gaze[0] * 0.4, face.gaze[1] * 0.4],
  eyeOpen: opensEyes && !(face.eyeOpen < BLINKING && eyes > 0.3) ? eyes : face.eyeOpen, browRaise: face.browRaise + (brows > 0 ? brows * 1.2 : brows * 0.4), browTilt: face.browTilt + Math.min(0, brows) * 1.3,
});

/** The middle of somebody of ordinary height, with their large head. */
const MIDDLE = 0.98;
/** How much lower somebody sits than they stand. */
const SITS = 0.78;
const [HIP_ROUND, FOOT_ROUND, HAT_ROUND] = [0.19, 0.085, 0.02];
/** How far below the ground the lowest part of a body would be, or above it. */
const lowestOf = (build: Build, pose: Pose) => {
  const { hip, neck, headWidth, headHeight, crown } = build;
  const legs = legsOf(hip, pose);
  const drop = hip - legs.hips;
  const [tall, wide] = [1 + pose.stretch, 1 / Math.sqrt(1 + pose.stretch)];
  const heightOf = (x: number, y: number, z: number) => Math.sin(pose.roll) * x * wide + Math.cos(pose.roll) * (Math.cos(pose.lean) * y * tall - Math.sin(pose.lean) * z * wide);
  const round = Math.min(headWidth, headHeight * pose.headScale) / 2;
  const [chin, top] = [neck - drop, neck - drop + headHeight * pose.headScale];
  return pose.size * Math.min(
    heightOf(0, legs.hips, 0) - HIP_ROUND, heightOf(0, chin + round, 0) - round, heightOf(0, top - round, 0) - round, heightOf(0, chin + headHeight * crown * pose.headScale, 0) - HAT_ROUND,
    ...([0, 1] as const).map((i) => { const [y, z] = footOf(hip, legs, i); return heightOf(i ? 0.118 : -0.118, y, z) - FOOT_ROUND; }),
  );
};

export interface Placed {
  /** Which way they face, as a yaw. */ readonly facing: number; /** How far they turn out of that, so that they can be seen, while their eyes stay there. */ readonly opensBy?: number; /** How far up somebody has to look, in radians. */ readonly looksUp?: number;
  readonly isMirrored?: boolean; /** Only the arms change sides. */ readonly swapsArms?: boolean; /** How high the ground is. */ readonly floor?: number;
}
/** Somebody in the middle of a movement. `resting` is how and where they would stand without it. */
export const movedBy = (resting: Pose, build: Build, moment: Moment, { facing, opensBy = 0, looksUp = 0, isMirrored = false, swapsArms = false, floor = 0 }: Placed): Pose => {
  const now = isMirrored ? mirrored(moment) : swapsArms ? armsSwapped(moment) : moment;
  const { size } = resting;
  const [s, c] = [Math.sin(facing), Math.cos(facing)];
  const seated = smooth((Math.min(now.leftLeg, now.rightLeg) - 1) / 0.4) * (1 - smooth(now.up / 0.3)) * Math.max(0, Math.cos(now.lean));
  const pose: Pose = {
    ...resting, x: resting.x + (s * now.ahead + c * now.side) * size, z: resting.z + (c * now.ahead - s * now.side) * size, y: floor + (now.up - build.hip * SITS * seated) * size,
    yaw: facing + opensBy + now.turn, lean: now.lean, roll: now.roll, crouch: clamp(now.crouch), stretch: resting.stretch * 0.5 + now.stretch,
    leftArm: [now.leftSwing, now.leftLift], rightArm: [now.rightSwing, now.rightLift], elbows: [Math.max(0, now.leftElbow), Math.max(0, now.rightElbow)], legs: [now.leftLeg, now.rightLeg],
    headYaw: now.headTurn - opensBy * 0.8, headPitch: now.headNod - clamp(looksUp, -0.5, 0.5) * 0.7 + resting.headPitch * 0.3, headRoll: now.headTip + resting.headRoll * 0.3, expression: faceIn(now, resting.expression),
  };
  const turned = now.flip ? tumbled(pose, { angle: now.flip * Math.PI * 2, height: MIDDLE * size }) : pose;
  return { ...turned, y: turned.y - Math.min(0, turned.y - floor + lowestOf(build, turned)) };
};

const [SETTLES_IN, SETTLES_OUT] = [0.16, 0.24];
/** How much of a body a movement has at a moment. */
export const weightOf = ({ move, from, until }: Playing, time: number, stays = until) => smooth((time - from) / (scoreOf(move).fromRest ? SETTLES_IN / 3 : SETTLES_IN)) * (1 - smooth(scoreOf(move).loops ? (time - until + SETTLES_OUT) / SETTLES_OUT : (time - Math.max(until, stays)) / SETTLES_OUT));
const ends = ({ move, until }: Playing, stays: number) => (scoreOf(move).loops ? until : Math.max(until, stays) + SETTLES_OUT);
/** A movement that does not lead back to where it began is held until `stays`: whoever kneels stays on their knee. */
export const moving = (resting: Pose, build: Build, playing: Playing, time: number, { stays = playing.until, handsFree = 0, isDown = false, ...placed }: Placed & { readonly stays?: number; /** From 0 to 1: their arms and head have something else to do. */ readonly handsFree?: number; /** Only their arms and their head can do it. */ readonly isDown?: boolean }): Pose => {
  if (time <= playing.from || time >= ends(playing, stays)) return resting;
  const pose = movedBy(resting, build, momentOf(playing, time), placed);
  const { move, until, from, each } = playing;
  const weight = weightOf(playing, time, stays);
  if (isDown) return withArmsOf(resting, pose, weight);
  const { loops, turns, flips } = scoreOf(move);
  /** Whoever has gone round and round, or head over heels, does not go back the same way. */
  const under = loops && time > (from + until) / 2 ? { ...resting, yaw: resting.yaw + Math.round((until - from) / each) * turns * (placed.isMirrored ? -1 : 1), lean: resting.lean + flips * Math.PI * 2 } : resting;
  const whole = flowing(under, pose, weight);
  return handsFree > 0 ? withArmsOf(whole, resting, handsFree) : whole;
};
const withArmsOf = (body: Pose, { leftArm, rightArm, elbows, headYaw, headPitch, headRoll, expression }: Pose, share: number): Pose => {
  const mixed = (a: Vec2, b: Vec2): Vec2 => [lerp(a[0], b[0], share), lerp(a[1], b[1], share)];
  return { ...body, leftArm: mixed(body.leftArm, leftArm), rightArm: mixed(body.rightArm, rightArm), elbows: mixed(body.elbows, elbows), headYaw: lerp(body.headYaw, headYaw, share), headPitch: lerp(body.headPitch, headPitch, share), headRoll: lerp(body.headRoll, headRoll, share), expression: share > 0.5 ? expression : body.expression };
};
