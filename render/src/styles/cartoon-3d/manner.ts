/**
 * How a drawn body moves. Every part chases the director's pose on its own spring, so hands trail arms, the head trails the
 * body and hair trails the head. A mood sets the tempo of all of it and fills the pauses. Everything follows from the time alone.
 */
import type { Camera } from "../../camera.ts";
import { add, clamp, cross, lerp, noise, normalize, scaleVec, smooth, sub, type Vec2 } from "../../geometry.ts";
import type { Manner, Playing } from "../../manner.ts";
import type { Pose } from "../../pose.ts";
import type { Action, BodyPart, Mood, Shot } from "../../story-spec.ts";
import type { Change, Grasp, NuancedPose } from "./nuance.ts";
import { TEMPERS, type Posture, type Temper } from "./temper.ts";

const STEP = 1 / 45;
const MEMORY = 20;
/** The answer of a damped spring to a push, as weights over the last few moments. */
const springWeights = (hertz: number, damping: number, delay: number): readonly number[] => {
  const speed = 2 * Math.PI * hertz;
  const ringing = speed * Math.sqrt(Math.max(0.02, 1 - damping * damping));
  const raw = Array.from({ length: MEMORY }, (_, i) => { const since = i * STEP - delay; return since < 0 ? 0 : Math.exp(-damping * speed * since) * Math.sin(ringing * (since + STEP / 2)); });
  const total = raw.reduce((sum, weight) => sum + weight, 0);
  return raw.map((weight) => weight / total);
};
type Springs = Record<"body" | "head" | "arms" | "elbows" | "loose", readonly number[]>;
const springs = new Map<Temper, Springs>();
const springsOf = (temper: Temper): Springs => {
  let made = springs.get(temper);
  if (!made) {
    const { tempo, damping } = temper;
    made = {
      body: springWeights(5.2 * tempo, damping, 0), arms: springWeights(4.8 * tempo, damping, STEP), head: springWeights(4.2 * tempo, damping, STEP * 2),
      elbows: springWeights(3.9 * tempo, damping * 0.88, STEP * 3), loose: springWeights(2.7, 0.24, STEP * 2),
    };
    springs.set(temper, made);
  }
  return made;
};

/** Rises over `seconds`, and past its goal and back by `overshoot`. */
const arriving = (since: number, seconds: number, overshoot: number) => {
  const k = since / seconds;
  return smooth(k) + overshoot * Math.sin(Math.PI * clamp((k - 0.55) / 2)) * (1 - clamp((k - 0.55) / 2));
};
/** Time cut into pieces of uneven length: which piece this is, how long ago it began, and the noise that belongs to it and the one before. */
const pieceAt = (t: number, every: number, seed: number) => {
  const startOf = (i: number) => (i + 0.6 * noise(seed + i * 3.7)) * every;
  const guess = Math.floor(t / every);
  const index = t < startOf(guess) ? guess - 1 : guess;
  return { index, since: t - startOf(index), pick: (salt: number, back = 0) => noise(seed * 1.3 + (index - back) * 7.1 + salt) * 2 - 1 };
};
/** Stays put, then moves on to somewhere new within `seconds`. */
const wandering = (t: number, every: number, seconds: number, seed: number, salt: number) => {
  const { since, pick } = pieceAt(t, every, seed);
  return lerp(pick(salt, 1), pick(salt), smooth(since / seconds));
};

const LOOK_BEATS: ReadonlySet<BodyPart> = new Set(["look-sideways", "look-up"]);
const ARM_BEATS: ReadonlySet<BodyPart> = new Set(["near-arm-forward", "near-arm-out", "near-elbow", "far-arm-forward", "far-arm-out", "far-elbow"]);
/** Actions that leave the arms free to show the mood. */
const FREE_HANDED: ReadonlySet<Action> = new Set(["stand", "walk-in", "look-up", "look-down", "nod", "sulk"]);
const OPEN_HANDED: ReadonlySet<Action> = new Set(["talk", "shrug", "present", "wave", "clap", "push", "refuse", "panic", "cheer", "laugh"]);
const AHEAD = 0.11;
const BLINK = 0.05;
/** The first of the cast reacts first, and each of the others this much later. */
const NEXT_REACTION = 0.13;

const moodsOf = ({ member }: Playing): readonly [Mood, Mood] =>
  member.moodAfter ? [member.mood, member.moodAfter] : member.level === member.levelAfter ? [member.mood, member.mood] : ["calm", member.mood];
