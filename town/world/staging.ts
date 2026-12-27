/** Who can be seen at one moment, where they are on the map and what they are doing. */
import { shattered, type ThingDesign, type Things } from "../drawing/thing.ts";
import { clamp, lerp, noise, smooth, type Transform } from "../drawing/geometry.ts";
import type { Pose, Role } from "../drawing/pose.ts";
import type { Piece, Sky, Thing } from "../drawing/vocabulary.ts";
import { alongTheWay, isAsleep } from "../src/day.ts";
import type { Gesture } from "../src/footing.ts";
import { keepsake } from "../src/keepsakes.ts";
import type { Look } from "../src/look.ts";
import { sizeAt } from "../src/occasions.ts";
import { PLACES } from "../src/places.ts";
import { nameFrom, type Resident } from "../src/residents.ts";
import { belongingCalled } from "../src/shop.ts";
import { FRONT, isOnSquare, LOTS, plotOf, plotX, WALKABLE } from "../src/street.ts";
import { everybodyIn, scenesAt, whereabouts, type Scene, type TownState, type Whereabouts } from "../src/town.ts";
import { CANNON_LEANS, chatting, cuesIn, passing, personIn, playing, setOf, shotThrough, speakingAt, watching, type Drawn, type HouseAt, type Performer, type Stride } from "./acting.ts";
import { standingAt, type Place } from "./blocking.ts";
import type { Effect3 } from "./effects.ts";
import type { Held } from "./figure.ts";
import { flourishesIn, givenOff } from "./flourishes.ts";
import { designOf } from "./handling.ts";
import { flowing } from "./layers.ts";
import type { Led } from "./gliding.ts";
import { roadOf, mapOf, onMap } from "./map.ts";
import { ridesOf } from "./riding.ts";
import type { Terrain } from "./terrain.ts";

export interface Somebody { /** One for every body, because a story can bring copies of somebody. */ readonly key: string; readonly id: string; readonly role: Role; readonly look: Look; /** What living things and trinkets are made from. */ readonly things: Things; readonly pose: Pose; readonly held?: Held; readonly led: Led }
/** Somebody who is walked about by hand, in metres on the map. */
export interface Stroller extends Stride { readonly x: number; readonly z: number; /** Of the ground under them. */ readonly y: number; /** How far above it they are. */ readonly up: number; /** Seconds since they last stood still, or since they began what they do. */ readonly since: number; readonly gesture?: Gesture; /** Times as tall as they are. */ readonly size: number; /** They sit still in a bush, and nobody is told who it is. */ readonly isHidden?: boolean; /** They come down the mountain sitting on a pillow. */ readonly isSliding?: boolean }
export interface Spoken { readonly who: string; readonly name: string; readonly text: string }
/** Somebody who has just been given another name or another job. */
export interface Titled { readonly who: string; readonly name: string; readonly job: string }
export interface Shown { readonly key: string; /** The scene it is part of. Anything else was left behind. */ readonly scene?: string; readonly design: ThingDesign; readonly at: Transform; readonly broken: number }
export interface Staging { readonly people: readonly Somebody[]; readonly things: readonly Shown[]; readonly spoken: readonly Spoken[]; readonly titled: readonly Titled[]; readonly effects: readonly Effect3[] }
export type Activity = "asleep" | "busy" | "about";
export interface Whoabouts extends Whereabouts { readonly resident: Resident; readonly scene?: Scene }

export const nameIn = (town: TownState, id: string) => everybodyIn(town).find((one) => one.id === id)?.name ?? nameFrom(id);
export const placesIn = (town: TownState, time: number, scenes: readonly Scene[] = scenesAt(town, time)): Whoabouts[] => everybodyIn(town).map((resident) => ({ resident, scene: scenes.find(({ script }) => script.cast.includes(resident.id)), ...whereabouts(town, resident, time) }));
/** What somebody is doing, as it follows their name. */
export const doing = ({ scene, spot, walking, says, pastime }: Whoabouts): { readonly told: string; readonly activity: Activity } => {
  if (scene) return { told: `is in “${scene.title}”`, activity: "busy" };
  if (spot.inside) return isAsleep({ pastime }) ? { told: "is asleep", activity: "asleep" } : { told: "is indoors", activity: "about" };
  return { told: walking?.flying ? "is flying across town" : walking ? "is on the way somewhere" : says ? "is saying something" : pastime.told, activity: "about" };
};

