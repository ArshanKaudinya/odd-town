/** Who is where in the picture, and what they are doing, at one moment. Worked out from the clock alone, so any moment can be shown again. */
import { act, SEATED } from "../../render/src/acting.ts";
import type { Performer, StagedThing } from "../../render/src/director.ts";
import { createThings, type ThingDesign, type Things } from "../../render/src/design/thing.ts";
import { bodyUnder, copiesOf, pileCount, pileSway } from "../../render/src/effect.ts";
import { clamp, compose, lerp, rotateY, rotateZ, scale, smooth, translate, type Vec2, type Vec3 } from "../../render/src/geometry.ts";
import { move } from "../../render/src/motion.ts";
import { castRole, handAt, headTop, headTransform, STANDING, type Pose, type Role } from "../../render/src/pose.ts";
import type { Action, CastMember, Character, Mood, Shot, Thing } from "../../render/src/story-spec.ts";
import { STORYBOOK_PHYSIQUE } from "../../render/src/styles/flat-storybook/body.ts";
import { STORYBOOK_MANNER } from "../../render/src/styles/flat-storybook/manner.ts";
import type { Resident } from "../src/residents.ts";
import { cuesOf, type Cue } from "../src/script.ts";
import type { Spot } from "../src/street.ts";
import type { Scene } from "../src/town.ts";

/** What somebody is up to: since when, and what came before it, so that one thing flows into the next. */
interface Doing { readonly action: Action; readonly mood: Mood; readonly since: number; readonly speaking: boolean }
interface Company { readonly performers: readonly Performer[]; readonly things: readonly StagedThing[] }
export interface Speaking { readonly who: string; readonly text: string; readonly since: number }

const SHOT: Shot = { startWord: 0, place: "street", framing: "medium", cast: [], exhibits: [], hitWord: 0, sticker: "", crowd: false };
const FLOWS = 0.22;

const roles = new WeakMap<Character, Role>();
const seedOf = (id: string) => [...id].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) % 997, 7);
export const roleOf = (look: Character, things: Things): Role => { let role = roles.get(look); if (!role) roles.set(look, (role = castRole(STORYBOOK_PHYSIQUE, look, seedOf(look.id), things))); return role; };
const plainThings = createThings({ things: [] });

const mixedPair = (a: Vec2, b: Vec2, k: number): Vec2 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
const NUMBERS = ["x", "y", "z", "yaw", "lean", "roll", "size", "headScale", "headYaw", "headRoll", "headPitch", "crouch", "stretch"] as const;
const PAIRS = ["leftArm", "rightArm", "elbows", "legs"] as const;
const flowing = (a: Pose, b: Pose, k: number): Pose => (k >= 1 ? b : k <= 0 ? a : {
  ...b, ...Object.fromEntries(NUMBERS.map((part) => [part, lerp(a[part], b[part], k)])), ...Object.fromEntries(PAIRS.map((part) => [part, mixedPair(a[part], b[part], k)])),
});
/** Actions that would walk somebody off their spot are done on the spot. */
const TRAVELS: ReadonlySet<Action> = new Set(["walk", "run", "walk-in"]);

