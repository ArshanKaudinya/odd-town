/** Who is where in a scene, and what they are doing, at one moment. Worked out from the clock alone, so any moment can be shown again. */
import { act, chatter, SEATED } from "../../render/src/acting.ts";
import type { StagedThing } from "../../render/src/director.ts";
import { createThings, type Things } from "../../render/src/design/thing.ts";
import { bodyUnder, copiesOf, pileCount, pileSway } from "../../render/src/effect.ts";
import { clamp, compose, lerp, noise, rotateY, rotateZ, scale, smooth, translate } from "../../render/src/geometry.ts";
import { move } from "../../render/src/motion.ts";
import { castRole, headTop, headTransform, STANDING, type Pose, type Role } from "../../render/src/pose.ts";
import { thingNamed, type Action, type CastMember, type Mood, type Shot, type Thing } from "../../render/src/story-spec.ts";
import { STORYBOOK_MANNER } from "../../render/src/styles/flat-storybook/manner.ts";
import { characterOf, type Look } from "../src/look.ts";
import { asPlayed } from "../src/makeovers.ts";
import { nameFrom, type Resident } from "../src/residents.ts";
import { cuesOf, type Cue, type Gait } from "../src/script.ts";
import type { Scene } from "../src/town.ts";
import { block, fallsTo, standingAt, type Blocking, type Going, type Place, type Track } from "./blocking.ts";
import { physiqueOf, type Held } from "./figure.ts";
import { carriedBy, DROP_LANDS, tumbled, type Travelling } from "./gaits.ts";
import { flowing, habitAt, laidOver, landed, lookingAt, nodded, pullingUp, startled, whirling, WINDS_UP, windingUp, type Glance, standingYaw } from "./layers.ts";
import { partOf, type Beat, type Part, type Sight, type Standing } from "./reactions.ts";

export interface Performer { readonly role: Role; readonly pose: Pose; readonly mood: Mood; readonly look: Look; readonly things: Things; readonly held?: Held; /** What they are at, and since when. */ readonly doing: { readonly action: Action; readonly since: number; readonly speaking: boolean }; readonly going?: Going }
interface Speaking { readonly who: string; readonly text: string; readonly since: number }

const SHOT: Shot = { startWord: 0, place: "street", framing: "medium", cast: [], exhibits: [], hitWord: 0, sticker: "", crowd: false };

/** Whatever nobody has a design for any more is wrapped up. */
const WRAPPED = "gift";
const thingsFrom = (known: readonly Thing[]): Things => { const story = { things: [...known] }; const made = createThings(story); return (name) => made(thingNamed(story, name) ? name : WRAPPED); };
const plainThings = thingsFrom([]);

const roles = new WeakMap<Look, Role>();
const seedOf = (id: string) => [...id].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) % 997, 7);
const roleOf = (look: Look, things: Things): Role => { let role = roles.get(look); if (!role) roles.set(look, (role = castRole(physiqueOf(look), characterOf(look), seedOf(look.id), things))); return role; };

/** What somebody does at a moment, and what they did just before, so that one thing flows into the next. */
interface Now { readonly beat: Beat; readonly since: number; readonly last?: { readonly beat: Beat; readonly since: number } }
type Doing = (ahead: number) => Now;
const [FLOWS, GETS_UP] = [0.24, 0.55];
/** Actions that would walk somebody off their spot are done on the spot. */
const TRAVELS: ReadonlySet<Action> = new Set(["walk", "run", "walk-in"]);
const LONG_AGO = 99;

