/** Where the picture is taken from: how to frame people, how the ground follows a hand, and how to get from one view to another. */
import * as THREE from "three";
import { clamp, lerp, smooth } from "../drawing/geometry.ts";
import { CEILING } from "../src/footing.ts";
import { mountainHeight, NIGHTCAP } from "../src/mountain.ts";
import { LENGTH, OUTSKIRTS, SQUARE } from "../src/street.ts";
import type { Spot } from "./controls.ts";
import { streetNear, streetZ } from "./map.ts";
import { airOver } from "./terrain.ts";

export type Watching = { readonly kind: "action" } | { readonly kind: "person"; readonly who: string } | { readonly kind: "free" } | { readonly kind: "map" };
/** Looks at x, y, z from so many metres away, with y in metres above the ground there, or above the streets for whoever flies. Yaw goes round, pitch goes up. */
export interface Aim { readonly x: number; readonly y: number; readonly z: number; readonly yaw: number; readonly pitch: number; readonly distance: number }
/** How much of the picture is covered by what lies over it, in pixels. */
export interface Covered { readonly right: number; readonly bottom: number; readonly top: number }
/** What can be seen past what lies over the picture: how far up and across from the middle, for each metre away. */
export interface Frame { readonly up: number; readonly across: number }
interface Place { readonly x: number; readonly z: number }
/** Whether the way from one place to another goes through something so many metres wide and deep on each side of its middle. It does not count for whoever is as far back as it is, inside or beside it. */
const goesThrough = (from: Place, to: Place, { x, z }: Place, wide: number, deep: number) => {
  if (Math.abs(from.z - z) < deep) return false;
  let [enters, leaves] = [0, 1];
  for (const [start, step, middle, half] of [[from.x, to.x - from.x, x, wide], [from.z, to.z - from.z, z, deep]] as const) {
    if (Math.abs(step) < 1e-6) { if (Math.abs(start - middle) > half) return false; continue; }
    const ends = [(middle - half - start) / step, (middle + half - start) / step] as const;
    [enters, leaves] = [Math.max(enters, Math.min(...ends)), Math.min(leaves, Math.max(...ends))];
  }
  return enters < leaves;
};
/** What a picture is taken with, whatever it is of. `streets` is how far back the town goes. */
export interface View { readonly width: number; readonly height: number; readonly covered: Covered; readonly streets: number; /** How high the ground is that it looks at. */ readonly ground: number; /** Looks down at least this much, in radians, however it is tilted by hand. */ readonly downwards: number }

const CLOSEST = 3.6;
/** Metres behind the lens where something is out of the way already, because the camera may be on its way there. */
const BACKS_INTO = 4;
const [LOWEST, HIGHEST] = [0.015, 1.5];
/** The lens never sinks into the ground, and keeps further away from it where that is steep. */
const [KNEE_HEIGHT, OVER_ROCKS] = [0.55, 1.7];
const MOST_STREETS_ON_MAP = 9;
/** Close by it is a portrait lens. The further away, the more it takes in, and the deeper the town looks. */
const LENSES = { wide: [29, 43], tall: [35, 52] } as const;
const [CLOSE_UP, FROM_AFAR] = [11, 48];
/** From here up it looks down more and more, so that it never lies among far-away roofs. */
const [LIFTS_FROM, LIFTED_AT, LIFTED] = [14, 130, 0.52];
/** The hills begin so far behind the last street, and the woods so far beside the first and the last house. */
const [HILLS, HILLS_RISE, HIGHEST_HILL] = [8, 0.6, 24];
/** Where they end on the left, bit by bit. */
const [NO_HILLS, ALL_HILLS] = [-30, -15];
const [WOODS, WOODS_RISE, HIGHEST_TREE] = [13, 0.5, 6];
/** So many metres to each side of what is looked at should be seen, too. */
const AROUND_IT = 4;
/** Metres past the middle of what lies furthest out. */
const ROAMS_PAST = 14;
/** To the end of the pier. */
const SEAWARD = 37;
/** Metres below what is looked at where whoever is up there may still have their feet. */
const DOWN_TO_THEIR_FEET = 3;
const FULL_TURN = Math.PI * 2;
const START: Aim = { x: LENGTH / 2, y: 2.2, z: -1, yaw: 0.24, pitch: 0.2, distance: 34 };

