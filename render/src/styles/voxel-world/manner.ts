/**
 * How cube people move: like clockwork toys. Joints click from one place to the next and hold there, bodies keep time by
 * dipping on a beat, and a new feeling lands with a hop and a squash. Movement the story wrote itself always comes first.
 */
import type { Camera } from "../../camera.ts";
import { clamp, lerp, noise, smooth, type Vec2 } from "../../geometry.ts";
import type { Manner, Moment, Playing } from "../../manner.ts";
import type { Expression, Pose } from "../../pose.ts";
import type { Action, BodyPart, CastMember, Mood, Motion, Shot } from "../../story-spec.ts";
import type { LivelyPose } from "./liveliness.ts";
import { TEMPERS, type Posture, type Temper } from "./temper.ts";

/** The share of a click a joint spends moving; for the rest it holds. */
const MOVING = 0.62;
/** From one click to the next, a little past it and back. The end of one click is exactly the start of the next. */
const clicked = (now: Pose, { t, poseIn }: Playing, { click, overshoot }: Temper, seed: number) => {
  /** Everybody clicks to their own clock. */
  const phase = (t / click + noise(seed) * 7) % 1;
  const [from, to] = [poseIn(-phase * click), poseIn((1 - phase) * click)];
  const k = clamp(phase / MOVING);
  const reached = smooth(k) + overshoot * Math.sin(Math.PI * k) * k;
  const joint = (part: (pose: Pose) => number) => lerp(part(from), part(to), reached);
  const limb = (part: (pose: Pose) => Vec2): Vec2 => [joint((pose) => part(pose)[0]), joint((pose) => part(pose)[1])];
  return {
    ...now, lean: joint(({ lean }) => lean), roll: joint(({ roll }) => roll), crouch: joint(({ crouch }) => crouch), stretch: joint(({ stretch }) => stretch),
    headYaw: joint(({ headYaw }) => headYaw), headRoll: joint(({ headRoll }) => headRoll), headPitch: joint(({ headPitch }) => headPitch),
    leftArm: limb(({ leftArm }) => leftArm), rightArm: limb(({ rightArm }) => rightArm), elbows: limb(({ elbows }) => elbows),
  };
};

/** Actions that leave the arms free to show a mood. */
const FREE_HANDED: ReadonlySet<Action> = new Set(["stand", "walk-in", "look-up", "look-down", "nod", "sulk"]);
/** Lying down, sitting or already bouncing, a body does not keep time as well. */
const BUSY_BODIED: ReadonlySet<Action> = new Set(["sit", "sleep", "fall-over", "swim", "jump", "dance", "cheer", "run", "walk", "panic", "laugh"]);
const LYING: ReadonlySet<Action> = new Set(["sleep", "fall-over", "swim"]);
const ON_THE_FLOOR: ReadonlySet<Action> = new Set(["sit", ...LYING]);

/** What the story moves itself is left alone. */
const isWritten = ({ beats = [] }: CastMember, ...parts: readonly BodyPart[]) => beats.some(({ part }) => parts.includes(part));
const NEAR_AND_FAR: readonly BodyPart[] = ["near-arm-forward", "far-arm-forward", "near-arm-out", "far-arm-out", "near-elbow", "far-elbow"];

/** Up and down once: 0 at both ends, 1 halfway. */
const arc = (since: number, seconds: number) => { const k = clamp(since / seconds); return 4 * k * (1 - k); };
/** Squashes at once, then wobbles back. */
const squashed = (since: number) => (since < 0 ? 0 : Math.exp(-9 * since) * Math.cos(20 * since) * smooth(since / 0.04));
const HOP_SECONDS = 0.26;
const CROUCH_BEFORE = 0.12;
interface Bounce { readonly up: number; readonly stretch: number }
/** Down, up, and down with a thump. */
const hopping = (since: number, height: number, squash: number): Bounce => ({
  up: height * arc(since, HOP_SECONDS),
  stretch: squash * ((height ? 1.1 * arc(since, HOP_SECONDS * 0.7) - squashed(since - HOP_SECONDS) : -squashed(since)) - 0.7 * smooth((since + CROUCH_BEFORE) / CROUCH_BEFORE) * (1 - smooth(since / 0.05))),
});

