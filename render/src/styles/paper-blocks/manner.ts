/** Paper moved by hand: poses are wound up, popped, left alone and never placed twice in quite the same spot. */
import type { Camera } from "../../camera.ts";
import { clamp, lerp, noise, smooth, type Vec2 } from "../../geometry.ts";
import type { Manner, Playing } from "../../manner.ts";
import type { Pose } from "../../pose.ts";
import { timedShots, type Production } from "../../production.ts";
import type { Action, BodyPart, CastMember, Mood } from "../../story-spec.ts";
import { planFor, setClock, type Attitude, type Plan } from "./exposure.ts";
import { TEMPERAMENTS, type Bearing } from "./temperament.ts";

/** How much of a mood's own bearing shows through an action. Anything not listed leaves the body free. */
const SPOKEN_FOR: Partial<Record<Action, number>> = { "fall-over": 0, sleep: 0, swim: 0, sit: 0.6, run: 0.35, dance: 0.3, panic: 0.35, jump: 0.35, cheer: 0.4, clap: 0.4, laugh: 0.4, cry: 0.4, "walk-in": 0.5, walk: 0.5, work: 0.5, shiver: 0.5, sulk: 0.6 };
/** Actions that swing to and fro, where winding up would only delay them. */
const SWINGING: ReadonlySet<Action> = new Set(["walk", "run", "dance", "clap", "panic", "wave", "cheer", "jump", "shiver", "laugh", "work", "swim", "nod", "refuse", "eat", "cry", "talk"]);
/** Movement the story wrote itself goes first: a mood barely touches these parts of the body. */
const WRITTEN: Record<keyof Bearing, readonly BodyPart[]> = {
  lean: ["lean"], roll: ["tip"], yaw: ["turn"], headYaw: ["head-turn"], headRoll: ["head-tilt"], headPitch: ["head-nod"], crouch: ["crouch"], stretch: ["stretch"],
  armsForward: ["near-arm-forward", "far-arm-forward"], armsOut: ["near-arm-out", "far-arm-out", "near-arm-forward", "far-arm-forward"], elbows: ["near-elbow", "far-elbow"],
};
const UNDER_WRITTEN = 0.2;
const JOINTS = Object.keys(WRITTEN) as (keyof Bearing)[];

const LOOK_AHEAD = 0.13;
const LOOK_BACK = 0.09;
/** An arm already doing something is not given a different resting place. */
const idleArm = ([swing, lift]: Vec2) => 1 - clamp((Math.abs(swing) + Math.max(0, lift - 0.15)) / 0.7);
const SEATED_LEGS = 1.2;
const FACE_LOST = 0.3;
const FURTHEST_BOW = 0.3;
const FURTHEST_TILT = 0.2;
/** Adds a mood's share to a joint without passing the limit, which only the action itself may do. */
const upTo = (limit: number, base: number, added: number) => base + (added > 0 ? Math.min(added, Math.max(0, limit - base)) : Math.max(added, Math.min(0, -limit - base)));

/** One attitude: the mood's posture, varied for this puppet and this moment. */
const struck = ({ mood, seed }: Attitude, joint: keyof Bearing, variation = 0) => {
  const { posture, range } = TEMPERAMENTS[mood];
  const side = noise(seed + 0.5) > 0.5 ? 1 : -1;
  const centre = (posture[joint] ?? 0) * (joint === "headRoll" ? side : 1);
  return centre + (range[joint] ?? 0) * (noise(seed * 3.7 + JOINTS.indexOf(joint) * 11.3 + variation) * 2 - 1);
};
const latest = <T>(items: readonly T[], reached: (item: T) => boolean) => Math.max(0, items.findLastIndex(reached));

/** Joints slip a little when the puppet is touched, each on its own schedule. */
const slipOf = (exposure: number, seed: number, joint: number) => noise(Math.floor((exposure + seed * 3 + joint) / (1 + (joint % 3))) * 5.7 + seed * 31 + joint * 13) - 0.5;