interface Body { readonly at: Vec3; readonly yaw: number; readonly partner: -1 | 0 | 1; readonly doing: (t: number) => Doing; readonly before?: (t: number) => Doing | undefined; readonly under?: Pick<Pose, "headScale" | "size" | "y"> }
const performed = (role: Role, t: number, { at: [x, y, z], yaw, partner, doing, before, under = { headScale: 1, size: 1, y: 0 } }: Body): Performer => {
  const { character, seed } = role;
  const poseFor = (time: number, now: Doing): Pose => {
    const { x: drift = 0, y: hop = 0, yaw: turn = 0, ...acted } = act(now.action, now.mood, { t: time, since: now.since, sinceHit: now.since, narrating: now.speaking, seed, partner });
    const lowered = SEATED.has(now.action) ? STORYBOOK_PHYSIQUE.hip * 0.78 * character.height : 0;
    return { ...STANDING, ...acted, yaw: yaw + turn, x: x + (TRAVELS.has(now.action) ? 0 : drift), z, y: y + under.y + hop - lowered, size: under.size * character.height, headScale: under.headScale };
  };
  const poseAt = (time: number) => {
    const now = doing(time);
    const last = now.since < FLOWS ? before?.(time) : undefined;
    return last ? flowing(poseFor(time, last), poseFor(time, now), smooth(now.since / FLOWS)) : poseFor(time, now);
  };
  const { action, mood, since } = doing(t);
  const member: CastMember = { who: character.id, action, mood, holds: "", effect: "none", pileOf: "", level: 0, levelAfter: 0 };
  return { role, mood, pose: STORYBOOK_MANNER.pose(poseAt(t), { t, since, sinceHit: since, progress: 0.5, shot: SHOT, shotIndex: 0, role, mood, member, poseIn: (seconds) => poseAt(t + seconds) }) };
};

const LONGEST_HELD = 1.4;
export const inHand = (performer: Performer, design: ThingDesign, side: -1 | 1): StagedThing => {
  const { pose, role: { build } } = performer;
  const [x, y, z] = handAt(build, pose, side);
  const size = Math.min(1, LONGEST_HELD / Math.max(design.width, design.height));
  const long = design.height * size > 0.75;
  const under = long ? Math.min(design.height * size * 0.55, y - 0.02) : design.height * size * 0.3;
  return { design, broken: 0, inHand: { performer, side }, at: compose(translate(x, y - under, z), rotateY(pose.yaw), translate(0, 0, long ? 0.04 : (design.depth * size) / 2 + 0.05), scale(size)) };
};

const TOWARDS = 0.62;
const STRIDES: Record<"walk" | "run", Doing> = { walk: { action: "walk", mood: "calm", since: 9, speaking: false }, run: { action: "run", mood: "worried", since: 9, speaking: false } };

/** Somebody who is simply about: on their way, or busy with their own things. */
export const passing = ({ look }: Resident, spot: Spot, { t, action, mood, since, going, hurried, holds }: { readonly t: number; readonly action: Action; readonly mood: Mood; readonly since: number; readonly going?: number; readonly hurried?: boolean; readonly holds?: string }): Company => {
  const performer = performed(roleOf(look, plainThings), t, { at: [spot.x, 0, spot.z], yaw: going ? going * 1.05 : 0.18 * Math.sin(seedOf(look.id)), partner: 0, doing: () => (going ? STRIDES[hurried ? "run" : "walk"] : { action, mood, since, speaking: false }) });
  return { performers: [performer], things: holds ? [inHand(performer, plainThings(holds), 1)] : [] };
};

const sets = new WeakMap<Scene, { readonly cues: readonly Cue[]; readonly things: Things }>();
export const setOf = (scene: Scene) => { let made = sets.get(scene); if (!made) sets.set(scene, (made = { cues: cuesOf(scene.script.steps), things: createThings({ things: [...scene.script.things] as Thing[] }) })); return made; };
export const speakingAt = (scene: Scene, into: number): Speaking | undefined => {
  const cue = setOf(scene).cues.find(({ step, from, until }) => step.kind === "say" && from <= into && into < until);
  return cue && cue.step.kind === "say" ? { who: cue.step.who, text: cue.step.text, since: into - cue.from } : undefined;
};

