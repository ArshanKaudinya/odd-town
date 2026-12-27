/** Who is where in a scene, and what they are doing, at one moment. Worked out from the clock alone, so any moment can be shown again. */
import { act, chatter, SEATED } from "../drawing/acting.ts";
import { createThings, type StagedThing, type Things } from "../drawing/thing.ts";
import { bodyUnder, copiesOf, pileCount, pileSway } from "../drawing/effect.ts";
import { clamp, compose, lerp, noise, rotateY, rotateZ, scale, smooth, translate, type Vec3 } from "../drawing/geometry.ts";
import { move } from "../drawing/motion.ts";
import { castRole, headTop, headTransform, STANDING, type Pose, type Role } from "../drawing/pose.ts";
import { thingNamed, type Action, type Mood, type Thing } from "../drawing/vocabulary.ts";
import { withManner } from "../drawing/manner.ts";
import { characterOf, type Look } from "../src/look.ts";
import { asPlayed } from "../src/makeovers.ts";
import { nameFrom, type Resident } from "../src/residents.ts";
import { moveOf } from "../src/movements.ts";
import type { AnyMove, Move } from "../src/moves.ts";
import { placeCalled, PLACES } from "../src/places.ts";
import { cuesOf, GETS_THERE, OPENING, type Cue, type Gait } from "../src/script.ts";
import type { Scene } from "../src/town.ts";
import { block, fallsTo, standingAt, type Blocking, type Going, type Place, type Track } from "./blocking.ts";
import { brawlingPose, lostIn } from "./brawling.ts";
import { handOf, touching, weightAt, type Side } from "./contacts.ts";
import { physiqueOf, type Held } from "./figure.ts";
import { carriedBy, CYCLES, DROP_LANDS, tumbled, type Travelling } from "./gaits.ts";
import { holding } from "./grips.ts";
import { designOf, flownTo, handlingOf, isJuggling, isSoft, juggled, sharedOut, toolFor, type Handling, type InHand } from "./handling.ts";
import { flowing, habitAt, laidOver, landed, lookingAt, nodded, pullingUp, startled, whirling, WINDS_UP, windingUp, type Glance, standingYaw } from "./layers.ts";
import { moving, playingOf, weightOf, leadsBack, type Placed } from "./moving.ts";
import { blowsIn, BRAWLS, contactOf, isDoneAt, performancesOf, shareAt, type Blow, type Performance } from "./performing.ts";
import { lengthwise, onHead, onThing, ridesOf, seated, type Ride } from "./riding.ts";
import { partOf, type Beat, type Part, type Sight, type Standing } from "./reactions.ts";

export interface Performer { readonly role: Role; readonly pose: Pose; readonly mood: Mood; readonly look: Look; readonly things: Things; readonly held?: Held; /** What they are at, and since when. */ readonly doing: { readonly action: Action; readonly since: number; readonly speaking: boolean; /** What they do with their body meanwhile, and since when. */ readonly move?: { readonly id: string; readonly since: number } }; readonly going?: Going }
interface Speaking { readonly who: string; readonly text: string; readonly since: number }

/** Whatever nobody has a design for any more is wrapped up. */
const WRAPPED = "gift";
const thingsFrom = (known: readonly Thing[]): Things => { const made = createThings(known); return (name) => made(thingNamed(known, name) ? name : WRAPPED); };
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
    const { x: drift = 0, y: hop = 0, ...acted } = act(action, mood, { t: time, since: passed, sinceHit: passed, isSpeaking, seed, partner: side });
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
  const pose = withManner({ t, role: { character, build, seed, alive }, action, mood, poseIn });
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

const RAMP = 0.35;
const RAISED = PLACES.flatMap(({ spot, up }) => (up ? [{ ...spot, ...up }] : []));
/** A stage or a trampoline is higher than the street, and people get on it with a short step. */
export const groundAt = ({ x, z }: Place) => RAISED.reduce((high, one) => (Math.abs(one.x - x) > one.reach + RAMP ? high : Math.max(high, one.height * smooth((one.reach + RAMP - Math.hypot(one.x - x, one.z - z)) / RAMP))), 0);

