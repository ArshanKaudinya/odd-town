/**
 * The town as it runs. It is worked out from its opening, the ideas viewers sent and nothing else, so every device that knows the
 * same ideas sees the same street, and no pictures have to be sent. Everything that happens goes into a log, and nothing is
 * remembered that is not in it.
 */
import type { Character, Thing } from "../../render/src/story-spec.ts";
import { chanceFor } from "./chance.ts";
import { DAY, dayOf, HOUR, MINUTE } from "./clock.ts";
import { alongTheWay, isAsleep, routineOf, walkingSeconds, type Pastime, type Stay } from "./day.ts";
import { HURRY, type Order, type TownEvent } from "./events.ts";
import { nameFrom, RESIDENTS, type Resident } from "./residents.ts";
import { lengthOf, readingSeconds, type Script } from "./script.ts";
import { writeScene, type Sketch } from "./scenes/index.ts";
import { doorOf, LENGTH, placeNear, plotOf, stretchAt, stretchName, within, type Spot } from "./street.ts";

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
interface Visit { readonly who: string; readonly leaves: number; readonly from: Spot; readonly arrives: number; readonly at: Spot; readonly until: number; /** What somebody was told to do there, by whoever they belong to. */ readonly told?: Told }
export interface Told { readonly pastime: Pastime; readonly says?: string }
/** Something short that happened outside a scene. */
export interface Note { readonly id: string; readonly at: number; readonly who: readonly string[]; readonly told: string }

export interface TownState {
  /** Everything up to here is settled. */ readonly time: number;
  /** When the next scene of the town's own may start, on each stretch that has people. */ readonly nextAt: Readonly<Record<number, number>>;
  readonly notes: readonly Note[];
  /** The last hours in full, and from before that whatever is still talked about. */ readonly log: readonly Scene[];
  /** How many scenes of each form have been played, ever. */ readonly played: Readonly<Record<string, number>>;
  /** How often a scene has been brought up since, by the form that did it: "remembering>s123". */ readonly mentions: Readonly<Record<string, number>>;
  readonly visits: readonly Visit[];
  /** How warmly `a` feels about `b`, under "a>b", from -5 to 5. */ readonly feelings: Readonly<Record<string, number>>;
  readonly rumours: readonly Rumour[];
  readonly relics: readonly Relic[];
  /** Whoever came along with an idea and stayed for a while. */ readonly newcomers: readonly Resident[];
  /** Residents that people made. They stay. */ readonly settlers: readonly Resident[];
}

/** The street kept itself to itself until somebody could watch. */
const FIRST_SCENE = 13 * HOUR;
const NOTHING_YET: TownState = { time: 0, nextAt: { 0: FIRST_SCENE }, notes: [], log: [], played: {}, mentions: {}, visits: [], feelings: {}, rumours: [], relics: [], newcomers: [], settlers: [] };
/** The town decides what comes next this long before it does, so that people can walk there. */
const AHEAD = 40;
const PAUSE = [14, 34] as const;
/** Away from the first stretch, there is more time between scenes. */
const QUIET_PAUSE = [35, 110] as const;
const NIGHT_PAUSE = [60, 240] as const;
const RELICS_KEPT = 5;
const RELIC_LASTS = 2 * DAY;
export const NEWCOMERS_KEPT = 5;
const RUMOURS_KEPT = 8;
const LOG_KEPT = 12 * HOUR;
/** A busy town fills its log faster than time does. The whole of it is kept elsewhere. */
const SCENES_KEPT = 110;
const NOTES_KEPT = 200;
const IDEAS_KEPT = 40;

export interface Whereabouts { readonly spot: Spot; readonly pastime: Pastime; /** Seconds they have been at it. */ readonly since: number; readonly walking?: { readonly to: Spot; readonly hurried: boolean }; readonly says?: string }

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
export const everybodyIn = ({ newcomers, settlers }: Pick<TownState, "newcomers" | "settlers">): readonly Resident[] => [...RESIDENTS, ...settlers, ...newcomers];

