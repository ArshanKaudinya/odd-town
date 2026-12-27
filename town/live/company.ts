/** Everybody who is walked about by hand just now: one's own character, which does as it is told at once, and the others, who are seen where they must be by what was last heard of them. */
import { lerp, smooth } from "../drawing/geometry.ts";
import { CEILING, CROWD, expectedAt, type Footing, type Gesture, gestureCalled, GONE_AFTER, HEARD_WITHIN, type KnownFooting, trustedFor } from "../src/footing.ts";
import { lifeOf } from "../src/lives.ts";
import { furtherDown, slideAt } from "../src/mountain.ts";
import { helpedBy, powersOf, type Powers } from "../src/shop.ts";
import { occasionAt, occasionCalled, sizeAt } from "../src/occasions.ts";
import { plotOf, type Ground, type Spot } from "../src/street.ts";
import { everybodyIn, scenesAt, whereabouts, type Scene, type TownState } from "../src/town.ts";
import { pairOfSteps } from "../world/acting.ts";
import { mapOf, roadOf } from "../world/map.ts";
import { placesIn, type Stroller, type Whoabouts } from "../world/staging.ts";
import { createSkyline, type Clearance } from "../world/skyline.ts";
import { createTerrain, type Point, type Surface, type Terrain } from "../world/terrain.ts";
import type { Moment, Seen as Shows } from "../world/world.ts";
import { gaitOf, LOWEST, restsAt, soar, TAKE_OFF, type Loft } from "./flight.ts";
import { createToys, type LetOff, type User } from "./toys.ts";
import { createWalker, turnedTo, type Walker } from "./walker.ts";

interface Seen extends Shows { readonly terrain: Terrain }
/** Metres one may be off from where the others expect somebody before they are told, close to somebody else who is walked and further from all of them, and radians. In the air there is nothing to be close to. */
const [OFF_BY, OFF_BY_AFAR, OFF_BY_ALOFT, TURNED_BY] = [0.35, 1.6, 0.8, 0.7];
/** Metres between two people who stand about, and metres a second at which one makes room. */
const [ELBOW_ROOM, MAKES_ROOM_AT] = [0.72, 1.6];
/** Seconds between two things the others are told. Everybody hears of everybody, so it grows with the square of how many they are, until they are a crowd. */
const [LEAST_GAP, CROWDED] = [0.2, 0.02];
/** The same with nobody near who could see it, and once the town has to be sparing. */
const [UNSEEN_GAP, SPARING_GAP] = [8, 10];
/** Seconds: whoever walks straight on, stands about, or walks where nobody is watching still has to be heard of now and then. */
const [WALKS_ON, STANDS_ABOUT] = [3, 35];
const HAS_STOPPED = 0.6;
/** So quickly the difference between where somebody was seen and where they are goes away. Further apart than this they are simply there. */
const [CATCHES_UP, ELSEWHERE] = [0.22, 14];
/** Metres a second, and how much faster than they go somebody is brought to where they are. */
const [MOVES_FROM, HURRIES_AT, HURRIES] = [0.4, 10.5, 1.3];
/** Seconds that even the shortest press lifts somebody. Nobody is told of the way up until it has lasted longer. */
const LEAST_CLIMB = 0.22;
/** Metres below where the leap takes them from which it can go on up without a stop. */
const LEAPS_ON = 3;
/** Metres over whatever is under them from which somebody who sinks looks for a place to stand, and how far off that may be. Only whoever wants to land is taken there from anywhere. */
const [LOOKS_FOR_GROUND, BESIDE_THEM] = [2, 8];
/** Metres a second at which somebody seems to press on, so that they get over what is right in front of them. */
const PRESSES_ON = 3.5;
/** They begin to come down this far from where they are going, for each metre above the ground. */
const GLIDES_IN = 1.1;
/** Metres that something may push somebody aside between two pictures, and from open ground at which they are as good as there. */
const [NUDGED, BY_A_HAIR] = [0.6, 0.1];
/** Metres from which toys are heard. */
const HEARD_FROM = 25;
/** Metres. A scene takes nobody along who is not there when it begins. */
const NEAR_SCENE = 7;
/** Seconds around a scene in which people come and go for it. */
const AROUND_SCENE = 3;
/** The town keeps nobody busy whom it knows to be out with their owner, so it is told where they are this often, while they do something. */
const [TOLD_EVERY, STILL_PLAYING] = [240, 300];
/** Beside somebody, and at a place. */
export const [BESIDE, AT] = [1.35, 0.3];
/** Metres from one picture to the next that nobody walks: they came out of a door. */
const SOMEWHERE_ELSE = 2;
/** Somebody they walk to may walk on. */
const [LOOKS_AGAIN, HAS_MOVED, CLOSE_ENOUGH] = [0.4, 0.6, 3];
const LEANS = 0.045;
/** Seconds from the first bite until it works, and until all of it has worked. */
const [BITES_FOR, SHRINKS_FOR] = [0.9, 0.5];
/** Seconds without a step, by when the bush has closed. */
const HIDES_AFTER = 1.25;
/** Seconds off the slide, so that nobody bobs up and down at the edge of it. */
const GETS_UP_AFTER = 0.15;

