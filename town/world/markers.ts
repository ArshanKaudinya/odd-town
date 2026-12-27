/** What the map tells from high up: where one's own character and house are, the square, the streets, and a few things that are going on. */
import { smooth } from "../drawing/geometry.ts";
import { mountainHeight } from "../src/mountain.ts";
import { LANDS, LENGTH, OUTSKIRTS, SQUARE, stretchName } from "../src/street.ts";
import type { Scene, TownState } from "../src/town.ts";
import type { Marker } from "./labels.ts";
import { mapOf, onMap, streetZ } from "./map.ts";
import { houseAt, nameIn, type Somebody } from "./staging.ts";
import type { Point } from "./terrain.ts";
import type { Asker } from "./world.ts";

/** On the way up the words of the street make way for those of the map, between these distances. */
const [STREET_UP_TO, MAP_FROM] = [46, 62];
/** 0 down in the street, and 1 where it is a map. */
export const heightOf = (distance: number) => smooth((distance - STREET_UP_TO) / (MAP_FROM - STREET_UP_TO));

const MOST_HAPPENINGS = 4;
/** A name stands on the road of its street, clear of its houses, and moves along when something else is there. */
const NAME_SPOTS = [0.24, 0.5, 0.76] as const;
const [ON_THE_ROAD, OVER_A_ROOF, OVER_A_HEAD] = [2.6, 5.6, 2.6];
/** Over somebody who stands there. */
const overThem = ({ x, z }: Point) => [x, mountainHeight({ x, z }) + OVER_A_HEAD, z] as const;
const capital = (name: string) => `${name[0]!.toUpperCase()}${name.slice(1)}`;
const storyNote = ({ story }: TownState, time: number) => {
  if (!story || time < story.from) return undefined;
  if (time < story.until) return `Chapter ${story.now.number} is on`;
  return story.now.choices.length && time < story.now.closes ? "What happens next?" : undefined;
};
interface Seen { readonly town: TownState; readonly time: number; readonly scenes: readonly Scene[]; readonly streets: number; readonly own?: string; readonly ownBody?: Somebody; /** Who needs a hand. */ readonly askers?: readonly Asker[]; /** Where the next thing to do is. */ readonly goal?: Point }
/** The most important first. */
export const markersIn = ({ town, time, scenes, streets, own, ownBody, askers = [], goal }: Seen): Marker[] => {
  const home = town.settlers.find(({ id }) => id === own)?.home;
  const house = home === undefined ? undefined : houseAt(home);
  const [houseSpot, square] = [house && onMap(house.x, house.z), onMap(SQUARE.x, -3)];
  const happenings = scenes.filter(({ form, script }) => form !== "chapter" && !script.cast.includes(own ?? "")).slice(0, MOST_HAPPENINGS);
  return [
    ...(own !== undefined && ownBody ? [{ key: "own", kind: "own" as const, name: nameIn(town, own), spots: [[ownBody.pose.x, ownBody.pose.y + OVER_A_HEAD, ownBody.pose.z] as const], leadsTo: { kind: "person" as const, who: own } }] : []),
    ...(goal ? [{ key: "goal", kind: "goal" as const, name: "Next", spots: [overThem(goal)], leadsTo: { kind: "spot" as const, x: goal.x, z: goal.z, distance: 14 } }] : []),
    { key: "square", kind: "square", name: "The square", note: storyNote(town, time), spots: [[square.x, 0, square.z]], leadsTo: { kind: "spot", x: square.x, z: square.z, distance: 27 } },
    ...(home !== undefined && houseSpot ? [{ key: "home", kind: "home" as const, name: "My house", spots: [[houseSpot.x, OVER_A_ROOF, houseSpot.z] as const], leadsTo: { kind: "plot" as const, plot: home } }] : []),
    ...askers.map(({ id, title, x, z }): Marker => ({ key: id, kind: "asker", name: title, spots: [overThem({ x, z })], leadsTo: { kind: "spot", x, z, distance: 14 } })),
    ...LANDS.map((land): Marker => { const { name, x, z } = OUTSKIRTS[land]; return { key: name, kind: "land", name: capital(name), spots: [[x, mountainHeight({ x, z }), z]], leadsTo: { kind: "land", land } }; }),
    ...Array.from({ length: streets }, (_, stretch): Marker => ({ key: `street ${stretch}`, kind: "street", name: stretchName(stretch), spots: NAME_SPOTS.map((share) => [LENGTH * share, 0, streetZ(stretch) + ON_THE_ROAD] as const), leadsTo: { kind: "street", stretch } })),
    ...happenings.map((scene): Marker => { const { x, z } = mapOf(scene); return { key: scene.id, kind: "happening", name: scene.title, spots: [overThem({ x, z })], leadsTo: { kind: "spot", x, z, distance: 14 } }; }),
  ];
};
