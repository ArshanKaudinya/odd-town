/**
 * The town as it runs. It is worked out from its opening, the ideas viewers sent and nothing else, so every device that knows the
 * same ideas sees the same street, and no pictures have to be sent. Everything that happens goes into a log, and nothing is
 * remembered that is not in it.
 */
import type { Thing } from "../drawing/vocabulary.ts";
import { chanceFor } from "./chance.ts";
import { chatCalled, chatted, saidBetween } from "./chats.ts";
import { DAY, dayOf, HOUR, MINUTE } from "./clock.ts";
import { alongTheWay, isAsleep, paceOf, routineOf, walkingSeconds, type Pastime, type Stay } from "./day.ts";
import { HURRY, type Order, type Stood, type TownEvent } from "./events.ts";
import { deedCalled, enactedBy, enoughForNow, isFirstTime, PAYS_FIRST_TIME, type Deed, type Enacted } from "./deeds.ts";
import { afterwards, bondsOf, bought, countedDeed, forgotten, lifeOf, unsaid, type Lasting, type Life, type Lives } from "./lives.ts";
import { changed, readLook, type Look } from "./look.ts";
import { asPlayed, firstTwelve, repaintedIn, weatherAt, weatherOf, type Falling, type Makeover, type Repainting } from "./makeovers.ts";
import { list, record } from "./reading.ts";
import { BUY, CHAT, FIND, furthered, UNVEILING, WEAR, type Feat } from "./petition.ts";
import { placeAt, placeCalled, type PlaceId } from "./places.ts";
import { nameFrom, readResident, shortName, type Resident } from "./residents.ts";
import { lengthOf, readingSeconds, type Script, type Step } from "./script.ts";
import { writeScene, type Sketch } from "./scenes/index.ts";
import { play } from "./scenes/play.ts";
import { powersOf, wareCalled } from "./shop.ts";
import { pickedUp, SOCK, SOCKS_A_DAY } from "./socks.ts";
import { inSeconds, SPRINT, sprinted } from "./sprint.ts";
import { chaptersOf, chosenIn, helpedBy, SAGAS_KEPT, taskNow, type Chapter, type Past, type Story } from "./story.ts";
import { believed, doorOf, inTheOpen, isOnSquare, LENGTH, LOTS, onGround, placeNear, plotOf, SIGNPOSTS, SQUARE, stretchAt, stretchName, within, type Spot } from "./street.ts";