interface Shown extends Loft { /** When they last touched the ground. */ landedAt: number; heading: number; speed: number; steps: number; /** When they last took a step. */ stoodAt: number; leans: number; /** When they were last on the slide. */ slidAt: number; /** They sit, and are carried down the mountain. */ isSliding: boolean }
interface Other extends Shown { row: KnownFooting; at: Point; /** From where they must be to where they are seen. */ behind: Point; /** Something was just heard of them. */ isNews: boolean; gestureAt: number }
/** `who` is somebody they go to. */
export interface Target { readonly to: () => Point | undefined; readonly near: number; readonly who?: string; /** Which way they turn once they are there. */ readonly faces?: number; /** Whether they walk by now, however far it is. */ readonly strolls?: () => boolean; /** Whether they had better stand still just now. */ readonly waits?: () => boolean }
interface Errand extends Target { readonly over: (isThere: boolean) => void; at?: Point; lookedAt: number }
const still = (heading: number, time: number): Shown => ({ altitude: 0, climbs: 0, isAloft: false, landedAt: -Infinity, heading, speed: 0, steps: 0, stoodAt: time, leans: 0, slidAt: -Infinity, isSliding: false });
/** Whoever is indoors is met on the doorstep. */
const beforeDoor = (spot: Spot) => mapOf(spot.inside ? { ...spot, z: -1.4 } : spot);
const apart = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);
/** Where somebody must be by now: straight on, or round the bends of the slide. */
const mustBeAt = (footing: Footing, seconds: number, { isAloft }: Pick<Loft, "isAloft">): Point => (!isAloft && slideAt(footing) ? furtherDown(footing, Math.hypot(footing.vx, footing.vz) * trustedFor(seconds)) : expectedAt(footing, seconds));

/** What everybody can do for a while. */
const occasionGives = (time: number): Partial<Powers> => { const now = occasionAt(time); return (now && occasionCalled(now.id).gives) ?? {}; };