const blended = (from: Posture, to: Posture, k: number): Posture => {
  const at = (part: Exclude<keyof Posture, "arms">) => lerp(from[part], to[part], k);
  return { stretch: at("stretch"), crouch: at("crouch"), lean: at("lean"), tip: at("tip"), headTip: at("headTip"), headNod: at("headNod"), elbows: at("elbows"), perk: at("perk"), arms: [lerp(from.arms[0], to.arms[0], k), lerp(from.arms[1], to.arms[1], k)] };
};

/** How much of a body is about to move, or has just moved. */
const effortBetween = (a: Pose, b: Pose) => Math.min(1.4,
  Math.abs(a.lean - b.lean) + Math.abs(a.roll - b.roll) + Math.abs(a.yaw - b.yaw) * 0.5 + Math.abs(a.headYaw - b.headYaw) * 0.3
  + ([0, 1] as const).reduce<number>((sum, i) => sum + (Math.abs(a.leftArm[i] - b.leftArm[i]) + Math.abs(a.rightArm[i] - b.rightArm[i])) * 0.3, 0));

/** The face and the body react in order: a wince before the word, the eyes on it, then brows, then mouth. */
const reactionOf = (playing: Playing, seconds: number) => {
  const [from, to] = moodsOf(playing);
  const { wait, seconds: takes, overshoot, jolt, hold } = TEMPERS[to].arrival;
  if (from === to) return { change: { from, to, eyes: 1, brows: 1, mouth: 1 } satisfies Change, body: 1, wince: 0, pop: 0, quiet: 0 };
  const since = seconds - wait - Math.max(0, playing.shot.cast.indexOf(playing.member)) * NEXT_REACTION;
  const change: Change = { from, to, eyes: arriving(since + 0.05, takes * 0.6, overshoot), brows: arriving(since + 0.01, takes * 0.8, overshoot * 1.3), mouth: arriving(since - 0.03, takes, overshoot) };
  return {
    change, body: arriving(since, takes * 1.15, overshoot),
    wince: jolt * smooth((since + 0.17) / 0.1) * (1 - smooth(since / 0.05)),
    pop: since <= 0 ? 0 : jolt * Math.exp(-7 * since) * Math.cos(17 * since) * smooth(since / 0.05),
    quiet: since < 0 ? 0 : 1 - smooth((since - hold) / 0.5),
  };
};