const performed = ({ character, build, seed, alive }: Role, t: number, doing: Doing): { readonly pose: Pose; readonly now: Now } => {
  const poseFor = (time: number, { beat: { action, mood, side, speaksUntil = -Infinity, from }, since }: Pick<Now, "beat" | "since">): Pose => {
    const passed = Math.min(since, LONG_AGO);
    const isSpeaking = from + since < speaksUntil;
    const { x: drift = 0, y: hop = 0, ...acted } = act(action, mood, { t: time, since: passed, sinceHit: passed, narrating: isSpeaking, seed, partner: side });
    const lowered = SEATED.has(action) ? build.hip * 0.78 * character.height : 0;
    const expression = isSpeaking && !acted.expression.mouthOpen ? { ...acted.expression, mouthOpen: chatter(time, seed) } : acted.expression;
    return { ...STANDING, ...acted, expression, yaw: 0, x: TRAVELS.has(action) ? 0 : drift, y: hop - lowered, size: character.height };
  };
  const poseIn = (ahead: number) => {
    const now = doing(ahead);
    const { last, since } = now;
    const flows = last && SEATED.has(last.beat.action) || last?.beat.action === "fall-over" ? GETS_UP : FLOWS;
    return last && since < flows ? flowing(poseFor(t + ahead, last), poseFor(t + ahead, now), smooth(since / flows)) : poseFor(t + ahead, now);
  };
  const now = doing(0);
  const { action, mood } = now.beat;
  const since = Math.min(now.since, LONG_AGO);
  const member: CastMember = { who: character.id, action, mood, holds: "", effect: "none", pileOf: "", level: 0, levelAfter: 0 };
  const pose = STORYBOOK_MANNER.pose(poseIn(0), { t, since, sinceHit: since, progress: 0.5, shot: SHOT, shotIndex: 0, role: { character, build, seed, alive }, mood, member, poseIn });
  /** Whoever has nothing to do has habits. */
  const idles = ({ beat, since: passed }: Pick<Now, "beat" | "since">) => (beat.action === "stand" ? smooth((passed - 0.7) / 0.6) : 0);
  const idle = idles(now) + (now.last ? idles(now.last) * (1 - smooth(now.since / FLOWS)) : 0);
  return { pose: laidOver(pose, habitAt(t, seed), Math.min(1, idle)), now };
};

const nowIn = (beats: readonly Beat[], into: number): Now => {
  const i = Math.max(0, beats.findLastIndex(({ from }) => from <= into));
  const [beat, before] = [beats[i]!, beats[i - 1]];
  return { beat, since: into - beat.from, last: before && { beat: before, since: into - before.from } };
};

/** Body, head and eyes turn one after the other. */
const [EYES, HEAD, BODY] = [0.14, 0.34, 0.6];
type Point = readonly [x: number, y: number, z: number];
const nearer = (a: Point, b: Point, k: number): Point => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
/** Which way to turn for something. It never flips over when that goes round behind somebody. */
const glanceAt = ([x, y, z]: Point, here: Place, eyeLevel: number): Glance => {
  const [dx, dz] = [x - here.x, z - here.z];
  const [angle, away] = [Math.atan2(dx, dz), Math.hypot(dx, dz)];
  return { turn: Math.sign(angle) * Math.min(Math.abs(angle), (Math.PI - Math.abs(angle)) * 2.4), up: Math.atan2(y - eyeLevel, Math.max(0.8, away)) };
};

/** Puts somebody on the ground: turned to what they look at or to where they go, and carried there by their feet. */
/** People turn to where they go with their face towards the picture, and always the same way round when they go straight to the back. */
const byTheFront = (heading: number) => (heading < -2.5 ? heading + Math.PI * 2 : heading);
const placed = (pose: Pose, here: Place, { yaw, going, travelling }: { readonly yaw: number; readonly going?: Pick<Going, "heading" | "seconds" | "share"> & { readonly keepsFacing: boolean }; readonly travelling?: Travelling }): Pose => {
  const total = going && going.share > 0 ? going.seconds / going.share : 1;
  const turned = going && !going.keepsFacing ? smooth(going.seconds / 0.2) * smooth((total - going.seconds) / 0.26) : 0;
  const facing = yaw + (going ? (byTheFront(going.heading) - yaw) * turned : 0);
  const at = { ...pose, x: here.x + pose.x, z: here.z + pose.z, yaw: facing + pose.yaw };
  if (!travelling) return at;
  const { pose: carried, face, weight, spin } = carriedBy(travelling);
  const under = flowing(at, { ...at, ...carried, y: at.y + (carried.y ?? 0), expression: { ...at.expression, ...(weight > 0.5 ? face : {}) } }, weight);
  return spin ? tumbled(under, spin) : under;
};