/** Where somebody really is: at a scene, on the way there or back, or else where their plans have them. */
export const whereabouts = ({ visits }: Pick<TownState, "visits">, resident: Resident, time: number): Whereabouts => {
  const visit = visits.findLast(({ who, leaves }) => who === resident.id && leaves <= time);
  if (!visit) return plannedAt(resident, time);
  const { leaves, from, arrives, at, until } = visit;
  const pastime = visit.told?.pastime ?? plannedAt(resident, time).pastime;
  if (time < arrives) return { spot: alongTheWay(from, at, (time - leaves) / (arrives - leaves)), pastime, since: time - leaves, walking: { to: at, hurried: arrives - leaves < walkingSeconds(from, at) * 0.7 } };
  if (time <= until) return { spot: at, pastime, since: time - arrives, ...(visit.told?.says && { says: visit.told.says }) };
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
  return sides.slice(0, count).map((side, i) => ({ x: within(stretchAt(x), x + side * apart, 0.6), z: 0.1 - Math.floor(i / 2) * 0.35, inside: false }));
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
  const notes = state.notes.length > NOTES_KEPT || (state.notes[0] && time - state.notes[0].at > LOG_KEPT) ? state.notes.slice(-NOTES_KEPT).filter(({ at }) => time - at < LOG_KEPT) : state.notes;
  if (!log[0] || (log.length <= SCENES_KEPT && time - log[0].until < LOG_KEPT)) return notes === state.notes ? state : { ...state, notes };
  const needed = new Set([...rumours.map(({ scene }) => scene), ...relics.map(({ scene }) => scene), ...new Map(log.map(({ form, id }) => [form, id])).values(), ...log.filter(({ byViewer }) => byViewer).slice(-IDEAS_KEPT).map(({ id }) => id)]);
  const kept = log.filter(({ id, until }, i) => (i >= log.length - SCENES_KEPT && time - until < LOG_KEPT) || needed.has(id));
  if (kept.length === log.length) return { ...state, notes };
  const ids = new Set(kept.map(({ id }) => id));
  return { ...state, notes, log: kept, mentions: Object.fromEntries(Object.entries(state.mentions).filter(([key]) => ids.has(key.split(">")[1]!))) };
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

/** Drops what the town was up to where somebody else decides, and frees its people. */
const interrupted = (state: TownState, from: number, isInTheWay: (scene: Scene) => boolean): TownState => {
  const cut = state.log.filter((scene) => scene.until > from && !scene.byViewer && isInTheWay(scene)).map(({ id }) => id);
  if (!cut.length) return state;
  const people = new Set(state.log.filter(({ id }) => cut.includes(id)).flatMap(({ script }) => script.cast));
  return {
    ...state, log: state.log.filter(({ id }) => !cut.includes(id)),
    visits: state.visits.flatMap((visit) => (people.has(visit.who) && visit.until > from ? (visit.arrives >= from ? [{ ...visit, arrives: from, at: whereabouts(state, everybodyIn(state).find(({ id }) => id === visit.who)!, from).spot, until: from }] : [{ ...visit, until: from }]) : [visit])),
  };
};

const middleOf = (state: TownState, cast: readonly string[], time: number) => {
  const xs = everybodyIn(state).filter(({ id }) => cast.includes(id)).map((resident) => whereabouts(state, resident, time).spot.x).sort((a, b) => a - b);
  const x = xs[Math.floor(xs.length / 2)] ?? LENGTH / 2;
  return within(stretchAt(x), x, 5);
};

const played = (state: TownState, idea: Extract<TownEvent, { kind: "idea" }>["idea"]): TownState => {
  const x = idea.x ?? middleOf(state, idea.script.cast, state.time);
  const stretch = stretchAt(x);
  const town = interrupted(state, state.time, (scene) => stretchAt(scene.x) === stretch || scene.script.cast.some((who) => idea.script.cast.includes(who)));
  /** What other people asked for is played to its end first, where it needs the same place or the same people. */
  const inTheWay = town.log.filter((scene) => scene.byViewer && scene.until > state.time && (stretchAt(scene.x) === stretch || scene.script.cast.some((who) => idea.script.cast.includes(who))));
  const from = Math.max(idea.from, ...inTheWay.map(({ until }) => until + 2));
  const scene = sceneFrom({ ...idea, form: "idea", because: [] }, idea.id, from, x, true);
  return { ...committed(town, scene, true), nextAt: { ...town.nextAt, [stretch]: scene.until + 12 } };
};

const movedIn = (state: TownState, resident: Resident): TownState => {
  if (everybodyIn(state).some(({ id }) => id === resident.id)) return state;
  const { time } = state;
  const door = doorOf(resident.home);
  const [from, at] = [{ x: door.x - 9, z: -1.2, inside: false }, { x: door.x, z: -1.6, inside: false }];
  const arrives = time + walkingSeconds(from, at);
  const stretch = stretchAt(door.x);
  return {
    ...state, settlers: [...state.settlers, resident], nextAt: { [stretch]: time + 45, ...state.nextAt },
    visits: [...state.visits, { who: resident.id, leaves: time, from, arrives, at, until: arrives + 60, told: { pastime: { action: "wave", mood: "delighted", told: "has just moved in" } } }],
    notes: [...state.notes, { id: `in-${resident.id}`, at: time, who: [resident.id], told: `${resident.name} moved to ${stretchName(stretch)}` }],
  };
};

/** Gone for good, along with whatever they were part of. */
const movedOut = (state: TownState, who: string): TownState => {
  const town = interrupted(state, state.time, ({ script }) => script.cast.includes(who));
  const without = <T extends { readonly script: Script }>(scene: T) => !scene.script.cast.includes(who);
  return { ...town, settlers: town.settlers.filter(({ id }) => id !== who), visits: town.visits.filter((visit) => visit.who !== who), log: town.log.filter((scene) => scene.until <= town.time || without(scene)), notes: town.notes.filter((note) => !note.who.includes(who)) };
};

const ORDERED_FOR = 75;
/** Whoever is in the middle of a scene finishes it first. Anything the town had planned for them is dropped. */
const ordered = (before: TownState, id: string, who: string, order: Order): TownState => {
  const resident = before.settlers.find((one) => one.id === who);
  if (!resident) return before;
  const town = interrupted(before, before.time, ({ from, script }) => from > before.time && script.cast.includes(who));
  const { time } = town;
  if (order.do === "wear") return { ...town, settlers: town.settlers.map((one) => (one.id === who ? { ...one, look: { ...one.look, hat: order.hat, outfit: order.outfit, top: order.top } } : one)), notes: [...town.notes, { id, at: time, who: [who], told: `${resident.name} changed clothes` }] };
  const start = Math.max(time, ...town.log.filter(({ until, script }) => until > time && script.cast.includes(who)).map(({ until }) => until));
  const { spot } = whereabouts(town, resident, start);
  const noted = (told: string, others: readonly string[] = []) => [...town.notes, { id, at: start, who: [who, ...others], told: `${resident.name} ${told}` }];
  const sent = (at: Spot, stays: number, told: Told, note: string): TownState => {
    const arrives = start + walkingSeconds(spot, at, true);
    return { ...town, visits: [...town.visits, { who, leaves: start, from: spot, arrives, at, until: arrives + stays, told }], notes: noted(note) };
  };
  /** Nobody can be seen doing anything behind a door. */
  const outside: Spot = spot.inside ? { x: spot.x, z: -1.4, inside: false } : spot;
  switch (order.do) {
    case "go": { const x = within(stretchAt(order.x), order.x, 0.6); return sent({ x, z: -0.9, inside: false }, ORDERED_FOR, { pastime: { action: "stand", mood: "happy", told: "is having a look around" } }, `went to ${placeNear(x)}`); }
    case "act": return sent(outside, ORDERED_FOR, { pastime: { action: order.action, mood: order.mood, told: "is in a mood of their own", ...(order.holds && { holds: order.holds }) } }, `could be seen to ${order.action.replaceAll("-", " ")}`);
    case "say": return sent(outside, readingSeconds(order.text) + 1.5, { pastime: { action: "talk", mood: order.mood, told: "is saying something" }, says: order.text }, `said: ${order.text}`);
    case "rest": return { ...town, visits: town.visits.flatMap((visit) => (visit.who === who && visit.told && visit.until > start ? (visit.arrives >= start ? [{ ...visit, arrives: start, at: spot, until: start }] : [{ ...visit, until: start }]) : [visit])) };
    case "meet": {
      const other = everybodyIn(town).find((one) => one.id === order.other && one.id !== who);
      if (!other) return town;
      const busyUntil = Math.max(start, ...town.log.filter(({ until, script }) => until > time && script.cast.includes(other.id)).map(({ until }) => until));
      const there = whereabouts(town, other, busyUntil).spot;
      const from = Math.max(start + walkingSeconds(spot, there, true), busyUntil) + 3;
      const sketch = writeScene({ town, free: [resident, other], time: from, chance: chanceFor("meeting", id) }, true);
      if (!sketch) return sent({ x: there.x + 1, z: -0.9, inside: false }, ORDERED_FOR, { pastime: { action: "wave", mood: "happy", told: `is looking for ${other.name}` } }, `went to see ${other.name}`);
      const clear = { ...town, visits: town.visits.map((visit) => (visit.who === who && visit.until > start ? { ...visit, until: start, ...(visit.arrives > start && { arrives: start, at: spot }) } : visit)) };
      const scene = sceneFrom(sketch, id, from, within(stretchAt(there.x), there.x, 2), true);
      return { ...clear, notes: noted(`went to see ${other.name}`, [other.id]), log: [...clear.log, scene], visits: [...clear.visits, ...withVisits(clear, scene, false)].map((visit) => (visit.who === who && visit.until === scene.until ? { ...visit, leaves: start, from: spot } : visit)) };
    }
  }
};

const heard = (town: TownState, event: TownEvent): TownState => {
  switch (event.kind) {
    case "idea": return played(town, event.idea);
    case "arrival": return movedIn(town, event.resident);
    case "departure": return movedOut(town, event.who);
    case "order": return ordered(town, event.id, event.who, event.order);
  }
};

/** Plans the next scene on one stretch, for the people who will be there. */
const planned = (town: TownState, stretch: number): TownState => {
  const from = Math.max(town.nextAt[stretch]!, town.time + AHEAD);
  const chance = chanceFor("scene", stretch, Math.round(from * 10));
  /** Everybody comes by the first stretch now and then. On the others, it is those who live there. */
  const about = stretch ? town.settlers.filter(({ home }) => plotOf(home)?.stretch === stretch) : everybodyIn(town);
  const free = about.filter((resident) => { if (!isUp(resident, from) || freeFrom(town, resident) >= from - 35) return false; return stretchAt(whereabouts(town, resident, from).spot.x) === stretch; });
  const sketch = free.length >= 2 ? writeScene({ town, free, time: from, chance }) : undefined;
  if (!sketch) return { ...town, nextAt: { ...town.nextAt, [stretch]: from + chance.between(...NIGHT_PAUSE) } };
  const scene = sceneFrom(sketch, `s${stretch}-${Math.round(from)}`, from, middleOf(town, sketch.script.cast.slice(0, 1), from), false);
  return { ...committed(town, scene, false), nextAt: { ...town.nextAt, [stretch]: scene.until + (stretch ? chance.between(...QUIET_PAUSE) : chance.between(...PAUSE)) } };
};

/** Runs the town from where it was. Events are given in the order in which they happen. */
export const runTown = (state: TownState, until: number, events: readonly TownEvent[]): TownState => {
  let town = state;
  /** Scenes that are planned but have not ended yet. What they change waits until they have. */
  const finish = (time: number) => { for (const scene of town.log.filter((one) => one.until > town.time && one.until <= time)) town = lived(town, scene); town = trimmed({ ...town, time }); };
  for (;;) {
    const next = events.find(({ at }) => at > town.time);
    const [stretch, plansAt] = Object.entries(town.nextAt).reduce<readonly [number, number]>((first, [one, at]) => (at - AHEAD < first[1] ? [Number(one), at - AHEAD] : first), [0, Infinity]);
    const decidesAt = Math.max(town.time, plansAt);
    if (next && next.at <= until && next.at <= decidesAt) {
      finish(next.at);
      for (const event of events) if (event.at === next.at) town = heard(town, event);
      continue;
    }
    if (decidesAt > until) break;
    finish(decidesAt);
    town = planned(town, stretch);
  }
  finish(until);
  return town;
};
export const openTown = (): TownState => NOTHING_YET;
/** Everything a scene led to: itself, and whatever referred to it. */
export const ledTo = ({ log }: Pick<TownState, "log">, scene: string) => log.filter(({ id, because }) => id === scene || because.includes(scene)).map(({ id }) => id);
/** The town as if a scene had never been, for what should not have reached the street. */
export const without = (state: TownState, scene: string): TownState => {
  const gone = new Set([scene, ...ledTo(state, scene)]);
  const settled = new Set(state.log.filter(({ id }) => id === scene).flatMap(({ settles }) => settles.map(({ id }) => id)));
  return {
    ...state, log: state.log.filter(({ id, script }) => !gone.has(id) && !script.cast.some((who) => settled.has(who))), relics: state.relics.filter((relic) => relic.scene !== scene), rumours: state.rumours.filter((rumour) => rumour.scene !== scene),
    newcomers: state.newcomers.filter(({ id }) => !settled.has(id)), visits: state.visits.filter(({ who }) => !settled.has(who)),
  };
};
/** An earlier moment, told from the log of a later state. What stood about and who had moved in is as it was, and the people of a scene are in their places. */
export const lookBack = (later: TownState, time: number): TownState => {
  const log = later.log.filter(({ from }) => from <= time);
  const scenes = log.filter(({ until }) => time <= until + MINUTE);
  const arrived = (id: string) => log.some(({ settles, until }) => until <= time && settles.some((one) => one.id === id)) || !later.log.some(({ settles }) => settles.some((one) => one.id === id));
  const then: TownState = { ...later, time, log, visits: [], notes: later.notes.filter(({ at }) => at <= time), settlers: later.settlers.filter(({ id }) => !later.notes.some((note) => note.id === `in-${id}` && note.at > time)), relics: later.relics.filter(({ since }) => since <= time), newcomers: later.newcomers.filter(({ id }) => arrived(id)) };
  return { ...then, visits: scenes.flatMap((scene) => withVisits({ ...then, time: scene.from - HOUR }, scene, false)) };
};
/** What is being played at a moment, all along the road. */
export const scenesAt = ({ log }: Pick<TownState, "log">, time: number) => log.filter(({ from, until }) => from <= time && time < until);