const acted = (planned: Pose, playing: Playing): NuancedPose => {
  const { t, since, sinceHit, role: { seed, build }, member, mood, poseIn } = playing;
  const temper = TEMPERS[mood];
  const { breath, shift, glance, blink, fidget, tremor, wag } = temper;
  const { change, body, wince, pop, quiet } = reactionOf(playing, sinceHit);
  const stance = blended(TEMPERS[change.from].posture, TEMPERS[change.to].posture, body);
  const awake = 1 - quiet;
  const parts = member.beats?.map(({ part }) => part) ?? [];
  const towards = Math.sign(poseIn(-since).yaw) || 1;

  const past = Array.from({ length: MEMORY }, (_, i) => (i ? poseIn(-i * STEP) : planned));
  const ahead = poseIn(AHEAD);
  const { body: bodySpring, head: headSpring, arms: armSpring, elbows: elbowSpring, loose } = springsOf(temper);
  const chased = (channel: (pose: Pose) => number, spring: readonly number[]) => past.reduce((sum, pose, i) => sum + channel(pose) * spring[i]!, 0);
  /** Goes the other way first, then past its goal, then settles. */
  const played = (channel: (pose: Pose) => number, spring: readonly number[]) => chased(channel, spring) - temper.windUp * (channel(ahead) - channel(planned));

  const breathing = (() => { const k = (t * breath.perSecond + noise(seed)) % 1; return breath.depth * (k < 0.4 ? smooth(k / 0.4) : 1 - smooth((k - 0.4) / 0.6)) * awake; })();
  const weight = wandering(t, shift.every, Math.min(0.5, shift.every * 0.6), seed, 1) * awake;
  const shiver = tremor * (noise(Math.floor(t * 30) + seed * 9) - 0.5) * 0.05;
  const before = effortBetween(planned, ahead);
  const after = effortBetween(poseIn(-0.08), planned);
  /** At the bottom of a hop the body was higher and will be higher. */
  const landing = clamp((poseIn(-0.09).y + poseIn(0.09).y) / 2 - planned.y, 0, 0.3);
  const rising = clamp(Math.abs(poseIn(0.035).y - poseIn(-0.035).y), 0, 0.3);

  const resting = FREE_HANDED.has(member.action) && !parts.some((part) => ARM_BEATS.has(part)) ? 1 : 0;
  const holding = member.holds ? (towards > 0 ? 0 : 1) : -1;
  const hold = (side: 0 | 1) => (side === holding ? 0 : resting);
  const rub = Math.sin(t * fidget[0] * 2 * Math.PI + seed) * fidget[1] * awake;
  const armOf = (side: 0 | 1): Pose["leftArm"] => {
    const at = (axis: 0 | 1) => played((pose) => (side ? pose.rightArm : pose.leftArm)[axis], armSpring);
    const uneven = 1 + 0.16 * (side ? 1 : -1) * (noise(seed + 4) > 0.5 ? 1 : -1);
    return [at(0) + hold(side) * (stance.arms[0] * uneven + rub * (side ? 0.5 : -0.5)) - wince * 0.2, at(1) + hold(side) * stance.arms[1] * uneven + pop * 0.5 + breathing * 1.5 + shiver];
  };
  const elbowOf = (side: 0 | 1) => clamp(played((pose) => pose.elbows[side], elbowSpring) + hold(side) * (stance.elbows + rub * (side ? 1 : -1)) + wince * 0.4 + 0.14 * after, 0, 2.6);
  const arms = [armOf(0), armOf(1)] as const;

  const looked = parts.some((part) => LOOK_BEATS.has(part)) ? 0.25 : 1;
  const fixation = pieceAt(t, glance.every, seed + 11);
  const glancing = (axis: 0 | 1, back = 0) => glance.rest[axis] * (axis ? 1 : towards) + fixation.pick(axis + 2, back) * glance.reach[axis];
  const darted = (axis: 0 | 1) => lerp(glancing(axis, 1), glancing(axis), smooth(fixation.since / 0.05)) * looked * awake;
  /** The eyes get to a new direction before the head does. */
  const leading = clamp((poseIn(0.16).headYaw + poseIn(0.16).yaw * 0.6 - planned.headYaw - planned.yaw * 0.6) * 1.6, -1, 1);
  const headFollows = lerp(glancing(0, 1), glancing(0), smooth((fixation.since - 0.07) / 0.35)) * glance.head * looked * awake;
  const headDrifts = wandering(t, shift.every * 1.3, 0.55, seed + 23, 3) * glance.head * 0.8 * awake;

  const lidsAt = (seconds: number) => poseIn(seconds).expression.eyeOpen;
  /** The shared pose blinks on a fixed beat. Lids that open again at once are ignored here, as each mood blinks in its own way. */
  const lids = Math.max(planned.expression.eyeOpen, Math.min(lidsAt(-0.13), lidsAt(0.13)));
  const flips = sinceHit >= 0 ? 1 : 0;
  const [justBefore, justAfter] = [poseIn(-sinceHit - 0.001).expression, poseIn(-sinceHit + 0.001).expression];
  /** The director swaps moods in one frame; this spreads the jump out. */
  const eased = (channel: (expression: Pose["expression"]) => number, now: number, k: number) => now + (change.from === change.to ? 0 : (channel(justAfter) - channel(justBefore)) * (k - flips));
  const blinking = (() => {
    const { since: sinceBlink, pick } = pieceAt(t, blink.every, seed + 37);
    const lid = (from: number) => { const k = (sinceBlink - from) / blink.seconds; return k < 0 || k > 1 ? 1 : k < 0.22 || k > 0.72 ? 0.5 : 0; };
    const turning = Math.abs(poseIn(0.05).headYaw - poseIn(-0.05).headYaw) > 0.3 ? 0.4 : 1;
    const staring = quiet > 0.5 && change.from !== change.to;
    return staring ? 1 : Math.min(turning, lid(0), pick(5) < blink.twice * 2 - 1 ? lid(blink.seconds + 0.09) : 1);
  })();
  const speaking = planned.expression.mouthOpen > 0.1;
  const accent = speaking ? clamp(planned.expression.mouthOpen) : 0;
  const syllable = speaking ? noise(Math.floor(t * 7.5) + seed * 5) * 2 - 1 : 0;

  /** Where the top of the head is going, as seen from the front. */
  const swinging = (pose: Pose) => (pose.x / pose.size - Math.sin(pose.roll + pose.headRoll * 0.5) * 1.3 - (pose.yaw + pose.headYaw) * 0.28) / build.headWidth;
  const bobbing = (pose: Pose) => (pose.y / pose.size + pose.stretch * 1.2 - pose.crouch * build.hip * 0.6 - pose.lean * 0.2) / build.headWidth;
  const trailed = (channel: (pose: Pose) => number, now: number) => clamp(chased(channel, loose) - now, -0.4, 0.4);
  const drag: Vec2 = [trailed(swinging, swinging(planned)) + weight * 0.03, trailed(bobbing, bobbing(planned)) - pop * 0.25 - wince * 0.1];

  const graspOf = (side: 0 | 1): Grasp => {
    const [swing, lift] = arms[side];
    if (side === holding) return "fist";
    if (member.action === "point" && swing > 0.8) return "point";
    if (OPEN_HANDED.has(member.action)) return "open";
    if (Math.max(swing, lift) > 1.1) return mood === "angry" ? "fist" : "open";
    return resting ? temper.grasp : mood === "angry" ? "fist" : "relaxed";
  };
  const stepping = (side: 0 | 1) => clamp((poseIn(0.035).legs[side] - poseIn(-0.035).legs[side]) * 0.24, 0, 0.13);

  return {
    ...planned,
    leftArm: arms[0], rightArm: arms[1], elbows: [elbowOf(0), elbowOf(1)],
    crouch: clamp(played(({ crouch }) => crouch, bodySpring) + stance.crouch + wince * 0.16 + landing * 0.9, 0, 1),
    stretch: clamp(played(({ stretch }) => stretch, bodySpring) + stance.stretch + breathing - wince * 0.07 + pop * 0.16 - before * 0.045 + after * 0.05 - landing * 0.45 + rising * 0.35, -0.4, 0.5),
    lean: played(({ lean }) => lean, bodySpring) + stance.lean - pop * 0.08 + wince * 0.06,
    roll: played(({ roll }) => roll, bodySpring) - towards * stance.tip + weight * shift.metres * 0.7 + shiver * 0.6,
    headYaw: played(({ headYaw }) => headYaw, headSpring) + headFollows,
    headRoll: played(({ headRoll }) => headRoll, headSpring) - towards * stance.headTip - weight * shift.metres * 1.6 + headDrifts + shiver,
    headPitch: played(({ headPitch }) => headPitch, headSpring) + stance.headNod + breathing * -1.6 + accent * 0.055 - pop * 0.12 + wince * 0.12,
    expression: {
      ...planned.expression,
      eyeOpen: Math.max(BLINK, eased(({ eyeOpen }) => eyeOpen, lids, change.eyes) * blinking + pop * 0.2),
      browRaise: eased(({ browRaise }) => browRaise, planned.expression.browRaise, change.brows) + accent * 0.18 + pop * 0.3,
      gaze: [clamp(planned.expression.gaze[0] + darted(0) + leading, -1, 1), clamp(planned.expression.gaze[1] + darted(1), -1, 1)],
    },
    nuance: {
      t, change, squeeze: wince > 0.45 ? 1 : 0, syllable, drag, perk: clamp(stance.perk + pop * 0.6 - wince, -1, 1),
      wag: Math.sin(t * wag.perSecond * 2 * Math.PI + seed) * wag.radians * awake - drag[0] * 1.4, hips: weight * shift.metres * 1.5,
      hands: [graspOf(0), graspOf(1)], steps: [stepping(0), stepping(1)],
    },
  };
};

/** The strongest reaction of a shot also reaches the camera: a short kick that dies away. */
const kickOf = ({ cast }: Shot) => Math.max(0, ...cast.map(({ mood, moodAfter }) => (moodAfter && moodAfter !== mood ? TEMPERS[moodAfter].arrival.jolt : 0)));
const kicked = (camera: Camera, { shot, sinceHit }: { readonly shot: Shot; readonly sinceHit: number }): Camera => {
  const strength = kickOf(shot) * Math.exp(-11 * Math.max(0, sinceHit));
  if (sinceHit < 0 || strength < 0.05) return camera;
  const { eye, target } = camera;
  const right = normalize(cross(sub(target, eye), [0, 1, 0]));
  const slide = add(scaleVec(right, Math.sin(sinceHit * 70) * 0.022 * strength), [0, Math.cos(sinceHit * 58) * 0.026 * strength, 0]);
  return { ...camera, eye: add(eye, slide), target: add(target, slide), roll: camera.roll + Math.sin(sinceHit * 62) * 0.008 * strength };
};

export const CARTOON_MANNER: Manner = { pose: acted, camera: kicked };
