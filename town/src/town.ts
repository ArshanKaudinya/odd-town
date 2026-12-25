/**
 * The town as it runs. It is worked out from its opening, the ideas viewers sent and nothing else, so every device that knows the
 * same ideas sees the same street, and no pictures have to be sent. Everything that happens goes into a log, and nothing is
 * remembered that is not in it.
 */
import type { Character, Thing } from "../../render/src/story-spec.ts";
import { chanceFor } from "./chance.ts";
import { DAY, dayOf, HOUR, MINUTE } from "./clock.ts";
import { alongTheWay, isAsleep, routineOf, walkingSeconds, type Pastime, type Stay } from "./day.ts";
import type { Happening } from "./happening.ts";
import { nameFrom, RESIDENTS, type Resident } from "./residents.ts";
import { lengthOf, type Script } from "./script.ts";
import { writeScene, type Sketch } from "./scenes/index.ts";
import { LENGTH, type Spot } from "./street.ts";

/** Something that took place, with everything needed to show it again. */
export interface Scene {
  readonly id: string; readonly from: number; readonly until: number;
  readonly title: string; readonly x: number;
  /** Which way of writing it came from: a scene form, or a viewer. */ readonly form: string;
  readonly script: Script;
  /** What happened, as a clause that can follow "remember when". */ readonly told: string;
  /** What people make of it once it has gone round, each further from the truth. */ readonly whispers: readonly string[];
  /** Earlier scenes this one refers to. */ readonly because: readonly string[];
  readonly feelings: readonly Feeling[];
  readonly keeps: readonly Thing[];
  readonly settles: readonly Character[];
  /** A viewer's idea, or the town's own doing. */ readonly byViewer: boolean;
}
/** How one person comes to feel about another. */
export interface Feeling { readonly who: string; readonly about: string; readonly by: number }
export interface Relic { readonly thing: Thing; readonly x: number; readonly since: number; readonly scene: string }
/** A gossip chain: how far a story has drifted, and who has heard it. */
export interface Rumour { readonly scene: string; readonly told: number; readonly knownTo: readonly string[]; readonly last: number }
/** One walk to a scene and back. `from` is kept, so that nobody ever jumps. */
interface Visit { readonly who: string; readonly leaves: number; readonly from: Spot; readonly arrives: number; readonly at: Spot; readonly until: number }

export interface TownState {
  /** Everything up to here is settled. */ readonly time: number;
  /** When the next scene of the town's own may start. */ readonly nextAt: number;
  /** The last hours in full, and from before that whatever is still talked about. */ readonly log: readonly Scene[];
  /** How many scenes of each form have been played, ever. */ readonly played: Readonly<Record<string, number>>;
  /** How often a scene has been brought up since, by the form that did it: "remembering>s123". */ readonly mentions: Readonly<Record<string, number>>;
  readonly visits: readonly Visit[];
  /** How warmly `a` feels about `b`, under "a>b", from -5 to 5. */ readonly feelings: Readonly<Record<string, number>>;
  readonly rumours: readonly Rumour[];
  readonly relics: readonly Relic[];
  readonly newcomers: readonly Resident[];
}

/** The street kept itself to itself until somebody could watch. */
const FIRST_SCENE = 13 * HOUR;
const NOTHING_YET: TownState = { time: 0, nextAt: FIRST_SCENE, log: [], played: {}, mentions: {}, visits: [], feelings: {}, rumours: [], relics: [], newcomers: [] };
/** The town decides what comes next this long before it does, so that people can walk there. */
const AHEAD = 40;
const HURRY = 5;
const PAUSE = [14, 34] as const;
const NIGHT_PAUSE = [60, 240] as const;
const RELICS_KEPT = 5;
const RELIC_LASTS = 2 * DAY;
export const NEWCOMERS_KEPT = 5;
const RUMOURS_KEPT = 8;
const LOG_KEPT = 12 * HOUR;
const IDEAS_KEPT = 40;

