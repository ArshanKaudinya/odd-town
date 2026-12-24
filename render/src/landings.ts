/** When something meets the floor, and how hard. The sound, the shake of the camera and the stickers all wait for the same moment. */
import { TOPPLE_SECONDS } from "./acting.ts";
import { buildPlace } from "./design/place.ts";
import { createThings, type ThingDesign } from "./design/thing.ts";
import { clamp } from "./geometry.ts";
import { placementAt } from "./journey.ts";
import { MOTION_LANDS } from "./motion.ts";
import { secondsIn, timedShots, type Production } from "./production.ts";
import { layOutScenes, shatters, STATURE, type Extent, type Item, type Scene } from "./scene.ts";
import type { CastMember, Story } from "./story-spec.ts";

export interface Landing { readonly shotIndex: number; readonly at: number; /** From 0 for a spoon to 1 for a wardrobe or a grown-up. */ readonly weight: number; readonly breaks: boolean }

/** As large as this or larger, a thing lands with its full weight. */
const HEAVY = 1.2;
/** Breaking is felt, however small the thing. */
const CRASH = 0.6;
const weightOf = ({ width, height }: ThingDesign) => clamp(Math.max(width, height) / HEAVY);

/** Two things this close together happen at once. */
const INSTANT = 0.001;
/** When a thing that moves by itself meets the floor, unless somebody handles it first. */
const landsByItself = ({ start, happenings, body, exhibit }: Item, hitAt: number) => {
  const after = exhibit && MOTION_LANDS[exhibit.motion];
  if (!exhibit || after === undefined) return undefined;
  /** What drops in is down by the hit word, so whoever takes it on that word takes it from the floor. The others only start then. */
  const free = exhibit.motion === "drop-in" ? hitAt : hitAt + after + INSTANT;
  return placementAt(start, happenings, body, free).moved ? undefined : hitAt + after;
};

/** Everything that lands while its shot is still on. */
const landingsOf = (story: Story, scenes: readonly Scene[]): Landing[] => scenes.flatMap(({ timed: { index, shot, hitAt, until }, items }) => {
  if (shot.framing === "giant") return [];
  /** The placement itself knows how long ago it landed, so what is heard is what is drawn. Each act is followed until the next. */
  const handled = items.flatMap(({ design, start, happenings, body }) => happenings.flatMap(({ at: from }, i) => {
    const next = happenings[i + 1]?.at ?? until;
    const { landed, broken, scale } = placementAt(start, happenings, body, next);
    const at = next - (landed ?? Infinity);
    return at > from - INSTANT && at < next && scale > 0.01 ? [{ at, weight: Math.max(weightOf(design), broken ? CRASH : 0), breaks: broken > 0 }] : [];
  }));
  const moving = items.flatMap((item) => {
    const at = landsByItself(item, hitAt);
    const breaks = item.exhibit?.motion === "break" && shatters(story, item.name);
    return at === undefined ? [] : [{ at, weight: Math.max(weightOf(item.design), breaks ? CRASH : 0), breaks }];
  });
  const toppling = shot.cast.filter(({ action }) => action === "fall-over").map(({ who }) => ({ at: hitAt + TOPPLE_SECONDS, weight: clamp(story.characters.find(({ id }) => id === who)!.height), breaks: false }));
  return [...handled, ...moving, ...toppling].filter(({ at }) => at < until).map((landing) => ({ ...landing, shotIndex: index })).sort((a, b) => a.at - b.at);
});

/** A body of ordinary build. How wide it is decides where people stand, and never when something lands. */
const ordinaryExtent = ({ characters }: Story) => ({ who }: CastMember): Extent => { const { height } = characters.find(({ id }) => id === who)!; return { halfWidth: 0.35 * height, top: STATURE * height }; };

/** Every landing of a reel. They are the same in every style. */
export const landingsIn = (production: Production): Landing[] => {
  const { story } = production;
  const things = createThings(story);
  const places = new Map(story.places.map((place) => [place.id, buildPlace(place, things)]));
  return landingsOf(story, layOutScenes({
    story, things, shots: timedShots(production), secondOf: secondsIn(production), extentOf: ordinaryExtent(story),
    landmarkOf: (place, name) => places.get(place)!.landmarks.get(name)?.at,
  }));
};