/** How somebody takes what others do, when nothing has been written for them. */
const REACTS: Partial<Record<Mood, Mood>> = { angry: "worried", shocked: "shocked", scared: "worried", sad: "sad", delighted: "happy" };
const doingIn = (cues: readonly Cue[], who: string, into: number): Doing => {
  const own = cues.findLast(({ step, from }) => from <= into && ((("who" in step && step.who === who) && (step.kind === "say" || step.kind === "act")) || step.kind === "all"));
  const heard = cues.findLast(({ step, from, until }) => from <= into && into < until + 0.6 && ((step.kind === "say" && step.who !== who) || step.kind === "thing"));
  if (!own) return { action: "stand", mood: heard?.step.kind === "thing" ? "shocked" : "calm", since: into, speaking: false };
  const { step, from, until } = own;
  const mood = "mood" in step ? step.mood : "calm";
  if (into < until || step.kind === "all") return into < until + 1.2 || step.kind !== "all" ? { action: step.kind === "say" ? step.action ?? "talk" : "action" in step && step.action ? step.action : "stand", mood, since: into - from, speaking: step.kind === "say" && into < until - 0.5 } : { action: "stand", mood, since: into - until - 1.2, speaking: false };
  if (step.kind === "act" && step.action === "fall-over") return { action: "fall-over", mood, since: into - from, speaking: false };
  if (heard && heard.from > from) return { action: "stand", mood: heard.step.kind === "thing" ? "shocked" : ("mood" in heard.step && REACTS[heard.step.mood]) || mood, since: into - heard.from, speaking: false };
  return { action: "stand", mood, since: into - until, speaking: false };
};

const ARRIVES_FROM = 5.5;
/** Where everybody in a scene stands. Locals are where the town has them; whoever came along stands at the end. */
const standsAt = (scene: Scene, who: string, locals: ReadonlyMap<string, Spot>): Vec3 => {
  const local = locals.get(who);
  if (local) return [local.x, 0, local.z];
  const i = scene.script.newcomers.findIndex(({ id }) => id === who);
  return [scene.x + (i ? -3.1 : 2.6), 0, -0.45];
};
/** A thing that people can gather round stands between them; anything bigger stands behind them. */
const thingSpot = (scene: Scene, name: string, design: ThingDesign): Vec3 => {
  const i = scene.script.things.findIndex(({ id }) => id === name);
  if (design.width > 1.5 || design.height > 1.9) return [scene.x + i * 1.2, 0, Math.max(-1.4, -2.9 + design.depth / 2)];
  return [scene.x + [0, 1.9, -1.9][i % 3]!, 0, i ? -0.7 : 0.05];
};
const levelAt = (cues: readonly Cue[], who: string, into: number) => {
  const changes = cues.filter(({ step, from }) => step.kind === "change" && step.who === who && from <= into);
  const last = changes.at(-1);
  if (!last || last.step.kind !== "change") return undefined;
  const { effect, level, pileOf } = last.step;
  const before = changes.at(-2)?.step;
  const from = before?.kind === "change" && before.effect === effect ? before.level : 0;
  const since = into - last.from;
  return { effect, pileOf, level: lerp(from, level, since <= 0 ? 0 : 1 - Math.exp(-7.5 * since) * Math.cos(15 * since)) };
};

