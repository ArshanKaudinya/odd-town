/**
 * How block people move. They cannot bend, so feeling comes from the whole body tipping, from planted hops, from joints that
 * snap and then hold, and from knowing when to stay perfectly still. What a story writes itself always wins.
 */
import { act, SEATED } from "../../acting.ts";
import { clamp, noise, smooth } from "../../geometry.ts";
import type { Manner, Playing } from "../../manner.ts";
import type { Pose } from "../../pose.ts";
import type { Action, Mood, Shot } from "../../story-spec.ts";
import { sinceImpact } from "./impact.ts";
import { operated } from "./operator.ts";
import { PERFORMANCES, type Part } from "./performance.ts";
import { HIP, legLengthOf, UNITS } from "./proportions.ts";
import { click, swell } from "./rhythm.ts";
import { ARMS, bothArms, DISPLACED, except, inStance, mix, plus, stanceOf, times, writtenBy, type Channel, type FullStance, type Stance } from "./stance.ts";
import { TEMPERS } from "./temper.ts";
import { grounded, jointed } from "./weight.ts";

const hashOf = (text: string) => [...text].reduce((hash, letter) => (hash * 31 + letter.charCodeAt(0)) % 9973, 7);
const takeOf = ({ member, shot, shotIndex }: Playing) => noise(hashOf(`${member.who} ${member.action} ${shot.place} ${shot.hitWord} ${shot.sticker} ${shotIndex}`));

/** Which side the other person or thing is on. The director says so only through the pose of an action that turns to them. */
const TOWARDS: Partial<Record<Action, (later: Pose) => number>> = {
  "fall-over": ({ roll }) => roll, push: ({ headYaw }) => headYaw,
  ...Object.fromEntries((["point", "present", "whisper"] as const).map((action) => [action, ({ leftArm, rightArm }: Pose) => rightArm[0] - leftArm[0]])),
};
const sideOf = ({ member: { action }, sinceHit, poseIn }: Playing, take: number): -1 | 1 => ((TOWARDS[action]?.(poseIn(Math.max(0, -sinceHit) + 1)) ?? take - 0.5) > 0 ? 1 : -1);

const AT_REST: Stance = { roll: 0, lean: 0, headYaw: 0, headRoll: 0, headPitch: 0, crouch: 0, stretch: 0, ...bothArms(0, 0.1), leftLeg: 0, rightLeg: 0 };
const PLACED: ReadonlySet<Channel> = new Set([...DISPLACED, "yaw"]);

/** The director already lowers whoever sits, by this share of their hips. Here the folded legs do it. */
const SEAT_DROP = (0.78 * HIP) / UNITS;

/** Everything on the table hops when something heavy lands on it. */
const jolted = (shot: Shot, sinceHit: number): Stance => {
  const impact = sinceImpact(shot, sinceHit);
  if (impact === undefined) return {};
  const flung = 0.35 * swell(impact, 0.03, 0.12, 0.3);
  return { y: 0.09 * swell(impact, 0.01, 0.09, 0.19), crouch: 0.22 * swell(impact, 0.17, 0.23, 0.42), leftLift: flung, rightLift: flung };
};

const WIND_UP = { seconds: 0.12, share: 0.24 } as const;
const CARRY_ON = { seconds: 0.08, share: 0.3 } as const;
/** Written movement gets its wind-up, its overshoot, and loose parts that lag behind the body. */
const withMomentum = (now: FullStance, { poseIn, member }: Playing, written: ReadonlySet<Channel>): Stance => {
  if (!member.beats?.length) return {};
  const soon = stanceOf(poseIn(WIND_UP.seconds));
  const before = stanceOf(poseIn(-CARRY_ON.seconds));
  const gone = (channel: Channel) => now[channel] - before[channel];
  const own: Stance = {};
  for (const channel of written) own[channel] = CARRY_ON.share * gone(channel) - WIND_UP.share * (soon[channel] - now[channel]);
  const leaping = member.beats.some(({ part }) => part === "up");
  const rising = leaping ? gone("y") : 0;
  const falling = leaping ? clamp(before.y - stanceOf(poseIn(-2 * CARRY_ON.seconds)).y, -0.4, 0) : 0;
  const flung = -0.9 * gone("lean");
  const spread = 0.5 * Math.abs(gone("yaw")) - 1.6 * rising;
  const loose: Stance = {
    headPitch: -0.55 * gone("lean") - 0.25 * rising, headRoll: -0.55 * gone("roll"), headYaw: -0.45 * gone("yaw"),
    leftSwing: flung, rightSwing: flung, leftLift: spread + 0.6 * gone("roll"), rightLift: spread - 0.6 * gone("roll"),
    stretch: 0.35 * Math.abs(rising), crouch: 1.6 * Math.max(0, rising - falling) * (falling < -0.02 ? 1 : 0),
  };
  return { ...except(loose, written), ...own };
};