/** Everything about a scene that is worked out once. */
interface Staged {
  readonly cues: readonly Cue[]; readonly things: Things; readonly blocking: Blocking; readonly addressee: (cue: Cue) => string | undefined;
  readonly partOf: (who: string, standing: Standing) => Part; readonly heights: ReadonlyMap<string, number>;
}
const cuesFor = new WeakMap<Scene, readonly Cue[]>();
export const cuesIn = (scene: Scene): readonly Cue[] => { let made = cuesFor.get(scene); if (!made) cuesFor.set(scene, (made = cuesOf(scene.script.steps))); return made; };
const thingsFor = new WeakMap<Scene, Things>();
const thingsIn = (scene: Scene): Things => { let made = thingsFor.get(scene); if (!made) thingsFor.set(scene, (made = thingsFrom(scene.script.things))); return made; };

export const speakingAt = (scene: Scene, into: number): Speaking | undefined => {
  const cue = cuesIn(scene).find(({ step, from, until }) => step.kind === "say" && from <= into && into < until);
  return cue && cue.step.kind === "say" ? { who: cue.step.who, text: cue.step.text, since: into - cue.from } : undefined;
};

type Person = Pick<Resident, "id" | "look" | "name" | "job">;
const strangers = new WeakMap<Look, Person>();
/** Whoever came along with a scene. */
const strangerFrom = (look: Look): Person => { let made = strangers.get(look); if (!made) strangers.set(look, (made = { id: look.id, look, name: nameFrom(look.id), job: "newcomer" })); return made; };
export const personIn = (scene: Scene, id: string, residents: readonly Resident[], into: number): Person | undefined => {
  const found = residents.find((one) => one.id === id) ?? scene.script.newcomers.filter((look) => look.id === id).map(strangerFrom)[0];
  return found && asPlayed(scene.script, found, into).person;
};

const FLIERS: ReadonlySet<Look["species"]> = new Set(["bird", "alien"]);
const flies = ({ species, garments }: Look) => FLIERS.has(species) || garments.some(({ kind }) => kind === "wings" || kind === "jetpack");
const HOPPERS: ReadonlySet<Look["species"]> = new Set(["rabbit", "frog"]);
const gaitOf = ({ species, id }: Look): Gait => (HOPPERS.has(species) ? "hop" : species === "mouse" ? "sneak" : noise(seedOf(id) + 11) > 0.85 ? "roll" : noise(seedOf(id)) > 0.45 ? "run" : "walk");
const roomFor = (look: Look, things: Things) => Math.max(0.3, roleOf(look, things).build.shoulder * look.height);

const staged = new WeakMap<Scene, { readonly key: string; readonly made: Staged }>();
/** `starts` is where the residents of the scene are when it begins. */
export const setOf = (scene: Scene, residents: readonly Resident[], starts: ReadonlyMap<string, Place>): Staged => {
  const { script: { cast, newcomers, things: props, steps }, x } = scene;
  const key = cast.map((id) => { const at = starts.get(id); return at ? `${id} ${at.x.toFixed(2)} ${at.z.toFixed(2)}` : ""; }).join();
  const known = staged.get(scene);
  if (known?.key === key) return known.made;
  const [cues, things] = [cuesIn(scene), thingsIn(scene)];
  const people = [...cast.flatMap((id) => residents.filter((one) => one.id === id && starts.has(id))), ...newcomers.map(strangerFrom)];
  const isHere = (id: string) => people.some((one) => one.id === id);
  const addressee = (cue: Cue): string | undefined => {
    const i = cues.indexOf(cue);
    const who = "who" in cue.step ? cue.step.who : undefined;
    const speakers = [...cues.slice(Math.max(0, i - 3), i).reverse(), ...cues.slice(i + 1, i + 3)].flatMap(({ step }) => ("who" in step && step.who !== who && isHere(step.who) ? [step.who] : []));
    return speakers[0] ?? people.find(({ id }) => id !== who)?.id;
  };
  const usedThings = props.filter(({ id }) => steps.some((step) => step.kind === "thing" && step.thing === id));
  const blocking = block({
    x, cues, addressee, props: usedThings.map(({ id }) => { const { width, height, depth } = things(id); return { id, width, height, depth }; }),
    actors: people.map(({ id, look }) => ({ id, at: starts.get(id), radius: roomFor(look, things), seed: seedOf(id), flies: flies(look), gait: gaitOf(look) })),
    radiusAfter: (id, { step, from }) => { const look = personIn(scene, id, residents, from)?.look; return !look ? undefined : step.kind === "wear" ? roomFor(look, things) : step.kind === "change" && step.effect === "size" ? roomFor(look, things) * bodyUnder("size", step.level, roleOf(look, things).build).size : undefined; },
    copiesAfter: ({ step }) => (step.kind === "change" && step.effect === "copies" ? copiesOf(() => STANDING, step.level).length : 0),
  });
  const heights = new Map(people.map(({ id, look }) => [id, look.height]));
  const placeOf = (sight: Sight, into: number): Place => {
    if (sight.kind === "person") { const track = blocking.tracks.get(sight.id); if (track) return standingAt(track, into); }
    if (sight.kind === "thing") return blocking.things.get(sight.id) ?? { x, z: 0 };
    return { x, z: 5 };
  };
  const others = (who: string, into: number) => [...blocking.tracks].filter(([id, { comesAt, goesAt }]) => id !== who && comesAt <= into && into < goesAt).map(([, track]) => standingAt(track, into));
  const parts = new Map<string, Part>();
  const made: Staged = {
    cues, things, blocking, addressee, heights,
    partOf: (who, standing) => {
      let part = parts.get(who);
      if (!part) parts.set(who, (part = partOf(who, standing, {
        cues, seedOf, addressee,
        sideOf: (one, sight, into) => { const track = blocking.tracks.get(one); return track && placeOf(sight, into).x < standingAt(track, into).x ? -1 : 1; },
        /** Actions tip over away from the side they are done to. */
        topples: (one, into) => { const track = blocking.tracks.get(one); return track ? (-fallsTo(standingAt(track, into), others(one, into)) as -1 | 1) : 1; },
      })));
      return part;
    },
  };
  staged.set(scene, { key, made });
  return made;
};