export interface Whereabouts { readonly spot: Spot; readonly pastime: Pastime; /** Seconds they have been at it. */ readonly since: number; readonly walking?: { readonly to: Spot; readonly hurried: boolean } }

const routines = new Map<string, readonly Stay[]>();
const staysOf = (resident: Resident, day: number) => {
  const key = `${resident.id}|${day}`;
  let stays = routines.get(key);
  if (!stays) routines.set(key, (stays = routineOf(resident, day)));
  return stays;
};
/** Where somebody's own plans have them. */
const plannedAt = (resident: Resident, time: number): Whereabouts => {
  const stays = staysOf(resident, dayOf(time));
  const now = stays.findLastIndex(({ from }) => from <= time);
  const [stay, next] = [stays[now]!, stays[now + 1]];
  if (next) {
    const [way, left] = [walkingSeconds(stay.spot, next.spot), next.from - time];
    if (left < way) return { spot: alongTheWay(stay.spot, next.spot, 1 - left / way), pastime: next.pastime, since: time - stay.from, walking: { to: next.spot, hurried: false } };
  }
  return { spot: stay.spot, pastime: stay.pastime, since: time - stay.from };
};
export const isUp = (resident: Resident, time: number) => {
  const stays = staysOf(resident, dayOf(time));
  return !isAsleep(stays.findLast(({ from }) => from <= time)!);
};
export const everybodyIn = ({ newcomers }: Pick<TownState, "newcomers">): readonly Resident[] => [...RESIDENTS, ...newcomers];

/** Where somebody really is: at a scene, on the way there or back, or else where their plans have them. */
export const whereabouts = ({ visits }: Pick<TownState, "visits">, resident: Resident, time: number): Whereabouts => {
  const visit = visits.findLast(({ who, leaves }) => who === resident.id && leaves <= time);
  if (!visit) return plannedAt(resident, time);
  const { leaves, from, arrives, at, until } = visit;
  const { pastime } = plannedAt(resident, time);
  if (time < arrives) return { spot: alongTheWay(from, at, (time - leaves) / (arrives - leaves)), pastime, since: time - leaves, walking: { to: at, hurried: arrives - leaves < walkingSeconds(from, at) * 0.7 } };
  if (time <= until) return { spot: at, pastime, since: time - arrives };
  const back = plannedAt(resident, until).spot;
  const way = walkingSeconds(at, back);
  if (time >= until + way) return plannedAt(resident, time);
  const home = plannedAt(resident, until + way).spot;
  return { spot: alongTheWay(at, home, (time - until) / way), pastime, since: time - until, walking: { to: home, hurried: false } };
};
const freeFrom = (state: TownState, resident: Resident) => {
  const last = state.visits.findLast(({ who }) => who === resident.id);
  return last ? last.until + walkingSeconds(last.at, plannedAt(resident, last.until).spot) + 2 : 0;
};

const standingsAround = (x: number, count: number, apart: number): Spot[] => {
  const sides = [-1, 1, -2.05, 2.05, -3.1, 3.1];
  return sides.slice(0, count).map((side, i) => ({ x: Math.min(LENGTH - 0.6, Math.max(0.6, x + side * apart)), z: 0.1 - Math.floor(i / 2) * 0.35, inside: false }));
};
const withVisits = (state: TownState, { script, x, from, until }: Scene, hurried: boolean): readonly Visit[] => {
  const spots = standingsAround(x, script.cast.length, script.things.length ? 1.25 : 0.8);
  const known = everybodyIn(state);
  return script.cast.flatMap((who, i): Visit[] => {
    const resident = known.find(({ id }) => id === who);
    if (!resident) return [];
    const at = spots[i % spots.length]!;
    const latest = from - (hurried ? HURRY : 1);
    const leaves = hurried ? latest : Math.max(state.time, from - 1 - walkingSeconds(whereabouts(state, resident, from - 1).spot, at));
    return [{ who, leaves, from: whereabouts(state, resident, leaves).spot, arrives: from, at, until }];
  });
};