/** In a close-up the same hop would throw the face out of the picture. */
const CLOSE_UP_HOP = 0.25;
/** Nobody moves in the last moment before a blow lands. */
const HUSH = { from: -0.5, seconds: 0.25 } as const;
/** The eyes get there before the head does. */
const EYES_AHEAD = 0.12;
/** A new face goes on behind a blink, unless the news is too shocking to blink at. */
const FACE_SWAP = 0.07;
const DROWSY: ReadonlySet<Mood> = new Set(["calm", "tired", "sad"]);
const WIDE_EYED: ReadonlySet<Mood> = new Set(["shocked", "scared"]);

const pose = (planned: Pose, playing: Playing): Pose => {
  const { t, since, sinceHit, role: { seed, character }, member, shot } = playing;
  const { action, level, levelAfter } = member;
  const moodAfter = member.moodAfter ?? member.mood;
  const changing = moodAfter !== member.mood || level !== levelAfter;
  const moodBefore: Mood = level !== levelAfter && !member.moodAfter ? "calm" : member.mood;
  const written = writtenBy(member);
  /** Whoever gets a fright in their sleep sits there wide awake. */
  const woken = action === "sleep" && changing && sinceHit > 0 && !DROWSY.has(moodAfter);
  const take = takeOf(playing);
  const side = sideOf(playing, take);
  const directed = (at: number) => act(action, moodBefore, { t: t - since + at, since: at, sinceHit: sinceHit - since + at, narrating: false, seed, partner: side });
  const now = stanceOf(planned);
  const { x = 0, y = 0 } = directed(since);
  const seat = SEATED.has(action) ? SEAT_DROP * planned.size : 0;
  const spot: FullStance = { ...now, x: now.x - x, y: now.y - y * planned.size + seat, ...except(AT_REST, written) };
  const hopSize = planned.size * (shot.framing === "close" ? CLOSE_UP_HOP : 1);
  /** A small body is quicker on its feet than a big one. */
  const nimble = character.height ** -0.4;
  const restlessAs = (mood: Mood, felt: number, ahead = 0) => except(TEMPERS[mood].restless({ t: (t + ahead) * nimble, felt, seed: seed + take }), written);

  const performed = (mood: Mood, felt: number, liveliness: number): FullStance => {
    const { tempo, vigour, posture } = TEMPERS[mood];
    const part: Part = { t, since, sinceHit, at: felt * tempo * nimble, mood, vigour, seed, take, side, travelled: (at) => directed(at).x ?? 0 };
    const performance = except(PERFORMANCES[woken ? "sit" : action](part), written);
    const busyArms = "leftSwing" in performance || "rightSwing" in performance;
    const inPlace = { ...spot, ...except(performance, PLACED) };
    const moved: Stance = { x: performance.x ?? 0, y: (performance.y ?? 0) * hopSize, z: performance.z ?? 0, yaw: performance.yaw ?? 0 };
    return plus(inPlace, moved, except(posture, busyArms ? new Set([...written, ...ARMS]) : written), times(restlessAs(mood, felt), liveliness));
  };

  const before = performed(moodBefore, since, changing ? 1 - smooth((sinceHit - HUSH.from) / HUSH.seconds) : 1);
  const settled = changing && sinceHit > 0 ? mix(before, performed(moodAfter, sinceHit, 1), click(sinceHit, TEMPERS[moodAfter].arrival)) : before;
  const reactions = [changing ? TEMPERS[moodAfter].arriving(sinceHit) : {}, jolted(shot, sinceHit)].map(({ y: up = 0, ...rest }) => except({ ...rest, y: up * hopSize }, written));
  const stance = jointed(plus(settled, ...reactions, withMomentum(now, playing, written)));

  const expression = woken ? act("sit", moodAfter, { t, since, sinceHit, narrating: false, seed, partner: side }).expression : planned.expression;
  const feeling = changing && sinceHit > 0 ? moodAfter : moodBefore;
  const felt = feeling === moodBefore ? since : sinceHit;
  const turning = (restlessAs(feeling, felt, EYES_AHEAD).headYaw ?? 0) - (restlessAs(feeling, felt).headYaw ?? 0);
  const blinking = changing && !WIDE_EYED.has(moodAfter) && sinceHit > -FACE_SWAP && sinceHit < FACE_SWAP;
  return grounded({
    ...inStance(planned, stance),
    expression: { ...expression, gaze: [clamp(expression.gaze[0] + turning * 6, -1, 1), expression.gaze[1]], eyeOpen: blinking ? 0.05 : expression.eyeOpen },
  }, legLengthOf(stance.crouch));
};

export const BLOCKY_MANNER: Manner = { pose, camera: operated };