/** Turned streets are seen in a mirror, so everybody on them turns round and swaps hands. */
const mirrored = (pose: Pose): Pose => ({
  ...pose, yaw: -pose.yaw, roll: -pose.roll, headYaw: -pose.headYaw, headRoll: -pose.headRoll, leftArm: pose.rightArm, rightArm: pose.leftArm,
  elbows: [pose.elbows[1], pose.elbows[0]], legs: [pose.legs[1], pose.legs[0]], expression: { ...pose.expression, gaze: [-pose.expression.gaze[0], pose.expression.gaze[1]] },
});
type Land = Pick<Terrain, "settle" | "heightAt">;
/** From the road to the map. Off the road the ground is not level, and nobody is moved into the sea or a palm tree. */
const layOut = (land: Land | undefined, beside: number | undefined) => {
  const spotOf = (x: number, z: number) => {
    const on = onMap(x, z, beside);
    if (beside === undefined || !land) return { ...on, y: 0 };
    const at = land.settle(on);
    return { ...on, ...at, y: land.heightAt(at) };
  };
  return {
    pose: (pose: Pose): Pose => {
      const { x, y, z, turned, isOnCorner } = spotOf(pose.x, pose.z);
      if (isOnCorner) return { ...pose, x, z, yaw: pose.yaw > 0 ? Math.PI : 0 };
      return { ...(turned ? mirrored(pose) : pose), x, y: pose.y + y, z };
    },
    thing: (at: Transform): Transform => {
      const { x, y, z, turned } = spotOf(at[3]!, at[11]!);
      const flip = turned ? -1 : 1;
      return [at[0]!, at[1]! * flip, at[2]! * flip, x, at[4]! * flip, at[5]!, at[6]!, at[7]! + y, at[8]! * flip, at[9]!, at[10]!, z];
    },
    effect: (effect: Effect3): Effect3 => { const [x, up, z] = effect.at; const spot = spotOf(x, z); return { ...effect, at: [spot.x, up + spot.y, spot.z], ...(effect.heading !== undefined && spot.turned && { heading: -effect.heading }) }; },
  };
};
const sized = (pose: Pose, by: number): Pose => (by === 1 ? pose : { ...pose, size: pose.size * by, y: pose.y * by });
const standingThing = (x: number, z: number, y = 0): Transform => [1, 0, 0, x, 0, 1, 0, y, 0, 0, 1, z];

const isBig = ({ width, height }: ThingDesign) => width > 1.5 || height > 1.9;
export const houseAt: HouseAt = (place) => { const plot = plotOf(place); const x = plot ? plotX(plot) : LOTS.find(({ id }) => id === place)?.x; return x === undefined ? undefined : { x, z: FRONT }; };

const piece = (shape: Piece["shape"], color: Piece["color"], [width, height, depth]: readonly [number, number, number], [x, y, z]: readonly [number, number, number], facing: Piece["facing"] = "up", tilt = 0): Piece => ({ shape, color, width, height, depth, x, y, z, facing, tilt, text: "" });
/** For those who are too far away to come on foot. */
const CANNON: Thing = { id: "cannon", base: "custom", color: "natural", text: "", pieces: [
  piece("cylinder", "dark-red", [0.95, 1.5, 0.95], [0, 0.35, 0]), piece("cylinder", "gold", [1.1, 0.2, 1.1], [0, 1.7, 0]), piece("cylinder", "gold", [1.06, 0.14, 1.06], [0, 0.75, 0]), piece("ball", "dark-red", [1, 0.7, 1], [0, 0.1, 0]),
  piece("cylinder", "brown", [0.18, 0.8, 0.8], [-0.56, 0, 0], "side"), piece("cylinder", "brown", [0.18, 0.8, 0.8], [0.56, 0, 0], "side"), piece("ball", "yellow", [0.24, 0.24, 0.24], [0, 0.32, 0.5]),
] };

/** Turned to where it shoots, and leaning that way. */
const aimed = ({ x, z }: Place, heading: number, wide: number, tall: number): Transform => {
  const [s, c, down, up] = [Math.sin(heading), Math.cos(heading), Math.sin(CANNON_LEANS), Math.cos(CANNON_LEANS)];
  return [c * wide, s * down * tall, s * up * wide, x, 0, up * tall, -down * wide, 0, -s * wide, c * down * tall, c * up * wide, z];
};

