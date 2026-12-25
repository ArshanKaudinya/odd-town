/** Who looks how, and which house is painted what, at any moment. Changes that came with a scene show while it plays, and what lasts of them is written into the town when it ends. */
import type { Thing } from "../../render/src/story-spec.ts";
import { houseOn, type House } from "./house.ts";
import { changed, type Look } from "./look.ts";
import { RESIDENTS, type Resident } from "./residents.ts";
import { cuesOf, type Cue, type Script, type Weather } from "./script.ts";
import { LOTS } from "./street.ts";
import type { TownState } from "./town.ts";

/** How one of the first twelve has changed since the town began, and the latest scenes that did it. */
export interface Makeover { readonly look: Look; readonly name: string; readonly job: string; readonly scenes: readonly string[] }
export interface Repainting { readonly house: House; readonly scenes: readonly string[] }
export interface Falling { readonly weather: Weather; /** For "things": what falls. */ readonly of?: Thing; readonly since: number; readonly until: number; readonly scene: string }
interface Played { readonly id: string; readonly from: number; readonly until: number; readonly script: Script }

const cues = new WeakMap<Script, readonly Cue[]>();
const cuesIn = (script: Script) => { let made = cues.get(script); if (!made) cues.set(script, (made = cuesOf(script.steps))); return made; };

/** Somebody as they are `into` seconds after a scene began, and how long they have been like that if the scene did it. */
export const asPlayed = <Person extends Pick<Resident, "id" | "look" | "name" | "job">>(script: Script, person: Person, into = Infinity): { readonly person: Person; readonly since?: number } => {
  let now = person;
  let since: number | undefined;
  for (const { step, from } of cuesIn(script)) {
    if (from > into) break;
    if (step.kind === "wear" && step.who === person.id) { now = { ...now, look: changedOnce(now.look, step.change) }; since = into - from; }
    if (step.kind === "become" && step.who === person.id) now = { ...now, name: step.name ?? now.name, job: step.job ?? now.job };
  }
  return { person: now, since };
};
/** The same change to the same look is the same object, so that nobody is built again on every frame. */
const known = new WeakMap<Look, Map<object, Look>>();
const changedOnce = (look: Look, change: Parameters<typeof changed>[1]): Look => {
  const made = known.get(look) ?? new Map<object, Look>();
  known.set(look, made);
  const next = made.get(change) ?? changed(look, change);
  made.set(change, next);
  return next;
};

const originals = new WeakMap<Readonly<Record<string, Makeover>>, readonly Resident[]>();
export const firstTwelve = (makeovers: Readonly<Record<string, Makeover>>): readonly Resident[] => {
  let made = originals.get(makeovers);
  if (!made) originals.set(makeovers, (made = RESIDENTS.map((one) => { const now = makeovers[one.id]; return now ? { ...one, look: now.look, name: now.name, job: now.job } : one; })));
  return made;
};

const LOT_HOUSES: ReadonlyMap<string, House> = new Map(LOTS.map((lot) => [lot.id, houseOn(lot)]));
type Homes = Pick<TownState, "settlers" | "repaintings">;
/** A house can be named by whoever lives in it. */
const homeOf = (settlers: readonly Resident[], place: string) => settlers.find(({ id }) => id === place)?.home ?? place;
const standingHouses = ({ settlers, repaintings }: Homes): ReadonlyMap<string, House> => new Map([
  ...LOT_HOUSES, ...settlers.flatMap(({ home, house }) => (house ? [[home, house] as const] : [])), ...Object.entries(repaintings).map(([place, { house }]) => [place, house] as const),
]);
/** What a scene has painted so far, by lot or plot. */
export const repaintedIn = (homes: Homes, script: Script, into = Infinity): ReadonlyMap<string, House> => {
  const standing = standingHouses(homes);
  const painted = new Map<string, House>();
  for (const { step, from } of cuesIn(script)) if (step.kind === "paint" && from <= into) {
    const place = homeOf(homes.settlers, step.place);
    const house = painted.get(place) ?? standing.get(place);
    if (house) painted.set(place, { ...house, ...step.change });
  }
  return painted;
};
/** Every house there is, by the id of its lot or plot. */
export const housesAt = (town: Homes & Pick<TownState, "log">, time: number): ReadonlyMap<string, House> => new Map([
  ...standingHouses(town), ...town.log.filter(({ from, until, script }) => from <= time && time < until && script.steps.some(({ kind }) => kind === "paint")).flatMap(({ script, from }) => [...repaintedIn(town, script, time - from)]),
]);

/** Weather stays for a while after the scene that brought it. */
export const WEATHER_LASTS = 150;
export const weatherOf = ({ id, from, until, script }: Played): Falling | undefined => {
  const last = cuesIn(script).findLast(({ step }) => step.kind === "weather");
  if (last?.step.kind !== "weather") return undefined;
  const { weather, of } = last.step;
  return { weather, of: script.things.find((thing) => thing.id === of), since: from + last.from, until: until + WEATHER_LASTS, scene: id };
};
export const weatherAt = ({ weather, log }: { readonly weather?: Falling; readonly log: readonly Played[] }, time: number): Falling | undefined => {
  const played = log.filter(({ from, until }) => from <= time && time < until).flatMap((scene) => weatherOf(scene) ?? []).filter(({ since }) => since <= time);
  const now = [...(weather ? [weather] : []), ...played].filter(({ since, until }) => since <= time && time < until).sort((a, b) => b.since - a.since)[0];
  return now?.weather === "clear" ? undefined : now;
};