const shifted = (feelings: TownState["feelings"], changes: readonly Feeling[]) => changes.reduce((all, { who, about, by }) => {
  const key = `${who}>${about}`;
  return { ...all, [key]: Math.min(5, Math.max(-5, (all[key] ?? 0) + by)) };
}, feelings);

const asResident = (look: Character, time: number): Resident => {
  const day = dayOf(time);
  const homes = ["boathouse", "flat", "tower", "cafe"];
  const home = homes[(look.id.length + day) % homes.length]!;
  return { id: look.id, name: nameFrom(look.id), look, job: "newcomer", home, work: home, want: "to stay", known: "Nobody is sure where they came from.", wakes: 7, sleeps: 24 };
};

/** Lets go of what nobody will refer to again, so that a town that has run for weeks is as quick as a new one. */
const trimmed = (state: TownState): TownState => {
  const { log, rumours, relics, time } = state;
  if (!log[0] || time - log[0].until < LOG_KEPT) return state;
  const needed = new Set([...rumours.map(({ scene }) => scene), ...relics.map(({ scene }) => scene), ...new Map(log.map(({ form, id }) => [form, id])).values(), ...log.filter(({ byViewer }) => byViewer).slice(-IDEAS_KEPT).map(({ id }) => id)]);
  const kept = log.filter(({ id, until }) => time - until < LOG_KEPT || needed.has(id));
  if (kept.length === log.length) return state;
  const ids = new Set(kept.map(({ id }) => id));
  return { ...state, log: kept, mentions: Object.fromEntries(Object.entries(state.mentions).filter(([key]) => ids.has(key.split(">")[1]!))) };
};
const countedUp = (counts: Readonly<Record<string, number>>, key: string) => ({ ...counts, [key]: (counts[key] ?? 0) + 1 });

/** The state once a scene has run its course. */
const lived = (state: TownState, scene: Scene): TownState => {
  const kept = scene.keeps.map((thing, i): Relic => ({ thing, x: scene.x + i * 1.4, since: scene.until, scene: scene.id }));
  const heard = state.rumours.map((rumour) => (scene.because.includes(rumour.scene) && scene.form === "gossip" ? { ...rumour, told: rumour.told + 1, knownTo: [...new Set([...rumour.knownTo, ...scene.script.cast])], last: scene.until } : rumour));
  const fresh: Rumour[] = scene.whispers.length ? [{ scene: scene.id, told: 0, knownTo: scene.script.cast, last: scene.until }] : [];
  const settling = scene.settles.filter(({ id }) => !everybodyIn(state).some((one) => one.id === id));
  const seen: Visit[] = settling.map(({ id }) => { const at = { x: scene.x + 2.2, z: 0, inside: false }; return { who: id, leaves: scene.until - 1, from: at, arrives: scene.until - 1, at, until: scene.until }; });
  return {
    ...state, visits: [...state.visits, ...seen],
    played: countedUp(state.played, scene.form),
    mentions: scene.because.reduce((all, about) => countedUp(all, `${scene.form}>${about}`), state.mentions),
    feelings: shifted(state.feelings, scene.feelings),
    relics: [...state.relics.filter(({ since }) => scene.until - since < RELIC_LASTS), ...kept].slice(-RELICS_KEPT),
    rumours: [...heard, ...fresh].slice(-RUMOURS_KEPT),
    newcomers: [...state.newcomers, ...settling.map((look) => asResident(look, scene.until))].slice(-NEWCOMERS_KEPT),
  };
};

const committed = (state: TownState, scene: Scene, hurried: boolean): TownState => ({ ...state, log: [...state.log, scene], visits: [...state.visits.filter(({ until }) => until > state.time - HOUR), ...withVisits(state, scene, hurried)] });

const sceneFrom = (sketch: Sketch, id: string, from: number, x: number, byViewer: boolean): Scene =>
  ({ ...sketch, id, from, until: from + lengthOf(sketch.script.steps), x, byViewer });