export type Footfall = Surface | "leap" | "landing";
interface Puff { readonly key: string; readonly at: readonly [x: number, y: number, z: number]; readonly from: number; readonly size: number; readonly heading: number }
/** Metres a second from which feet raise dust, and seconds until that has settled. */
const [RAISES_DUST_FROM, DUST_SETTLES] = [4.6, 0.7];
/** `walked` is in metres. */
export interface Practice { readonly walked: number; readonly jumps: number }
export interface Means {
  /** Tells one page from another that walks the same character. */ readonly page: string;
  /** For the others to see. */ readonly tell: (footing: Footing) => Promise<unknown>;
  /** For the record. */ readonly keep: (ground: Ground) => void;
  /** What the feet of one's own character are heard to do. */ readonly onFootfall?: (what: Footfall) => void;
  /** Something from the shop went off close by. */ readonly onLetOff?: (what: LetOff) => void;
}
/** It answers the world as `Walked`, and the page about who is there. */
export const createCompany = ({ page, tell, keep, onLetOff, onFootfall }: Means) => {
  const others = new Map<string, Other>();
  let own: string | undefined;
  let ownRow: KnownFooting | undefined;
  let walker: Walker | undefined;
  let ownShown = still(0, 0);
  let [left, playedAt, keptAt] = [-Infinity, -Infinity, -Infinity];
  let gesture: { readonly id: string; readonly nth: number; readonly at: number } | undefined;
  let nth = 0;
  /** How high they are headed. Without it, down to wherever there is ground to stand on. */
  let level: number | undefined;
  /** Where the leap from the ground takes them, until they are there. */
  let leapsTo: number | undefined;
  /** A key or a button that takes them up or down, since when, and until when if it was let go. */
  let climb: { readonly way: 1 | -1; readonly since: number; until: number } | undefined;
  const toys = createToys((what, at) => { if (walker && apart(at, walker.now()) < HEARD_FROM) onLetOff?.(what); });
  /** How much they have moved about since the page was opened. */
  let practice: Practice = { walked: 0, jumps: 0 };
  let told: { readonly footing: Footing; readonly at: number } | undefined;
  let isTelling = false;
  let wasWishing = false;
  let isLeaping = false;
  let puffs: readonly Puff[] = [];
  let isBusy = false;
  let attracts = 0;
  /** Who ate something that makes small, and when. */
  const shrunk = new Map<string, { readonly by: NonNullable<Gesture["shrinks"]>; readonly at: number }>();
  let errand: Errand | undefined;
  /** Whom they have walked up to, until they go on. */
  let met: string | undefined;
  let watchers = 0;
  let isSparing = false;
  let terrain: { readonly streets: number; readonly is: Terrain; readonly clearance: Clearance } | undefined;
  let last: Seen | undefined;
  /** Whether somebody was there when a scene began. */
  const joined = new Map<string, boolean>();

  const groundOf = (town: TownState): Terrain => {
    const streets = Math.max(0, ...town.settlers.map(({ home }) => plotOf(home)?.stretch ?? 0)) + 2;
    if (terrain?.streets !== streets) { const is = createTerrain(streets); terrain = { streets, is, clearance: createSkyline(streets, is) }; }
    return terrain.is;
  };
  const end = (isThere: boolean) => { const over = errand?.over; errand = undefined; over?.(isThere); };
  /** Another page of the same person walks them, until something is done on this one. */
  const isWalkedElsewhere = (time: number) => ownRow !== undefined && ownRow.page !== page && ownRow.at > playedAt && time - ownRow.at < GONE_AFTER;
  const play = (time: number) => { playedAt = time; };

  const moved = (shown: Shown, at: Point, metres: number, heading: number, { time, seconds }: Moment, size: number) => {
    const k = 1 - Math.exp(-seconds * 12);
    shown.speed += (metres / seconds - shown.speed) * k;
    if (shown.speed < 0.02) shown.speed = 0;
    if (slideAt(at)) shown.slidAt = time;
    shown.isSliding = !shown.isAloft && time - shown.slidAt < GETS_UP_AFTER;
    if (shown.speed > MOVES_FROM && !shown.isSliding) shown.stoodAt = time;
    const turned = turnedTo(shown.heading, heading);
    shown.leans += (Math.max(-0.2, Math.min(0.2, (-turned / seconds) * shown.speed * LEANS * 0.35)) - shown.leans) * k;
    shown.heading = heading;
    shown.steps += metres / pairOfSteps(shown.speed, size);
  };
  const puff = (size: number, time: number, ground: Terrain) => {
    const { x, z } = walker!.now();
    puffs = [...puffs.filter(({ from }) => time - from < DUST_SETTLES), { key: `puff ${time}`, at: [x, ground.heightAt({ x, z }), z], from: time, size, heading: ownShown.heading }];
  };
  /** What their feet have done since the picture before, when they had gone so many pairs of steps. */
  const listenToFeet = (stepsBefore: number, leaps: boolean, time: number, ground: Terrain) => {
    if (leaps !== isLeaping) { onFootfall?.(leaps ? "leap" : "landing"); if (!leaps) puff(1.3, time, ground); }
    isLeaping = leaps;
    if (leaps || ownShown.isAloft || ownShown.isSliding || Math.floor(ownShown.steps * 2) === Math.floor(stepsBefore * 2)) return;
    onFootfall?.(ground.surfaceAt(walker!.now()));
    if (ownShown.speed > RAISES_DUST_FROM) puff(0.8, time, ground);
  };
  /** What stops somebody on their feet. */
  const onFoot = (ground: Terrain, { haunts }: Powers): Pick<Terrain, "settle" | "slideAt"> => (haunts ? { settle: ground.throughWalls, slideAt: ground.slideAt } : ground);
  /** In the air, only what is taller than they are high is in their way. It stops them where they are, at `from`. */
  const aloft = (ground: Terrain, powers: Powers, altitude: number, from: Point): Pick<Terrain, "settle" | "slideAt"> => {
    let at = from;
    return { slideAt: () => undefined, settle: (to) => {
      const next = ground.inTheAir(to);
      if (altitude >= terrain!.clearance(next)) return (at = next);
      const open = onFoot(ground, powers).settle(next);
      return apart(open, next) < NUDGED ? (at = open) : at;
    } };
  };
  /** What somebody does in passing, if they can. Whoever jumps higher is longer in the air, and longer still if they float. */
  const doneBy = (id: string, { leap, floats }: Powers, owns: ReadonlySet<string>): Gesture | undefined => {
    const known = gestureCalled(id);
    if (!known || (known.toy && !owns.has(known.toy))) return undefined;
    return known.leaps ? { ...known, leaps: known.leaps * leap, seconds: known.seconds * Math.sqrt(leap) * floats } : known;
  };
  /** Times as tall, for everybody and for whoever ate something. */
  const sizeOf = (id: string, time: number) => {
    const eaten = shrunk.get(id);
    if (!eaten) return sizeAt(time);
    const [into, { to, lasts }] = [time - eaten.at, eaten.by];
    if (into > lasts) { shrunk.delete(id); return sizeAt(time); }
    return sizeAt(time) * lerp(1, to, smooth(Math.min(1, (into - BITES_FOR) / SHRINKS_FOR, (lasts - into) / SHRINKS_FOR)));
  };
  /** Above the ground. */
  const heightOf = ({ isAloft, altitude }: Loft, at: Point, ground: Terrain) => (isAloft ? Math.max(0, altitude - ground.heightAt(at)) : 0);
  const seenAs = (id: string, shown: Shown, at: Point, given: { readonly known?: Gesture; readonly at: number } | undefined, time: number, ground: Terrain, { hides }: Powers): Stroller => {
    const known = given?.known;
    const isAtIt = known && time - given.at < known.seconds && (known.says !== undefined || known.leaps !== undefined || known.toy !== undefined || shown.speed < MOVES_FROM * 2);
    return { x: at.x, z: at.z, y: ground.heightAt(at), ...(shown.isSliding && { isSliding: true }), up: heightOf(shown, at, ground), climbs: shown.climbs, landed: Math.max(0, time - shown.landedAt), heading: shown.heading, speed: shown.speed, steps: shown.steps, leans: shown.leans, size: sizeOf(id, time), since: Math.max(0, time - (isAtIt ? given.at : shown.stoodAt)), ...(isAtIt && { gesture: known }), ...(hides && !isAtIt && !shown.isSliding && time - shown.stoodAt > HIDES_AFTER && { isHidden: true }) };
  };

  const stepOther = (one: Other, size: number, powers: Powers, moment: Moment, ground: Terrain) => {
    const { time, seconds } = moment;
    const { row } = one;
    const goes = Math.hypot(row.vx, row.vz) > MOVES_FROM && time - row.at < WALKS_ON * 2;
    const to = powers.flight ? row.up : undefined;
    one.isAloft ||= to !== undefined;
    if (soar(one, to, one.at, goes ? { x: row.vx, z: row.vz } : { x: 0, z: 0 }, { clearance: terrain!.clearance, ground }, seconds)) one.landedAt = time;
    /** Whoever has come to a stop on their way down is over open ground. */
    const isOverAll = one.isAloft && (goes || to !== undefined);
    const mustBe = mustBeAt(row, time - row.at, one);
    const expected = isOverAll ? ground.inTheAir(mustBe) : onFoot(ground, powers).settle(mustBe);
    if (one.isNews) {
      one.isNews = false;
      one.behind = apart(one.at, expected) < ELSEWHERE ? { x: one.at.x - expected.x, z: one.at.z - expected.z } : { x: 0, z: 0 };
    }
    const fades = Math.exp(-seconds / CATCHES_UP);
    const wanted = { x: expected.x + one.behind.x * fades, z: expected.z + one.behind.z * fades };
    /** Somebody who is expected on the other side of something they walked into is not thrown across. */
    const share = Math.min(1, (Math.max(HURRIES_AT, HURRIES * Math.hypot(row.vx, row.vz)) * seconds) / Math.max(1e-6, apart(wanted, one.at)));
    const [dx, dz] = apart(wanted, one.at) < ELSEWHERE ? [(wanted.x - one.at.x) * share, (wanted.z - one.at.z) * share] : [wanted.x - one.at.x, wanted.z - one.at.z];
    const next = { x: one.at.x + dx, z: one.at.z + dz };
    const at = isOverAll ? aloft(ground, powers, one.altitude, next).settle(next) : next;
    one.behind = { x: at.x - expected.x, z: at.z - expected.z };
    const faces = goes ? Math.atan2(row.vx, row.vz) : row.heading;
    const heading = one.heading + turnedTo(one.heading, faces) * (1 - Math.exp(-seconds * 11));
    /** Nobody walks backwards to where they stopped. */
    moved(one, at, Math.max(0, dx * Math.sin(heading) + dz * Math.cos(heading)), heading, moment, size);
    one.at = at;
  };
  const report = (time: number) => {
    if (!walker || isTelling) return;
    const { x, z, vx, vz, heading } = walker.now();
    const isMoving = Math.hypot(vx, vz) > 0.05;
    const footing: Footing = { x, z, vx, vz, heading: turnedTo(0, heading), left: Math.max(0, left), ...(level !== undefined && { up: level }), ...(gesture && { gesture: { id: gesture.id, nth: gesture.nth } }) };
    const before = told?.footing;
    const since = told ? time - told.at : Infinity;
    const isWatched = watchers > 1 || others.size > 0;
    const wasMoving = before && Math.hypot(before.vx, before.vz) > 0.05;
    const off = before ? apart(mustBeAt(before, since, ownShown), footing) : Infinity;
    const near = [...others.values()].filter((one) => Math.abs(one.at.x - footing.x) < HEARD_WITHIN).length;
    const mayBeOff = near ? (ownShown.isAloft ? OFF_BY_ALOFT : OFF_BY) : OFF_BY_AFAR;
    const hasOnlookers = watchers > others.size + 1;
    const gap = isSparing ? SPARING_GAP : near ? (near + 1 < CROWD.from ? Math.max(LEAST_GAP, CROWDED * (near + 1) ** 2) : CROWD.heardEvery) : hasOnlookers ? LEAST_GAP : UNSEEN_GAP;
    const isBrief = climb !== undefined && leapsTo === undefined && time - climb.since <= LEAST_CLIMB;
    const isNews = (before?.up !== footing.up && !isBrief) || (before?.gesture?.nth !== footing.gesture?.nth && footing.gesture !== undefined);
    const isWorthTelling = isWatched
      ? isNews || off > mayBeOff || wasMoving !== isMoving || (!isMoving && Math.abs(turnedTo(before!.heading, heading)) > TURNED_BY) || since > (isMoving ? WALKS_ON : STANDS_ABOUT)
      : since > STANDS_ABOUT || isNews || (!isMoving && time - ownShown.stoodAt > HAS_STOPPED && off > OFF_BY);
    if (!isWorthTelling || since < gap) return;
    told = { footing, at: time };
    isTelling = true;
    void tell(footing).catch(() => {}).finally(() => { isTelling = false; });
  };
  const runErrand = (time: number, ground: Terrain, { haunts }: Powers) => {
    if (!errand || !walker) return;
    const to = errand.to();
    if (!to) return end(false);
    const at = walker.now();
    if (ownShown.isAloft) {
      /** Whoever is in the air goes there straight, and comes down for it. */
      const lands = ground.settle(to);
      if (apart(at, lands) < Math.max(1, heightOf(ownShown, at, ground) * GLIDES_IN)) level = undefined;
      const isLost = !errand.at || (time - errand.lookedAt > LOOKS_AGAIN && apart(errand.at, lands) > HAS_MOVED);
      if (isLost || (!walker.isUnderWay() && apart(at, lands) > BY_A_HAIR)) { errand.at = lands; errand.lookedAt = time; walker.follow([lands]); }
      return;
    }
    const away = apart(at, to);
    /** Nobody walks on a slide. They go on from the end of it. */
    if (away >= errand.near && ground.slideAt(at)) { if (!ground.slideAt(to)) errand.at = undefined; return; }
    if (away >= errand.near && errand.waits?.()) { errand.at = undefined; walker.halt(); return; }
    if (away < errand.near) { walker.halt(); if (errand.who && away > 0.1) walker.turn(Math.atan2(to.x - at.x, to.z - at.z)); else if (errand.faces !== undefined) walker.turn(errand.faces); met = errand.who; return end(true); }
    const isLost = !errand.at || (time - errand.lookedAt > LOOKS_AGAIN && apart(errand.at, to) > HAS_MOVED);
    if (isLost) { errand.at = to; errand.lookedAt = time; walker.follow(ground.wayTo(at, to, haunts), errand.strolls?.()); } else if (!walker.isUnderWay()) end(away < CLOSE_ENOUGH);
  };

  const makeRoom = (seconds: number, ground: Terrain) => {
    if (!walker || !last || errand || ownShown.isAloft) return;
    const at = walker.now();
    const crowd = last.places.filter(({ resident, scene, spot }) => resident.id !== own && !scene && !spot.inside).map(({ resident, spot }) => ({ id: resident.id, at: last!.strollers.get(resident.id) ?? mapOf(spot) }));
    const [closest] = crowd.map((one) => ({ ...one, away: apart(one.at, at) })).filter(({ away }) => away < ELBOW_ROOM).sort((a, b) => a.away - b.away);
    if (!closest) return;
    const { away } = closest;
    const side = own! < closest.id ? 1 : -1;
    const [dx, dz] = away > 0.05 ? [(at.x - closest.at.x) / away, (at.z - closest.at.z) / away] : [side, 0];
    const by = Math.min(MAKES_ROOM_AT * seconds, ELBOW_ROOM - away);
    walker.shift(dx * by, dz * by, ground);
  };

  /** One's own character is on the ground, wherever something else has put them. */
  const standsStill = () => { [level, leapsTo, climb] = [undefined, undefined, undefined]; Object.assign(ownShown, { altitude: 0, climbs: 0, isAloft: false, slidAt: -Infinity, isSliding: false }); };
  const comesToRest = (ground: Terrain) => { const rests = restsAt(ownShown); level = rests - ground.heightAt(walker!.now()) < LOWEST ? undefined : Math.max(0.1, rests); };
  /** Up and down as they are told, and without wings only down. */
  const fly = (time: number, seconds: number, powers: Powers, wish: Moment["wish"], ground: Terrain) => {
    const { x, z, vx, vz, heading } = walker!.now();
    if (!powers.flight) [level, leapsTo, climb] = [undefined, undefined, undefined];
    if (leapsTo !== undefined && ownShown.altitude > leapsTo - LEAPS_ON) leapsTo = undefined;
    if (climb && time >= climb.until) {
      climb = undefined;
      if (leapsTo === undefined) comesToRest(ground);
    }
    if (climb && leapsTo === undefined) level = climb.way > 0 ? CEILING : undefined;
    const speed = Math.max(PRESSES_ON, Math.hypot(vx, vz));
    const heads = wish || walker!.isUnderWay() ? { x: Math.sin(heading) * speed, z: Math.cos(heading) * speed } : { x: vx, z: vz };
    if (soar(ownShown, level, { x, z }, heads, { clearance: terrain!.clearance, ground }, seconds)) {
      [climb, ownShown.landedAt] = [undefined, time];
      if (errand) errand.at = undefined;
      onFootfall?.("landing");
      puff(1.3, time, ground);
    }
    if (!ownShown.isAloft || level !== undefined || wish || walker!.isUnderWay()) return;
    const clear = terrain!.clearance({ x, z });
    if (clear <= ground.heightAt({ x, z })) return;
    const lands = ground.settle({ x, z });
    if (climb && (ownShown.altitude > clear + LOOKS_FOR_GROUND || apart(lands, { x, z }) > BESIDE_THEM)) return;
    if (apart(lands, { x, z }) < BY_A_HAIR) walker!.shift(0, 0, ground); else walker!.follow([lands]);
  };

  const isOnline = (id: string, time: number) => (id === own ? walker !== undefined : (others.get(id)?.row.at ?? -Infinity) > time - GONE_AFTER);
  const leftAt = (id: string) => (id === own ? left : others.get(id)!.row.left);
  const standsAt = (id: string): Point => (id === own ? walker!.now() : others.get(id)!.at);
  /** Nobody is taken out of their owner's hands: they are part of what people asked for, if they were there for it and have not walked out. */
  const isPlayed = (scene: Scene, time: number) => scene.script.cast.every((id) => {
    if (!isOnline(id, time)) return true;
    if (scene.by === undefined || leftAt(id) > scene.from) return false;
    if (time < scene.from) return true;
    const key = `${scene.id} ${id}`;
    if (!joined.has(key)) joined.set(key, apart(mapOf(scene), standsAt(id)) < NEAR_SCENE);
    return joined.get(key)!;
  });

  const spotOf = (id: string): Point | undefined => {
    const one = last?.places.find(({ resident }) => resident.id === id);
    const stroller = last?.strollers.get(id);
    return stroller ?? (one && beforeDoor(one.spot));
  };
  return {
    setOwn: (id: string | undefined) => { if (id === own) return; [own, walker, ownRow, told] = [id, undefined, undefined, undefined]; if (id) others.delete(id); end(false); },
    setWatchers: (count: number) => { watchers = count; },
    /** The town has to get by with hardly any news. */
    setSparing: (sparing: boolean) => { isSparing = sparing; },
    learn: (rows: readonly KnownFooting[]) => {
      const known = new Set(rows.map(({ who }) => who));
      for (const id of others.keys()) if (!known.has(id)) others.delete(id);
      ownRow = rows.find(({ who }) => who === own);
      for (const row of rows) {
        if (row.who === own) continue;
        const one = others.get(row.who);
        if (!one) { others.set(row.who, { row, at: row, behind: { x: 0, z: 0 }, isNews: false, gestureAt: row.at, ...still(row.heading, row.at) }); continue; }
        if (one.row.at === row.at) continue;
        if (row.gesture && row.gesture.nth !== one.row.gesture?.nth) one.gestureAt = row.at;
        [one.row, one.isNews] = [row, true];
      }
    },
    next: (moment: Moment): Seen => {
      const { town: known, time, seconds, wish } = moment;
      const ground = groundOf(known);
      const everybody = everybodyIn(known);
      const me = everybody.find(({ id }) => id === own);
      if (me && !walker) {
        const { spot } = whereabouts(known, me, time);
        const from = ownRow && time - ownRow.at < GONE_AFTER ? ownRow : beforeDoor(spot);
        walker = createWalker(ground.settle(from), ownRow?.heading ?? 0);
        ownShown = still(ownRow?.heading ?? 0, time);
        left = ownRow?.left ?? -Infinity;
      }
      const given = occasionGives(time);
      const powers = new Map(everybody.flatMap(({ id, look }) => { const { owns } = lifeOf(known, id); return id === own || others.has(id) ? [[id, { owns: new Set<string>(owns), ...helpedBy(powersOf(owns, look.garments), given) }] as const] : []; }));
      const ownPowers = powers.get(own ?? "");
      attracts = ownPowers?.attracts ?? 0;
      const isElsewhere = isWalkedElsewhere(time);
      const stepsBefore = ownShown.steps;
      if (wish && !wasWishing) { left = time; if (gesture && !gestureCalled(gesture.id)?.says) gesture = undefined; met = undefined; end(false); }
      if (wish) play(time);
      wasWishing = wish !== undefined;
      if (walker && me && ownPowers) {
        if (isElsewhere) { level = ownRow!.up; ownShown.isAloft ||= level !== undefined; }
        fly(time, seconds, ownPowers, wish, ground);
        const way = ownShown.isAloft ? aloft(ground, ownPowers, ownShown.altitude, walker.now()) : onFoot(ground, ownPowers);
        if (isElsewhere) walker.put((ownShown.isAloft ? { settle: ground.inTheAir } : way).settle(mustBeAt(ownRow!, time - ownRow!.at, ownShown)), ownRow!.heading);
        if (!isBusy) {
          runErrand(time, ground, ownPowers);
          const metres = isElsewhere ? Math.hypot(ownRow!.vx, ownRow!.vz) * seconds : walker.step(wish, seconds, way, gaitOf(ownPowers, ownShown.isAloft));
          if (!isElsewhere && metres > 0) practice = { ...practice, walked: practice.walked + metres };
          if (!isElsewhere) makeRoom(seconds, ground);
          moved(ownShown, walker.now(), metres, walker.now().heading, moment, me.look.height * sizeOf(me.id, time));
        }
      }
      for (const [id, one] of others) { const who = everybody.find((other) => other.id === id); if (who) stepOther(one, who.look.height * sizeOf(id, time), powers.get(id)!, moment, ground); }

      const dropped = new Set(known.log.filter((scene) => scene.from - AROUND_SCENE < time && time < scene.until + AROUND_SCENE && !isPlayed(scene, time)));
      const town = dropped.size ? { ...known, log: known.log.filter((scene) => !dropped.has(scene)) } : known;
      const scenes = scenesAt(town, time);
      const strollers = new Map<string, Stroller>();
      const users: User[] = [];
      const places = placesIn(town, time, scenes).map((one): Whoabouts => {
        const { id } = one.resident;
        if (one.scene) return one;
        if (!isOnline(id, time)) { const wet = toys.shivering(id, time); return wet && !one.spot.inside ? { ...one, since: wet.since, says: wet.gesture.says, pastime: { ...one.pastime, action: "stand", mood: wet.gesture.mood, move: wet.gesture.move, told: "is soaked" } } : one; }
        const other = others.get(id);
        const may = powers.get(id)!;
        const given = other ? other.row.gesture && { ...other.row.gesture, at: other.gestureAt } : gesture;
        const known = given && doneBy(given.id, may, may.owns);
        const wet = toys.shivering(id, time);
        const own = seenAs(id, other ?? ownShown, other?.at ?? walker!.now(), given && { known, at: given.at }, time, ground, may);
        /** Another one while they are small does nothing. */
        if (known?.shrinks && time - given!.at < known.seconds && !shrunk.has(id)) shrunk.set(id, { by: known.shrinks, at: given!.at });
        const stroller = own.gesture || !wet ? own : { ...own, ...wet };
        strollers.set(id, stroller);
        const user = { id, nth: given?.nth ?? 0, x: own.x, y: own.y + own.up, z: own.z, heading: own.heading, size: own.size * one.resident.look.height };
        if (known?.toy) users.push({ ...user, toy: known.toy, since: time - given!.at });
        const before = last?.strollers.get(id);
        if (known?.toy === "pocket-door" && before && apart(before, own) > SOMEWHERE_ELSE) toys.arrive(user, time);
        return { resident: one.resident, spot: { ...roadOf(stroller), inside: false }, since: stroller.since, pastime: { action: "stand", mood: "happy", told: stroller.up > 0 ? "is in the air" : stroller.speed > MOVES_FROM ? "is out for a walk" : "is out and about", ...(one.pastime.holds && { holds: one.pastime.holds }) } };
      });
      toys.follow(time, users, places.flatMap(({ resident: { id }, scene, spot }) => {
        const [stroller, road] = [strollers.get(id), mapOf(spot)];
        return scene || spot.inside ? [] : [{ id, x: stroller?.x ?? road.x, y: stroller ? stroller.y + stroller.up : 0, z: stroller?.z ?? road.z }];
      }));
      if (own !== undefined && walker && strollers.has(own)) listenToFeet(stepsBefore, strollers.get(own)!.gesture?.leaps !== undefined, time, ground);
      const wasBusy = isBusy;
      isBusy = me !== undefined && walker !== undefined && !strollers.has(me.id);
      if (isBusy) standsStill();
      if (isBusy && !wasBusy) { walker!.halt(); end(false); }
      if (!isBusy && !isElsewhere) {
        report(time);
        if (walker && time - keptAt > TOLD_EVERY && time - playedAt < STILL_PLAYING) { keptAt = time; keep(roadOf(walker.now())); }
      }
      if (joined.size > 200) joined.clear();
      return (last = { town, scenes, places, strollers, players: new Set(everybody.flatMap(({ id }) => (isOnline(id, time) ? [id] : []))), terrain: ground, effects: [...toys.effects(time), ...puffs.flatMap(({ key, at, from, size, heading }) => (time - from < DUST_SETTLES ? [{ key, burst: "dust" as const, at, since: time - from, size, heading }] : []))], ...(walker?.goal() && { goal: walker.goal() }), ...(met && { met }) });
    },
    /** A scene has somebody there, and that is where they will walk on from. */
    carried: (id: string, { x, z }: Point, yaw: number) => {
      const heading = turnedTo(0, yaw);
      if (id === own) { walker?.put({ x, z }, heading); ownShown = { ...ownShown, heading, speed: 0 }; return; }
      const one = others.get(id);
      if (!one) return;
      Object.assign(one, { at: { x, z }, heading, speed: 0, isNews: true });
    },
    /** One's own character goes there, and it is known whether they got there. Whatever they are told next calls it off. */
    approach: (target: Target, time: number) => {
      end(false);
      met = undefined;
      play(time);
      if (isBusy) left = time;
      gesture = undefined;
      return new Promise<boolean>((over) => { errand = { ...target, over, lookedAt: -Infinity }; });
    },
    stop: () => { end(false); walker?.halt(); },
    /** One's own character is simply there, beside somebody. Answers whether that one could be found. */
    appearBeside: (id: string, time: number): boolean => {
      const at = spotOf(id);
      if (!at || !walker || !last) return false;
      end(false);
      play(time);
      left = time;
      standsStill();
      walker.put(groundOf(last.town).settle({ x: at.x + BESIDE, z: at.z }), -Math.PI / 2);
      met = id;
      return true;
    },
    /** Through a door that stands about: they are simply there. */
    appearAt: (to: Point, time: number) => {
      if (!walker || !last) return;
      end(false);
      play(time);
      left = time;
      standsStill();
      walker.put(groundOf(last.town).settle(to), 0);
    },
    /** The next corner on the way there, for whoever wants to know which way to go. */
    nextCorner: (to: Point): Point | undefined => (walker && last ? groundOf(last.town).wayTo(walker.now(), to)[0] : undefined),
    /** Metres from which socks come to them. */
    attracts: () => attracts,
    streets: () => terrain?.streets ?? 1,
    turnTo: (heading: number) => { if (!walker?.isUnderWay()) walker?.turn(heading); },
    /** For whoever has wings: up or down until they are told 0, and up from the ground in one leap. */
    climb: (way: 1 | 0 | -1, time: number) => {
      play(time);
      if (!way) { if (climb) climb.until = Math.max(time, climb.since + LEAST_CLIMB); return; }
      if (!walker || !terrain || isBusy || (way < 0 && !ownShown.isAloft)) return;
      end(false);
      walker.halt();
      climb = { way, since: time, until: Infinity };
      if (way < 0) leapsTo = undefined;
      if (ownShown.isAloft) return;
      Object.assign(ownShown, { altitude: terrain.is.heightAt(walker.now()), isAloft: true, climbs: TAKE_OFF.climbs });
      level = leapsTo = Math.min(CEILING, ownShown.altitude + TAKE_OFF.metres);
      onFootfall?.("leap");
    },
    /** Down to the nearest ground there is to stand on. */
    land: (time: number) => { play(time); [level, leapsTo, climb] = [undefined, undefined, undefined]; },
    isUp: () => ownShown.isAloft,
    /** Metres above the ground. */
    ownHeight: () => (walker && terrain ? heightOf(ownShown, walker.now(), terrain.is) : 0),
    practice: () => practice,
    gesture: (id: string, time: number) => { play(time); if (gestureCalled(id)?.leaps) practice = { ...practice, jumps: practice.jumps + 1 }; gesture = { id, nth: ++nth + Math.floor(time) * 100, at: time }; },
    /** Where one's own character is on the map, whatever they are doing. */
    ownSpot: () => walker?.now(),
    stopsAt: (): Point | undefined => walker?.stopsAt(),
    isBusy: () => isBusy,
    /** Where somebody can be walked to. */
    spotOf,
    seen: () => last,
    /** Everybody else who is walked about just now. */
    others: (time: number): readonly string[] => [...others.keys()].filter((id) => isOnline(id, time)),
  };
};
export type Company = ReturnType<typeof createCompany>;
