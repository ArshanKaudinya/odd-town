/**
 * How paper people move: slid along and rocked on their lower edge by a hand nobody sees, with arms and head dangling from their pins.
 * A new face is printed on the other side of the head, so a strong feeling arrives by spinning it round. Everything follows from the time alone.
 */
import type { Camera } from "../../camera.ts";
import { clamp, lerp, noise, smooth, type Vec2 } from "../../geometry.ts";
import type { Manner, Playing } from "../../manner.ts";
import type { Expression, Pose } from "../../pose.ts";
import type { Action, BodyPart, Mood, Shot } from "../../story-spec.ts";
import type { Grasp } from "./bodies.ts";
import type { PaperPose } from "./paper-pose.ts";
import { TEMPERS, type Posture, type Temper } from "./temper.ts";

const STEP = 1 / 40;
const MEMORY = 22;
/** How much each of the last moments still shows in something that hangs loosely, adding up to 1. */
const dangling = (hertz: number, damping: number, delay: number): readonly number[] => {
  const speed = 2 * Math.PI * hertz;
  const ringing = speed * Math.sqrt(1 - Math.min(0.96, damping) ** 2);
  const raw = Array.from({ length: MEMORY }, (_, i) => { const since = i * STEP - delay; return since < 0 ? 0 : Math.exp(-damping * speed * since) * Math.sin(ringing * (since + STEP / 2)); });
  const total = raw.reduce((sum, weight) => sum + weight, 0);
  return raw.map((weight) => weight / total);
};
type Hanging = Record<"sheet" | "head" | "arms" | "forearms", readonly number[]>;
const hangings = new Map<Temper, Hanging>();
const hangingOf = (temper: Temper): Hanging => {
  let made = hangings.get(temper);
  if (!made) {
    const { tempo, damping } = temper;
    made = { sheet: dangling(5 * tempo, Math.max(0.5, damping), 0), head: dangling(3.8 * tempo, damping * 0.85, STEP), arms: dangling(3.9 * tempo, damping * 0.9, STEP), forearms: dangling(3 * tempo, damping * 0.75, STEP * 2) };
    hangings.set(temper, made);
  }
  return made;
};

const moodsOf = ({ member }: Playing): readonly [Mood, Mood] =>
  member.moodAfter ? [member.mood, member.moodAfter] : member.level === member.levelAfter ? [member.mood, member.mood] : ["calm", member.mood];
/** The head turns all the way round, and is showing its back at the moment the face changes. */
const arrivalOf = (playing: Playing) => {
  const [from, to] = moodsOf(playing);
  const { spins, seconds, knock } = TEMPERS[to].arrival;
  if (from === to) return { arrived: 1, spin: 0, shut: false, thump: 0 };
  const { sinceHit, role: { seed } } = playing;
  const k = sinceHit / seconds + 0.5;
  const way = noise(seed + 0.3) > 0.5 ? 1 : -1;
  return {
    arrived: smooth(sinceHit / (seconds * 1.3) + 0.3),
    spin: spins && k > 0 && k < 1 ? way * 2 * Math.PI * smooth(k) : 0,
    shut: !spins && Math.abs(sinceHit) < 0.07,
    thump: sinceHit > 0 ? knock * Math.exp(-6 * sinceHit) * Math.cos(20 * sinceHit) * smooth(sinceHit / 0.05) : 0,
  };
};
const blended = (a: Posture, b: Posture, k: number): Posture => {
  const at = (part: Exclude<keyof Posture, "arms">) => lerp(a[part], b[part], k);
  return { crouch: at("crouch"), stretch: at("stretch"), lean: at("lean"), nod: at("nod"), tip: at("tip"), headTip: at("headTip"), elbows: at("elbows"), arms: [lerp(a.arms[0], b.arms[0], k), lerp(a.arms[1], b.arms[1], k)] };
};

/** Time cut into pieces of uneven length: how long ago this one began, and noise from -1 to 1 for it and the one before. */
const pieceAt = (t: number, every: number, seed: number) => {
  const startOf = (i: number) => (i + 0.6 * noise(seed + i * 3.7)) * every;
  const guess = Math.floor(t / every);
  const index = t < startOf(guess) ? guess - 1 : guess;
  return { since: t - startOf(index), pick: (salt: number, back = 0) => noise(seed * 1.3 + (index - back) * 7.1 + salt) * 2 - 1 };
};