/** Puts somebody on the ground: turned to what they look at or to where they go, and carried there by their feet. */
/** People turn to where they go with their face towards the picture, and always the same way round when they go straight to the back. */
const byTheFront = (heading: number) => (heading < -2.5 ? heading + Math.PI * 2 : heading);
const placed = (pose: Pose, here: Place, { yaw, going, travelling }: { readonly yaw: number; readonly going?: Pick<Going, "heading" | "seconds" | "share"> & { readonly keepsFacing: boolean }; readonly travelling?: Travelling }): Pose => {
  const total = going && going.share > 0 ? going.seconds / going.share : 1;
  const turned = going && !going.keepsFacing ? smooth(going.seconds / 0.2) * smooth((total - going.seconds) / 0.26) : 0;
  const facing = yaw + (going ? (byTheFront(going.heading) - yaw) * turned : 0);
  const at = { ...pose, x: here.x + pose.x, y: groundAt(here) + pose.y, z: here.z + pose.z, yaw: facing + pose.yaw };
  if (!travelling) return at;
  const { pose: carried, face, weight, spin } = carriedBy(travelling);
  const under = flowing(at, { ...at, ...carried, y: at.y + (carried.y ?? 0), expression: { ...at.expression, ...(weight > 0.5 ? face : {}) } }, weight);
  return spin ? tumbled(under, spin) : under;
};