const [SIN, COS] = [Math.sin, Math.cos];
const nearestTurn = (yaw: number, to: number) => yaw + Math.round((to - yaw) / FULL_TURN) * FULL_TURN;
const isTallIn = ({ width, height }: View) => width < height;
const halfHeightAt = (distance: number, view: View) => { const [close, far] = LENSES[isTallIn(view) ? "tall" : "wide"]; return Math.tan((lerp(close, far, smooth(clamp((distance - CLOSE_UP) / (FROM_AFAR - CLOSE_UP)))) * Math.PI) / 360); };
const lowestPitch = (distance: number) => lerp(LOWEST, LIFTED, smooth(clamp((distance - LIFTS_FROM) / (LIFTED_AT - LIFTS_FROM))));
const pitchOf = ({ pitch, distance }: Aim) => Math.max(pitch, lowestPitch(distance));
/** How far into the woods that is. Nearly Point and the Wrong Woods are open. */
const intoTheWoods = ({ x, z }: Place) => Math.min(Math.max(SQUARE.left - x, x - LENGTH) - WOODS, ...Object.values(OUTSKIRTS).map((one) => Math.hypot(x - one.x, z - one.z) - one.radius));
const overGround = (at: Place) => { const high = mountainHeight(at); return high + lerp(KNEE_HEIGHT, OVER_ROCKS, clamp(high / 2)); };
/** What the lens has to stay above. */
const canopyAt = (at: Place, streets: number) => Math.max(overGround(at), Math.min(HIGHEST_HILL, (streetZ(streets - 1) - HILLS - at.z) * HILLS_RISE) * clamp((at.x - NO_HILLS) / (ALL_HILLS - NO_HILLS)), Math.min(HIGHEST_TREE, intoTheWoods(at) * WOODS_RISE));
/** Looks from the lens to what it is after pass so far over the rocks between them, unless those rise more steeply than this. */
const [CLEARS, CLIFF, ON_THE_WAY] = [0.8, 1.5, [0.3, 0.5, 0.7, 0.9]] as const;
/** How high a lens at `lens` has to be to see that spot past the mountain. */
const pastTheRocks = (from: Place, high: number, lens: Place) => {
  const steepest = Math.max(...ON_THE_WAY.map((share) => { const rock = mountainHeight({ x: lerp(from.x, lens.x, share), z: lerp(from.z, lens.z, share) }); return rock > 0 ? (rock + CLEARS - high) / share : 0; }));
  return high + Math.min(steepest, CLIFF * Math.hypot(lens.x - from.x, lens.z - from.z));
};
/** Metres that the lens stays clear of the nightcap, over which it begins to when it comes round, and from what is looked at, from where on that may well be behind the cap. */
const [CAP_CLEAR, CAP_NEARS, FROM_FAR_OFF] = [0.4, 2.5, [30, 45]] as const;
/** How much of the way from what is looked at to the lens is left in front of the nightcap. */
const beforeTheCap = (from: Place, lens: Place, y: number, distance: number) => {
  const [dx, dz] = [lens.x - from.x, lens.z - from.z];
  const out = Math.hypot(dx, dz);
  if (out < 0.1 || y > NIGHTCAP.top) return 1;
  const [x, z, radius] = [NIGHTCAP.x - from.x, NIGHTCAP.z - from.z, NIGHTCAP.radius + CAP_CLEAR];
  const [along, aside] = [(x * dx + z * dz) / out, Math.abs(x * dz - z * dx) / out];
  const reached = clamp((along - Math.sqrt(Math.max(0, radius * radius - aside * aside))) / out);
  const [near, far] = FROM_FAR_OFF;
  const isInTheWay = (1 - smooth(clamp((aside - radius) / CAP_NEARS))) * (1 - smooth(clamp((distance - near) / (far - near)))) * smooth(clamp((NIGHTCAP.top - y) / 3));
  return along > 0 ? lerp(1, reached, isInTheWay) : 1;
};
/** Where the lens is. */
const lensOf = (aim: Aim, { streets, ground, downwards }: View) => {
  const pitch = Math.max(pitchOf(aim), downwards);
  const out = COS(pitch) * aim.distance;
  const high = ground + aim.y;
  const raised = high + SIN(pitch) * aim.distance;
  const whole = { x: aim.x + SIN(aim.yaw) * out, z: aim.z + COS(aim.yaw) * out };
  const share = beforeTheCap(aim, whole, raised, aim.distance);
  const at = { x: lerp(aim.x, whole.x, share), z: lerp(aim.z, whole.z, share) };
  return { ...at, y: Math.max(canopyAt(at, streets), raised, pastTheRocks(aim, high, at)) };
};
/** How far away the camera has to be for all of these points to be in the picture. */
const distanceFor = (points: readonly (readonly [x: number, y: number, z: number])[], { x, y, z, yaw, pitch }: Omit<Aim, "distance">, { up, across }: Frame) => points.reduce((most, [px, py, pz]) => {
  const [dx, dy, dz] = [px - x, py - y, pz - z];
  const [right, back] = [dx * COS(yaw) - dz * SIN(yaw), dx * SIN(yaw) + dz * COS(yaw)];
  const [towards, above] = [back * COS(pitch) + dy * SIN(pitch), dy * COS(pitch) - back * SIN(pitch)];
  return Math.max(most, towards + Math.abs(right) / across, towards + Math.abs(above) / up);
}, 0);