const posed = (now: Pose, { t, role: { seed }, mood, member, poseIn }: Playing, { exposures, attitudes }: Plan): Pose => {
  const exposure = latest(exposures, (at) => at <= t + 1e-6);
  const at = exposures[exposure]!;
  const from = (seconds: number) => poseIn(at - t + seconds);
  const [held, coming, past] = [from(0), from(LOOK_AHEAD), from(-LOOK_BACK)];
  const { windUp, followThrough, breath: [breathRate, breathDepth], slip, sag } = TEMPERAMENTS[mood];
  const away = SWINGING.has(member.action) ? 0 : windUp;
  /** Backs away from where a part is going, then carries it past where it stops. */
  const carried = (part: (pose: Pose) => number, limit: number) => part(held) - clamp((part(coming) - part(held)) * away, -limit, limit) + clamp((part(held) - part(past)) * followThrough, -limit, limit);

  const current = latest(attitudes, (attitude) => attitude.at <= at + 1e-6);
  const [previous, attitude] = [attitudes[Math.max(0, current - 1)]!, attitudes[current]!];
  const sinceAttitude = at - attitude.at;
  const taken = current === 0 ? 1 : smooth(sinceAttitude / 0.16) + Math.sin(clamp(sinceAttitude / 0.26) * Math.PI) * 0.25 * followThrough;
  const free = SPOKEN_FOR[member.action] ?? 1;
  const written = new Set(member.beats?.map(({ part }) => part));
  const bearing = (joint: keyof Bearing, variation = 0) =>
    lerp(struck(previous, joint, variation), struck(attitude, joint, variation), taken) * free * (WRITTEN[joint].some((part) => written.has(part)) ? UNDER_WRITTEN : 1);

  /** The face is glued to the front, so a mood never turns it further from the camera than the action already has. */
  const turned = held.yaw + held.headYaw;
  const towardsCamera = (angle: number) => (Math.abs(turned) > FACE_LOST && angle * turned > 0 ? -angle : angle);

  const moved = Math.abs(held.leftArm[0] - past.leftArm[0]) + Math.abs(held.rightArm[0] - past.rightArm[0]) + Math.abs(held.headRoll - past.headRoll) + Math.abs(held.lean - past.lean) + Math.abs(held.y - past.y) * 2;
  const rattle = (exposure % 2 ? 1 : -1) * Math.min(1, moved) * 0.09 * followThrough;
  const slipped = (joint: number, reach: number) => slipOf(exposure, seed, joint) * reach * slip;
  const breath = breathDepth * Math.sin((at * breathRate + noise(seed)) * Math.PI * 2);
  const sunk = sag * smooth(sinceAttitude / TEMPERAMENTS[attitude.mood].restless);
  const landing = clamp((past.y - held.y) * 1.6, 0, 0.16) * (held.y < 0.06 ? 1 : 0);
  const gathering = away * clamp((coming.y - held.y) * 2.4);

  const arm = (key: "leftArm" | "rightArm", side: number): Vec2 => {
    const idle = idleArm(held[key]);
    return [
      carried((pose) => pose[key][0], 0.5) + bearing("armsForward", side) * idle + slipped(side, 0.06) + rattle,
      carried((pose) => pose[key][1], 0.4) + (bearing("armsOut", side) + breath * 1.6) * idle + slipped(side + 2, 0.05) - rattle * 0.5,
    ];
  };
  /** A forearm trails behind an arm that swings fast. */
  const elbow = (index: 0 | 1, key: "leftArm" | "rightArm") =>
    Math.max(0, held.elbows[index] + bearing("elbows", index) * idleArm(held[key]) + clamp((past[key][0] - held[key][0]) * 0.7, -0.5, 0.7) + rattle);
  const seated = Math.min(...held.legs) > SEATED_LEGS;
  const lean = carried((pose) => pose.lean, 0.2) + (seated ? 0.4 : 1) * bearing("lean");
  const roll = carried((pose) => pose.roll, 0.15) + bearing("roll");

  return {
    ...held,
    x: carried((pose) => pose.x, 0.12) + slipped(5, 0.012), yaw: held.yaw + towardsCamera(bearing("yaw")) + slipped(6, 0.035),
    lean, roll: roll + slipped(7, 0.014),
    headYaw: carried((pose) => pose.headYaw, 0.3) + towardsCamera(bearing("headYaw")) + slipped(8, 0.03), headRoll: upTo(FURTHEST_TILT, roll + carried((pose) => pose.headRoll, 0.2), bearing("headRoll")) - roll + slipped(9, 0.028) + rattle,
    headPitch: upTo(FURTHEST_BOW, lean + carried((pose) => pose.headPitch, 0.2), bearing("headPitch") + sunk - breath) - lean,
    leftArm: arm("leftArm", 0), rightArm: arm("rightArm", 1), elbows: [elbow(0, "leftArm"), elbow(1, "rightArm")],
    crouch: seated ? 0 : clamp(held.crouch + bearing("crouch") + sunk * 0.5 + gathering),
    stretch: clamp(held.stretch + bearing("stretch") + breath - landing + clamp((held.y - past.y) * 0.5, 0, 0.1), -0.4, 0.5),
    expression: now.expression,
  };
};