/** Seconds from the hit word until each of these thumps down on the floor. */
const THUMPS: Partial<Record<Motion, number>> = { "drop-in": 0, "tip-over": 0.4, "fall-off": 0.4 };
const thumpOf = ({ exhibits }: Shot) => exhibits.flatMap(({ motion }) => THUMPS[motion] ?? [])[0];
const THUMP = { hop: 0.07, squash: 0.08 } as const;

/** Where the eyes rest now, and where they rested before that, from -1 to 1. */
const glancing = (t: number, every: number, seed: number) => {
  const index = Math.floor(t / every + noise(seed + 3));
  const since = (t / every + noise(seed + 3) - index) * every;
  const spot = (back: number, axis: number) => noise(seed * 5.3 + (index - back) * 3.9 + axis * 17) * 2 - 1;
  return { since, now: [spot(0, 0), spot(0, 1)] as const, before: [spot(1, 0), spot(1, 1)] as const };
};
const HEAD_AFTER_EYES = 0.1;
const LOOKING: readonly BodyPart[] = ["look-sideways", "look-up"];

const BLINK_SECONDS = 0.1;
const DOUBLE = 0.2;
const blinks = (t: number, every: number, seed: number) => {
  const turn = t / every + noise(seed + 8);
  const since = (turn % 1) * every;
  const twice = noise(Math.floor(turn) + seed * 3) > 0.7;
  return since < BLINK_SECONDS || (twice && since > DOUBLE && since < DOUBLE + BLINK_SECONDS);
};
const BLINKED = 0.05;
/** The shared pose blinks by itself; here each mood has its own way. */
const lidsOf = ({ eyeOpen }: Expression, { poseIn }: Playing) => Math.max(eyeOpen, Math.min(poseIn(-0.13).expression.eyeOpen, poseIn(0.13).expression.eyeOpen));

const blended = (from: Posture, to: Posture, k: number): Posture => {
  const at = (part: Exclude<keyof Posture, "arms">) => lerp(from[part], to[part], k);
  return { lean: at("lean"), crouch: at("crouch"), stretch: at("stretch"), headNod: at("headNod"), headTip: at("headTip"), elbows: at("elbows"), arms: [lerp(from.arms[0], to.arms[0], k), lerp(from.arms[1], to.arms[1], k)] };
};
/** The first of the cast reacts first. */
const NEXT_REACTION = 0.1;
const CLOSE_UP_HOP = 0.3;