/** Where houses are, for those who look at one. */
export type HouseAt = (place: string) => Place | undefined;
const pointFor = ({ x }: Scene, { blocking, things, heights }: Staged, sight: Sight, into: number, here: Place, houseAt: HouseAt): Point => {
  switch (sight.kind) {
    case "person": { const track = blocking.tracks.get(sight.id); if (!track) break; const { x: tx, z: tz, going } = standingAt(track, into); return [tx, 1.4 * (heights.get(sight.id) ?? 1) + (going?.leg.manner === "drop" ? Math.max(0, 9 * (1 - going.share / DROP_LANDS)) : 0), tz]; }
    case "thing": { const at = blocking.things.get(sight.id); return at ? [at.x, things(sight.id).height * 0.6, at.z] : [x, 1, 0]; }
    case "house": { const at = houseAt(sight.place); return at ? [at.x, 2.4, at.z] : [x, 2.4, -4]; }
    case "sky": return [here.x * 0.4 + x * 0.6, 9, here.z + 5];
    case "front": break;
  }
  return [here.x * 0.8 + x * 0.2, 1.5, here.z + 7];
};
const sightAt = (scene: Scene, set: Staged, { sights }: Part, into: number, here: Place, houseAt: HouseAt, seconds: number): Point => {
  const last = sights.findLastIndex(({ from }) => from <= into);
  const pointOf = (i: number) => pointFor(scene, set, sights[i]?.at ?? { kind: "front" }, into, here, houseAt);
  /** Three are enough: nobody looks at more than that at once. */
  let point = pointOf(Math.max(-1, last - 2));
  for (const i of [last - 1, last]) if (i >= 0 && sights[i]) point = nearer(point, pointOf(i), smooth((into - sights[i]!.from) / seconds));
  return point;
};
const glancesAt = (scene: Scene, set: Staged, part: Part, into: number, here: Place, height: number, houseAt: HouseAt) => {
  const glance = (seconds: number) => glanceAt(sightAt(scene, set, part, into, here, houseAt, seconds), here, 1.45 * height);
  return { eyes: glance(EYES), head: glance(HEAD), body: glance(BODY) };
};
/** Bangs, nods and new clothes, over whatever else they are doing. */
const shaken = (pose: Pose, { starts, nods, whirls }: Part, into: number): Pose => {
  let now = pose;
  for (const { from, strength } of starts) if (from < into && into < from + 1) now = laidOver(now, startled(into - from, strength));
  for (const from of nods) if (from < into && into < from + 1) now = laidOver(now, nodded(into - from));
  for (const from of whirls) if (Math.abs(into - from) < 1) now = laidOver(now, whirling(into - from));
  return now;
};
const ARRIVES: ReadonlySet<string> = new Set(["hop", "fly", "roll"]);
/** What is left of the last way they went, and what is to be seen of the next. */
const settledFrom = (pose: Pose, { legs }: Track, into: number): Pose => {
  let now = pose;
  const last = legs.findLast(({ until }) => until <= into);
  const next = legs.find(({ from }) => Math.abs(from - into) < WINDS_UP);
  if (next && !next.keepsFacing && next.manner !== "drop") now = laidOver(now, windingUp(into - next.from));
  if (last && !last.keepsFacing) now = laidOver(now, ARRIVES.has(last.manner) ? landed(into - last.until) : last.manner === "drop" ? {} : pullingUp(into - last.until, last.reached.at(-1)! / (last.until - last.from)));
  const dropped = legs.find(({ manner, from, until }) => manner === "drop" && from <= into && into < until + 1);
  return dropped ? laidOver(now, landed(into - lerp(dropped.from, dropped.until, DROP_LANDS), 1.2)) : now;
};