/** Who or what a picture is of: the box they stand in. */
export interface Subject { readonly x: number; readonly z: number; readonly width: number; readonly height: number; readonly depth?: number }
interface Filming { readonly frame: Frame; /** Seconds since the shot began. */ readonly into?: number; /** Nothing moves by itself. */ readonly still?: boolean; readonly yaw?: number }
/** Room above heads for what they say, as a share of their height. */
const HEADROOM = 0.42;
const PUSHES_IN_FOR = 7;
const framed = ({ x, z, width, height, depth = 1 }: Subject, { frame, yaw, pitch, closer = 1, up = 0 }: { readonly frame: Frame; readonly yaw: number; readonly pitch: number; readonly closer?: number; readonly up?: number }): Aim => {
  const top = height * (1 + HEADROOM);
  const at = { x, y: top * 0.5 + up, z, yaw, pitch };
  const corners = [-1, 1].flatMap((side) => [-1, 1].flatMap((end) => [0, top].map((y) => [x + (side * width) / 2, y, z + (end * depth) / 2] as const)));
  return { ...at, distance: Math.max(CLOSEST, distanceFor(corners, at, frame) * 1.06 * closer) };
};
type ShotKind = "wide" | "push-in" | "orbit" | "low" | "top" | "reveal";
/** The ways to film a scene. */
export const shotFor = (kind: ShotKind, subject: Subject, { frame, into = 0, still = false, yaw = 0 }: Filming): Aim => {
  const t = still ? 0 : into;
  switch (kind) {
    case "wide": return framed(subject, { frame, pitch: 0.17, yaw: yaw + SIN(t * 0.1) * 0.16, closer: 1.15 });
    case "push-in": return framed(subject, { frame, pitch: 0.12, yaw, closer: lerp(1.3, 0.92, still ? 1 : smooth(clamp(t / PUSHES_IN_FOR))) });
    case "orbit": return framed(subject, { frame, pitch: 0.16, yaw: yaw + t * 0.13 });
    /** From knee height, so that they tower over whoever looks. */
    case "low": return framed(subject, { frame, pitch: 0.02, yaw, up: subject.height * 0.12, closer: 0.95 });
    case "top": return framed(subject, { frame, pitch: 1.2, yaw, closer: 1.2 });
    /** Starts close and rises until the whole street is there. */
    case "reveal": { const k = still ? 1 : smooth(clamp(t / PUSHES_IN_FOR)); return framed(subject, { frame, pitch: lerp(0.08, 0.36, k), yaw: yaw + (1 - k) * 0.4, closer: lerp(0.9, 2.6, k) }); }
  }
};
/** Past the shoulder of one person at another. */
export const overTheShoulder = (whose: Place, at: Place & { readonly height: number }, side: -1 | 1 = 1): Aim => {
  const [dx, dz] = [whose.x - at.x, whose.z - at.z];
  return { x: lerp(at.x, whose.x, 0.25), y: at.height * 0.72, z: lerp(at.z, whose.z, 0.25), yaw: Math.atan2(dx, dz) + side * 0.3, pitch: 0.07, distance: Math.hypot(dx, dz) * 0.75 + 3.4 };
};
/** How far a hand reaches over the ground, for each metre between the camera and what it looks at: near people no further than them, and on the map right to its edge. */
const [REACHES, REACHES_ON_MAP, SEEN_AS_MAP] = [2.2, 4, 0.6];
/** Past its reach the ground is as steep as this at most, so that nobody is flung to the horizon. */
const MOST_FORESHORTENED = 3;
/** The ground seen at a spot in the picture. Towards the horizon it goes on evenly, because the hand does, too. */
export const groundSeen = (spot: Spot, aim: Aim, view: View): Place => {
  const eye = lensOf(aim, view);
  const above = eye.y - view.ground;
  const [bx, by, bz] = [eye.x - aim.x, above - aim.y, eye.z - aim.z].map((one, _, all) => one / Math.hypot(...all)) as [number, number, number];
  const level = Math.hypot(bx, bz);
  const [rx, rz] = [bz / level, -bx / level];
  const half = halfHeightAt(aim.distance, view);
  const across = (spot.x * 2 - 1 + view.covered.right / view.width) * half * (view.width / view.height);
  const upwards = (1 - spot.y * 2 - (view.covered.bottom - view.covered.top) / view.height) * half;
  const [dx, dy, dz] = [rx * across + by * rz * upwards - bx, (bz * rx - bx * rz) * upwards - by, rz * across - by * rx * upwards - bz];
  const along = Math.hypot(dx, dz) || 1e-6;
  const reach = aim.distance * lerp(REACHES, REACHES_ON_MAP, clamp(pitchOf(aim) / SEEN_AS_MAP));
  const [down, least] = [-dy / along, above / reach];
  const metres = down >= least ? above / down : reach + (least - down) * Math.min(reach / least, reach * MOST_FORESHORTENED);
  return { x: eye.x + (dx / along) * metres, z: eye.z + (dz / along) * metres };
};
/** The same view from where this piece of ground is seen at that spot. */
export const holding = (aim: Aim, ground: Place, spot: Spot, view: View): Aim => {
  const seen = groundSeen(spot, aim, view);
  return { ...aim, x: aim.x + ground.x - seen.x, z: aim.z + ground.z - seen.z };
};