/** Something that took place, with everything needed to show it again. */
export interface Scene {
  readonly id: string; readonly from: number; readonly until: number;
  readonly title: string; readonly x: number; /** How far from the houses its middle is, unless it is 0. */ readonly z?: number; /** As in `Ground`. */ readonly beside?: number;
  /** What it is played at. */ readonly place?: PlaceId; /** How far it reaches to each side, unless it is an ordinary one. */ readonly room?: number;
  /** Which of `DEEDS` it is. */ readonly deed?: string; /** Which of `SECRETS` it turned out to be. */ readonly found?: string;
  /** Which way of writing it came from: a scene form, or a viewer. */ readonly form: string;
  readonly script: Script;
  /** What happened, as a clause that can follow "remember when". */ readonly told: string;
  /** What people make of it once it has gone round, each further from the truth. */ readonly whispers: readonly string[];
  /** Earlier scenes this one refers to. */ readonly because: readonly string[];
  readonly feelings: readonly Feeling[];
  readonly keeps: readonly Thing[];
  readonly settles: readonly Look[]; /** What it changes in the lives of its people. */ readonly leaves?: readonly Lasting[];
  /** A viewer's idea, or the town's own doing. */ readonly byViewer: boolean;
  /** The resident whose person had the idea. */ readonly by?: string;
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

export interface TownState extends Lives {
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
  /** How the first twelve have changed, by id. */ readonly makeovers: Readonly<Record<string, Makeover>>;
  /** The houses on Main Street that were painted, by lot. */ readonly repaintings: Readonly<Record<string, Repainting>>;
  readonly weather?: Falling;
  /** The story the whole town is in, once somebody has started one. */ readonly story?: Story;
  /** Stories that are over, the latest last. */ readonly sagas: readonly Past[];
  /** Whose statue stands on the square: that of whoever was unveiled last. */ readonly statue?: { readonly who: string; readonly since: number };
}

/** The street kept itself to itself until somebody could watch. */
const FIRST_SCENE = 13 * HOUR;
const NOTHING_YET: TownState = { time: 0, nextAt: { 0: FIRST_SCENE }, notes: [], log: [], played: {}, mentions: {}, visits: [], feelings: {}, rumours: [], relics: [], newcomers: [], settlers: [], makeovers: {}, repaintings: {}, sagas: [], lives: {}, bonds: {}, asked: [] };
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
/** For taking a scene back out of what it changed. */
const CHANGES_KEPT = 20;

export interface Whereabouts { readonly spot: Spot; readonly pastime: Pastime; /** Seconds they have been at it. */ readonly since: number; readonly walking?: { readonly from: Spot; readonly to: Spot; /** How much of the way is behind them, from 0 to 1. */ readonly share: number; readonly hurried: boolean; /** Too far to run in time, so they are shot out of a cannon. */ readonly flying: boolean }; readonly says?: string }

const routines = new Map<string, readonly Stay[]>();
const staysOf = (resident: Resident, day: number) => {
  const key = `${resident.id}|${day}`;
  let stays = routines.get(key);
  if (!stays) routines.set(key, (stays = routineOf(resident, day)));
  return stays;
};
/** Days have hundreds of stays, and this is asked for everybody all the time. */
const stayAt = (stays: readonly Stay[], time: number) => {
  let [low, high] = [0, stays.length - 1];
  while (low < high) { const middle = Math.ceil((low + high) / 2); if (stays[middle]!.from <= time) low = middle; else high = middle - 1; }
  return low;
};
/** Where somebody's own plans have them. */
const plannedAt = (resident: Resident, time: number): Whereabouts => {
  const stays = staysOf(resident, dayOf(time));
  const now = stayAt(stays, time);
  const [stay, next] = [stays[now]!, stays[now + 1]];
  if (next) {
    const [way, left] = [walkingSeconds(stay.spot, next.spot), next.from - time];
    if (left < way) return { spot: alongTheWay(stay.spot, next.spot, 1 - left / way), pastime: next.pastime, since: time - stay.from, walking: { from: stay.spot, to: next.spot, share: 1 - left / way, hurried: false, flying: false } };
  }
  return { spot: stay.spot, pastime: stay.pastime, since: time - stay.from };
};
export const isUp = (resident: Resident, time: number) => {
  const stays = staysOf(resident, dayOf(time));
  return !isAsleep(stays[stayAt(stays, time)]!);
};
export const everybodyIn = ({ newcomers, settlers, makeovers }: Pick<TownState, "newcomers" | "settlers" | "makeovers">): readonly Resident[] => [...firstTwelve(makeovers), ...settlers, ...newcomers];

/** Where somebody really is: at a scene, on the way there or back, or else where their plans have them. */
export const whereabouts = ({ visits, lives }: Pick<TownState, "visits" | "lives">, resident: Resident, time: number): Whereabouts => {
  const now = placedAt(visits, resident, time);
  const life = Object.hasOwn(lives, resident.id) ? lives[resident.id] : undefined;
  return life ? { ...now, pastime: inCharacter(now, life) } : now;
};
/** What somebody holds stays in their hand, and whatever they always do goes on whenever nobody told them to do something else. */
const inCharacter = ({ pastime, isTold, spot }: Placed, { holds, habit }: Life): Pastime => {
  const kept = holds && !pastime.holds ? { ...pastime, holds } : pastime;
  return habit && !isTold && !spot.inside ? { ...kept, told: habit.told, action: habit.action ?? "stand", mood: habit.mood ?? "delighted", ...(habit.move && { move: habit.move }) } : kept;
};
interface Placed extends Whereabouts { readonly isTold?: boolean }
const placedAt = (visits: readonly Visit[], resident: Resident, time: number): Placed => {
  const visit = visits.findLast(({ who, leaves }) => who === resident.id && leaves <= time);
  if (!visit) return plannedAt(resident, time);
  const { leaves, from, arrives, at, until } = visit;
  const pastime = visit.told?.pastime ?? plannedAt(resident, time).pastime;
  if (time < arrives) { const share = (time - leaves) / (arrives - leaves); return { spot: alongTheWay(from, at, share), pastime, since: time - leaves, walking: { from, to: at, share, ...paceOf(from, at, arrives - leaves) } }; }
  if (time <= until) return { spot: at, pastime, since: time - arrives, isTold: visit.told !== undefined && !isLingering(visit), ...(visit.told?.says && { says: visit.told.says }) };
  const back = plannedAt(resident, until).spot;
  const way = walkingSeconds(at, back);
  if (time >= until + way) return plannedAt(resident, time);
  const home = plannedAt(resident, until + way).spot;
  return { spot: alongTheWay(at, home, (time - until) / way), pastime, since: time - until, walking: { from: at, to: home, share: (time - until) / way, hurried: false, flying: false } };
};
const freeFrom = (state: TownState, resident: Resident) => {
  const last = state.visits.findLast(({ who }) => who === resident.id);
  return last ? last.until + walkingSeconds(last.at, plannedAt(resident, last.until).spot) + 2 : 0;
};

/** A loose half circle, open towards whoever watches. */
const HALF_CIRCLE = [[-1, 0.15], [1, 0], [-2.1, -0.75], [2.15, -0.6], [-3, 0.35], [3.1, 0.3]] as const;
const standingsAround = ({ x, z = 0, beside }: Pick<Scene, "x" | "z" | "beside">, count: number, apart: number): Spot[] => {
  const at = (left: number, out: number): Spot => (beside === undefined ? onGround(left, out) : { x: left, z: out, inside: false, beside });
  return count === 1 ? [at(x, z)] : HALF_CIRCLE.slice(0, count).map(([side, out]) => at(x + side * apart, z + out));
};
/** Nobody walks out on the scene they are in to be in time for the next one. */
const seenThrough = ({ log }: Pick<TownState, "log">, who: string, before: number) => Math.max(0, ...log.filter(({ until, script }) => until <= before && script.cast.includes(who)).map(({ until }) => until));
const withVisits = (state: TownState, scene: Scene, hurried: boolean): readonly Visit[] => {
  const { script, from, until } = scene;
  const spots = standingsAround(scene, script.cast.length, script.things.length ? 1.25 : 0.8);
  const known = everybodyIn(state);
  return script.cast.flatMap((who, i): Visit[] => {
    const resident = known.find(({ id }) => id === who);
    if (!resident) return [];
    const at = spots[i % spots.length]!;
    const latest = from - (hurried ? HURRY : 1);
    const leaves = Math.max(seenThrough(state, who, latest), hurried ? latest : Math.max(state.time, from - 1 - walkingSeconds(whereabouts(state, resident, from - 1).spot, at)));
    return [{ who, leaves, from: whereabouts(state, resident, leaves).spot, arrives: from, at, until }];
  });
};

const shifted = (feelings: TownState["feelings"], changes: readonly Feeling[]) => changes.reduce((all, { who, about, by }) => {
  const key = `${who}>${about}`;
  return { ...all, [key]: Math.min(5, Math.max(-5, (all[key] ?? 0) + by)) };
}, feelings);

const asResident = (look: Look, time: number): Resident => {
  const day = dayOf(time);
  const homes = ["boathouse", "flat", "tower", "cafe"];
  const home = homes[(look.id.length + day) % homes.length]!;
  return { id: look.id, name: nameFrom(look.id), look, job: "newcomer", home, work: home, want: "to stay", known: "Nobody is sure where they came from.", wakes: 7, sleeps: 24 };
};

/** Seconds. Whoever has just been in a scene can still be seen leaving it, from where they stood. */
const LEAVES_WITHIN = 10;
/** Only the last walk somebody has set out on says where they are, and those they have yet to begin. */
const current = (visits: readonly Visit[], time: number): readonly Visit[] => {
  const later = new Set<string>();
  const kept = visits.toReversed().filter(({ who, leaves, until, told }) => { const isOver = later.has(who) ? told !== undefined || until < time - LEAVES_WITHIN : until < time - HOUR; if (leaves <= time) later.add(who); return !isOver; });
  return kept.length === visits.length ? visits : kept.reverse();
};
/** A scene that was planned long ago may bring up one that is forgotten by the time it is played. */
const remembered = (mentions: TownState["mentions"], log: readonly Scene[]): TownState["mentions"] => {
  const ids = new Set(log.map(({ id }) => id));
  const [all, kept] = [Object.entries(mentions), Object.entries(mentions).filter(([key]) => ids.has(key.split(">")[1]!))];
  return kept.length === all.length ? mentions : Object.fromEntries(kept);
};
/** Lets go of what nobody will refer to again, so that a town that has run for weeks is as quick as a new one. */
const trimmed = (all: TownState): TownState => {
  const state = { ...all, visits: current(all.visits, all.time), mentions: remembered(all.mentions, all.log) };
  const { log, rumours, relics, time } = state;
  const notes = state.notes.length > NOTES_KEPT || (state.notes[0] && time - state.notes[0].at > LOG_KEPT) ? state.notes.slice(-NOTES_KEPT).filter(({ at }) => time - at < LOG_KEPT) : state.notes;
  if (!log[0] || (log.length <= SCENES_KEPT && time - log[0].until < LOG_KEPT)) return notes === state.notes ? state : { ...state, notes };
  const needed = new Set([...rumours.map(({ scene }) => scene), ...relics.map(({ scene }) => scene), ...new Map(log.map(({ form, id }) => [form, id])).values(), ...log.filter(({ byViewer }) => byViewer).slice(-IDEAS_KEPT).map(({ id }) => id)]);
  const kept = log.filter(({ id, until }, i) => until > time || (i >= log.length - SCENES_KEPT && time - until < LOG_KEPT) || needed.has(id));
  if (kept.length === log.length) return { ...state, notes };
  return { ...state, notes, log: kept, mentions: remembered(state.mentions, kept) };
};
const countedUp = (counts: Readonly<Record<string, number>>, key: string) => ({ ...counts, [key]: (counts[key] ?? 0) + 1 });

/** What a scene changed for good. Whatever happened to somebody's own character in another person's idea ends with the scene. */
const madeOver = (state: TownState, scene: Scene): Pick<TownState, "makeovers" | "newcomers" | "settlers" | "repaintings"> => {
  const { script, by, id: from } = scene;
  const scenes = (earlier: { readonly scenes: readonly string[] } | undefined) => [...(earlier?.scenes ?? []), from].slice(-CHANGES_KEPT);
  if (!script.steps.some(({ kind }) => kind === "wear" || kind === "become" || kind === "paint")) return state;
  const after = (one: Resident) => asPlayed(script, one).person;
  const remade = firstTwelve(state.makeovers).flatMap((one) => { const { look, name, job } = after(one); return look === one.look && name === one.name && job === one.job ? [] : [[one.id, { look, name, job, scenes: scenes(state.makeovers[one.id]) }] as const]; });
  const painted = repaintedIn(state, script);
  const lots = LOTS.flatMap(({ id }) => { const house = painted.get(id); return house ? [[id, { house, scenes: scenes(state.repaintings[id]) }] as const] : []; });
  return {
    makeovers: remade.length ? { ...state.makeovers, ...Object.fromEntries(remade) } : state.makeovers, newcomers: state.newcomers.map(after),
    /** What kind of creature somebody is stays, as does their name. */
    settlers: by ? state.settlers.map((one) => (one.id === by ? { ...one, look: { ...after(one).look, species: one.look.species, madeOf: one.look.madeOf }, job: after(one).job, house: painted.get(one.home) ?? one.house } : one)) : state.settlers,
    repaintings: lots.length ? { ...state.repaintings, ...Object.fromEntries(lots) } : state.repaintings,
  };
};
/** Nobody's own character can be given a habit, a debt or a spouse by somebody else. The deeds see to that themselves. */
const permitted = ({ settlers }: Pick<TownState, "settlers">, { leaves = [], by, form }: Scene): readonly Lasting[] => {
  if (form === "deed") return leaves;
  const isTheirs = (who: string) => who === by || !settlers.some(({ id }) => id === who);
  return leaves.filter((one) => (one.kind === "bond" ? isTheirs(one.a) && isTheirs(one.b) : isTheirs(one.who)));
};
/** Whoever has left town is nothing to anybody any more. */
const left = ({ statue, ...town }: TownState, who: string): TownState => ({ ...forgotten(town, who), feelings: Object.fromEntries(Object.entries(town.feelings).filter(([pair]) => !pair.split(">").includes(who))), ...(statue && statue.who !== who && { statue }) });
/** The favours it helps with, and what is written down about that. */
const withGains = (town: TownState, who: string, { id, until }: Pick<Scene, "id" | "until">, feat: Feat): TownState => {
  const { town: next, gains } = furthered(town, who, feat);
  const signed = gains.filter(({ isSigned }) => isSigned);
  const nameOf = (one: string) => everybodyIn(town).find((other) => other.id === one)!.name;
  return signed.length ? { ...next, notes: [...next.notes, ...signed.map(({ favour }): Note => ({ id: `${id}-${favour.who}`, at: until, who: [who, favour.who], told: `${nameOf(favour.who)} signed for a statue of ${nameOf(who)}` }))] } : next;
};
const featOf = (life: Pick<Life, "done">, { deed, found, form, script: { cast } }: Scene): Feat => {
  const isNewFind = [found, deedCalled(deed ?? "")?.group === "passing" ? deed : undefined].some((find) => find && !life.done[find]);
  return { names: [...(deed ? [deed] : []), ...(form === "talk" ? [CHAT] : []), ...(isNewFind ? [FIND] : [])], ...(cast[1] && { with: cast[1] }) };
};
/** The state once a scene has run its course. */
const lived = (before: TownState, scene: Scene): TownState => {
  const isNew = scene.deed !== undefined && scene.by !== undefined && isFirstTime(lifeOf(before, scene.by), scene.deed);
  const changed = afterwards(before, [...permitted(before, scene), ...(isNew ? [{ kind: "coins", who: scene.by!, by: PAYS_FIRST_TIME } as const] : [])], { id: scene.id, time: scene.until });
  const counted = scene.deed && scene.by ? countedDeed(changed, scene.by, scene.deed, deedCalled(scene.deed)?.paysEvery ? scene.until : undefined) : changed;
  const story = before.story && helpedBy(before.story, scene);
  const known = [scene.found, scene.form === "talk" ? CHAT : undefined, story !== before.story ? "story" : undefined].reduce((town, what) => (what && scene.by ? countedDeed(town, scene.by, what) : town), counted);
  const state = scene.by && known.settlers.some(({ id }) => id === scene.by) ? withGains(known, scene.by, scene, featOf(lifeOf(before, scene.by), scene)) : known;
  const kept = scene.keeps.map((thing, i): Relic => ({ thing, x: scene.x + i * 1.4, since: scene.until, scene: scene.id }));
  const heard = state.rumours.map((rumour) => (scene.because.includes(rumour.scene) && scene.form === "gossip" ? { ...rumour, told: rumour.told + 1, knownTo: [...new Set([...rumour.knownTo, ...scene.script.cast])], last: scene.until } : rumour));
  const fresh: Rumour[] = scene.whispers.length ? [{ scene: scene.id, told: 0, knownTo: scene.script.cast, last: scene.until }] : [];
  const settling = scene.settles.filter(({ id }) => !everybodyIn(state).some((one) => one.id === id)).map((look) => asPlayed(scene.script, asResident(look, scene.until)).person);
  const changes = madeOver(state, scene);
  const seen: Visit[] = settling.map(({ id }) => { const at = { x: scene.x + 2.2, z: 0, inside: false }; return { who: id, leaves: scene.until - 1, from: at, arrives: scene.until - 1, at, until: scene.until }; });
  const newcomers = [...changes.newcomers, ...settling];
  const after: TownState = {
    ...state, ...changes, visits: [...state.visits, ...seen], weather: weatherOf(scene) ?? (state.weather && state.weather.until > scene.until ? state.weather : undefined),
    played: countedUp(state.played, scene.form),
    mentions: scene.because.reduce((all, about) => countedUp(all, `${scene.form}>${about}`), state.mentions),
    feelings: shifted(state.feelings, scene.feelings),
    relics: [...state.relics.filter(({ since }) => scene.until - since < RELIC_LASTS), ...kept].slice(-RELICS_KEPT),
    rumours: [...heard, ...fresh].slice(-RUMOURS_KEPT),
    newcomers: newcomers.slice(-NEWCOMERS_KEPT),
    ...(story && { story }), ...(scene.deed === UNVEILING && scene.by && { statue: { who: scene.by, since: scene.until } }),
  };
  return newcomers.slice(0, -NEWCOMERS_KEPT).reduce((town, { id }) => left(town, id), after);
};

const committed = (state: TownState, scene: Scene, hurried: boolean): TownState => ({ ...state, log: [...state.log, scene], visits: [...state.visits, ...withVisits(state, scene, hurried)] });

const sceneFrom = (sketch: Sketch, id: string, from: number, x: number, byViewer: boolean): Scene =>
  ({ ...sketch, id, from, until: from + lengthOf(sketch.script.steps), x, byViewer });

/** Drops what the town was up to where somebody else decides, and frees its people. */
const interrupted = (state: TownState, from: number, isInTheWay: (scene: Scene) => boolean, isOver: (scene: Scene) => boolean = ({ byViewer }) => !byViewer): TownState => {
  const cut = state.log.filter((scene) => scene.until > from && isOver(scene) && isInTheWay(scene)).map(({ id }) => id);
  if (!cut.length) return state;
  const people = new Set(state.log.filter(({ id }) => cut.includes(id)).flatMap(({ script }) => script.cast));
  const others = state.log.filter((scene) => scene.until > from && !cut.includes(scene.id));
  /** Where people stand in the scenes that go on stays as it is, and so does their way there. */
  const goesOn = ({ who, until, told }: Visit) => others.some((scene) => scene.script.cast.includes(who) && until === (told ? scene.from : scene.until));
  const cutShort = (visit: Visit): readonly Visit[] => {
    const resident = everybodyIn(state).find(({ id }) => id === visit.who);
    if (!resident || visit.leaves > from) return [];
    return [visit.arrives >= from ? { ...visit, arrives: from, at: whereabouts(state, resident, from).spot, until: from } : { ...visit, until: from }];
  };
  return {
    ...state, log: state.log.filter(({ id }) => !cut.includes(id)),
    visits: state.visits.flatMap((visit) => (people.has(visit.who) && visit.until > from && !goesOn(visit) ? cutShort(visit) : [visit])),
  };
};

const middleOf = (state: TownState, cast: readonly string[], time: number) => {
  const xs = everybodyIn(state).filter(({ id }) => cast.includes(id)).map((resident) => whereabouts(state, resident, time).spot.x).sort((a, b) => a - b);
  const x = xs[Math.floor(xs.length / 2)] ?? LENGTH / 2;
  return within(stretchAt(x), x, 5);
};

/** How far an ordinary scene reaches to each side. */
const ROOM = 6.5;
const APART = 2 * ROOM;
export const MOST_IDEAS_AT_ONCE = 6;
type Ground = Pick<Scene, "x" | "z" | "room">;
/** Two scenes that would stand in each other's way. */
const isClose = (a: Ground, b: Ground) => Math.hypot(a.x - b.x, (a.z ?? 0) - (b.z ?? 0)) < (a.room ?? ROOM) + (b.room ?? ROOM);
const sharesPeople = (scene: Scene, script: Script) => scene.script.cast.some((who) => script.cast.includes(who));
/** Ideas and chapters that are being played, or are waiting to be. */
const booked = ({ log, time }: Pick<TownState, "log" | "time">) => log.filter((scene) => scene.byViewer && scene.until > time);

/** The spot nearest to where it was wanted that nobody has booked, on the same ground. */
const freeSpot = (wanted: number, bookings: readonly Scene[]) => {
  const spots = [0, 1, -1, 2, -2, 3, -3].map((k) => wanted + k * APART).filter((x) => isOnSquare(x) === isOnSquare(wanted) && (isOnSquare(x) || stretchAt(x) === stretchAt(wanted)) && within(stretchAt(x), x, 5) === x);
  return spots.find((x) => !bookings.some((scene) => isClose(scene, { x }))) ?? wanted;
};
/** Nobody's name is changed by somebody else, and a person's own character keeps its name for good. */
const respectful = ({ settlers }: TownState, script: Script, by: string | undefined): Script => {
  if (!script.steps.some(({ kind }) => kind === "become")) return script;
  const isSomebodys = (who: string) => settlers.some(({ id }) => id === who);
  return { ...script, steps: script.steps.flatMap((step) => (step.kind !== "become" || !isSomebodys(step.who) ? [step] : step.who === by && step.job ? [{ kind: "become" as const, who: step.who, job: step.job }] : [])) };
};
const played = (state: TownState, idea: Extract<TownEvent, { kind: "idea" }>["idea"]): TownState => {
  const bookings = booked(state);
  const script = respectful(state, idea.script, idea.by);
  const { where, ...told } = idea;
  const place = placeCalled(where);
  const wanted = place?.spot.x ?? LOTS.find(({ id }) => id === where)?.x ?? idea.x ?? middleOf(state, script.cast, state.time);
  const ground = place ? { x: wanted, z: place.spot.z } : { x: freeSpot(within(stretchAt(wanted), wanted, 5), bookings) };
  const lasts = lengthOf(script.steps);
  let from = Math.max(idea.from, ...bookings.filter((scene) => isClose(scene, ground) || sharesPeople(scene, script)).map(({ until }) => until + 2));
  for (;;) {
    const atOnce = bookings.filter((scene) => scene.form === "idea" && scene.from < from + lasts && scene.until > from);
    if (atOnce.length < MOST_IDEAS_AT_ONCE) break;
    from = Math.min(...atOnce.map(({ until }) => until)) + 1;
  }
  const town = interrupted(state, state.time, (scene) => isClose(scene, ground) || sharesPeople(scene, script));
  return committed(town, { ...sceneFrom({ ...told, script, form: "idea", because: [] }, idea.id, from, ground.x, true), ...ground, ...(place && { place: place.id }) }, true);
};

/** People need a moment to get to the square. */
export const GATHERING = 18;
const AUDIENCE = 14;
/** The audience stands in two wings and behind, so that nobody blocks the view. */
const seatOf = (i: number): Spot => { const [row, side] = [Math.floor(i / 2) % 4, i % 2 ? 1 : -1]; return onGround(SQUARE.x + side * (6 + (i % 3) * 1.4 + Math.floor(i / 8) * 1.2), 2.6 - row * 1.8); };
const WATCHING: Pastime = { action: "stand", mood: "delighted", told: "is watching what happens on the square" };
const gathered = (state: TownState, scene: Scene): TownState => {
  const isFree = (one: Resident) => isUp(one, scene.from) && !scene.script.cast.includes(one.id) && freeFrom(state, one) <= state.time;
  const audience = everybodyIn(state).filter(isFree).map((one) => ({ one, spot: whereabouts(state, one, state.time).spot })).sort((a, b) => Math.abs(a.spot.x - scene.x) - Math.abs(b.spot.x - scene.x)).slice(0, AUDIENCE);
  const coming = audience.map(({ one, spot }, i): Visit => { const at = seatOf(i); return { who: one.id, leaves: state.time, from: spot, arrives: Math.min(scene.from - 1, state.time + walkingSeconds(spot, at, true)), at, until: scene.until + 20 + i * 2, told: { pastime: WATCHING } }; });
  return { ...state, visits: [...state.visits, ...coming] };
};
const continued = (story: Story | undefined, chapter: Chapter, from: number, until: number): Story => {
  const fresh = { saga: chapter.saga, title: chapter.sagaTitle, of: chapter.of, now: chapter, from, until, votes: {} };
  if (story?.saga !== chapter.saga) return { ...fresh, before: [] };
  const { now, votes } = story;
  const [chosen, task] = [chosenIn(story), taskNow(story)];
  return { ...fresh, before: [...story.before, { id: now.id, number: now.number, heading: now.heading, told: now.draft.told, ...(chosen && { chosen: now.choices[chosen.choice]!.label, votes: Object.keys(votes).length }), ...(task && { task: { label: task.label, done: task.done, isDone: task.isDone } }) }] };
};
const nextChapter = (state: TownState, chapter: Chapter): TownState => {
  const { draft } = chapter;
  const script = respectful(state, draft.script, undefined);
  const inTheWay = booked(state).filter((scene) => isClose(scene, SQUARE) || sharesPeople(scene, script));
  const from = Math.max(state.time + GATHERING, ...inTheWay.map(({ until }) => until + 2));
  const town = interrupted(state, state.time, (scene) => isClose(scene, SQUARE) || sharesPeople(scene, script));
  const { story } = state;
  /** Whoever a chapter brings along may live here since an earlier one. */
  const isBrought = (one: Resident) => script.newcomers.some(({ id }) => id === one.id);
  const earlier = story?.saga === chapter.saga && state.log.some(({ id }) => id === story.now.id) ? [story.now.id] : [];
  const scene = sceneFrom({ ...draft, script, form: "chapter", because: earlier }, chapter.id, from, SQUARE.x, true);
  const isNewSaga = story && story.saga !== chapter.saga;
  const local = { ...town, newcomers: town.newcomers.filter((one) => !isBrought(one)) };
  return {
    ...committed(gathered(local, scene), scene, true), story: continued(story, chapter, scene.from, scene.until),
    sagas: isNewSaga ? [...state.sagas, { title: story.title, ended: story.now.draft.told, chapters: chaptersOf(story) }].slice(-SAGAS_KEPT) : state.sagas,
  };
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

const withoutOne = (counts: Readonly<Record<string, number>>, who: string) => Object.fromEntries(Object.entries(counts).filter(([one]) => one !== who));
/** Gone for good, along with whatever they were part of. */
const movedOut = (state: TownState, who: string): TownState => {
  const town = interrupted(state, state.time, ({ script }) => script.cast.includes(who));
  const without = <T extends { readonly script: Script }>(scene: T) => !scene.script.cast.includes(who);
  const name = state.settlers.find(({ id }) => id === who)?.name;
  return { ...unsaid(left(town, who), name ? [name] : []), settlers: town.settlers.filter(({ id }) => id !== who), visits: town.visits.filter((visit) => visit.who !== who), log: town.log.filter((scene) => scene.until <= town.time || without(scene)), notes: town.notes.filter((note) => !note.who.includes(who)), ...(town.story && { story: { ...town.story, votes: withoutOne(town.story.votes, who), ...(town.story.helped && { helped: withoutOne(town.story.helped, who) }) } }) };
};

const ORDERED_FOR = 75;
const STAYS_PUT_FOR = 300;
/** Nobody waits longer than this for their own character. Whoever has further to go is shot there. */
const LONGEST_WALK = 9;
/** Seconds until somebody who was sent somewhere is there. */
export const onTheWayFor = (from: Spot, to: Spot) => Math.min(LONGEST_WALK, walkingSeconds(from, to, true));
/** Somebody who has just been told to do something gets this long to do it before anybody can draw them into a scene. */
const LEFT_ALONE_FOR = 20;
/** Everybody finds their own spot in front of a sign. */
const atSign = (choice: number, who: string): Spot => { const [post, chance] = [SIGNPOSTS[choice]!, chanceFor("sign", choice, who)]; return onGround(post.x + chance.between(-3, 3), post.z + chance.between(1.2, 4.4)); };
/** One person alone needs little room, and two a bit more. */
const [ALONE, TOGETHER] = [1.5, 2.6];
/** Metres between two who need not go anywhere to do something with each other. */
const SIDE_BY_SIDE = 2.2;
/** So long, they stay about where a deed left them. */
const LINGERS_FOR = 45;
const WAITING: Pastime = { action: "look-up", mood: "calm", told: "is waiting for their turn" };
const LINGERING: Pastime = { action: "look-up", mood: "happy", told: "is catching their breath" };
/** Told by its words, because a town read from a copy has a pastime of its own. */
const isLingering = ({ told }: Visit) => told?.pastime.told === LINGERING.told;
/** Nobody waits longer than this for somebody who is busy, or for a place that is taken. */
const PATIENCE = 45;
/** So much can one person do with somebody else's character, and say to it, before that character is left in peace. */
const [MOST_DEEDS_WITH, MOST_WORDS_WITH, PESTERED_WITHIN] = [4, 12, 10 * MINUTE];
const isPestered = (town: TownState, by: string, them: string, most: number, isMeant: (scene: Scene) => boolean) => town.settlers.some(({ id }) => id === them) && town.log.filter((scene) => scene.by === by && scene.script.cast.includes(them) && town.time - scene.from < PESTERED_WITHIN && isMeant(scene)).length >= most;
const isTalk = ({ form }: Scene) => form === "talk";
/** What a scene of one or two people begins with, whoever wrote it. */
interface Staging { readonly id: string; /** Whose person asked for it. */ readonly by: Resident; readonly cast: readonly Resident[]; readonly ground: Spot; /** Where each of them is, if they stay there. */ readonly marks?: readonly Spot[]; readonly room: number; readonly place?: PlaceId; readonly deed?: string; /** When whoever asked for it can set out. */ readonly start: number; /** When it begins. */ readonly from: number }
type Written = Omit<Enacted, "play"> & { readonly form: string; readonly steps: readonly Step[] };
const stagedFor = (town: TownState, { id, by, cast, ground, marks, room, place, deed, start, from }: Staging, { steps, things = [], title, told, whispers = [], feelings = [], leaves, form, found }: Written): TownState => {
  const sketch: Sketch = { title, form, told, whispers, feelings, because: [], keeps: [], settles: [], script: { cast: cast.map((one) => one.id), newcomers: [], things, steps } };
  const scene: Scene = { ...sceneFrom(sketch, id, from, ground.x, true), z: ground.z, ...(ground.beside !== undefined && { beside: ground.beside }), room, by: by.id, ...(leaves && { leaves }), ...(place && { place }), ...(deed && { deed }), ...(found && { found }) };
  const clear = interrupted(town, town.time, (one) => one.until > from && (sharesPeople(one, sketch.script) || (cast.length > 1 && isClose(one, scene))));
  const spots = marks ?? standingsAround(scene, cast.length, 0.8);
  const coming = cast.flatMap((one, i): Visit[] => {
    const at = spots[i]!;
    if (one.id !== by.id) {
      const leavesAt = Math.max(town.time, from - LONGEST_WALK, seenThrough(clear, one.id, from));
      const sets = Math.max(leavesAt, from - walkingSeconds(whereabouts(clear, one, leavesAt).spot, at, true));
      return [{ who: one.id, leaves: sets, from: whereabouts(clear, one, sets).spot, arrives: from, at, until: scene.until }];
    }
    /** Whoever asked for it sets out at once, and waits there. */
    const { spot } = whereabouts(clear, one, start);
    const arrives = Math.min(from, start + onTheWayFor(spot, at));
    const waits: Visit = { who: one.id, leaves: start, from: spot, arrives, at, until: from, told: { pastime: WAITING } };
    return [waits, { who: one.id, leaves: from, from: at, arrives: from, at, until: scene.until }, { who: one.id, leaves: scene.until, from: at, arrives: scene.until, at, until: scene.until + LINGERS_FOR, told: { pastime: LINGERING } }];
  });
  return { ...clear, log: [...clear.log, scene], visits: [...clear.visits, ...coming] };
};
/** When somebody can be drawn into something: once the scene they are in is over, and once they have done what they were just told to. */
const freeAt = (town: TownState, who: string) => {
  const visit = town.visits.findLast((one) => one.who === who && one.leaves <= town.time);
  return Math.max(town.time, ...booked(town).filter(({ script }) => script.cast.includes(who)).map(({ until }) => until + 0.5), visit?.told && !isLingering(visit) ? Math.min(visit.until, visit.arrives + LEFT_ALONE_FOR) : 0);
};
/** Whoever is meant, or else somebody who is about: the person they are promised to for a wedding, or the nearest. */
const partnerFor = (town: TownState, resident: Resident, other: string | undefined, isFeast: boolean, { x, z }: Spot): Resident | undefined => {
  const everybody = everybodyIn(town).filter(({ id }) => id !== resident.id);
  if (other) return everybody.find(({ id }) => id === other);
  const engaged = isFeast && bondsOf(town, resident.id).find(({ kind }) => kind === "engaged");
  if (engaged) return everybody.find(({ id }) => id === engaged.other);
  const awake = everybody.filter((one) => isUp(one, town.time)).map((one) => ({ one, spot: whereabouts(town, one, town.time).spot }));
  return awake.sort((a, b) => Number(a.spot.inside) - Number(b.spot.inside) || Math.hypot(a.spot.x - x, a.spot.z - z) - Math.hypot(b.spot.x - x, b.spot.z - z))[0]?.one;
};
const chanceOf = (id: string) => chanceFor("deed", id);
/** What the town made up for itself gives way to what a person asks for. */
const givingWay = (town: TownState, start: number, isInTheWay: (scene: Scene) => boolean) => interrupted(town, town.time, (scene) => scene.until > start && isInTheWay(scene));
/** The two of them together, wherever the other one is, or at a place that takes two. */
const together = (before: TownState, id: string, resident: Resident, other: Resident, start: number, write: () => Written, { place, deed, isFeast = false }: { readonly place?: PlaceId; readonly deed?: string; readonly isFeast?: boolean } = {}): TownState | undefined => {
  const free = givingWay(before, start, ({ script }) => script.cast.includes(other.id));
  const meets = Math.max(start, freeAt(free, other.id));
  const { spot } = whereabouts(free, resident, start);
  const known = placeCalled(place);
  const there = isFeast ? onGround(SQUARE.x, 0) : known ? onGround(known.spot.x, known.spot.z) : inTheOpen(whereabouts(free, other, meets).spot);
  /** Two who already stand together do it right there. */
  const areTogether = !known && !isFeast && !spot.inside && Math.hypot(there.x - spot.x, there.z - spot.z) < SIDE_BY_SIDE;
  const middle = areTogether ? inTheOpen({ ...spot, ...there, x: (there.x + spot.x) / 2, z: (there.z + spot.z) / 2 }) : there;
  const ground = known || isFeast || middle.beside !== undefined ? middle : { ...middle, x: within(stretchAt(middle.x), middle.x, 2) };
  const room = isFeast ? ROOM : TOGETHER;
  const town = givingWay(free, start, (scene) => isClose(scene, { ...ground, room }));
  const arrives = start + onTheWayFor(spot, ground) + 0.4;
  const inTheWay = booked(town).filter((scene) => isClose(scene, { ...ground, room }) && !scene.script.cast.includes(resident.id));
  const from = Math.max(arrives, meets, ...inTheWay.map(({ until }) => until + 0.5)) + (isFeast ? GATHERING : 0);
  if (from - town.time > PATIENCE + (isFeast ? GATHERING : 0)) return undefined;
  const next = stagedFor(town, { id, by: resident, cast: [resident, other], ground, ...(areTogether && { marks: [spot, there] }), room, place, deed, start, from }, write());
  const scene = next.log.at(-1)!;
  return isFeast ? gathered(next, scene) : next;
};
const alone = (before: TownState, id: string, resident: Resident, start: number, written: Written, place?: PlaceId, deed?: string): TownState | undefined => {
  const known = placeCalled(place);
  const town = known ? givingWay(before, start, (scene) => isClose(scene, { ...onGround(known.spot.x, known.spot.z), room: ALONE })) : before;
  const { spot } = whereabouts(town, resident, start);
  /** Without a place of its own, it is done right where they stand. */
  const ground = known ? onGround(known.spot.x, known.spot.z) : inTheOpen(spot);
  const free = known ? Math.max(start, ...booked(town).filter((scene) => isClose(scene, { ...ground, room: ALONE }) && !scene.script.cast.includes(resident.id)).map(({ until }) => until + 0.5)) : start;
  const from = Math.max(free, start + onTheWayFor(spot, ground) + 0.1);
  return from - town.time > PATIENCE ? undefined : stagedFor(town, { id, by: resident, cast: [resident], ground, room: ALONE, place, deed, start, from }, written);
};
const acted = ({ play: written, ...made }: Enacted): Written => ({ ...made, form: "deed", steps: play(written) });
/** Seconds. Deeds that follow each other this closely belong together. */
const ONE_AFTER_ANOTHER = 90;
/** The deeds somebody asked for that have only just ended, the latest last. */
export const justDid = ({ log }: Pick<TownState, "log">, who: string, start: number) => log.flatMap(({ by, deed, until }) => (by === who && deed && until <= start + 0.5 && start - until < ONE_AFTER_ANOTHER ? [deed] : []));
const enacted = (town: TownState, id: string, resident: Resident, start: number, deed: Deed, { other, always = false }: { readonly other?: string; readonly always?: boolean }): TownState | undefined => {
  const them = deed.needs === "somebody" ? partnerFor(town, resident, other, Boolean(deed.isFeast), whereabouts(town, resident, start).spot) : undefined;
  const isSomebodys = town.settlers.some((one) => one.id === them?.id);
  if (them && isPestered(town, resident.id, them.id, MOST_DEEDS_WITH, (scene) => !isTalk(scene))) return alone(town, id, resident, start, acted(enoughForNow({ me: resident, them, chance: chanceOf(id) })));
  const made = enactedBy(deed, { me: resident, them, isSomebodys, always, town, time: start, chance: chanceOf(id), before: justDid(town, resident.id, start), place: deed.place ?? placeAt(whereabouts(town, resident, start).spot)?.id, weather: weatherAt(town, start)?.weather });
  if (!made) return undefined;
  const counts = made.isInVain ? undefined : deed.id;
  return them ? together(town, id, resident, them, start, () => acted(made), { place: deed.place, deed: counts, isFeast: deed.needs === "somebody" && deed.isFeast && !made.isInVain }) : alone(town, id, resident, start, acted(made), deed.place, counts);
};
/** What they are at by themselves is dropped for whatever comes next. */
const isOwnTurn = ({ form, script }: Scene, who: string) => form === "deed" && script.cast.length === 1 && script.cast[0] === who;
/** So long, whoever was walked somewhere by hand is taken to stay there. Pages say it again before that. */
const STAYS_WHERE_WALKED = 300;
/** People who are walked by hand are where their owners have them, whatever the town had in mind for them. */
const stoodAt = (town: TownState, stood: readonly Stood[]): TownState => stood.reduce((before, { who, left: leftAt, ...ground }) => {
  if (!before.settlers.some(({ id }) => id === who)) return before;
  const { time } = before;
  const free = interrupted(before, time, ({ by, from, script }) => script.cast.includes(who) && (by === undefined || from < leftAt), () => true);
  if (free.log.some(({ from, until, script }) => from <= time && time < until && script.cast.includes(who))) return free;
  const at: Spot = { ...ground, inside: false };
  return { ...free, visits: [...free.visits.filter((visit) => visit.who !== who || visit.leaves < time), { who, leaves: time, from: at, arrives: time, at, until: time + STAYS_WHERE_WALKED }] };
}, town);
/** What nobody has to stop for. */
const DONE_IN_PASSING: ReadonlySet<Order["do"]> = new Set(["wear", "build", "buy", "sprint", "sock"]);
/** Whoever is in the middle of a scene with others finishes it first. Anything the town had planned for them is dropped. */
const ordered = (before: TownState, id: string, who: string, order: Order): TownState => {
  const resident = before.settlers.find((one) => one.id === who);
  if (!resident) return before;
  /** Something else that others have in mind for them can wait, or else they would never get to do anything themselves. */
  const isInMind = ({ from, by, form, script }: Scene) => from > before.time && by !== who && (form === "deed" || form === "talk") && script.cast.includes(who);
  const stopped = DONE_IN_PASSING.has(order.do) ? before : interrupted(before, before.time, (scene) => isOwnTurn(scene, who) || isInMind(scene), () => true);
  const town = interrupted(stopped, before.time, ({ from, script }) => from > before.time && script.cast.includes(who));
  const { time } = town;
  const remade = (change: Partial<Resident>, told: string): TownState => ({ ...town, settlers: town.settlers.map((one) => (one.id === who ? { ...one, ...change } : one)), notes: [...town.notes, { id, at: time, who: [who], told: `${resident.name} ${told}` }] });
  if (order.do === "wear") return withGains(remade({ look: { ...changed(resident.look, order.change), species: resident.look.species, madeOf: resident.look.madeOf } }, "changed clothes"), who, { id, until: time }, { names: [WEAR] });
  if (order.do === "build") return resident.house ? remade({ house: { ...resident.house, ...order.change } }, "did up the house") : town;
  if (order.do === "buy") {
    const [ware, life] = [wareCalled(order.ware), lifeOf(town, who)];
    if (life.owns?.includes(ware.id) || life.coins < ware.price) return before;
    return withGains(bought(remade(ware.wears ? { look: { ...changed(resident.look, ware.wears), species: resident.look.species, madeOf: resident.look.madeOf } } : {}, `bought ${ware.called}`), who, ware), who, { id, until: time }, { names: [BUY] });
  }
  const recorded = (next: TownState, feat: string, told: string) => withGains({ ...next, notes: [...next.notes, { id, at: time, who: [who], told: `${resident.name} ${told}` }] }, who, { id, until: time }, { names: [feat] });
  if (order.do === "sprint") {
    const run = sprinted(town, { who, pace: powersOf(lifeOf(town, who).owns, resident.look.garments).pace }, order.seconds, time);
    return run ? recorded(run.town, SPRINT, `ran to the flag and back in ${inSeconds(order.seconds)}${run.isRecord ? ", faster than anybody before" : ""}`) : town;
  }
  if (order.do === "sock") {
    const picked = pickedUp(town, who, order, time);
    return picked ? recorded(picked.town, SOCK, picked.found === SOCKS_A_DAY ? "found the last golden sock of the day" : "found a golden sock") : town;
  }
  const start = Math.max(time, ...town.log.filter(({ until, script }) => until > time && script.cast.includes(who)).map(({ until }) => until));
  const { spot } = whereabouts(town, resident, start);
  const noted = (told: string, others: readonly string[] = []) => [...town.notes, { id, at: start, who: [who, ...others], told: `${resident.name} ${told}` }];
  const sent = (at: Spot, stays: number, told: Told, note: string): TownState => {
    const arrives = start + Math.min(LONGEST_WALK, walkingSeconds(spot, at, true));
    return { ...town, visits: [...town.visits, { who, leaves: start, from: spot, arrives, at, until: arrives + stays, told }], notes: noted(note) };
  };
  /** Nobody can be seen doing anything behind a door. */
  const outside = inTheOpen(spot);
  const waiting = (told: string) => sent(outside, ORDERED_FOR, { pastime: { action: "wave", mood: "happy", told: `is ${told}` } }, `was ${told}`);
  switch (order.do) {
    case "go": {
      const at = believed(order);
      const [there, last] = [`went to ${placeNear(at)}`, town.notes.findLast((note) => note.who.includes(who))];
      const walked = sent(at, STAYS_PUT_FOR, { pastime: { action: "stand", mood: "happy", told: "is having a look around" } }, there);
      /** Whoever is steered goes a few metres at a time, and all of it is one walk. */
      return last?.told === `${resident.name} ${there}` ? { ...walked, notes: town.notes } : walked;
    }
    case "vote": {
      const { story } = town;
      const choice = story?.now.choices[order.choice];
      if (!story || !choice || time < story.until || time > story.now.closes) return town;
      const at = sent(atSign(order.choice, who), Math.max(5, story.now.closes - start), { pastime: { action: "cheer", mood: "proud", told: `is for “${choice.label}”` } }, `went to stand at “${choice.label}”`);
      return { ...at, story: { ...story, votes: { ...story.votes, [who]: order.choice } } };
    }
    case "act": return sent(outside, ORDERED_FOR, { pastime: { action: order.action, mood: order.mood, told: "is in a mood of their own" } }, `could be seen to ${order.action.replaceAll("-", " ")}`);
    case "say": return sent(outside, readingSeconds(order.text) + 1.5, { pastime: { action: "talk", mood: order.mood, told: "is saying something" }, says: order.text }, `said: ${order.text}`);
    case "rest": return { ...town, visits: town.visits.flatMap((visit) => (visit.who === who && visit.told && visit.until > start ? (visit.arrives >= start ? [{ ...visit, arrives: start, at: spot, until: start }] : [{ ...visit, until: start }]) : [visit])) };
    case "deed": {
      const deed = deedCalled(order.deed);
      return deed ? enacted(town, id, resident, start, deed, order) ?? waiting("waiting for their turn") : town;
    }
    case "answer": {
      const asked = town.asked.find((one) => one.who === order.other && one.to === who && one.until > time);
      const [asker, deed] = [everybodyIn(town).find((one) => one.id === order.other), deedCalled(asked?.deed ?? "")];
      if (!asked || !asker || deed?.needs !== "somebody" || !deed.answered) return town;
      const { answered } = deed;
      return together(town, id, resident, asker, start, () => acted(answered({ me: asker, them: resident, isSomebodys: true, town, chance: chanceOf(id) }, order.yes))) ?? waiting(`looking for ${asker.name}`);
    }
    case "chat": case "talk": case "meet": {
      const other = everybodyIn(town).find((one) => one.id === order.other && one.id !== who);
      const chat = order.do === "chat" ? chatCalled(order.chat) : undefined;
      if (!other || (order.do === "chat" && !chat)) return town;
      const isTalking = order.do !== "meet";
      if (isPestered(town, who, other.id, isTalking ? MOST_WORDS_WITH : MOST_DEEDS_WITH, (scene) => isTalk(scene) === isTalking)) return alone(town, id, resident, start, acted(enoughForNow({ me: resident, them: other, chance: chanceOf(id) }))) ?? town;
      const write = (): Written | undefined => {
        const spoken = (warmth: number, steps: readonly Step[]): Written => ({ title: `A word with ${shortName(other.name)}`, told: `${resident.name} had a word with ${other.name}`, form: "talk", feelings: warmth ? [{ who: other.id, about: who, by: warmth }] : [], steps });
        if (chat) { const { steps, warmth } = chatted(chat, { me: resident, them: other, life: lifeOf(town, who), feelings: town.feelings[`${other.id}>${who}`] ?? 0, chance: chanceFor("chat", id) }, new Set(saidBetween(town, who, other.id).map(({ text }) => text))); return spoken(warmth, steps); }
        if (order.do === "talk") return spoken(order.warmth, [{ kind: "say", who, text: order.text, mood: order.mood }, { kind: "say", who: other.id, text: order.reply, mood: order.feels }]);
        const sketch = writeScene({ town, free: [resident, other], time: start, chance: chanceFor("meeting", id) }, true);
        return sketch && { ...sketch, things: sketch.script.things, steps: sketch.script.steps };
      };
      const written = write();
      const met = written && together(town, id, resident, other, start, () => written);
      return met ? { ...met, notes: noted(`went to see ${other.name}`, [other.id]) } : waiting(`looking for ${other.name}`);
    }
  }
};

const heard = (town: TownState, event: TownEvent): TownState => {
  switch (event.kind) {
    case "idea": return played(town, event.idea);
    case "arrival": return movedIn(town, event.resident);
    case "departure": return movedOut(town, event.who);
    case "order": return ordered(stoodAt(town, event.stood ?? []), event.id, event.who, event.order);
    case "chapter": return nextChapter(town, event.chapter);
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
  const inTheWay = booked(town).filter((one) => isClose(one, scene) && one.from < scene.until && one.until > from);
  if (inTheWay.length) return { ...town, nextAt: { ...town.nextAt, [stretch]: Math.max(...inTheWay.map(({ until }) => until)) + 5 } };
  return { ...committed(town, scene, false), nextAt: { ...town.nextAt, [stretch]: scene.until + (stretch ? chance.between(...QUIET_PAUSE) : chance.between(...PAUSE)) } };
};

/** Runs the town from where it was. Events are given in the order in which they happen. */
export const runTown = (state: TownState, until: number, events: readonly TownEvent[]): TownState => {
  let town = state;
  /** Scenes that are planned but have not ended yet. What they change waits until they have. */
  const finish = (time: number) => { for (const scene of town.log.filter((one) => one.until > town.time && one.until <= time).sort((a, b) => a.until - b.until || (a.id < b.id ? -1 : 1))) town = lived(town, scene); town = trimmed({ ...town, time }); };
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
/** Reads a stored copy. Copies from before there were looks have plainer people in them, and nothing that came since. */
export const readTown = (text: string): TownState => {
  const stored = JSON.parse(text) as TownState;
  const lookOf = (look: unknown): Look => ("garments" in record(look) ? (look as Look) : readLook(look));
  const person = (one: Resident): Resident => ("garments" in one.look ? one : readResident(one));
  return {
    ...NOTHING_YET, ...stored, settlers: stored.settlers.map(person), newcomers: stored.newcomers.map(person),
    log: stored.log.map((scene) => (scene.script.newcomers.length || scene.settles.length ? { ...scene, settles: list(scene.settles).map(lookOf), script: { ...scene.script, newcomers: list(scene.script.newcomers).map(lookOf) } } : scene)),
  };
};
/** The town as text of at most so many bytes. If need be it forgets its oldest scenes, because a town that cannot be copied is lost. */
export const asText = (state: TownState, mostBytes: number): string => {
  const text = JSON.stringify(state);
  const over = state.log.filter(({ until }) => until <= state.time);
  if (!over.length || new TextEncoder().encode(text).length <= mostBytes) return text;
  const dropped = new Set(over.slice(0, Math.ceil(over.length / 4)).map(({ id }) => id));
  return asText({ ...state, log: state.log.filter(({ id }) => !dropped.has(id)) }, mostBytes);
};
/** Everything a scene led to: itself, and whatever referred to it. */
export const ledTo = ({ log }: Pick<TownState, "log">, scene: string) => log.filter(({ id, because }) => id === scene || because.includes(scene)).map(({ id }) => id);
/** What a scene left in somebody's life may be what had to go. */
const forgetting = <Town extends Lives>(town: Town, scene: Scene | undefined): Town => {
  if (!scene?.leaves?.length) return town;
  const touched = new Set(scene.leaves.flatMap((one) => (one.kind === "bond" ? [one.a, one.b] : [one.who])));
  const bonds = Object.fromEntries(Object.entries(town.bonds).filter(([, { since }]) => since !== scene.until));
  return { ...town, bonds, lives: Object.fromEntries(Object.entries(town.lives).map(([id, life]) => { const { habit: _, holds: __, ...rest } = life; return [id, touched.has(id) ? { ...rest, facts: life.facts.filter(({ from }) => from !== scene.id) } : life]; })) };
};
/** The town as if a scene had never been, for what should not have reached the street. Whatever was changed by it and by others goes back to how it was at first, because nobody can tell their parts from each other. */
export const without = (state: TownState, scene: string): TownState => {
  const taken = state.log.find(({ id }) => id === scene);
  /** Everybody went on using the name or the job it gave somebody. */
  const words = taken?.script.steps.flatMap((step) => (step.kind === "become" ? [step.name ?? [], step.job ?? []].flat() : [])) ?? [];
  const saysIt = (said: unknown) => { const text = JSON.stringify(said); return words.some((word) => text.includes(JSON.stringify(word).slice(1, -1))); };
  const gone = new Set([scene, ...ledTo(state, scene), ...(taken && words.length ? state.log.filter((later) => later.from > taken.from && saysIt(later)).map(({ id }) => id) : [])]);
  const settled = new Set(taken?.settles.map(({ id }) => id));
  const steps = taken?.script.steps ?? [];
  const unchanged = <Change extends { readonly scenes: readonly string[] }>(changes: Readonly<Record<string, Change>>) => Object.fromEntries(Object.entries(changes).filter(([, change]) => !change.scenes.includes(scene)));
  const { weather, story, ...rest } = state;
  const cleaned = (one: Resident): Resident => ({
    ...one, look: { ...one.look, trinkets: [] }, job: steps.some((step) => step.kind === "become" && step.who === one.id && step.job) ? "neighbour" : one.job,
    ...(one.house && steps.some((step) => step.kind === "paint" && step.change.sign) && { house: { ...one.house, sign: "" } }),
  });
  return {
    ...unsaid([...settled].reduce(left, forgetting(rest, taken)), [...words, ...state.newcomers.flatMap(({ id, name }) => (settled.has(id) ? [name] : []))]), makeovers: unchanged(state.makeovers), repaintings: unchanged(state.repaintings), ...(weather && weather.scene !== scene && { weather }), ...(story && !chaptersOf(story).includes(scene) && { story }),
    sagas: state.sagas.filter(({ chapters }) => !chapters.includes(scene)), settlers: state.settlers.map((one) => (one.id === taken?.by ? cleaned(one) : one)),
    log: state.log.filter(({ id, script }) => !gone.has(id) && !script.cast.some((who) => settled.has(who))), notes: words.length ? state.notes.filter((note) => !saysIt(note)) : state.notes, relics: state.relics.filter((relic) => relic.scene !== scene), rumours: state.rumours.filter((rumour) => !gone.has(rumour.scene)),
    newcomers: state.newcomers.filter(({ id }) => !settled.has(id)), visits: state.visits.filter(({ who }) => !settled.has(who)),
  };
};
/** An earlier moment, told from the log of a later state. What stood about and who had moved in is as it was, and the people of a scene are in their places. */
export const lookBack = (later: TownState, time: number): TownState => {
  const log = later.log.filter(({ from }) => from <= time);
  const scenes = log.filter(({ until }) => time <= until + MINUTE);
  const arrived = (id: string) => log.some(({ settles, until }) => until <= time && settles.some((one) => one.id === id)) || !later.log.some(({ settles }) => settles.some((one) => one.id === id));
  const { story, weather, ...rest } = later;
  const then: TownState = { ...rest, ...(story && story.from <= time && { story }), ...(weather && weather.since <= time && { weather }), time, log, visits: [], notes: later.notes.filter(({ at }) => at <= time), settlers: later.settlers.filter(({ id }) => !later.notes.some((note) => note.id === `in-${id}` && note.at > time)), relics: later.relics.filter(({ since }) => since <= time), newcomers: later.newcomers.filter(({ id }) => arrived(id)) };
  return { ...then, visits: scenes.flatMap((scene) => withVisits({ ...then, time: scene.from - HOUR }, scene, false)) };
};
/** What is being played at a moment, all along the road. */
export const scenesAt = ({ log }: Pick<TownState, "log">, time: number) => log.filter(({ from, until }) => from <= time && time < until);