const levelAt = (cues: readonly Cue[], who: string, into: number) => {
  const changes = cues.filter(({ step, from }) => step.kind === "change" && step.who === who && from <= into);
  const last = changes.at(-1);
  if (last?.step.kind !== "change") return undefined;
  const { effect, level, pileOf } = last.step;
  const before = changes.at(-2)?.step;
  const from = before?.kind === "change" && before.effect === effect ? before.level : 0;
  const since = into - last.from;
  return { effect, pileOf, level: lerp(from, level, since <= 0 ? 0 : 1 - Math.exp(-7.5 * since) * Math.cos(15 * since)) };
};
/** How long before the end of a scene somebody who came along with it is gone in a puff. */
export const VANISHES = 0.45;

export interface Played { readonly performers: readonly Performer[]; readonly things: readonly (StagedThing & { readonly id: string })[] }
/** Everybody and everything in a scene. `into` is seconds since it began. */
export const playing = (scene: Scene, residents: readonly Resident[], set: Staged, into: number, t: number, houseAt: HouseAt): Played => {
  const { cues, things, blocking: { tracks, things: spots, copies } } = set;
  const stays = new Set(scene.settles.map(({ id }) => id));
  const acted = [...tracks].flatMap(([id, track]): Played[] => {
    const person = personIn(scene, id, residents, into);
    if (!person || into < track.comesAt || into >= track.goesAt) return [];
    const { look } = person;
    const isPassing = scene.script.newcomers.some((one) => one.id === id) && !stays.has(id);
    const leaves = isPassing ? 1 - smooth((into - (scene.until - scene.from) + VANISHES) / (VANISHES * 0.6)) : 1;
    if (leaves <= 0.01) return [];
    const [role, part, here] = [roleOf(look, things), set.partOf(id, "cast"), standingAt(track, into)];
    const change = levelAt(cues, id, into);
    const under = change ? bodyUnder(change.effect, change.level, role.build) : { headScale: 1, size: 1, y: 0 };
    const { pose: resting, now } = performed(role, t, (ahead) => nowIn(part.beats, into + ahead));
    const { eyes, head, body } = glancesAt(scene, set, part, into, here, look.height, houseAt);
    const going = here.going && { ...here.going, keepsFacing: here.going.leg.keepsFacing };
    const travelling = going && { manner: going.leg.manner, gone: going.gone, far: going.far, speed: going.speed, share: going.share, seconds: going.seconds, t, size: look.height * under.size, seed: role.seed, flaps: look.species === "bird" || look.garments.some(({ kind }) => kind === "wings") };
    const stood = placed(settledFrom(shaken(resting, part, into), track, into), here, { yaw: standingYaw(body), going, travelling });
    const looks = now.beat.action === "sleep" || now.beat.action === "fall-over" || part.whirls.some((from) => Math.abs(into - from) < 0.6) || (going && !going.keepsFacing && going.leg.manner !== "walk") ? stood : lookingAt(stood, eyes, head);
    const pose: Pose = { ...looks, y: looks.y + under.y, size: looks.size * under.size * leaves, headScale: under.headScale };
    const performer: Performer = { role, pose, mood: now.beat.mood, look, things, going: here.going, doing: { action: now.beat.action, since: now.since, speaking: into < (now.beat.speaksUntil ?? -Infinity) } };
    const twins = change?.effect === "copies" ? copiesOf(() => pose, change.level).map((copy, i): Performer => { const spot = copies.get(id)?.[i] ?? { x: 0, z: 0 }; return { ...performer, pose: { ...copy, x: pose.x + spot.x, z: pose.z + spot.z } }; }) : [];
    const carried: (StagedThing & { readonly id: string })[] = [];
    if (change?.effect === "pile") {
      const design = things(change.pileOf);
      const { build } = role;
      const [size, top, count] = [Math.min((build.headWidth * 1.15) / design.width, 0.5 / design.height), headTransform(build, pose), pileCount("pile", change.level)];
      for (let i = 0; i < Math.ceil(count); i++) carried.push({ id: `${id}-pile-${i}`, design, broken: 0, at: compose(top, translate(pileSway(t, i), build.headHeight * build.crown + 0.01 + i * design.height * size, 0), rotateZ(-pileSway(t, i) * 0.5), scale(size * clamp(count - i, 0.01))) });
    }
    return [{ performers: [performer, ...twins], things: carried }];
  });
  const shown = [...spots].flatMap(([id, { x, z }]): (StagedThing & { readonly id: string })[] => {
    const now = cues.findLast(({ step, from }) => step.kind === "thing" && step.thing === id && from <= into);
    if (now?.step.kind !== "thing") return [];
    const design = things(id);
    const moved = move(now.step.motion, { t, since: into - now.from, sinceHit: into - now.from - 0.35, perch: 0, perchDepth: 0, side: x > scene.x ? 1 : -1, height: design.height });
    if (moved.scale < 0.01 || moved.y > 40) return [];
    return [{ id, design, broken: moved.broken, at: compose(translate(x + moved.x, moved.y, z + moved.z), rotateY(moved.yaw), rotateZ(moved.roll), scale(moved.scale)) }];
  });
  return { performers: acted.flatMap(({ performers }) => performers), things: [...shown, ...acted.flatMap(({ things: held }) => held)] };
};