/** Everybody and everything in a scene. `into` is seconds since it began. */
export const playing = (scene: Scene, residents: readonly Resident[], locals: ReadonlyMap<string, Spot>, into: number, t: number): Company => {
  const { cues, things } = setOf(scene);
  const { cast, newcomers, things: props } = scene.script;
  const everybody = [...cast.flatMap((who) => residents.filter(({ id }) => id === who).map(({ look }) => look)), ...newcomers];
  const spots = new Map(everybody.map(({ id }) => [id, standsAt(scene, id, locals)]));
  const speaking = speakingAt(scene, into);
  const lastSpeaker = cues.findLast(({ step, from }) => step.kind === "say" && from <= into)?.step;
  const listenedTo = speaking?.who ?? (lastSpeaker?.kind === "say" ? lastSpeaker.who : everybody[0]?.id);
  const busyThing = cues.findLast(({ step, from, until }) => step.kind === "thing" && from <= into && into < until + 0.3)?.step;

  const staged = everybody.flatMap((look): Company[] => {
    const { id } = look;
    const arrival = cues.find(({ step }) => step.kind === "arrive" && step.who === id);
    const departure = cues.find(({ step, from }) => step.kind === "leave" && step.who === id && from <= into);
    const stranger = newcomers.includes(look);
    if (stranger && arrival && into < arrival.from) return [];
    const [x, y, z] = spots.get(id)!;
    const side = Math.sign(x - scene.x) || 1;
    const coming = arrival ? 1 - clamp((into - arrival.from) / (arrival.until - arrival.from)) : 0;
    const going = departure ? clamp((into - departure.from) / (departure.until - departure.from)) : 0;
    if (going >= 1) return [];
    const away = side * ARRIVES_FROM * Math.max(coming ** 1.6, going ** 1.6);
    const eyes = busyThing?.kind === "thing" ? thingSpot(scene, busyThing.thing, things(busyThing.thing))[0] : listenedTo === id ? [...spots].filter(([who]) => who !== id).sort(([, a], [, b]) => Math.abs(a[0] - x) - Math.abs(b[0] - x))[0]?.[1][0] ?? scene.x : spots.get(listenedTo ?? "")?.[0] ?? scene.x;
    const partner = (Math.sign(Math.round((eyes - x) * 10)) || -side) as -1 | 1;
    const walking = coming > 0 || going > 0;
    const change = levelAt(cues, id, into);
    const role = roleOf(look, things);
    const under = change ? bodyUnder(change.effect, change.level, STORYBOOK_PHYSIQUE) : undefined;
    const performer = performed(role, t, {
      at: [x + away, y, z], partner, under, yaw: walking ? (coming > 0 ? -side : side) * 1.05 : partner * TOWARDS,
      doing: (time) => (walking ? STRIDES.walk : doingIn(cues, id, into + time - t)), before: (time) => { const now = into + time - t; return doingIn(cues, id, now - FLOWS); },
    });
    const copies = change?.effect === "copies" ? copiesOf(() => performer.pose, change.level).map((pose): Performer => ({ ...performer, pose })) : [];
    const carried: StagedThing[] = [];
    if (change?.effect === "pile") {
      const design = things(change.pileOf);
      const [size, head, count] = [Math.min((role.build.headWidth * 1.15) / design.width, 0.5 / design.height), headTransform(role.build, performer.pose), pileCount("pile", change.level)];
      for (let i = 0; i < Math.ceil(count); i++) carried.push({ design, broken: 0, at: compose(head, translate(pileSway(t, i), role.build.headHeight * role.build.crown + 0.01 + i * design.height * size, 0), rotateZ(-pileSway(t, i) * 0.5), scale(size * clamp(count - i, 0.01))) });
    }
    return [{ performers: [performer, ...copies], things: carried }];
  });

  const shown = props.flatMap(({ id }): StagedThing[] => {
    const moves = cues.filter(({ step }) => step.kind === "thing" && step.thing === id);
    const now = moves.findLast(({ from }) => from <= into);
    if (!now || now.step.kind !== "thing") return [];
    const design = things(id);
    const [x, y, z] = thingSpot(scene, id, design);
    const sinceHit = into - now.from - 0.35;
    const moved = move(now.step.motion, { t, since: into - now.from, sinceHit, perch: 0, perchDepth: 0, side: x > scene.x ? 1 : -1, height: design.height });
    if (moved.scale < 0.01 || moved.y > 40) return [];
    return [{ design, broken: moved.broken, at: compose(translate(x + moved.x, y + moved.y, z + moved.z), rotateY(moved.yaw), rotateZ(moved.roll), scale(moved.scale)) }];
  });
  return { performers: staged.flatMap(({ performers }) => performers), things: [...shown, ...staged.flatMap(({ things: held }) => held)] };
};
export const topOf = ({ role: { build }, pose }: Performer): Vec3 => [pose.x, pose.y + pose.size * headTop(build, pose.headScale), pose.z];
