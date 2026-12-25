/** Who can be seen at one moment, where they are on the map and what they are doing. */
import type { Performer, StagedThing } from "../../render/src/director.ts";
import { createThings, shattered, type ThingDesign } from "../../render/src/design/thing.ts";
import type { Transform } from "../../render/src/geometry.ts";
import type { Pose } from "../../render/src/pose.ts";
import type { Sky, Thing } from "../../render/src/story-spec.ts";
import { isAsleep } from "../src/day.ts";
import { nameFrom, type Resident } from "../src/residents.ts";
import type { Spot } from "../src/street.ts";
import { everybodyIn, scenesAt, whereabouts, type Scene, type TownState, type Whereabouts } from "../src/town.ts";
import { passing, playing, setOf, speakingAt } from "./acting.ts";
import type { Held } from "./figure.ts";
import { onMap } from "./map.ts";

export interface Somebody { /** One for every body, because a story can bring copies of somebody. */ readonly key: string; readonly id: string; readonly performer: Performer; readonly pose: Pose; readonly held?: Held }
export interface Spoken { readonly who: string; readonly name: string; readonly text: string }
export interface Shown { /** The scene it is part of. Anything else was left behind. */ readonly scene?: string; readonly design: ThingDesign; readonly at: Transform; readonly broken: number }
export interface Staging { readonly people: readonly Somebody[]; readonly things: readonly Shown[]; readonly spoken: readonly Spoken[] }
export type Activity = "asleep" | "busy" | "about";
export interface Whoabouts extends Whereabouts { readonly resident: Resident; readonly scene?: Scene }

export const nameIn = (town: TownState, id: string) => everybodyIn(town).find((one) => one.id === id)?.name ?? nameFrom(id);
export const placesIn = (town: TownState, time: number, scenes: readonly Scene[] = scenesAt(town, time)): Whoabouts[] => everybodyIn(town).map((resident) => ({ resident, scene: scenes.find(({ script }) => script.cast.includes(resident.id)), ...whereabouts(town, resident, time) }));
/** What somebody is doing, as it follows their name. */
export const doing = ({ scene, spot, walking, says, pastime }: Whoabouts): { readonly told: string; readonly activity: Activity } => {
  if (scene) return { told: `is in “${scene.title}”`, activity: "busy" };
  if (spot.inside) return isAsleep({ pastime }) ? { told: "is asleep", activity: "asleep" } : { told: "is indoors", activity: "about" };
  return { told: walking ? "is on the way somewhere" : says ? "is saying something" : pastime.told, activity: "about" };
};

/** Turned streets are seen in a mirror, so everybody on them turns round and swaps hands. */
const mirrored = (pose: Pose): Pose => ({
  ...pose, yaw: -pose.yaw, roll: -pose.roll, headYaw: -pose.headYaw, headRoll: -pose.headRoll, leftArm: pose.rightArm, rightArm: pose.leftArm,
  elbows: [pose.elbows[1], pose.elbows[0]], legs: [pose.legs[1], pose.legs[0]], expression: { ...pose.expression, gaze: [-pose.expression.gaze[0], pose.expression.gaze[1]] },
});
const onStreet = (pose: Pose): Pose => {
  const { x, z, turned, isOnCorner } = onMap(pose.x, pose.z);
  if (isOnCorner) return { ...pose, x, z, yaw: pose.yaw > 0 ? Math.PI : 0 };
  return { ...(turned ? mirrored(pose) : pose), x, z };
};
const thingOnStreet = (at: Transform): Transform => {
  const { x, z, turned } = onMap(at[3]!, at[11]!);
  const flip = turned ? -1 : 1;
  return [at[0]!, at[1]! * flip, at[2]! * flip, x, at[4]! * flip, at[5]!, at[6]!, at[7]!, at[8]! * flip, at[9]!, at[10]!, z];
};

const relicDesigns = new WeakMap<Thing, ThingDesign>();
const relicDesign = (thing: Thing) => { let made = relicDesigns.get(thing); if (!made) relicDesigns.set(thing, (made = createThings({ things: [thing] })(thing.id))); return made; };
const isBig = ({ width, height }: ThingDesign) => width > 1.5 || height > 1.9;
/** Where somebody passing a scene walks, so as not to be in it. */
const [PASSES_WITHIN, BEHIND_IT] = [3.4, -1.9];