/** A new face is glued on behind closed eyes, then stares for a moment so the change is seen. Shock never blinks. */
const SWAP_SECONDS = 0.1;
const STARE_SECONDS = 0.4;
const BLINK_SECONDS = 0.15;
const SHUT = 0.1;
const swapped = (pose: Pose, { sinceHit, mood, member: { mood: before, moodAfter }, poseIn }: Playing): Pose => {
  const swaps = moodAfter !== undefined && moodAfter !== before;
  if (swaps && sinceHit < 0 && sinceHit > -SWAP_SECONDS) return { ...pose, headPitch: pose.headPitch + 0.1, expression: { ...pose.expression, eyeOpen: 0.05 } };
  const staring = mood === "shocked" || (swaps && sinceHit >= 0 && sinceHit < STARE_SECONDS);
  return staring && pose.expression.eyeOpen < SHUT ? { ...pose, expression: { ...pose.expression, eyeOpen: poseIn(BLINK_SECONDS).expression.eyeOpen } } : pose;
};

/** Where a mood puts the camera: rolled a little, and higher or lower than the framing asks for, as a share of its distance. */
const VIEWS: Partial<Record<Mood, readonly [roll: number, rise: number]>> = { proud: [0, -0.09], angry: [0.022, -0.08], sly: [-0.035, -0.04], scared: [0.05, 0.12], sad: [0, 0.13], shocked: [-0.018, 0.02], tired: [0.025, 0.05], delighted: [0, -0.03] };
const viewed = (camera: Camera, [roll, rise]: readonly [number, number]): Camera => {
  const { eye, target } = camera;
  const distance = Math.hypot(eye[0] - target[0], eye[1] - target[1], eye[2] - target[2]);
  return { ...camera, eye: [eye[0], Math.max(0.35, eye[1] + rise * distance), eye[2]], roll: camera.roll + roll };
};
const LEVEL = [0, 0] as const;

export const createPaperManner = (production: Production): Manner => {
  const plans = new Map<CastMember, Plan>();
  const seeds = new Map(production.story.characters.map(({ id }, i) => [id, i + 1]));
  for (const timed of timedShots(production)) {
    const { words } = production.timing.lines[timed.line]!;
    const spokenAt = (word: number) => (word <= timed.shot.startWord ? timed.from : words[Math.min(word, words.length - 1)]!.start);
    for (const member of timed.shot.cast) plans.set(member, planFor(member, timed, setClock(timed), seeds.get(member.who)!, spokenAt));
  }
  return {
    pose: (pose, playing) => swapped(posed(pose, playing, plans.get(playing.member)!), playing),
    camera: (camera, { shot: { cast: [lead], camera: beats }, shotIndex, sinceHit }) => {
      if (!lead || beats?.length) return camera;
      const [before, after] = [VIEWS[lead.mood] ?? LEVEL, VIEWS[lead.moodAfter ?? lead.mood] ?? LEVEL];
      const k = smooth(sinceHit / 0.3);
      const side = shotIndex % 2 ? -1 : 1;
      return viewed(camera, [lerp(before[0], after[0], k) * side, lerp(before[1], after[1], k)]);
    },
  };
};