const ARM_BEATS: ReadonlySet<BodyPart> = new Set(["near-arm-forward", "near-arm-out", "near-elbow", "far-arm-forward", "far-arm-out", "far-elbow"]);
const LOOK_BEATS: ReadonlySet<BodyPart> = new Set(["look-sideways", "look-up"]);
/** Actions that leave the arms free to show the mood. */
const FREE_HANDED: ReadonlySet<Action> = new Set(["stand", "walk-in", "look-up", "look-down", "nod", "sulk"]);
const OPEN_HANDED: ReadonlySet<Action> = new Set(["talk", "shrug", "present", "wave", "clap", "push", "refuse", "panic", "cheer", "laugh", "jump", "dance", "shiver"]);
const RESTING: ReadonlySet<Action> = new Set(["sleep", "sit", "fall-over", "swim"]);
const BLINK = 0.05;

const acted = (planned: Pose, playing: Playing): PaperPose => {
  const { t, sinceHit, role: { seed, build }, member, mood, poseIn } = playing;
  const temper = TEMPERS[mood];
  const [from, to] = moodsOf(playing);
  const { arrived, spin, shut, thump } = arrivalOf(playing);
  const stance = blended(TEMPERS[from].posture, TEMPERS[to].posture, arrived);
  const parts = member.beats?.map(({ part }) => part) ?? [];
  const towards = Math.sign(planned.yaw) || (noise(seed) > 0.5 ? 1 : -1);
  const upright = RESTING.has(member.action) ? 0.25 : 1;

  const past = Array.from({ length: MEMORY }, (_, i) => (i ? poseIn(-i * STEP) : planned));
  const { sheet, head, arms, forearms } = hangingOf(temper);
  const hung = (channel: (pose: Pose) => number, weights: readonly number[]) => past.reduce((sum, pose, i) => sum + channel(pose) * weights[i]!, 0);
  /** Where something is on its way to, seen from what still lags behind. */
  const lag = (channel: (pose: Pose) => number, weights: readonly number[], most: number) => clamp(hung(channel, weights) - channel(planned), -most, most);

  const wave = (perSecond: number, phase = 0) => Math.sin((t * perSecond + noise(seed) + phase) * 2 * Math.PI);
  const rocking = temper.rock.radians * wave(temper.rock.perSecond) * upright;
  /** Dragged by its foot, a sheet leans back; when the foot stops, its top swings on. */
  const dragged = lag(({ x }) => x, head, 0.4) * -0.5 * upright;
  const flutter = temper.flutter * (noise(Math.floor(t * 30) + seed * 9) - 0.5) * 0.06;
  const hopping = temper.hop.metres * Math.abs(wave(temper.hop.perSecond / 2)) * upright;
  const falling = clamp((poseIn(-0.08).y - planned.y) * 1.2, 0, 0.14);
  const speaking = ({ expression: { mouthOpen } }: Pose) => (mouthOpen > 0.12 ? clamp(mouthOpen) : 0);
  const syllable = speaking(planned);
  /** The head comes to rest a moment after the mouth. */
  const talk = hung(speaking, sheet);

  const armed = parts.some((part) => ARM_BEATS.has(part));
  const resting = FREE_HANDED.has(member.action) && !armed ? 1 : 0;
  const holding = member.holds ? (towards > 0 ? 0 : 1) : -1;
  const free = (side: 0 | 1) => (side === holding ? 0 : resting);
  const armOf = (side: 0 | 1): Vec2 => {
    const at = (axis: 0 | 1) => hung((pose) => (side ? pose.rightArm : pose.leftArm)[axis], arms);
    const uneven = side ? 1 : 0.86;
    return [at(0) + free(side) * stance.arms[0] * uneven, at(1) + free(side) * stance.arms[1] * uneven + (rocking + dragged * 0.6) * (side ? 1 : -1) + thump * 0.35 + flutter];
  };
  const elbowOf = (side: 0 | 1) => clamp(hung((pose) => pose.elbows[side], forearms) + free(side) * stance.elbows + Math.abs(dragged) * 0.8, 0, 2.6);
  const [left, right] = [armOf(0), armOf(1)];

  const looked = parts.some((part) => LOOK_BEATS.has(part)) ? 0.2 : 1;
  const { every, rest, reach } = temper.glance;
  const { since: fixed, pick } = pieceAt(t, every, seed + 11);
  const glancing = (axis: 0 | 1, back = 0) => rest[axis] * (axis ? 1 : towards) + pick(axis + 2, back) * reach[axis];
  const gazing = (axis: 0 | 1) => lerp(glancing(axis, 1), glancing(axis), smooth(fixed / 0.06)) * looked;
  const peering = lerp(glancing(0, 1), glancing(0), smooth((fixed - 0.06) / 0.25)) * 0.18 * looked;

  const lids = (() => {
    const { since } = pieceAt(t, temper.blinkEvery, seed + 37);
    if (shut || (since < 0.12 && Math.abs(sinceHit) > 0.35)) return BLINK;
    const open = (seconds: number) => poseIn(seconds).expression.eyeOpen;
    /** The shared pose blinks on a beat of its own. Eyes that open again at once were only blinking. */
    return Math.max(planned.expression.eyeOpen, Math.min(open(-0.13), open(0.13)));
  })();
  const expression: Expression = {
    ...planned.expression, eyeOpen: lids, browRaise: planned.expression.browRaise * 0.5 + syllable * 0.35 + thump * 0.5,
    gaze: [clamp(planned.expression.gaze[0] + gazing(0), -1, 1), clamp(planned.expression.gaze[1] + gazing(1), -1, 1)],
  };
  const graspOf = (side: 0 | 1): Grasp => {
    if (side === holding) return "fist";
    const [swing, lift] = side ? right : left;
    if (member.action === "point" && swing > 0.8) return "point";
    if (OPEN_HANDED.has(member.action) || Math.max(swing, lift) > 1.1) return mood === "angry" ? "fist" : "open";
    return resting ? temper.grasp : "relaxed";
  };

  return {
    ...planned,
    y: planned.y + hopping + Math.max(0, thump) * 0.09 * upright,
    leftArm: left, rightArm: right, elbows: [elbowOf(0), elbowOf(1)],
    crouch: clamp(hung(({ crouch }) => crouch, sheet) + stance.crouch * upright + falling * 1.4),
    stretch: clamp(hung(({ stretch }) => stretch, sheet) + stance.stretch * upright + thump * 0.05 - falling * 0.5, -0.4, 0.5),
    lean: hung(({ lean }) => lean, sheet) + stance.lean * upright,
    roll: hung(({ roll }) => roll, sheet) - towards * stance.tip * upright + rocking + dragged + flutter,
    headYaw: hung(({ headYaw }) => headYaw, sheet) + peering,
    headRoll: hung(({ headRoll }) => headRoll, head) - towards * stance.headTip - rocking * 1.7 + lag(({ roll }) => roll, head, 0.35) + dragged * 0.7 + flutter + wave(2.1) * talk * 0.08,
    headPitch: hung(({ headPitch }) => headPitch, head) + stance.nod + talk * 0.08,
    expression,
    paper: { spin, feeling: { from, to, arrived }, face: mood, hands: [graspOf(0), graspOf(1)], wag: wave(0.7 + temper.rock.perSecond) * (0.08 + temper.rock.radians * 5) - dragged * build.headWidth },
  };
};

/** Somebody knocked the desk: the picture jumps once and settles. */
const knockOf = ({ cast }: Shot) => Math.max(0, ...cast.map(({ mood, moodAfter }) => (moodAfter && moodAfter !== mood ? TEMPERS[moodAfter].arrival.knock : 0)));
const knocked = (camera: Camera, { shot, sinceHit }: { readonly shot: Shot; readonly sinceHit: number }): Camera => {
  const strength = sinceHit < 0 ? 0 : knockOf(shot) * Math.exp(-10 * sinceHit);
  if (strength < 0.04) return camera;
  const lift = Math.sin(sinceHit * 58) * 0.026 * strength;
  const { eye: [ex, ey, ez], target: [tx, ty, tz] } = camera;
  return { ...camera, eye: [ex, ey + lift, ez], target: [tx, ty + lift, tz], roll: camera.roll + Math.sin(sinceHit * 47) * 0.007 * strength };
};
export const TOY_MANNER: Manner = { pose: acted, camera: knocked };