/** What people sit on when they slide, how high that makes them sit, how much wider than in a hand it is, and how flat. */
const [PILLOW, SITS_ON, WIDER, FLATTER] = [keepsake("pillow"), 0.2, 1.35, 0.95];
/** Under somebody, turned to where they go, and as steep as the ground is there. */
const laid = (land: Land, { x, y, z }: Pose, heading: number): Transform => {
  const [s, c] = [Math.sin(heading), Math.cos(heading)];
  const falls = Math.atan2(land.heightAt({ x: x - s * 0.4, z: z - c * 0.4 }) - land.heightAt({ x: x + s * 0.4, z: z + c * 0.4 }), 0.8);
  const [down, level] = [Math.sin(falls), Math.cos(falls)];
  /** Its lower edge lies this far ahead of them. */
  const ahead = 0.24;
  return [c * WIDER, -s * level * WIDER, s * down * FLATTER, x + s * level * ahead, 0, down * WIDER, level * FLATTER, y - SITS_ON + 0.14 - down * ahead, -s * WIDER, -c * level * WIDER, c * down * FLATTER, z + c * level * ahead];
};
/** Scenes flow out of the street and back into it: people are on their marks when one begins, and stroll off when it is over. */
const [GATHERS, SCATTERS] = [3, 2.6];
const APPLAUDS = 1.7;
/** How long it takes to go from being about to acting, and back. */
const TURNS_TO = 0.5;
/** The cloud is thickest this long after it began, and hides the change. */
const POOFS_BEFORE = 0.08;
const isAlike = (a: Look, b: Look) => a === b || JSON.stringify(a) === JSON.stringify(b);
/** Where the residents of a scene stand by the town's own plans. */
const startsOf = (town: TownState, scene: Scene): ReadonlyMap<string, Place> => new Map(scene.script.cast.flatMap((id) => { const visit = town.visits.findLast(({ who, until }) => who === id && until === scene.until); return visit ? [[id, visit.at] as const] : []; }));
interface Around { readonly scene: Scene; readonly set: ReturnType<typeof setOf>; readonly into: number; /** From 0 to 1: how much of the ground is the scene's own. */ readonly holds: number }

/** Where a thing is when its scene is over: on its spot, or wherever somebody got off it. */
const leftAt = ({ scene, set: { blocking: { things, tracks } } }: Around, thing: string): Place | undefined => {
  const ride = ridesOf(cuesIn(scene), (id) => things.has(id)).findLast(({ on }) => on === thing);
  const track = ride && tracks.get(ride.who);
  return track ? standingAt(track, Math.min(ride.until, scene.until - scene.from)) : things.get(thing);
};

/** The ground a scene is played on. Whoever watches from there wants to see it, so it is open to the front. */
const GROUND = { wide: 4.3, back: 2.5, front: 11, ahead: 0.3 } as const;
/** Moves somebody to the edge of a scene, by more the deeper they are in it, so that nobody jumps. */
const madeWay = (spot: Place, around: readonly Around[]): Place => around.reduce((at, { scene, holds }) => {
  const middle = (scene.z ?? 0) + GROUND.ahead;
  const [dx, dz] = [at.x - scene.x || 0.01, at.z - middle];
  const deep = Math.hypot(dx / GROUND.wide, dz / (dz < 0 ? GROUND.back : GROUND.front));
  if (deep >= 1 || !holds) return at;
  const out = lerp(1, (0.84 + 0.16 * deep) / Math.max(deep, 0.04), holds);
  return { x: scene.x + dx * out, z: clamp(middle + dz * out, isOnSquare(scene.x) ? -9 : WALKABLE.back, WALKABLE.front) };
}, spot);

/** Whoever stands in front of a scene goes to one side of it, in the order in which they stood, so that the camera looks through between them. */
const AISLE = { ahead: 1.2, wide: 4.3, squeezes: 0.35 } as const;
const asideFor = (spot: Place, around: readonly Around[]): number => around.reduce((by, { scene, holds }) => {
  const [dx, ahead] = [spot.x - scene.x, spot.z - (scene.z ?? 0) - AISLE.ahead];
  if (ahead < 0 || Math.abs(dx) >= AISLE.wide) return by;
  return by + ((dx < 0 ? -1 : 1) * (AISLE.wide + Math.abs(dx) * AISLE.squeezes) - dx) * holds * smooth(ahead / 0.8) * (1 - smooth((Math.abs(dx) / AISLE.wide - 0.8) / 0.2));
}, 0);