/** Something near that takes somebody's attention, as much as `weight` tells. */
export interface Drawn { readonly weight: number; readonly at: Point; readonly doing?: Doing; readonly shaken?: (pose: Pose) => Pose }
/** How somebody in the crowd takes a scene. */
export const watching = (scene: Scene, set: Staged, who: string, here: Place, into: number, weight: number, houseAt: HouseAt): Drawn => {
  const part = set.partOf(who, "audience");
  return { weight, at: sightAt(scene, set, part, into, here, houseAt, HEAD), doing: (ahead) => nowIn(part.beats, into + ahead), shaken: (pose) => shaken(pose, part, into) };
};
const TURN_SECONDS = 2.7;
const [TELLS, LISTENS]: readonly (readonly (readonly [Action, Mood])[])[] = [
  [["talk", "happy"], ["present", "proud"], ["talk", "delighted"], ["whisper", "sly"], ["point", "shocked"], ["talk", "worried"], ["laugh", "delighted"]],
  [["nod", "happy"], ["stand", "happy"], ["laugh", "delighted"], ["think", "calm"], ["stand", "shocked"], ["shrug", "calm"], ["stand", "calm"]],
];
/** Two neighbours take turns to talk. Both work it out by themselves, and come to the same. */
export const chatting = (who: string, other: string, at: Point, t: number, weight: number): Drawn => {
  const [first, pair] = [who < other, seedOf(who) + seedOf(other)];
  const beatAt = (turn: number): Beat => {
    const talks = (turn % 2 === 0) === first;
    const [action, mood] = (talks ? TELLS : LISTENS)![Math.floor(noise(pair + turn * 1.7 + (talks ? 0 : 5)) * TELLS!.length)]!;
    return { from: turn * TURN_SECONDS, action, mood, side: 1, ...(talks && action !== "laugh" && { speaksUntil: (turn + 0.75) * TURN_SECONDS }) };
  };
  return { weight, at, doing: (ahead) => { const time = t + ahead + noise(pair) * 9; const turn = Math.floor(time / TURN_SECONDS); return { beat: beatAt(turn), since: time - turn * TURN_SECONDS, last: { beat: beatAt(turn - 1), since: time - (turn - 1) * TURN_SECONDS } }; } };
};