interface Trip { readonly seconds: number; /** How much further away the camera goes in between, so that it passes over the roofs. */ readonly lift: number }
const [SHORTEST_TRIP, LONGEST_TRIP] = [0.5, 2.2];
export const tripBetween = (from: Aim, to: Aim): Trip => {
  const far = Math.hypot(to.x - from.x, to.z - from.z) / (from.distance + to.distance);
  const [closer, turned] = [Math.abs(Math.log(to.distance / from.distance)), Math.abs(to.yaw - from.yaw)];
  return { seconds: clamp(SHORTEST_TRIP + far * 0.5 + closer * 0.35 + turned * 0.3, SHORTEST_TRIP, LONGEST_TRIP), lift: clamp(far * 0.9 - 0.35, 0, 2) };
};
/** Sets off and arrives softly. */
export const onTheWay = (from: Aim, to: Aim, share: number, { lift }: Trip): Aim => {
  const k = smooth(clamp(share));
  const over = 4 * k * (1 - k) * lift;
  return {
    x: lerp(from.x, to.x, k), y: lerp(from.y, to.y, k), z: lerp(from.z, to.z, k), yaw: lerp(from.yaw, to.yaw, k),
    pitch: lerp(pitchOf(from), pitchOf(to), k) + Math.min(0.35, over * 0.3), distance: from.distance * (to.distance / from.distance) ** k * (1 + over),
  };
};