/** From the middle of one to the middle of the other. In a scene people stand closer. Those who pass each other may come nearer than that by `PASSES_BY`. */
const [ELBOW_ROOM, ROOM_ON_STAGE] = [1, 0.62];
/** Two who meet pass each other on opposite sides. */
const PASSES_BY = 0.18;
const ALOFT = 2;
/** Metres above the ground. */
const levelWith = (land: Land | undefined, { x, y, z }: Pose) => y - (land?.heightAt({ x, z }) ?? 0);
/** Moves the ones who are only passing out of everybody else, by more the deeper they are in them, so that nobody jumps. */
const stepAside = (land: Land | undefined, people: readonly Somebody[], /** From 0 for those who have only just played in a scene to 1. Without it, they stay where they are. */ passing: (one: Somebody) => number | undefined): Somebody[] => {
  const grounded = people.filter(({ pose }) => levelWith(land, pose) <= ALOFT).map((one) => ({ one, free: passing(one), x: one.pose.x, z: one.pose.z, dx: 0, dz: 0 }));
  for (let round = 0; round < 4; round++) {
    for (const mover of grounded) {
      mover.dx = mover.dz = 0;
      if (mover.free === undefined) continue;
      for (const other of grounded) {
        const x = mover.x - other.x;
        if (other === mover || x >= ELBOW_ROOM || x <= -ELBOW_ROOM) continue;
        const z = mover.z - other.z + (mover.one.key < other.one.key ? PASSES_BY : -PASSES_BY);
        const apart = Math.hypot(x, z);
        const room = lerp(ROOM_ON_STAGE, ELBOW_ROOM, Math.min(mover.free, other.free ?? 1));
        if (apart >= room) continue;
        const by = ((room - apart) / apart) * (other.free === undefined ? 1 : 0.5);
        mover.dx += x * by; mover.dz += z * by;
      }
    }
    for (const mover of grounded) { mover.x += mover.dx; mover.z += mover.dz; }
  }
  const moved = new Map(grounded.filter(({ one, x, z }) => x !== one.pose.x || z !== one.pose.z).map(({ one, x, z }) => [one, { ...one, pose: { ...one.pose, x, y: levelWith(land, one.pose) + (land?.heightAt({ x, z }) ?? 0), z } }]));
  return people.map((one) => moved.get(one) ?? one);
};

/** So near to its spot, somebody is at a place. */
const AT_PLACE = 0.6;
const WALKING = 1.35;
interface Walk { readonly heading: number; readonly gone: number; readonly far: number; readonly speed: number; readonly share: number; readonly seconds: number }
const walkOf = ({ walking, since }: Whoabouts): Walk | undefined => {
  if (!walking) return undefined;
  const { from, to, share, hurried } = walking;
  const far = Math.max(0.01, Math.hypot(to.x - from.x, to.z - from.z));
  const [behind, ahead] = [alongTheWay(from, to, Math.max(0, share - 0.2 / far)), alongTheWay(from, to, Math.min(1, share + 0.2 / far))];
  const seconds = hurried ? since : (share * far) / WALKING;
  return { heading: Math.atan2(ahead.x - behind.x, ahead.z - behind.z), gone: share * far, far, share, seconds, speed: hurried && seconds > 0 ? (share * far) / seconds : WALKING };
};

const [SEES_WELL, SEES] = [8, 11];
const CHATS_WITHIN = 2.1;
const [MAKES_ACQUAINTANCE, TURNS_AWAY] = [0.7, 0.45];
const CHAT_SECONDS = 24;
/** Metres a second. */
const STANDS_BELOW = 0.4;
/** Now and then neighbours have nothing to say. */
const talkative = (a: string, b: string, t: number) => {
  const pair = [a, b].sort().join().length + a.length * 7 + b.length * 7;
  const at = t / CHAT_SECONDS + noise(pair);
  const phase = (at - Math.floor(at)) * CHAT_SECONDS;
  return noise(Math.floor(at) * 1.9 + pair) > 0.22 ? Math.min(1, phase / MAKES_ACQUAINTANCE, (CHAT_SECONDS - phase) / MAKES_ACQUAINTANCE) : 0;
};

/** The parts of a flight: into the barrel, through the air, and up from the ground again. */
const [FIRES, LANDS] = [0.12, 0.93];
const DUST_EVERY = 0.24;