export interface About { readonly t: number; readonly action: Action; readonly mood: Mood; readonly since: number; readonly holds?: string; readonly says?: boolean; /** The last one goes before the others. */ readonly drawn?: readonly Drawn[]; readonly walking?: { readonly heading: number; readonly gone: number; readonly far: number; readonly speed: number; readonly share: number; readonly seconds: number } }
const RUNS_FROM = 2.2;
/** Somebody who is simply about: on their way, busy with their own things, or watching what goes on near them. */
export const passing = ({ look }: Pick<Resident, "look">, spot: Place, { t, action, mood, since, holds, says = false, drawn = [], walking }: About): { readonly performers: readonly [Performer] } => {
  const role = roleOf(look, plainThings);
  const { seed } = role;
  const still: Beat = { from: 0, action: "stand", mood, side: 1 };
  const own: Beat = walking ? still : { from: 0, action, mood, side: 1, speaksUntil: says ? Infinity : undefined };
  let { pose, now } = performed(role, t, (ahead) => ({ beat: own, since: Math.max(0, since + ahead), last: { beat: still, since: LONG_AGO } }));
  let glance: Glance = { turn: 0.5 * Math.sin(seed), up: 0 };
  let attention = 0;
  for (const { weight, at, doing, shaken: shake } of drawn) {
    if (weight <= 0) continue;
    const k = smooth(weight);
    const taken = doing && performed(role, t, doing);
    if (taken) { pose = flowing(pose, shake?.(taken.pose) ?? taken.pose, k); if (weight > 0.5) now = taken.now; }
    const next = glanceAt(at, spot, 1.45 * look.height);
    glance = { turn: lerp(glance.turn, next.turn, k), up: lerp(glance.up, next.up, k) };
    attention = lerp(attention, 1, k);
  }
  const travelling: Travelling | undefined = walking && { manner: walking.speed > RUNS_FROM ? "run" : "walk", ...walking, t, size: look.height, seed, flaps: false };
  const stood = placed(pose, spot, { yaw: standingYaw(glance), going: walking && { ...walking, keepsFacing: false }, travelling });
  const seen = flowing(stood, lookingAt(stood, glance, glance), walking ? 0 : attention);
  const isBusy = !walking && attention < 0.5;
  return { performers: [{ role, pose: { ...seen, expression: walking ? stood.expression : seen.expression }, mood: now.beat.mood, look, things: plainThings, doing: { action: now.beat.action, since: now.since, speaking: says }, ...(holds && isBusy && { held: { design: plainThings(holds), side: 1 as const } }) }] };
};
/** Which way a cannon points, away from straight up. */
export const CANNON_LEANS = 0.42;
/** Somebody in the air between two streets. `share` goes from 0 to 1 while they fly. */
export const shotThrough = ({ look }: Pick<Resident, "look">, { t, share, heading, distance }: { readonly t: number; readonly share: number; readonly heading: number; readonly distance: number }): Performer => {
  const role = roleOf(look, plainThings);
  const { pose, now } = performed(role, t, (ahead) => ({ beat: { from: 0, action: "panic", mood: "scared", side: 1 }, since: 9 + ahead }));
  const turns = Math.max(1, Math.round(distance / 24));
  const height = 4 * share * (1 - share) * Math.min(15, 3.5 + distance * 0.16);
  const flying: Pose = { ...pose, yaw: heading, leftArm: [2.4, 0.5 + Math.sin(t * 23) * 0.3], rightArm: [2.4, 0.5 + Math.sin(t * 23 + 1) * 0.3], legs: [Math.sin(t * 19) * 0.5, -Math.sin(t * 19) * 0.5], stretch: 0.16 * (1 - share), y: height, headPitch: -0.3, expression: { ...pose.expression, eyeOpen: 1.15, mouth: "round", mouthOpen: 0.9 } };
  return { role, look, mood: "scared", things: plainThings, doing: { action: "panic", since: now.since, speaking: false }, pose: tumbled(flying, { angle: smooth(share) * turns * Math.PI * 2 + CANNON_LEANS * (1 - smooth(share)), height: 0.95 * look.height }) };
};
export const topOf = ({ role: { build }, pose }: Pick<Performer, "role" | "pose">) => pose.y + pose.size * headTop(build, pose.headScale);
/** The middle of the face, and half its height. */
export const faceOf = ({ role: { build }, pose }: Pick<Performer, "role" | "pose">) => {
  const half = (pose.size * pose.headScale * build.headHeight) / 2;
  return { at: [pose.x, pose.y + pose.size * build.neck + half, pose.z] as const, half };
};