/** Everything about a scene that is worked out once. */
interface Staged {
  readonly cues: readonly Cue[]; readonly things: Things; readonly blocking: Blocking; readonly addressee: (cue: Cue) => string | undefined;
  readonly partOf: (who: string, standing: Standing) => Part; readonly heights: ReadonlyMap<string, number>;
  readonly performancesOf: (who: string) => readonly Performance[]; readonly blows: readonly Blow[]; readonly handling: Handling;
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

/** Half the width of an ordinary body, and how far apart two people are for something nobody gave a distance for. */
const [USUAL_ROOM, NEAR, BRAWLERS] = [0.42, 1.1, 0.9];
/** Others keep off a stage that is no larger than this. */
const SMALL_STAGE = 1.5;
const FLIERS: ReadonlySet<Look["species"]> = new Set(["bird", "alien"]);
const flies = ({ species, garments }: Look) => FLIERS.has(species) || garments.some(({ kind }) => kind === "wings" || kind === "jetpack");
const HOPPERS: ReadonlySet<Look["species"]> = new Set(["rabbit", "frog"]);
const gaitOf = ({ species, id }: Look): Gait => (HOPPERS.has(species) ? "hop" : species === "mouse" ? "sneak" : noise(seedOf(id) + 11) > 0.85 ? "roll" : noise(seedOf(id)) > 0.45 ? "run" : "walk");
const roomFor = (look: Look, things: Things) => Math.max(0.3, roleOf(look, things).build.shoulder * look.height);

const staged = new WeakMap<Scene, { readonly key: string; readonly made: Staged }>();
/** `starts` is where the residents of the scene are when it begins, and `owns` is what each of them always carries. */
export const setOf = (scene: Scene, residents: readonly Resident[], starts: ReadonlyMap<string, Place>, owns: (who: string) => Thing | undefined): Staged => {
  const { script: { cast, newcomers, things: props, steps }, x, z = 0, beside } = scene;
  const key = cast.map((id) => { const at = starts.get(id); return at ? `${id} ${at.x.toFixed(2)} ${at.z.toFixed(2)} ${owns(id)?.id ?? ""}` : ""; }).join();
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
  const place = placeCalled(scene.place);
  const sizeIn = (id: string, into: number) => { const look = personIn(scene, id, residents, into)?.look; return look ? { height: look.height, wider: Math.max(0, roomFor(look, things) - USUAL_ROOM * look.height) } : { height: 1, wider: 0 }; };
  const blocking = block({
    x, z, beside, cues, mark: place && { ...place.spot, room: place.up && place.up.reach < SMALL_STAGE ? place.up.reach : 0.5 },
    nearIn: ({ step, from }) => {
      const near = step.kind === "perform" ? moveOf(step.move).near ?? NEAR : step.kind === "give" ? moveOf("offer").near! : BRAWLERS;
      const [one, two] = ["who" in step ? step.who : "", "with" in step ? step.with ?? "" : "to" in step ? step.to : ""].map((id) => sizeIn(id, from)) as [ReturnType<typeof sizeIn>, ReturnType<typeof sizeIn>];
      return (near * (one.height + two.height)) / 2 + one.wider + two.wider;
    }, addressee, props: usedThings.map(({ id }) => { const { width, height, depth } = things(id); return { id, width, height, depth }; }),
    actors: people.map(({ id, look }) => ({ id, at: starts.get(id), radius: roomFor(look, things), seed: seedOf(id), flies: flies(look), gait: gaitOf(look) })),
    radiusAfter: (id, { step, from }) => { const look = personIn(scene, id, residents, from)?.look; return !look ? undefined : step.kind === "wear" ? roomFor(look, things) : step.kind === "change" && step.effect === "size" ? roomFor(look, things) * bodyUnder("size", step.level, roleOf(look, things).build).size : undefined; },
    copiesAfter: ({ step }) => (step.kind === "change" && step.effect === "copies" ? copiesOf(() => STANDING, step.level).length : 0),
  });
  const heights = new Map(people.map(({ id, look }) => [id, look.height]));
  const placeOf = (sight: Sight, into: number): Place => {
    if (sight.kind === "person") { const track = blocking.tracks.get(sight.id); if (track) return standingAt(track, into); }
    if (sight.kind === "thing") return blocking.things.get(sight.id) ?? { x, z };
    return { x, z: z + 5 };
  };
  const others = (who: string, into: number) => [...blocking.tracks].filter(([id, { comesAt, goesAt }]) => id !== who && comesAt <= into && into < goesAt).map(([, track]) => standingAt(track, into));
  const parts = new Map<string, Part>();
  const performances = new Map(people.map(({ id }) => [id, performancesOf(id, cues)] as const));
  const made: Staged = {
    cues, things, blocking, addressee, heights,
    performancesOf: (who) => performances.get(who) ?? [], blows: cues.flatMap(blowsIn),
    handling: handlingOf(cues, (who) => { const own = owns(who); return own && designOf(own); }, (id) => (props.some((one) => one.id === id) ? things(id) : undefined)),
    partOf: (who, standing) => {
      let part = parts.get(who);
      if (!part) parts.set(who, (part = partOf(who, standing, {
        cues, seedOf, addressee, isKnown: isHere,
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
const pointFor = ({ x, z = 0 }: Scene, { blocking, things, heights }: Staged, sight: Sight, into: number, here: Place, houseAt: HouseAt): Point => {
  switch (sight.kind) {
    case "person": { const track = blocking.tracks.get(sight.id); if (!track) break; const { x: tx, z: tz, going } = standingAt(track, into); return [tx, 1.4 * (heights.get(sight.id) ?? 1) + (going?.leg.manner === "drop" ? Math.max(0, 9 * (1 - going.share / DROP_LANDS)) : 0), tz]; }
    case "thing": { const at = blocking.things.get(sight.id); return at ? [at.x, things(sight.id).height * 0.6, at.z] : [x, 1, z]; }
    case "house": { const at = houseAt(sight.place); return at ? [at.x, 2.4, at.z] : [x, 2.4, z - 4]; }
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

type Loose = StagedThing & { readonly id: string };
export interface Played { readonly performers: readonly Performer[]; readonly things: readonly Loose[] }

/** Turned towards whoever watches by this much, so that two who face each other are not just two noses. */
const OPENS = 0.36;
const between = (from: number, until: number, into: number, soft: number) => smooth((into - from) / soft) * (1 - smooth((into - until) / soft));
/** Which way somebody faces for a movement, and how. */
const facingFor = (scene: Scene, { blocking: { tracks, things }, heights }: Staged, who: string, { partner, playing: { move, from }, isAnswer }: Performance, here: Place, into: number, isHolding: boolean): Placed & { readonly firmly: number } => {
  const floor = groundAt(here);
  const track = partner === undefined ? undefined : tracks.get(partner);
  const there = track ? standingAt(track, into) : partner === undefined ? undefined : things.get(partner);
  if (!there) { const place = who === scene.script.cast[0] && partner === undefined ? placeCalled(scene.place) : undefined; return { floor, facing: place && Math.hypot(place.spot.x - here.x, place.spot.z - here.z) < 0.6 ? inHalves(place.faces) : 0, ...sharedOut(move.id, isHolding, false) }; }
  const facing = Math.atan2(there.x - here.x, there.z - here.z);
  const isToTheLeft = there.x < here.x;
  const up = 1.5 * ((heights.get(partner!) ?? 1) - (heights.get(who) ?? 1)) / Math.max(0.8, Math.hypot(there.x - here.x, there.z - here.z));
  if (move.id === "waltz") return { floor, facing, looksUp: up, swapsArms: isAnswer, firmly: 0 };
  /** Seen in a mirror, both heads would be on the same side. */
  if (move.id === "hug") return { floor, facing, looksUp: up, firmly: 0 };
  return { floor, facing, looksUp: up, opensBy: -Math.sign(facing) * OPENS * smooth(Math.abs(facing) / 0.8) * smooth((into - from) / 0.2), ...sharedOut(move.id, isHolding, isToTheLeft) };
};
/** The same direction, as less than half a turn. */
const inHalves = (yaw: number) => Math.atan2(Math.sin(yaw), Math.cos(yaw));

interface Acted extends Performer { readonly twins: number; /** Theirs, and not only a tool for the movement. */ readonly carried?: InHand; /** Which hand they do it with. */ readonly hand: Side; readonly current?: Performance; readonly firmly: number }
const [STUNS, CATCHES_UP] = [0.075, 0.2];
/** Time stands still for both when a blow lands, and then they make up for it. */
const stunned = (into: number, blows: readonly Blow[]) => { const last = blows.findLast(({ at, contact }) => contact.lands === "blow" && at <= into); return last ? last.at + Math.min(into - last.at, Math.max(0, into - last.at - STUNS) * (1 + STUNS / CATCHES_UP)) : into; };
/** Somebody in the middle of whatever they were told to do with their body. */
const throughMoves = (scene: Scene, set: Staged, who: string, resting: Pose, { build }: Role, here: Place, into: number, isHolding: boolean): { readonly pose: Pose; readonly hand: Side; readonly firmly: number; readonly current?: Performance } => {
  const at = stunned(into, set.blows.filter(({ by, to }) => by === who || to === who));
  const speaks = set.cues.find(({ step, from, until }) => step.kind === "say" && step.who === who && from <= into && into < until + 0.3);
  let now = { pose: resting, hand: 1 as Side, firmly: 1, current: undefined as Performance | undefined };
  let downUntil = -Infinity;
  for (const one of set.performancesOf(who)) {
    const { playing, stays } = one;
    if (into <= playing.from || into > Math.max(playing.until, stays) + 0.3) continue;
    const { firmly, ...placed } = facingFor(scene, set, who, one, here, into, isHolding);
    const isLasting = !leadsBack(playing.move);
    const weight = weightOf(playing, into, stays);
    now = {
      pose: moving(now.pose, build, playing, at, { ...placed, stays, isDown: downUntil > into, handsFree: isLasting && !isHolding && speaks && into > playing.until ? between(speaks.from, speaks.until, into, 0.25) : 0 }),
      hand: placed.isMirrored || placed.swapsArms ? -1 : 1, firmly: lerp(now.firmly, firmly, weight), current: isDoneAt(one, into) ? now.current : one,
    };
    if (isLasting) downUntil = stays;
  }
  return now;
};
/** Whoever does something to somebody touches them. */
const inTouch = (acted: readonly Acted[], into: number): readonly Acted[] => {
  const now = [...acted];
  acted.forEach(({ look: { id }, current }, i) => {
    if (!current?.partner || (current.isAnswer)) return;
    const contact = contactOf(current.playing.move.id);
    const other = now.findIndex(({ look }) => look.id === current.partner);
    if (!contact || other < 0 || i !== now.findIndex(({ look }) => look.id === id)) return;
    const { playing } = current;
    const weight = weightAt(contact, shareAt(playing, into), playing.each) * (contact.from <= 0 ? weightOf(playing, into) : 1);
    const [a, b] = [now[i]!, now[other]!];
    const [one, two] = touching({ build: a.role.build, pose: a.pose }, { build: b.role.build, pose: b.pose }, contact, [a.hand, b.current ? b.hand : (-a.hand as Side)], smooth(weight));
    now[i] = { ...a, pose: one };
    now[other] = { ...b, pose: two };
  });
  return now;
};
/** Whoever begins with something for two faces the other one until they are in the middle of it. */
const towardsFirst = ({ blocking: { tracks }, performancesOf }: Staged, who: string, here: Place, into: number): number | undefined => {
  const [first] = performancesOf(who);
  const other = first?.partner === undefined ? undefined : tracks.get(first.partner);
  if (!other || first!.playing.from > OPENING + GETS_THERE + 0.01 || into > (first!.playing.from + first!.playing.until) / 2) return undefined;
  const there = standingAt(other, into);
  return Math.atan2(there.x - here.x, there.z - here.z);
};
/** Everybody and everything in a scene. `into` is seconds since it began. */
export const playing = (scene: Scene, residents: readonly Resident[], set: Staged, into: number, t: number, houseAt: HouseAt): Played => {
  const { cues, things, blocking: { tracks, things: spots, copies }, handling } = set;
  const stays = new Set(scene.settles.map(({ id }) => id));
  const brawl = brawlAt(set, into);
  const acted = [...tracks].flatMap(([id, track]): Acted[] => {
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
    const stood = placed(settledFrom(shaken(resting, part, into), track, into), here, { yaw: towardsFirst(set, id, here, into) ?? standingYaw(body), going, travelling });
    const looks = now.beat.action === "sleep" || now.beat.action === "fall-over" || part.whirls.some((from) => Math.abs(into - from) < 0.6) || (going && !going.keepsFacing && going.leg.manner !== "walk") ? stood : lookingAt(stood, eyes, head);
    const inHand = handling.heldBy(id, into);
    const { pose: moved, hand, firmly, current } = throughMoves(scene, set, id, looks, role, here, into, Boolean(inHand));
    const inCloud = brawl && brawl.who.indexOf(id);
    const wild = brawl && inCloud !== undefined && inCloud >= 0 ? brawlingPose(moved, brawl.middle, brawl.since, brawl.lasts, inCloud as 0 | 1) : moved;
    const carried = current && isJuggling(current.playing.move.id) ? undefined : inHand;
    const held = inHand ? carried : current && toolFor(current.playing.move.id, weightOf(current.playing, into));
    const pose: Pose = { ...wild, y: wild.y + under.y, size: wild.size * under.size * leaves, headScale: under.headScale };
    return [{ role, pose, mood: now.beat.mood, look, things, ...(held && { held }), going: here.going, doing: { action: now.beat.action, since: now.since, speaking: into < (now.beat.speaksUntil ?? -Infinity), ...(current && { move: { id: current.playing.move.id, since: into - current.playing.from } }) }, twins: change?.effect === "copies" ? change.level : 0, hand, firmly: wild === moved ? firmly : 0, carried, current }];
  });
  const together = inTouch(acted, into).map((one): Acted => (one.carried ? { ...one, pose: holding(one.pose, one.carried.design, one.role.build, one.firmly * Math.min(1, one.carried.grown)) } : one));
  const rides = ridesOf(cues, (id) => spots.has(id));
  const mounts = new Map<string, Ride>(rides.filter(({ from, until }) => from <= into && into < until).map((ride) => [ride.who, ride]));
  /** Those below somebody come first. Two who sit on each other stay on the ground. */
  const inPlace = (one: Acted, above: readonly string[] = []): Acted => {
    const ride = above.includes(one.look.id) ? undefined : mounts.get(one.look.id);
    const [mount, driven] = [ride && together.find(({ look }) => look.id === ride.on), ride !== undefined && spots.has(ride.on)];
    if (!ride || (!mount && !driven)) return one;
    const { pose, going } = one;
    const seat = mount ? onHead(mount.role, inPlace(mount, [...above, one.look.id]).pose) : onThing(things(ride.on), into < ride.sits ? { ...spots.get(ride.on)!, yaw: 0 } : pose, groundAt(pose));
    return { ...one, pose: seated(pose, one.role, seat, into, ride, { speed: (mount?.going ?? going)?.speed ?? 0, t, keepsArms: Boolean(one.carried || one.current) }) };
  };
  const everybody = mounts.size ? together.map((one) => inPlace(one)) : together;
  const performers = everybody.flatMap(({ twins, ...performer }): Performer[] => [performer, ...(twins ? copiesOf(() => performer.pose, twins).map((copy, i): Performer => { const spot = copies.get(performer.look.id)?.[i] ?? { x: 0, z: 0 }; return { ...performer, pose: { ...copy, x: performer.pose.x + spot.x, z: performer.pose.z + spot.z } }; }) : [])]);
  const piles = together.flatMap(({ look: { id }, role: { build }, pose }): Loose[] => {
    const change = levelAt(cues, id, into);
    if (change?.effect !== "pile") return [];
    const design = things(change.pileOf);
    const [size, top, count] = [Math.min((build.headWidth * 1.15) / design.width, 0.5 / design.height), headTransform(build, pose), pileCount("pile", change.level)];
    return Array.from({ length: Math.ceil(count) }, (_, i) => ({ id: `${id}-pile-${i}`, design, broken: 0, at: compose(top, translate(pileSway(t, i), build.headHeight * build.crown + 0.01 + i * design.height * size, 0), rotateZ(-pileSway(t, i) * 0.5), scale(size * clamp(count - i, 0.01))) }));
  });
  const inTheAir = together.flatMap((one): Loose[] => {
    const { current, look: { id }, role: { build }, pose } = one;
    if (!current || !isJuggling(current.playing.move.id)) return [];
    const { playing: juggling } = current;
    return juggled(handling.heldBy(id, into)?.design, (into - juggling.from) / juggling.each, [handOf({ build, pose }, -1), handOf({ build, pose }, 1)], weightOf(juggling, into)).map(({ design, at }, i) => ({ id: `${id}-juggled-${i}`, design, broken: 0, at }));
  });
  const thrown = handling.flights.flatMap((flight): Loose[] => {
    if (into < flight.from) return [];
    const { from, to, floor } = pathOf(scene, set, flight);
    if (flight.to && !flight.isCaught && isSoft(flight.design) && into >= flight.until) return [];
    if (!flight.to && scene.place && placeCalled(scene.place)!.id in WET && into >= flight.until) return [];
    const at = flownTo(flight, from, to, into, floor);
    return at ? [{ id: flight.key, design: flight.design, broken: 0, at }] : [];
  });
  const lost = brawl ? lostIn(brawl.middle, brawl.since, brawl.lasts, seedOf(scene.id)).map(({ thing, at }): Loose => ({ id: thing.id, design: designOf(thing), broken: 0, at })) : [];
  const shown = [...spots].flatMap(([id, { x, z }]): Loose[] => {
    const now = cues.findLast(({ step, from }) => step.kind === "thing" && step.thing === id && from <= into);
    if (now?.step.kind !== "thing" || handling.isTaken(id, into)) return [];
    const design = things(id);
    const ride = rides.findLast(({ on, sits }) => on === id && sits <= into);
    const track = ride && tracks.get(ride.who);
    if (ride && track) {
      const driver = into < ride.until ? everybody.find(({ look }) => look.id === ride.who)?.pose : undefined;
      const at = driver ?? standingAt(track, Math.min(into, ride.until));
      return [{ id, design, broken: 0, at: compose(translate(at.x, groundAt(at), at.z), rotateY((driver?.yaw ?? 0) + lengthwise(design))) }];
    }
    const moved = move(now.step.motion, { t, since: into - now.from, sinceHit: into - now.from - 0.35, perch: 0, perchDepth: 0, side: x > scene.x ? 1 : -1, height: design.height });
    if (moved.scale < 0.01 || moved.y > 40) return [];
    return [{ id, design, broken: moved.broken, at: compose(translate(x + moved.x, groundAt({ x, z }) + moved.y, z + moved.z), rotateY(moved.yaw), rotateZ(moved.roll), scale(moved.scale)) }];
  });
  return { performers, things: [...shown, ...piles, ...inTheAir, ...thrown, ...lost] };
};
/** Places that swallow what is thrown at them. */
const WET = { fountain: true, pond: true } as const;
export const isWet = (place: string | undefined) => place !== undefined && place in WET;
/** From the hand of whoever throws to whoever or whatever it hits. */
export const pathOf = (scene: Scene, { blocking: { tracks, things: spots }, heights, things }: Staged, { by, to, from, until, isCaught, thing }: Handling["flights"][number]): { readonly from: Vec3; readonly to: Vec3; readonly floor: number } => {
  const here = standingAt(tracks.get(by)!, from);
  const size = heights.get(by) ?? 1;
  const [track, spot] = [to === undefined ? undefined : tracks.get(to), to === undefined ? undefined : spots.get(to)];
  const there = track ? standingAt(track, until) : spot ?? (to === undefined && scene.place ? placeCalled(scene.place)!.at : { x: here.x, z: here.z + 3 });
  const far = Math.hypot(there.x - here.x, there.z - here.z) || 1;
  const [dx, dz] = [(there.x - here.x) / far, (there.z - here.z) / far];
  const floor = groundAt(there);
  const high = track ? (isCaught ? 1.12 : 1.55) * (heights.get(to!) ?? 1) : spot ? things(to!).height * 0.6 : (things(thing).height * 0.5);
  const short = track ? 0.42 * (heights.get(to!) ?? 1) : 0;
  return { from: [here.x + dx * 0.6 * size, groundAt(here) + 1.62 * size, here.z + dz * 0.6 * size], to: [there.x - dx * short, floor + high, there.z - dz * short], floor };
};
export interface Brawl { readonly key: number; readonly who: readonly string[]; readonly middle: Place; readonly since: number; readonly lasts: number }
export const brawlAt = ({ cues, blocking: { tracks } }: Staged, into: number): Brawl | undefined => {
  const key = cues.findIndex(({ step, from, until }) => step.kind === "brawl" && from + BRAWLS.from <= into && into < until - BRAWLS.until + 0.2);
  const cue = cues[key];
  if (cue?.step.kind !== "brawl") return undefined;
  const who = [cue.step.who, cue.step.with];
  const [a, b] = who.map((id) => { const track = tracks.get(id); return track && standingAt(track, cue.from + GETS_THERE); });
  return a && b ? { key, who, middle: { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 }, since: into - cue.from - BRAWLS.from, lasts: cue.until - cue.from - BRAWLS.from - BRAWLS.until + 0.2 } : undefined;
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

export interface About { readonly t: number; readonly action: Action; readonly mood: Mood; readonly since: number; readonly holds?: string | Thing; /** Done over and over instead of `action`. */ readonly move?: AnyMove; /** Which way they look while they are at it. */ readonly faces?: number; readonly says?: boolean; /** The last one goes before the others. */ readonly drawn?: readonly Drawn[]; readonly walking?: { readonly heading: number; readonly gone: number; readonly far: number; readonly speed: number; readonly share: number; readonly seconds: number }; /** Walked about by hand, so nobody knows where to. */ readonly stride?: Stride }
export interface Stride { readonly heading: number; /** Metres a second. */ readonly speed: number; /** Pairs of steps so far, long ones or short ones. */ readonly steps: number; /** Into a curve, in radians. */ readonly leans: number; /** Metres above the ground. */ readonly up: number; /** Metres a second upwards, for whoever flies. */ readonly climbs?: number; /** Seconds since they touched the ground after a flight. */ readonly landed?: number }
/** Metres a second from which steps turn into running, and at which they have. */
const [HURRIES, RUNS] = [1.7, 2.9];
const runningAt = (speed: number) => smooth((speed - HURRIES) / (RUNS - HURRIES));
/** Metres that one pair of steps covers. */
export const pairOfSteps = (speed: number, size: number) => lerp(CYCLES.walk, CYCLES.run, runningAt(speed)) * size;
/** Metres a second up or down at which somebody shows it all over. */
const CLIMBS_HARD = 6;
/** On wings that beat, or on a jet that does not: head first the faster they go, beating their way up, gliding along, and down with their feet first. */
const flying = (pose: Pose, { speed, leans, climbs = 0 }: Stride, t: number, isBeating: boolean): Pose => {
  const [fast, rises, sinks] = [smooth(speed / 8), smooth(climbs / CLIMBS_HARD), smooth(-climbs / CLIMBS_HARD)];
  const beats = clamp(0.12 + 0.4 * (1 - fast) + rises - 0.35 * sinks);
  const [beat, comesDown] = [Math.sin(t * (isBeating ? 9 : 2.3)), sinks * (1 - fast)];
  const arm = isBeating ? [0.15 + 0.3 * fast, 1.45 + 0.25 * sinks + beat * (0.06 + 0.45 * beats)] as const : [-0.35 - 0.3 * fast, 0.35 + 0.6 * comesDown + beat * 0.05] as const;
  return {
    ...pose, beats, crouch: 0.12 * comesDown, lean: pose.lean + 0.08 + 0.95 * fast - 0.4 * rises * fast + 0.2 * sinks * fast - 0.12 * comesDown, headPitch: pose.headPitch - 0.6 * fast + 0.25 * comesDown, roll: pose.roll + leans * 3,
    y: pose.y + (isBeating ? beat * -(0.02 + 0.08 * beats) : Math.sin(t * 3.1) * 0.05),
    leftArm: arm, rightArm: arm, legs: [-0.25 - 0.3 * fast + 0.75 * comesDown + Math.sin(t * 2.6) * 0.12, -0.1 - 0.4 * fast + 0.45 * comesDown - Math.sin(t * 2.6) * 0.12],
  };
};
/** Carried by their feet, by as much as they are under way. */
const striding = (pose: Pose, { speed, steps, leans }: Stride, size: number): Pose => {
  const under = smooth(speed / 1.1);
  if (!under) return pose;
  const at = (manner: "walk" | "run"): Pose => {
    const { pose: carried, face } = carriedBy({ manner, gone: steps * CYCLES[manner] * size, far: 1, speed, share: 0.5, seconds: 1, t: 0, size, seed: 0, flaps: false });
    return { ...pose, ...carried, roll: (carried.roll ?? 0) + leans, y: pose.y + (carried.y ?? 0), expression: { ...pose.expression, ...face } };
  };
  return flowing(pose, flowing(at("walk"), at("run"), runningAt(speed)), under);
};
const RUNS_FROM = 2.2;
/** Somebody who is simply about: on their way, busy with their own things, or watching what goes on near them. */
export const passing = ({ look }: Pick<Resident, "look">, spot: Place, { t, action, mood, since, holds, move: over, faces, says = false, drawn = [], walking, stride }: About): { readonly performers: readonly [Performer] } => {
  const role = roleOf(look, plainThings);
  const { seed } = role;
  const still: Beat = { from: 0, action: "stand", mood, side: 1 };
  const usual: Beat = walking ? still : { from: 0, action, mood, side: 1, speaksUntil: says ? Infinity : undefined };
  let { pose, now } = performed(role, t, (ahead) => ({ beat: usual, since: Math.max(0, since + ahead), last: { beat: still, since: LONG_AGO } }));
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
  const stood = placed(pose, spot, { yaw: stride?.heading ?? standingYaw(glance), going: walking && { ...walking, keepsFacing: false }, travelling });
  const seen = flowing(stood, lookingAt(stood, glance, glance), walking ? 0 : attention);
  const looks: Pose = { ...seen, expression: walking ? stood.expression : seen.expression };
  const own = holds === undefined ? undefined : typeof holds === "string" ? plainThings(holds) : designOf(holds);
  const again = over && !walking && attention < 1 ? overAndOver(moveOf(over), since, seed) : undefined;
  const { firmly, ...how } = sharedOut(again?.playing.move.id ?? "", Boolean(own), false);
  const busy = again ? weightOf(again.playing, again.into) * (1 - attention) : 0;
  const at = again ? moving(looks, role.build, again.playing, again.into, { ...how, facing: stride?.heading ?? (faces === undefined ? 0.3 * Math.sin(seed) : inHalves(faces)), floor: groundAt(spot) }) : looks;
  const worked = flowing(looks, at, 1 - attention);
  const air = stride ? smooth(stride.up / 1.2) : 0;
  const walked = stride && air < 1 ? striding(worked, stride, look.height) : worked;
  const working = stride && air > 0 ? flowing(walked, flying(worked, stride, t, look.garments.some(({ kind }) => kind === "wings")), air) : walked;
  const down = stride?.landed === undefined || air > 0 ? working : laidOver(working, landed(stride.landed, 0.6));
  const isJuggler = again && isJuggling(again.playing.move.id);
  const held = isJuggler ? undefined : own ? { design: own, side: 1 as const } : again && toolFor(again.playing.move.id, busy);
  const carried = own && !isJuggler ? holding(down, own, role.build, lerp(1, firmly, busy)) : down;
  return { performers: [{ role, pose: carried, mood: now.beat.mood, look, things: plainThings, doing: { action: now.beat.action, since: now.since, speaking: says, ...(again && again.into < again.playing.until && { move: { id: again.playing.move.id, since: again.into } }) }, ...(held && { held }) }] };
};
const [AT_IT, PAUSES] = [4.5, [1.2, 3.2]] as const;
/** Goes on for a while, rests, and begins again. Whoever ends up on the ground lies there for a moment. */
const overAndOver = (known: Move, since: number, seed: number) => {
  const lasts = Math.max(1, Math.round(AT_IT / known.seconds)) * known.seconds;
  const every = (leadsBack(known) ? lasts : known.seconds + 1) + lerp(...PAUSES, noise(seed + 5));
  const into = (since + noise(seed) * 0.6) % every;
  return { playing: playingOf(known, 0, lasts), into };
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