export interface Followed { readonly at: Place & { readonly y?: number }; readonly height: number; /** Times as tall as usual. */ readonly size?: number; readonly isWalking: boolean; readonly isFlying: boolean; /** Metres a second upwards. */ readonly climbs?: number; /** For whoever is walked by hand: how much the keys go round, from -1 to 1, clockwise. The view only turns along with that, so that straight on stays straight on. */ readonly curves?: number; /** Whoever they are with. The view goes to one side of the two, so that nobody hides the other. */ readonly beside?: Place & { /** It is a thing that talks from where it stands, often a large one, and is seen over their shoulder instead. */ readonly talks?: boolean }; /** In a race, the street stays the same way round, and down a slide the view stays behind them: it turns to this side and is kept there. */ readonly keptAt?: number; /** The ground rises behind them, so they are best seen from the front. */ readonly isFrontal?: boolean; /** The view stays above the slide behind them. */ readonly isSliding?: boolean }
const [FOLLOWS_FROM, FOLLOWS_YAW] = [0.32, 0.5];
const [NEAREST, ROOM_TO_WALK, ROOM_TO_FLY] = [0.55, 1.25, 1.9];
/** Whoever flies is seen from nearly level with them, with the way ahead behind them, and from further up while they sink, with the ground under them. */
const [LEVEL_WITH_THEM, FROM_ABOVE, SINKING] = [0.17, 0.46, -2.2];
/** How quickly it tilts, and how near is near enough, in radians. */
const [TILTS, TILTED] = [1.6, 0.01];
/** Seconds. Whoever walks is seen this much behind the middle, with the way ahead in front of them. */
const LOOKS_AHEAD = 0.12;
/** Metres a second. Whoever goes faster has been put somewhere else. */
const FASTEST_WALK = 16;
/** Seconds: a few steps do not count as a walk, and a hand that has just let go may come back. */
const [SETS_OFF, SETTLES, HANDS_OFF] = [0.7, 1, 2.5];
/** Radians a second, behind somebody and along with the keys. */
const [COMES_ROUND, COMES_ROUND_ALOFT, CURVES] = [0.75, 1.3, 1.25];
/** How quickly it turns to where it is kept. */
const KEEPS = 2.2;
/** Radians off the side of two people from which both are seen well. */
const SIDEWAYS_ENOUGH = 0.45;
/** Radians off straight behind somebody from which they are seen over the shoulder, along with whatever talks to them, and how far off that will do. */
const [OVER_THE_SHOULDER, NEAR_THE_SHOULDER] = [0.65, 0.35];
/** Seconds until a turn is as quick as it gets. */
const TURNS_SOFTLY = 0.35;
/** Stays with one person. It eases round behind them while they walk, unless a hand has just chosen another view or they come towards it. */
export const createFollower = () => {
  let [share, walksFor, standsFor, untouchedFor, turning] = [1, 0, 0, Infinity, 0];
  let room: number | undefined;
  /** Whether they flew in the picture before, and where the view still tilts to by itself. */
  let [flew, tiltsTo]: [boolean, number | undefined] = [false, undefined];
  let before: Place | undefined;
  let going: Place = { x: 0, z: 0 };
  return {
    /** The view it starts with, seen from where the camera is now. */
    begin: (yaw: number): Pick<Aim, "yaw" | "pitch"> => {
      [share, walksFor, standsFor, untouchedFor, turning, room, before, going, flew, tiltsTo] = [1, 0, 0, Infinity, 0, undefined, undefined, { x: 0, z: 0 }, false, undefined];
      return { yaw: clamp(Math.atan2(SIN(yaw), COS(yaw)), -FOLLOWS_YAW, FOLLOWS_YAW), pitch: FOLLOWS_FROM };
    },
    /** A hand turns the view. Once it has also tilted it, that is how it stays until they take off or land. */
    choose: (isTilted: boolean) => { untouchedFor = 0; if (isTilted) tiltsTo = undefined; },
    zoom: (by: number, furthest: number) => { if (room) share = clamp(share * by, Math.max(NEAREST, CLOSEST / room), furthest / room); },
    next: ({ at: { x, y = 0, z }, height, size = 1, isWalking, isFlying, climbs = 0, curves, beside, keptAt, isFrontal }: Followed, { frame, yaw, pitch, seconds, still, eagerness, isClear = () => true }: { readonly frame: Frame; readonly yaw: number; readonly pitch: number; readonly seconds: number; readonly still: boolean; /** Of the camera that is given this view. It arrives late by one over this. */ readonly eagerness: number; readonly isClear?: (place: Place) => boolean }): Partial<Aim> => {
      const aim = framed({ x, z, width: 3.4 * size, height }, { frame, yaw: 0, pitch: 0.15, closer: 1.65 * (isFlying ? ROOM_TO_FLY : isWalking ? ROOM_TO_WALK : 1) });
      room = room === undefined ? aim.distance : room * (aim.distance / room) ** (1 - Math.exp(-seconds * 2));
      const k = 1 - Math.exp(-seconds * 4);
      if (before && seconds > 0 && Math.hypot(x - before.x, z - before.z) < FASTEST_WALK * seconds) going = { x: lerp(going.x, (x - before.x) / seconds, k), z: lerp(going.z, (z - before.z) / seconds, k) };
      before = { x, z };
      [walksFor, standsFor, untouchedFor] = [isWalking ? walksFor + seconds : standsFor > SETTLES ? 0 : walksFor, isWalking ? 0 : standsFor + seconds, untouchedFor + seconds];
      const distance = room * share;
      if (isFlying !== flew) tiltsTo = FOLLOWS_FROM;
      flew = isFlying;
      if (isFlying && tiltsTo !== undefined) tiltsTo = climbs < SINKING ? FROM_ABOVE : LEVEL_WITH_THEM;
      const tilted = tiltsTo === undefined ? {} : { pitch: lerp(pitch, tiltsTo, 1 - Math.exp(-seconds * TILTS)) };
      if (!isFlying && tiltsTo !== undefined && Math.abs(tiltsTo - pitch) < TILTED) tiltsTo = undefined;
      const seenFrom = (turn: number): Place => ({ x: x + SIN(turn) * distance, z: z + COS(turn) * distance });
      const toTheFront = () => { const turned = Math.atan2(SIN(yaw), COS(yaw)); return Math.abs(turned) < FOLLOWS_YAW ? 0 : clamp((Math.sign(turned) * FOLLOWS_YAW - turned) * 2, -CURVES, CURVES); };
      const toTheSide = () => {
        const line = Math.atan2(beside!.x - x, beside!.z - z);
        const [from, off, enough] = beside!.talks ? [line + Math.PI, OVER_THE_SHOULDER, NEAR_THE_SHOULDER] : [line, Math.PI / 2, SIDEWAYS_ENOUGH];
        const sides = [from + off, from - off].filter((turn) => isClear(seenFrom(turn))).map((turn) => Math.atan2(SIN(turn - yaw), COS(turn - yaw)));
        const nearest = sides.sort((a, b) => Math.abs(a) - Math.abs(b))[0] ?? 0;
        return Math.abs(nearest) < enough ? 0 : clamp(nearest * 1.6, -CURVES, CURVES);
      };
      if (keptAt !== undefined) return { x: x + going.x / eagerness, y: aim.y + y, z, distance, yaw: yaw + Math.atan2(SIN(keptAt - yaw), COS(keptAt - yaw)) * (still ? 1 : 1 - Math.exp(-seconds * KEEPS)) };
      const wish = still || untouchedFor < HANDS_OFF ? 0 : isFrontal ? toTheFront() : beside && !isWalking && curves === undefined ? toTheSide() : curves !== undefined ? -curves * CURVES : isWalking && walksFor > SETS_OFF ? SIN(Math.atan2(going.x, going.z) + Math.PI - yaw) * (isFlying ? COMES_ROUND_ALOFT : COMES_ROUND) : 0;
      turning = lerp(turning, wish, 1 - Math.exp(-seconds / TURNS_SOFTLY));
      const next = yaw + turning * seconds;
      if (!isClear(seenFrom(next)) && isClear(seenFrom(yaw))) turning = 0;
      const lead = 1 / eagerness + LOOKS_AHEAD;
      return { x: x + going.x * lead, y: aim.y + y, z: z + going.z * lead, distance, yaw: yaw + turning * seconds, ...tilted };
    },
  };
};