/** An idea does not wait its turn: whatever the town was up to is dropped, and the people it needs come running. */
const interrupted = (state: TownState, from: number): TownState => {
  const cut = state.log.filter(({ until, byViewer }) => until > from && !byViewer).map(({ id }) => id);
  if (!cut.length) return state;
  const people = new Set(state.log.filter(({ id }) => cut.includes(id)).flatMap(({ script }) => script.cast));
  return {
    ...state, log: state.log.filter(({ id }) => !cut.includes(id)),
    visits: state.visits.flatMap((visit) => (people.has(visit.who) && visit.until > from ? (visit.arrives >= from ? [{ ...visit, arrives: from, at: whereabouts(state, everybodyIn(state).find(({ id }) => id === visit.who)!, from).spot, until: from }] : [{ ...visit, until: from }]) : [visit])),
  };
};

const middleOf = (state: TownState, cast: readonly string[], time: number) => {
  const xs = everybodyIn(state).filter(({ id }) => cast.includes(id)).map((resident) => whereabouts(state, resident, time).spot.x).sort((a, b) => a - b);
  return Math.min(LENGTH - 5, Math.max(5, xs[Math.floor(xs.length / 2)] ?? LENGTH / 2));
};

/** Runs the town from where it was. Ideas are given in the order in which they start. */
export const runTown = (state: TownState, until: number, ideas: readonly Happening[]): TownState => {
  let town = state;
  /** Scenes that are planned but have not ended yet. What they change waits until they have. */
  const finish = (time: number) => { for (const scene of town.log.filter((one) => one.until > town.time && one.until <= time)) town = lived(town, scene); town = trimmed({ ...town, time }); };
  for (;;) {
    const idea = ideas.find(({ from }) => from - HURRY > town.time && from - HURRY <= until);
    const decidesAt = Math.max(town.time, town.nextAt - AHEAD);
    if (idea && idea.from - HURRY <= decidesAt) {
      finish(idea.from - HURRY);
      town = interrupted(town, town.time);
      const x = idea.x ?? middleOf(town, idea.script.cast, town.time);
      const scene = sceneFrom({ ...idea, form: "idea", because: [] }, idea.id, idea.from, x, true);
      town = { ...committed(town, scene, true), nextAt: scene.until + 12 };
      continue;
    }
    if (decidesAt > until) break;
    finish(decidesAt);
    const from = Math.max(town.nextAt, town.time + AHEAD);
    const chance = chanceFor("scene", Math.round(from * 10));
    const free = everybodyIn(town).filter((resident) => isUp(resident, from) && freeFrom(town, resident) < from - 35);
    const sketch = free.length >= 2 ? writeScene({ town, free, time: from, chance }) : undefined;
    if (!sketch) { town = { ...town, nextAt: from + chance.between(...NIGHT_PAUSE) }; continue; }
    const x = middleOf(town, sketch.script.cast.slice(0, 1), from);
    const scene = sceneFrom(sketch, `s${Math.round(from)}`, from, x, false);
    town = { ...committed(town, scene, false), nextAt: scene.until + chance.between(...PAUSE) };
  }
  finish(until);
  return town;
};
export const openTown = (): TownState => NOTHING_YET;
/** An earlier moment, told from the log of a later state. What stood about and who had moved in is as it was, and the people of a scene are in their places. */
export const lookBack = (later: TownState, time: number): TownState => {
  const log = later.log.filter(({ from }) => from <= time);
  const scene = log.findLast(({ until }) => time <= until + MINUTE);
  const arrived = (id: string) => log.some(({ settles, until }) => until <= time && settles.some((one) => one.id === id)) || !later.log.some(({ settles }) => settles.some((one) => one.id === id));
  const then: TownState = { ...later, time, log, visits: [], relics: later.relics.filter(({ since }) => since <= time), newcomers: later.newcomers.filter(({ id }) => arrived(id)) };
  return scene ? { ...then, visits: withVisits({ ...then, time: scene.from - HOUR }, scene, false) } : then;
};
/** What is on the street at a moment: a scene, or nothing in particular. */
export const sceneAt = ({ log }: Pick<TownState, "log">, time: number) => log.findLast(({ from, until }) => from <= time && time < until);