/** Nobody needs more room than this, from the middle of one to the middle of the other. */
const ELBOW_ROOM = 1;
/** Moves the ones who are only passing out of everybody else, by more the deeper they are in them, so that nobody jumps. */
const stepAside = (people: readonly Somebody[], passing: ReadonlySet<Performer>): Somebody[] => people.map((one) => {
  if (!passing.has(one.performer)) return one;
  let [dx, dz] = [0, 0];
  for (const other of people) {
    if (other === one) continue;
    /** Two on the very same spot go opposite ways. */
    const [x, z] = [one.pose.x - other.pose.x, one.pose.z - other.pose.z + (one.key < other.key ? 0.12 : -0.12)];
    const apart = Math.hypot(x, z);
    if (apart >= ELBOW_ROOM) continue;
    const by = ((ELBOW_ROOM - apart) / apart) * (passing.has(other.performer) ? 0.5 : 1);
    dx += x * by; dz += z * by;
  }
  return dx || dz ? { ...one, pose: { ...one.pose, x: one.pose.x + dx, z: one.pose.z + dz } } : one;
});

/** A scene may bring its own sky. */
export const skyOf = (scene: Scene, time: number): Sky | undefined => {
  const step = setOf(scene).cues.findLast(({ step: { kind }, from }) => kind === "sky" && from <= time - scene.from)?.step;
  return step?.kind === "sky" ? step.sky : undefined;
};
export const stage = (town: TownState, time: number, places: readonly Whoabouts[], scenes: readonly Scene[], isInSight: (spot: { readonly x: number; readonly z?: number }) => boolean): Staging => {
  /** Movement needs fine time, and the town's clock has grown too large for that. */
  const t = time % 3600;
  const residents = places.map(({ resident }) => resident);
  const inSight = scenes.filter(isInSight);
  const played = inSight.map((scene) => playing(scene, residents, new Map<string, Spot>(places.filter((one) => scene.script.cast.includes(one.resident.id)).map(({ resident, spot }) => [resident.id, spot])), time - scene.from, t));
  const about = places.filter(({ spot, scene }) => !scene && !spot.inside && isInSight(spot));
  const passers = about.map(({ resident, spot, pastime, since, walking }) => {
    const isClose = spot.z > -1.4 && inSight.some((scene) => Math.abs(spot.x - scene.x) < PASSES_WITHIN);
    return passing(resident, isClose ? { ...spot, z: BEHIND_IT } : spot, { t, action: pastime.action, mood: pastime.mood, since, going: walking && (Math.sign(walking.to.x - spot.x) || 1), hurried: walking?.hurried, holds: walking ? undefined : pastime.holds });
  });
  const companies = [...played, ...passers];
  const relics = town.relics.filter(({ scene, x }) => isInSight({ x }) && !scenes.some(({ id }) => id === scene)).map(({ thing, x }): StagedThing => {
    const design = relicDesign(thing);
    return { design, broken: 0, at: [1, 0, 0, x, 0, 1, 0, 0, 0, 0, 1, isBig(design) ? Math.max(-1.5, -2.9 + design.depth / 2) : -1.7] };
  });
  const bodies = new Map<string, number>();
  const people = stepAside(companies.flatMap(({ performers, things }) => performers.map((performer): Somebody => {
    const { role: { character: { id } }, pose } = performer;
    const nth = bodies.get(id) ?? 0;
    bodies.set(id, nth + 1);
    const inHand = things.find((thing) => thing.inHand?.performer === performer);
    const flip = onMap(pose.x).turned ? -1 : 1;
    return { key: `${id}#${nth}`, id, performer, pose: onStreet(pose), ...(inHand?.inHand && { held: { design: inHand.design, side: (inHand.inHand.side * flip) as -1 | 1 } }) };
  })), new Set(passers.flatMap(({ performers }) => performers)));
  return {
    people,
    things: [...relics.map((thing) => ({ thing, scene: undefined })), ...passers.flatMap(({ things }) => things.map((thing) => ({ thing, scene: undefined }))), ...played.flatMap(({ things }, i) => things.map((thing) => ({ thing, scene: inSight[i]!.id })))].filter(({ thing: { inHand } }) => !inHand).map(({ thing: { design, at, broken }, scene }) => ({ scene, design: broken ? shattered(design) : design, at: thingOnStreet(at), broken })),
    spoken: [
      ...inSight.flatMap((scene) => { const speech = speakingAt(scene, time - scene.from); return speech ? [{ who: speech.who, name: nameIn(town, speech.who), text: speech.text }] : []; }),
      ...about.flatMap(({ resident: { id, name }, says }) => (says ? [{ who: id, name, text: says }] : [])),
    ],
  };
};