/** How long the ground goes on after a hand let go, how long a turn does, and how much of the movement just before counts. */
const [GLIDES_FOR, TURNS_ON_FOR, FLICK_MS] = [0.32, 0.14, 90];
/** For each metre away, and in radians. */
const [FASTEST_GLIDE, FASTEST_TURN] = [2.4, 3];
const COVERS = 6;
/** How quickly it is as high as the ground it looks at. */
const CLIMBS = 8;
/** And how quickly it begins to look down on somebody, and leaves off again. */
const LOOKS_DOWN = 2.5;
/** Radians. Behind somebody on the slide, it looks down more steeply than the slide goes. */
export const DOWN_THE_SLIDE = 0.62;
/** In shares of the picture. */
const SAME_SPOT = 1e-3;
/** How far up it gets, for each metre that shows the whole town, how much lower it may go anywhere, and what share of the way it may go up there. */
const [ABOVE_TOWN, ROAMS_BELOW, ROAMS_AT_LEAST] = [1.15, 0.75, 0.2];
/** By how much a hand moves the view, or how much it does so in a second. */
interface Push { readonly x: number; readonly z: number; readonly yaw: number; readonly pitch: number }
const times = ({ x, z, yaw, pitch }: Push, k: number): Push => ({ x: x * k, z: z * k, yaw: yaw * k, pitch: pitch * k });
const STILL: Push = { x: 0, z: 0, yaw: 0, pitch: 0 };
/** Metres on the map from the middle of what lies furthest out to the end of its name, and what the tools at the left edge hide. */
const [ROOM_FOR_A_NAME, ROOM_FOR_TOOLS] = [11, 18];