const pose = (planned: Pose, playing: Playing): LivelyPose => {
  const { t, sinceHit, role: { seed }, member, shot, mood } = playing;
  const { action } = member;
  const turning = member.moodAfter !== undefined && member.moodAfter !== member.mood;
  const before: Mood = turning ? member.mood : mood;
  const temper = TEMPERS[mood];
  const { beat, glance, tremor, wag } = temper;

  const sinceNews = sinceHit - Math.max(0, shot.cast.indexOf(member)) * NEXT_REACTION;
  const taken = turning ? smooth(sinceNews / 0.14) : 1;
  const { hop, squash, hold } = TEMPERS[member.moodAfter ?? mood].arrival;
  const news = turning ? hopping(sinceNews, hop, squash) : { up: 0, stretch: 0 };
  const thump = thumpOf(shot);
  const jolt = thump === undefined ? { up: 0, stretch: 0 } : hopping(sinceHit - thump - noise(seed + 2) * 0.05, THUMP.hop, THUMP.squash);
  /** Frozen for a moment after bad news. */
  const awake = turning && sinceNews > 0 ? smooth((sinceNews - hold) / 0.3) : 1;

  const joints = clicked(planned, playing, temper, seed);
  const standing = ON_THE_FLOOR.has(action) ? 0 : 1;
  const upright = LYING.has(action) ? 0 : 1;
  const posture = blended(TEMPERS[before].posture, TEMPERS[mood].posture, taken);
  const keeping = (BUSY_BODIED.has(action) ? 0.35 : 1) * awake * upright;
  const count = t * beat.perSecond + noise(seed + 1);
  /** Dips quickly on the beat and floats back up. */
  const dip = beat.dip * keeping * (1 - smooth((count % 1) / 0.25) * (1 - smooth(((count % 1) - 0.25) / 0.6)) - 0.5);
  const rock = beat.rock * keeping * (Math.floor(count) % 2 ? 1 : -1) * (2 * smooth((count % 1) / 0.3) - 1);
  const shiver = tremor * (Math.floor(t * 15) % 2 ? 1 : -1) * 0.014 * upright;

  const eyes = glancing(t, glance.every, seed);
  const watching = isWritten(member, ...LOOKING) ? 0 : awake;
  const headTurn = lerp(eyes.before[0], eyes.now[0], smooth((eyes.since - HEAD_AFTER_EYES) / 0.12)) * glance.head * watching * upright;
  const { expression } = planned;
  const lids = lidsOf(expression, playing);
  const shut = blinks(t, temper.blinkEvery, seed) && awake > 0.5;
  const speaking = expression.mouthOpen > 0.12;

  const armsFree = FREE_HANDED.has(action) && !member.holds && !isWritten(member, ...NEAR_AND_FAR) ? 1 : 0;
  const arm = ([swing, lift]: Vec2, uneven: number): Vec2 => [swing + armsFree * posture.arms[0] * uneven, lift + armsFree * posture.arms[1] + 2.2 * news.up + 1.4 * jolt.up - dip];
  const own = (part: BodyPart, amount: number) => (isWritten(member, part) ? 0 : amount);
  const side = noise(seed + 4) > 0.5 ? 1 : -1;
  const hopSize = planned.size * standing * (shot.framing === "close" ? CLOSE_UP_HOP : 1);

  return {
    ...joints, x: planned.x + shiver, y: planned.y + (news.up + jolt.up) * hopSize,
    lean: joints.lean + upright * own("lean", posture.lean * (standing ? 1 : 0.4)), roll: joints.roll + own("tip", rock * 0.4),
    crouch: standing ? clamp(joints.crouch + own("crouch", posture.crouch)) : joints.crouch,
    stretch: clamp(joints.stretch + own("stretch", upright * posture.stretch) + dip + upright * (news.stretch + jolt.stretch), -0.4, 0.5),
    headYaw: joints.headYaw + own("head-turn", headTurn),
    headRoll: joints.headRoll + upright * own("head-tilt", posture.headTip * side - rock * 1.3) + shiver,
    headPitch: joints.headPitch + upright * own("head-nod", posture.headNod) + (speaking ? 0.05 * (expression.mouthOpen - 0.3) : 0) - 0.8 * news.up,
    leftArm: arm(joints.leftArm, 1 + 0.15 * side), rightArm: arm(joints.rightArm, 1 - 0.15 * side),
    elbows: [joints.elbows[0] + armsFree * posture.elbows, joints.elbows[1] + armsFree * posture.elbows],
    expression: {
      ...expression, eyeOpen: shut ? BLINKED : lids,
      browRaise: expression.browRaise + 1.6 * news.up + (speaking ? 0.25 * expression.mouthOpen : 0),
      gaze: [clamp(expression.gaze[0] + eyes.now[0] * glance.reach[0] * watching, -1, 1), clamp(expression.gaze[1] + eyes.now[1] * glance.reach[1] * watching, -1, 1)],
    },
    wag: Math.sin((t * wag.perSecond + noise(seed)) * 2 * Math.PI) * wag.radians * awake,
  };
};

/** The ground shakes when something heavy lands: one drop, one smaller bounce. */
const camera = (steady: Camera, { shot, sinceHit }: Moment): Camera => {
  const thump = thumpOf(shot);
  const since = thump === undefined ? -1 : sinceHit - thump;
  if (since < 0) return steady;
  const drop = -0.07 * Math.exp(-8 * since) * Math.sin(26 * since);
  const [eye, target] = [steady.eye, steady.target];
  return { ...steady, eye: [eye[0], eye[1] + drop, eye[2]], target: [target[0], target[1] + drop, target[2]] };
};

export const VOXEL_MANNER: Manner = { pose, camera };