/** A scene may bring its own sky. */
export const skyOf = (scene: Scene, time: number): Sky | undefined => {
  const step = cuesIn(scene).findLast(({ step: { kind }, from }) => kind === "sky" && from <= time - scene.from)?.step;
  return step?.kind === "sky" ? step.sky : undefined;
};
export const stage = (town: TownState, time: number, places: readonly Whoabouts[], scenes: readonly Scene[], isInSight: (spot: { readonly x: number; readonly z?: number }) => boolean, strollers: ReadonlyMap<string, Stroller> = new Map(), land?: Land): Staging => {
  /** Movement needs fine time, and the town's clock has grown too large for that. */
  const t = time % 3600;
  const residents = places.map(({ resident }) => resident);
  const around = [...new Set([...scenes, ...town.log.filter(({ from, until }) => from - GATHERS < time && time < until + SCATTERS)])].filter(isInSight).map((scene): Around => {
    const into = time - scene.from;
    return { scene, into, set: setOf(scene, residents, startsOf(town, scene), (who) => town.lives[who]?.holds), holds: smooth(1 + into / GATHERS) * (1 - smooth((time - scene.until) / SCATTERS)) };
  });
  const played = around.filter(({ scene }) => scenes.includes(scene)).map((one) => ({ ...one, played: playing(one.scene, residents, one.set, one.into, t, houseAt) }));

  /** Where the town has somebody, moved towards the mark they begin on or away from the one where they ended. */
  const spotOf = ({ resident: { id }, spot }: Pick<Whoabouts, "resident" | "spot">, scenesHere = around): Place => scenesHere.reduce<Place>((at, { scene, set, into, holds }) => {
    const track = set.blocking.tracks.get(id);
    const mark = town.visits.findLast(({ who, until }) => who === id && until === scene.until)?.at;
    if (!track || !mark) return at;
    const there = into < 0 ? track.start : standingAt(track, scene.until - scene.from);
    return { x: at.x + (there.x - mark.x) * holds, z: at.z + (there.z - mark.z) * holds };
  }, spot);
  const isTakingPart = (id: string) => around.some(({ scene, into, set }) => set.blocking.tracks.has(id) && (into < 0 ? into > -GATHERS : time < scene.until + SCATTERS));
  const placeOf = (one: Whoabouts, scenesHere = around): Place => {
    const own = spotOf(one, scenesHere);
    if (isTakingPart(one.resident.id)) return own;
    const { walking } = one;
    const aside = walking ? lerp(asideFor(walking.from, scenesHere), asideFor(walking.to, scenesHere), walking.share) : asideFor(own, scenesHere);
    return madeWay({ x: own.x + aside, z: own.z }, scenesHere);
  };
  /** The steps of somebody who makes room for a scene, or comes back once it is over. */
  const stepsOf = (one: Whoabouts, at: Place): Walk | undefined => {
    const changing = around.find(({ holds, into, scene }) => holds > 0 && holds < 1 && (into < 0 || time > scene.until));
    if (!changing || one.walking) return undefined;
    const placeWhen = (holds: number) => placeOf(one, around.map((other) => (other === changing ? { ...other, holds } : other)));
    const isComing = changing.into < 0;
    const [from, to] = isComing ? [placeWhen(0), placeWhen(1)] : [placeWhen(1), placeWhen(0)];
    const [far, lasts] = [Math.hypot(to.x - from.x, to.z - from.z), isComing ? GATHERS : SCATTERS];
    if (far < 0.25) return undefined;
    const share = isComing ? 1 + changing.into / GATHERS : (time - changing.scene.until) / SCATTERS;
    return { heading: Math.atan2(to.x - from.x, to.z - from.z), gone: Math.hypot(at.x - from.x, at.z - from.z), far, speed: (6 * share * (1 - share) * far) / lasts, share, seconds: share * lasts };
  };
  const about = places.filter(({ resident, spot, scene, walking }) => !strollers.has(resident.id) && !scene && !spot.inside && (isInSight(spot) || walking?.flying)).map((one) => { const at = placeOf(one); return { ...one, at, walk: walkOf(one), steps: stepsOf(one, at) }; });
  /** How much each of them is there to be talked to. Whoever has just set off is still turning away. */
  const standing = about.flatMap(({ resident: { id }, at, walk, walking, since }) => (!walk ? [{ id, at, there: Math.min(1, since / MAKES_ACQUAINTANCE, ...around.filter(({ set, into }) => into < 0 && set.blocking.tracks.has(id)).map(({ into }) => -into / MAKES_ACQUAINTANCE)) }] : walk.seconds < TURNS_AWAY && !walking!.flying ? [{ id, at: madeWay(walking!.from, around), there: 1 - walk.seconds / TURNS_AWAY }] : []))
    /** Neighbours turn to whoever is walked up to them. */
    .concat([...strollers].flatMap(([id, { x, z, speed, since }]) => (speed < STANDS_BELOW ? [{ id, at: roadOf({ x, z }), there: Math.min(1, since / MAKES_ACQUAINTANCE) }] : [])));
  const nearestTo = (id: string) => {
    const own = standing.find((one) => one.id === id);
    if (!own) return undefined;
    const all = standing.filter((one) => one !== own).map((one) => ({ ...one, apart: Math.hypot(one.at.x - own.at.x, one.at.z - own.at.z) })).filter(({ apart }) => apart < CHATS_WITHIN);
    return all.length ? all.reduce((best, one) => (one.apart < best.apart ? one : best)) : undefined;
  };
  const drawnBy = ({ resident: { id, look }, at, says }: (typeof about)[number]): readonly Drawn[] => {
    const own = standing.find((one) => one.id === id);
    if (!own) return [];
    const company = nearestTo(id);
    const isMutual = company && nearestTo(company.id)?.id === id;
    const told = company && about.find(({ resident }) => resident.id === company.id)?.says;
    const point = company && ([company.at.x, 1.4 * look.height, company.at.z] as const);
    const chat = !company || !isMutual || !point ? [] : says || told ? [{ weight: Math.min(own.there, company.there), at: point }] : [chatting(id, company.id, point, t, Math.min(own.there, company.there) * talkative(id, company.id, t))];
    const show = around.map((one) => ({ ...one, apart: Math.hypot(at.x - one.scene.x, at.z - (one.scene.z ?? 0)) })).filter(({ apart }) => apart < SEES).sort((a, b) => a.apart - b.apart)[0];
    if (!show || says || isTakingPart(id)) return chat;
    const weight = Math.min(own.there, clamp((SEES - show.apart) / (SEES - SEES_WELL)), clamp(show.into / 0.8), clamp(1 - (time - show.scene.until - APPLAUDS) / 0.8));
    return [...chat, watching(show.scene, show.set, id, at, show.into, weight, houseAt)];
  };

  const passerOf = ({ resident, at, pastime, since, says, walk, drawn }: Pick<Whoabouts, "resident" | "pastime" | "since" | "says"> & { readonly at: Place; readonly walk?: Walk; readonly drawn: readonly Drawn[] }) =>
    passing(resident, at, { t, action: pastime.action, mood: pastime.mood, since, holds: pastime.holds, move: pastime.move, faces: PLACES.find(({ spot }) => Math.hypot(spot.x - at.x, spot.z - at.z) < AT_PLACE)?.faces, says: Boolean(says), drawn, walking: walk }).performers[0];
  /** Scenes that have only just ended, as they were at their end. */
  const ended = around.filter(({ scene: { until } }) => time >= until && time - until < TURNS_TO).map(({ scene, set }) => ({ share: smooth((time - scene.until) / TURNS_TO), since: time - scene.until, performers: playing(scene, residents, set, scene.until - scene.from - 1e-3, t, houseAt).performers }));
  const passers = about.filter(({ walking }) => !walking?.flying).map((one) => {
    const performer = passerOf({ ...one, walk: one.walk ?? one.steps, drawn: drawnBy(one) });
    const last = ended.map(({ share, since, performers }) => ({ share, since, acted: performers.find(({ look }) => look.id === one.resident.id) })).find(({ acted }) => acted);
    return { one, performer: last ? { ...performer, pose: flowing(last.acted!.pose, performer.pose, last.share) } : performer, changedBack: last && !isAlike(last.acted!.look, performer.look) ? last.since : undefined };
  });
  /** Nobody snaps into the first pose of a scene. Which way they face is seen to by `createGliding`. */
  const takingUp = ({ into, played: { performers } }: (typeof played)[number]) => performers.map((performer) => {
    const place = into < TURNS_TO ? places.find(({ resident, scene }) => scene && resident.id === performer.look.id) : undefined;
    return place ? { ...performer, pose: { ...flowing(passerOf({ ...place, at: performer.pose, drawn: [] }).pose, performer.pose, smooth(into / TURNS_TO)), yaw: performer.pose.yaw } } : performer;
  });
  const flights = about.flatMap(({ resident, walking, ...one }) => {
    if (!walking?.flying) return [];
    const landing = spotOf({ resident, spot: walking.to });
    const [a, b] = [mapOf(walking.from), mapOf({ ...walking.to, ...landing })];
    const share = clamp((walking.share - FIRES) / (LANDS - FIRES));
    const distance = Math.hypot(b.x - a.x, b.z - a.z);
    const from = walking.from.inside ? { ...a, z: a.z + 1.4 } : a;
    const heading = Math.atan2(b.x - from.x, b.z - from.z);
    const performer = shotThrough(resident, { t, share, heading, distance });
    /** From the ground to the middle of whoever sticks out of the barrel. They sink in a little deeper before it goes off. */
    const loaded = 1 - smooth(share / 0.12);
    const out = (1.5 + 0.3 * (1 - smooth(walking.share / FIRES))) * loaded;
    const up = clamp(1 - (walking.share - LANDS) / (1 - LANDS));
    const pose: Pose = { ...performer.pose, x: performer.pose.x + lerp(from.x, b.x, share) + Math.sin(heading) * Math.sin(CANNON_LEANS) * out, z: performer.pose.z + lerp(from.z, b.z, share) + Math.cos(heading) * Math.sin(CANNON_LEANS) * out, y: performer.pose.y + Math.cos(CANNON_LEANS) * out - 0.95 * resident.look.height * loaded, ...(share >= 1 && { crouch: 0.6 * up, stretch: -0.2 * up }) };
    const total = one.since / Math.max(0.001, walking.share);
    return [{ id: resident.id, from, to: b, heading, distance, share, total, since: one.since, performer: { ...performer, pose } }];
  });

  const bodies = new Map<string, number>();
  const somebody = ({ role, look, things, held }: Performer, pose: Pose, flip: 1 | -1, led: Led): Somebody => {
    const nth = bodies.get(look.id) ?? 0;
    bodies.set(look.id, nth + 1);
    return { key: `${look.id}#${nth}`, id: look.id, role, look, things, pose, led, ...(held && { held: { design: held.design, side: (held.side * flip) as -1 | 1, grown: held.grown } }) };
  };
  const grounded = (performer: Performer, led: Led, beside: number | undefined) => somebody(performer, layOut(land, beside).pose(performer.pose), onMap(performer.pose.x, 0, beside).turned ? -1 : 1, led);
  const strolling = places.flatMap(({ resident, pastime: { holds }, scene }): Somebody[] => {
    const one = strollers.get(resident.id);
    if (!one || scene) return [];
    const [performer] = passing(resident, one, { t, since: one.since, action: one.isSliding ? "sit" : one.gesture?.action ?? "stand", mood: one.isSliding ? "delighted" : one.gesture?.mood ?? "happy", move: one.gesture?.move, says: Boolean(one.gesture?.says), holds: one.gesture?.toy ? belongingCalled(one.gesture.toy).toy : holds, stride: one.isSliding ? { ...one, speed: 0 } : one }).performers;
    const leapt = one.gesture?.leaps ? one.since / one.gesture.seconds : 0;
    const pose = sized(performer.pose, one.size);
    return [somebody(performer, { ...pose, y: pose.y + one.y + one.up + (one.isSliding ? SITS_ON : 0) + 4 * leapt * (1 - leapt) * (one.gesture?.leaps ?? 0) }, 1, "hand")];
  });
  const size = sizeAt(time);
  const passersBy = new Set(passers.map(({ performer }) => performer.look.id));
  const people = stepAside(land, [
    ...played.flatMap((one) => takingUp(one).map((performer) => grounded(performer, "scene", one.scene.beside))), ...passers.map(({ one: { spot }, performer }) => grounded({ ...performer, pose: sized(performer.pose, size) }, "town", spot.beside)), ...flights.map(({ performer }) => somebody(performer, performer.pose, 1, "town")), ...strolling,
  ], ({ id }) => (passersBy.has(id) ? 1 - Math.max(0, ...around.filter(({ set }) => set.blocking.tracks.has(id)).map(({ holds }) => holds)) : undefined));

  const relics = town.relics.filter(({ x }) => isInSight({ x })).flatMap(({ thing, x, scene }, i): Shown[] => {
    if (scenes.some(({ id }) => id === scene)) return [];
    const design = designOf(thing);
    const own = { x, z: isBig(design) ? Math.max(-1.5, -2.9 + design.depth / 2) : -1.7 };
    const left = around.find((one) => one.scene.id === scene);
    const share = left ? smooth((time - left.scene.until) / SCATTERS) : 1;
    const before = (left && leftAt(left, thing.id)) ?? own;
    /** Whatever was left behind goes under the ground while something else is played there. */
    const taken = Math.max(0, ...around.filter((one) => one !== left && Math.abs(one.scene.x - own.x) < GROUND.wide + design.width / 2 && Math.abs((one.scene.z ?? 0) - own.z) < GROUND.back + design.depth / 2 + 1.5).map(({ holds }) => holds));
    if (taken >= 1) return [];
    const hops = Math.abs(Math.sin(share * Math.PI * 3)) * 0.2 * Math.hypot(before.x - own.x, before.z - own.z) * (1 - share);
    return [{ key: `relic-${scene}-${i}`, design, broken: 0, at: standingThing(lerp(before.x, own.x, share), lerp(before.z, own.z, share), hops - taken * (design.height + 0.3)) }];
  });

  return {
    people,
    things: [
      ...relics.map((one) => ({ ...one, at: layOut(land, undefined).thing(one.at) })),
      ...played.flatMap(({ scene, played: { things } }) => things.map(({ id, design, at, broken }): Shown => ({ key: `${scene.id}-${id}`, scene: scene.id, design: broken ? shattered(design) : design, at: layOut(land, scene.beside).thing(at), broken }))),
      ...flights.filter(({ share }) => share < 0.3).map(({ id, from, share, heading }): Shown => { const kick = share > 0 ? Math.exp(-share * 26) * Math.cos(share * 70) : 0; return { key: `cannon-${id}`, design: designOf(CANNON), broken: 0, at: aimed(from, heading, 1 + kick * 0.3, 1 - kick * 0.35) }; }),
      ...(land ? strolling.flatMap(({ id, pose }): Shown[] => { const one = strollers.get(id); return one?.isSliding ? [{ key: `pillow-${id}`, design: designOf(PILLOW), broken: 0, at: laid(land, pose, one.heading) }] : []; }) : []),
    ],
    spoken: [
      ...played.flatMap(({ scene, into }) => { const speech = speakingAt(scene, into); return speech ? [{ who: speech.who, name: personIn(scene, speech.who, residents, into)?.name ?? nameFrom(speech.who), text: speech.text }] : []; }),
      ...about.flatMap(({ resident: { id, name }, says }) => (says ? [{ who: id, name, text: says }] : [])),
      ...places.flatMap(({ resident: { id, name }, scene }) => { const says = scene ? undefined : strollers.get(id)?.gesture?.says; return says ? [{ who: id, name, text: says }] : []; }),
    ],
    titled: played.flatMap(({ scene, set: { cues }, into }) => cues.flatMap(({ step, from, until }): Titled[] => { if (step.kind !== "become" || into < from || into > until + 1) return []; const person = personIn(scene, step.who, residents, into); return person ? [{ who: step.who, name: person.name, job: person.job }] : []; })),
    effects: [
      ...played.flatMap((one) => flourishesIn(one.scene, one.set, one.played, one.into, houseAt).map(layOut(land, one.scene.beside).effect)),
      ...passers.flatMap(({ one: { resident: { id }, spot, walking, walk }, performer, changedBack }) => [
          ...(changedBack === undefined ? [] : [{ key: `${id}-back`, burst: "poof" as const, at: [performer.pose.x, 0.9 * performer.pose.size, performer.pose.z] as const, since: changedBack + POOFS_BEFORE, size: performer.pose.size }]),
          ...givenOff(id, performer),
          ...(walk && walk.speed > 2.2 && walking ? [0, 1, 2].flatMap((back): Effect3[] => { const since = (walk.seconds % DUST_EVERY) + back * DUST_EVERY; const share = walk.share - (since / walk.seconds) * walk.share; if (share < 0) return []; const { x, z } = alongTheWay(walking.from, walking.to, share); return [{ key: `${id}-dust-${Math.floor(walk.seconds / DUST_EVERY) - back}`, burst: "dust", at: [x, 0, z], since, size: performer.pose.size, heading: walk.heading }]; }) : []),
      ].map(layOut(land, spot.beside).effect)),
      ...flights.flatMap(({ id, from, to, since, total, distance, share }): Effect3[] => [
        { key: `${id}-boom`, burst: "boom", at: [from.x, 1.9, from.z], since: since - FIRES * total, size: 1.3 },
        { key: `${id}-landing`, burst: "impact", at: [to.x, 0, to.z], since: since - LANDS * total, size: 1.4 },
        ...(share > 0 && share < 1 ? [1, 2, 3, 4, 5, 6].map((back): Effect3 => { const every = 0.07; const nth = Math.floor(since / every) - back; const then = clamp(((nth * every) / total - FIRES) / (LANDS - FIRES)); return { key: `${id}-trail-${nth}`, burst: "dust", at: [lerp(from.x, to.x, then), 0.6 + 4 * then * (1 - then) * Math.min(15, 3.5 + distance * 0.16), lerp(from.z, to.z, then)], since: since - nth * every, size: 1.7 }; }) : []),
      ]),
    ],
  };
};