export const createCamera = () => {
  const lens = new THREE.PerspectiveCamera(LENSES.wide[0], 16 / 9, 0.8, 2400);
  /** Where it is going, how far it has come, and what is seen, which on a journey is somewhere in between. */
  let [wanted, settled, now] = [START, START, START];
  let isPlaced = false;
  /** It has followed somebody through the air, and so may look at anything they can fly to. */
  let isAloft = false;
  let covered: Covered = { right: 0, bottom: 0, top: 0 };
  let view: View = { width: 16, height: 9, covered, streets: 1, ground: 0, downwards: 0 };
  let toLookDown = 0;
  let journey: { readonly from: Aim; readonly gone: number; readonly trip?: Trip } | undefined;
  /** The ground that stays where it is while the camera comes closer. */
  let anchor: { readonly spot: Spot; readonly ground: Place } | undefined;
  let drift: Push | undefined;
  let trail: readonly { readonly at: number; readonly by: Push }[] = [];
  const isTall = () => isTallIn(view);
  const frameAt = (distance: number): Frame => {
    const half = halfHeightAt(distance, view);
    return { up: half * Math.max(0.3, 1 - (covered.top + covered.bottom) / view.height), across: half * Math.max(0.2, (view.width - covered.right) / view.height) };
  };
  /** From high up, with as many streets as can be told apart around this place on the map. */
  const overTown = (middle: number): Aim => {
    const shown = Math.min(view.streets, MOST_STREETS_ON_MAP);
    const first = clamp(streetNear(middle, view.streets) - Math.floor(shown / 2), 0, view.streets - shown);
    const [back, front] = [streetZ(first + shown - 1) - 10, streetZ(first) + 12];
    const [left, right] = first ? [-8, LENGTH + 8] : isTall() ? [SQUARE.left, LENGTH + 8] : [OUTSKIRTS.woods.x - ROOM_FOR_A_NAME - ROOM_FOR_TOOLS, OUTSKIRTS.point.x + ROOM_FOR_A_NAME];
    const at = { x: (left + right) / 2, y: 0, z: (back + front) / 2, yaw: 0, pitch: isTall() ? 1.05 : 0.86 };
    return { ...at, distance: distanceFor([left, right].flatMap((x) => [back, front].map((z) => [x, 0, z] as const)), at, frameAt(FROM_AFAR)) * 1.04 };
  };
  const furthest = () => overTown(0).distance * ABOVE_TOWN;
  /** The higher up, the nearer to the middle of the town it stays, so that there is never only sea to see. */
  const kept = (aim: Aim): Aim => {
    const all = overTown(0);
    const distance = clamp(aim.distance, CLOSEST, all.distance * ABOVE_TOWN);
    const room = lerp(ROAMS_AT_LEAST, 1, smooth(clamp((ABOVE_TOWN - distance / all.distance) / ROAMS_BELOW)));
    const middle = view.streets > MOST_STREETS_ON_MAP ? aim.z : all.z;
    const tilted = { ...aim, distance, y: clamp(aim.y, 0, CEILING + DOWN_TO_THEIR_FEET), pitch: clamp(aim.pitch, LOWEST, HIGHEST) };
    if (isAloft) { const { left, right, back, front } = airOver(view.streets); return { ...tilted, x: clamp(aim.x, left, right), z: clamp(aim.z, back, front) }; }
    return {
      ...tilted,
      x: clamp(aim.x, lerp(all.x, OUTSKIRTS.woods.x - ROAMS_PAST, room), lerp(all.x, OUTSKIRTS.point.x + ROAMS_PAST, room)), z: clamp(aim.z, lerp(middle, Math.min(streetZ(view.streets - 1) - HILLS, OUTSKIRTS.riser.z - ROAMS_PAST), room), lerp(middle, SEAWARD, room)),
    };
  };
  const everywhere = (change: (aim: Aim) => Aim) => { [wanted, settled, now] = [change(wanted), change(settled), change(now)]; if (journey) journey = { ...journey, from: change(journey.from) }; };
  const push = ({ x, z, yaw, pitch }: Push) => everywhere((aim) => kept({ ...aim, x: aim.x + x, z: aim.z + z, yaw: aim.yaw + yaw, pitch: pitch ? pitchOf(aim) + pitch : aim.pitch }));
  /** Done by a hand, so it may go on by itself once the hand is gone. */
  const pushByHand = (by: Push) => { push(by); const at = performance.now(); trail = [...trail.filter((one) => at - one.at < FLICK_MS), { at, by }]; };
  /** Moves over the ground until this piece of it is seen at that spot. */
  const reachFor = (ground: Place, spot: Spot): Push => { const held = holding(now, ground, spot, view); return { ...STILL, x: held.x - now.x, z: held.z - now.z }; };
  const grasp = () => { drift = undefined; trail = []; };
  const takeOver = () => { [wanted, settled] = [now, now]; [journey, anchor] = [undefined, undefined]; grasp(); };
  /** Counts heights from here on from this one, and looks at the same as before. */
  const measureFrom = (ground: number) => { const by = view.ground - ground; everywhere((aim) => ({ ...aim, y: aim.y + by })); view = { ...view, ground }; };
  /** Whoever flies keeps their height, whatever the ground does below them. */
  const goAloft = (isUp: boolean) => { if (isUp === isAloft) return; isAloft = isUp; measureFrom(isUp ? 0 : mountainHeight(now)); };
  return {
    lens, isTall, overTown, furthest,
    /** What fits into the uncovered part, for `shotFor` and its like. */
    frame: () => frameAt(CLOSE_UP),
    now: () => now, wanted: () => wanted, covered: () => view.covered,
    aim: (at: Partial<Aim>) => { wanted = kept({ ...wanted, ...at, yaw: at.yaw === undefined ? wanted.yaw : nearestTurn(at.yaw, settled.yaw) }); },
    /** From the next picture on it travels to wherever it is wanted, even if that moves. Without a journey it is there at once. */
    depart: (isJourney: boolean) => { grasp(); goAloft(false); [anchor, isPlaced, journey] = [undefined, false, isJourney ? { from: now, gone: 0 } : undefined]; },
    goAloft,
    isTravelling: () => journey !== undefined,
    /** Stays where it is, and goes nowhere by itself. */
    takeOver,
    /** A hand touches the picture, so that whatever still glides stops. */
    grasp,
    /** The ground follows the hand. */
    drag: (from: Spot, to: Spot) => {
      anchor = undefined;
      pushByHand(reachFor(groundSeen(from, now, view), to));
      wanted = settled;
    },
    /** Goes round what it looks at. */
    turn: (yaw: number, pitch: number) => pushByHand({ ...STILL, yaw, pitch }),
    /** Turns by an angle, round the ground at a spot or else round what it looks at. */
    twist: (angle: number, spot?: Spot) => {
      const ground = spot && groundSeen(spot, now, view);
      push({ ...STILL, yaw: angle });
      if (ground) push(reachFor(ground, spot));
    },
    /** The hand is gone, and the picture glides on as fast as it was moving. */
    letGo: () => {
      const at = performance.now();
      const steps = trail;
      const [first, last] = [steps[0], steps.at(-1)];
      trail = [];
      if (!first || !last || at - last.at > FLICK_MS / 2 || last.at - first.at < 12) return;
      const all = steps.slice(1).reduce<Push>((sum, { by }) => ({ x: sum.x + by.x, z: sum.z + by.z, yaw: sum.yaw + by.yaw, pitch: sum.pitch + by.pitch }), STILL);
      const flick = times(all, 1000 / (last.at - first.at));
      const slower = Math.min(1, (FASTEST_GLIDE * now.distance) / (Math.hypot(flick.x, flick.z) || 1));
      drift = { x: flick.x * slower, z: flick.z * slower, yaw: clamp(flick.yaw, -FASTEST_TURN, FASTEST_TURN), pitch: clamp(flick.pitch, -FASTEST_TURN, FASTEST_TURN) };
    },
    /** Slides over the ground, by so many metres for each metre away. */
    slide: (across: number, back: number) => {
      const [c, s, by] = [COS(now.yaw), SIN(now.yaw), now.distance];
      push({ ...STILL, x: (across * c + back * s) * by, z: (back * c - across * s) * by });
    },
    /** What was seen at one spot is seen at the other, and stays there while the camera comes closer. */
    zoom: (by: number, from?: Spot, to = from) => {
      wanted = kept({ ...wanted, distance: wanted.distance * by });
      if (!from || !to) { anchor = undefined; return; }
      /** Several of these can come before the next picture, and the ground has not moved by then. */
      const isHeld = anchor && Math.hypot(anchor.spot.x - from.x, anchor.spot.y - from.y) < SAME_SPOT;
      anchor = { spot: to, ground: isHeld ? anchor!.ground : groundSeen(from, now, view) };
    },
    cover: (by: Covered) => { covered = by; },
    /** For the next picture only, so it has to be said again for every one. */
    lookDown: (by: number) => { toLookDown = by; },
    resize: (width: number, height: number) => { view = { ...view, width, height }; lens.aspect = width / height; },
    keepWithin: (streets: number) => { view = { ...view, streets }; },
    /** Whether something of this size stands between the camera and what it looks at. */
    isBlockedBy: ({ x, z }: Place, { radius, height, deep = radius }: { readonly radius: number; readonly height: number; /** Boards are wide but thin. */ readonly deep?: number }, around = AROUND_IT) => {
      const eye = lensOf(now, view);
      const [dx, dz] = [eye.x - now.x, eye.z - now.z];
      const out = Math.hypot(dx, dz);
      if (out < 0.1) return false;
      const along = ((x - now.x) * dx + (z - now.z) * dz) / out;
      if (along > out + radius + BACKS_INTO) return false;
      /** What does not reach the line from the lens to their feet hides nothing. */
      const feet = view.ground + Math.max(0, now.y - DOWN_TO_THEIR_FEET);
      const isTallEnough = mountainHeight({ x, z }) + height > lerp(feet, eye.y, along / out);
      /** What is right beside them would often sink for nothing. */
      if (along < deep + 1) return goesThrough(now, eye, { x, z }, radius, deep) && isTallEnough;
      const aside = Math.abs((x - now.x) * dz - (z - now.z) * dx) / out;
      /** From the lens. */
      const away = Math.max(0, out - along);
      const isBeforeIt = aside < radius + (around * away) / out;
      const fillsPicture = away < radius * 5 && aside < radius + away * halfHeightAt(now.distance, view) * Math.min(2, view.width / view.height) * 0.8;
      return (isBeforeIt || fillsPicture) && isTallEnough;
    },
    /** Goes on to the next picture. `walks` is how quickly it keeps up with what it looks at, and `turns` how quickly it gets round and closer. */
    move: (seconds: number, walks: number, turns = walks) => {
      const share = (eagerness: number) => 1 - Math.exp(-seconds * eagerness);
      if (drift) {
        push(times(drift, seconds));
        const [glides, turnsOn] = [Math.exp(-seconds / GLIDES_FOR), Math.exp(-seconds / TURNS_ON_FOR)];
        const slower = { x: drift.x * glides, z: drift.z * glides, yaw: drift.yaw * turnsOn, pitch: drift.pitch * turnsOn };
        drift = Math.hypot(slower.x, slower.z) < now.distance * 0.002 && Math.hypot(slower.yaw, slower.pitch) < 0.002 ? undefined : slower;
      }
      const [k, turned] = isPlaced ? [share(walks), share(turns)] : [1, 1];
      const isThere = isPlaced || journey !== undefined;
      isPlaced = true;
      settled = {
        x: lerp(settled.x, wanted.x, k), y: lerp(settled.y, wanted.y, k), z: lerp(settled.z, wanted.z, k),
        yaw: lerp(settled.yaw, wanted.yaw, turned), pitch: lerp(settled.pitch, wanted.pitch, turned), distance: settled.distance * (wanted.distance / settled.distance) ** turned,
      };
      const uncovers = share(COVERS);
      view = { ...view, covered: { right: lerp(view.covered.right, covered.right, uncovers), bottom: lerp(view.covered.bottom, covered.bottom, uncovers), top: lerp(view.covered.top, covered.top, uncovers) } };
      if (anchor) {
        settled = kept(holding(settled, anchor.ground, anchor.spot, view));
        wanted = { ...wanted, x: settled.x, z: settled.z };
        if (Math.abs(Math.log(wanted.distance / settled.distance)) < 0.001) anchor = undefined;
      }
      now = settled;
      if (journey) {
        const trip = journey.trip ?? tripBetween(journey.from, settled);
        const gone = journey.gone + seconds;
        now = onTheWay(journey.from, settled, gone / trip.seconds, trip);
        journey = gone < trip.seconds ? { ...journey, gone, trip } : undefined;
      }
      view = { ...view, ground: isAloft ? 0 : lerp(view.ground, mountainHeight(now), isThere ? share(CLIMBS) : 1), downwards: lerp(view.downwards, toLookDown, share(LOOKS_DOWN)) };
      toLookDown = 0;
      const eye = lensOf(now, view);
      lens.fov = (Math.atan(halfHeightAt(now.distance, view)) * 360) / Math.PI;
      lens.position.set(eye.x, eye.y, eye.z);
      lens.lookAt(now.x, view.ground + now.y, now.z);
      lens.setViewOffset(view.width, view.height, view.covered.right / 2, (view.covered.bottom - view.covered.top) / 2, view.width, view.height);
    },
  };
};
export type Camera = ReturnType<typeof createCamera>;
