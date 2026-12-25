/** The live town for a page: works out what is going on, shows it, and answers what the page wants to know. The page only passes on what the server sent and what people press. */
import { clockFace, dayOf, townTime } from "../src/clock.ts";
import { createHistory } from "../src/history.ts";
import { CRITTERS } from "../src/critters.ts";
import { errandsNow, type ErrandNow } from "../src/errands.ts";
import type { House } from "../src/house.ts";
import { bondsOf, lifeOf, type BondKind, type Life } from "../src/lives.ts";
import type { Look } from "../src/look.ts";
import { housesAt, weatherAt } from "../src/makeovers.ts";
import { RESIDENTS } from "../src/residents.ts";
import type { Weather } from "../src/script.ts";
import { RELEASE } from "../src/scenes/index.ts";
import { eventsFrom, type StoredEvent } from "../src/stored.ts";
import { chosenIn, nextChapterAt, taskNow, type Task, type Told } from "../src/story.ts";
import { placeAt, type PlaceId } from "../src/places.ts";
import { isTurned, LENGTH, LOTS, placeNear, PLOTS, plotId, plotOf, stretchName, type Spot } from "../src/street.ts";
import { everybodyIn, isUp, MOST_IDEAS_AT_ONCE, openTown, readTown, scenesAt, whereabouts, type Scene, type TownState } from "../src/town.ts";
import { speakingAt } from "../world/acting.ts";
import type { Covered, Watching } from "../world/camera.ts";
import type { PartOfDay } from "../world/hours.ts";
import { doing, nameIn, placesIn, type Activity } from "../world/staging.ts";
import { createWorld, type Drawn, type Pressed, type Ring } from "../world/world.ts";
import { createForesight, type Way } from "./foresight.ts";
import { createSound } from "./sound.ts";

export { openFittingRoom, pictureOf, pictureOfHouse, type FittingRoom } from "../world/fitting-room.ts";
export { RELEASE };
export type { Activity, Covered, PartOfDay, Pressed, Ring, Watching };
/** Milliseconds. On screens that are faster than this, every other picture is enough. */
const LEAST_GAP = 9;
const [LISTED, PAIRS, WHISPERS, MOST_EARS] = [6, 5, 4, 3];
/** Seconds. */
const [LOOKED_AHEAD, LOOK_AHEAD_EVERY] = [600, 10];
/** Feelings this far from nothing are worth telling. */
const STRONG = 2;

export interface Card { readonly id: string; readonly name: string }
/** Metres from one's own character, or endless for whoever is behind a door. */
export interface Nearby extends Card { readonly away: number }
export interface Moment { readonly id: string; readonly title: string; readonly told: string; readonly from: number; readonly until: number; readonly x: number; readonly place: string; readonly clock: string; readonly cast: readonly string[] }
/** One place for a house on the map. Main Street's have names, and the others can be built on. */
export interface Plot { readonly id: string; readonly house?: House }
export interface Street { readonly stretch: number; readonly name: string; readonly plots: readonly Plot[] }
export interface Pair { readonly pair: readonly [Card, Card]; readonly why: string }
/** The town's story as it stands: a chapter is about to be played, being played, waiting for people to choose, or over. */
export interface StoryNow {
  readonly title: string; readonly number: number; readonly of: number; readonly heading: string; readonly told: string; readonly question: string;
  readonly choices: readonly { readonly label: string; readonly means: string; readonly votes: number }[]; readonly phase: "coming" | "playing" | "deciding" | "told";
  /** Seconds until the chapter starts, until the signs come down, and until the next chapter. */ readonly startsIn: number; readonly closesIn: number; readonly nextIn: number;
  /** What everybody can do in the meantime, how often it has been done, and how often by one's own character. */ readonly task?: Task & { readonly count: number; readonly mine: number; readonly isDone: boolean };
  /** The sign one's own character stands at. */ readonly mine?: number; readonly chosen?: string; readonly before: readonly Told[]; /** The chapter as a scene. */ readonly scene?: Moment;
}
export interface Snapshot {
  readonly story?: StoryNow; readonly sagas: TownState["sagas"]; readonly weather?: Weather; readonly ideasNow: number; readonly mostIdeas: number;
  readonly time: number; readonly clock: string; readonly day: number; readonly said: string;
  /** What becomes of one's own character, and what others want to know from it. */ readonly ownLife?: LifeNow; readonly questions: readonly Question[]; /** Whoever is close enough to do something with, the nearest first. */ readonly around: readonly Nearby[]; /** Where one's own character is, or nowhere. */ readonly spot: Pick<Spot, "x" | "z">; /** What they stand at. */ readonly at?: PlaceId; /** What to do next. */ readonly errands: readonly ErrandNow[]; /** Whoever passes by just now. */ readonly passing: readonly Card[];
  readonly past?: { readonly title: string; readonly clock: string }; readonly stretch: number; readonly population: number;
  readonly streets: readonly Street[]; readonly now: readonly Moment[]; readonly next: readonly (Moment & { readonly in: number })[];
  readonly feuds: readonly Pair[]; readonly friends: readonly Pair[]; readonly awake: number;
  readonly gossip: readonly { readonly truth: Moment; readonly now: string; readonly isTwisted: boolean; readonly heardBy: number; readonly ears: readonly string[] }[];
}
export interface LogEntry { readonly id: string; readonly at: number; readonly title?: string; readonly told: string; readonly kind: "scene" | "idea" | "chapter" | "note"; readonly scene?: string }
/** What has become of somebody since they came. */
export interface LifeNow extends Life { readonly bonds: readonly (Card & { readonly kind: BondKind; readonly since: string })[] }
/** A question that waits for one's own character to answer it. */
export interface Question { readonly id: string; readonly deed: string; readonly from: Card }
export interface Portrait {
  readonly life: LifeNow;
  readonly id: string; readonly name: string; readonly job: string; readonly want: string; readonly home: string; readonly told: string; readonly activity: Activity;
  readonly likes: readonly Card[]; readonly hates: readonly Card[]; readonly lately: readonly { readonly id: string; readonly clock: string; readonly told: string; readonly scene?: Moment }[];
  readonly look: Look; readonly house?: House; readonly isFirstTwelve: boolean; readonly belongsToSomebody: boolean;
}

const sentence = (clause: string) => `${clause[0]!.toUpperCase()}${clause.slice(1)}${/[.!?]$/.test(clause) ? "" : "."}`;
const momentIn = (town: TownState, { id, title, told, from, until, x, script }: Scene): Moment => ({ id, title, told: sentence(told), from, until, x, place: placeNear(x), clock: clockFace(from), cast: script.cast.map((who) => nameIn(town, who)) });
const cardIn = (town: TownState, id: string): Card => ({ id, name: nameIn(town, id) });
const lifeNow = (town: TownState, id: string): LifeNow => ({ ...lifeOf(town, id), bonds: bondsOf(town, id).map(({ other, kind, since }) => ({ ...cardIn(town, other), kind, since: clockFace(since) })) });
const NEAREST = 12;
/** `here` is where that one is to be seen. */
const aroundOne = (town: TownState, id: string, here: Pick<Spot, "x" | "z">, time: number): Nearby[] =>
  everybodyIn(town).filter((one) => one.id !== id && isUp(one, time)).map((one) => { const { spot } = whereabouts(town, one, time); return { id: one.id, name: one.name, isInside: spot.inside, away: Math.hypot(spot.x - here.x, spot.z - here.z) }; })
    .sort((a, b) => Number(a.isInside) - Number(b.isInside) || a.away - b.away).slice(0, NEAREST).map(({ isInside, away, ...card }) => ({ ...card, away: isInside ? Infinity : away }));

const pairsIn = (town: TownState, time: number, sign: 1 | -1): Pair[] => {
  const known = new Set(everybodyIn(town).map(({ id }) => id));
  const seen = new Map<string, { readonly pair: readonly [string, string]; readonly strength: number }>();
  for (const [key, by] of Object.entries(town.feelings)) {
    const [a, b] = key.split(">") as [string, string];
    const both = [a, b].sort().join(">");
    if (!seen.has(both) && known.has(a) && known.has(b)) seen.set(both, { pair: [a, b], strength: by + (town.feelings[`${b}>${a}`] ?? 0) });
  }
  const strongest = [...seen.values()].filter(({ strength }) => strength * sign >= STRONG).sort((one, other) => (other.strength - one.strength) * sign).slice(0, PAIRS);
  return strongest.map(({ pair: [a, b] }) => {
    const last = town.log.findLast(({ until, script: { cast } }) => until <= time && cast.includes(a) && cast.includes(b));
    return { pair: [cardIn(town, a), cardIn(town, b)], why: last ? sentence(last.told) : "It goes back further than anybody remembers." };
  });
};
const streetsIn = (town: TownState, time: number): Street[] => {
  const houses = housesAt(town, time);
  const furthest = Math.max(0, ...town.settlers.map(({ home }) => plotOf(home)?.stretch ?? 0));
  /** There is always a whole street left to build on. */
  return [...Array(furthest + 2).keys()].map((stretch) => {
    const ids = stretch ? [...Array(PLOTS).keys()].map((number) => plotId({ stretch, number })) : LOTS.map(({ id }) => id);
    const plots = ids.map((id): Plot => ({ id, house: houses.get(id) }));
    /** In the order in which they are seen. */
    return { stretch, name: stretchName(stretch), plots: isTurned(stretch) ? plots.reverse() : plots };
  });
};

const storyIn = (town: TownState, time: number, own: string | undefined): StoryNow | undefined => {
  const { story } = town;
  if (!story) return undefined;
  const { now, from, until, votes, title, of, before } = story;
  const [chosen, task] = [chosenIn(story), taskNow(story)];
  const phase = time < from ? "coming" : time < until ? "playing" : now.choices.length && time < now.closes ? "deciding" : "told";
  const scene = town.log.find(({ id }) => id === now.id);
  return {
    title, of, before, phase, number: now.number, heading: now.heading, told: phase === "coming" ? "" : sentence(now.draft.told), question: now.question, startsIn: Math.max(0, from - time), closesIn: Math.max(0, now.closes - time), nextIn: nextChapterAt(story, time) - time,
    task: task && { ...task, mine: (own !== undefined && story.helped?.[own]) || 0 },
    choices: now.choices.map((choice, i) => ({ ...choice, votes: chosen!.counts[i]! })), mine: own === undefined ? undefined : votes[own], chosen: phase === "told" && chosen ? now.choices[chosen.choice]!.label : undefined, scene: scene && momentIn(town, scene),
  };
};

export interface Opening {
  readonly host: HTMLElement; /** The last copy of the town, as text. */ readonly copy?: string; /** The visitor's own character. */ readonly own?: string;
  readonly onPress: (pressed: Pressed | undefined) => void; /** One's own character is to go there, for everybody. Answers whether it was taken. */ readonly onWalk: (to: Way) => Promise<boolean>; readonly onWatching: (watching: Watching) => void; readonly onPartOfDay: (part: PartOfDay) => void;
}
export const openLive = ({ host, copy, own: ownAtFirst, onPress, onWalk, onWatching, onPartOfDay }: Opening) => {
  const opening = copy ? readTown(copy) : openTown();
  const already = [...opening.settlers, ...opening.newcomers].map(({ id }) => id);
  const history = createHistory(opening);
  const stored = new Map<string, StoredEvent>();
  const sound = createSound();
  const world = createWorld(host, { onPress, onPoke: (name) => sound.play(name), onWatching, onPartOfDay });
  const foresight = createForesight(onWalk);
  let own = ownAtFirst;
  let skew = 0;
  let drawn: Drawn | undefined;
  let said = "";
  /** Watching an earlier moment. Without one, it is live. */
  let past: { readonly scene: string; readonly from: number; readonly since: number; readonly until: number; readonly title: string } | undefined;
  /** A scene somebody asked to see, to stay with while it lasts. */
  let attended: string | undefined;
  const lookAhead = (time: number) => history.ahead(time, Math.ceil(time / LOOK_AHEAD_EVERY) * LOOK_AHEAD_EVERY + LOOKED_AHEAD);
  const comingAfter = (time: number) => lookAhead(time).log.filter(({ from }) => from > time).sort((a, b) => a.from - b.from);
  const now = () => townTime(Date.now() + skew);
  const shown = () => (past ? past.from + (performance.now() - past.since) / 1000 : now());
  const goLive = () => { past = undefined; sound.forget(); };
  const present = () => history.at(now());

  /** Where one's own character can be seen, which is ahead of what everybody knows while they are on their way. */
  const ownSpot = (town: TownState, time: number): Pick<Spot, "x" | "z"> => {
    const me = everybodyIn(town).find(({ id }) => id === own);
    return foresight.spot() ?? (me ? whereabouts(town, me, time).spot : { x: Infinity, z: Infinity });
  };

  let drawnAt = 0;
  let running = 0;
  let isCovered = false;
  const frame = (at: number) => {
    running = requestAnimationFrame(frame);
    if (isCovered || at - drawnAt < LEAST_GAP) return;
    drawnAt = at;
    if (past && shown() > past.until) goLive();
    const time = shown();
    const town = history.at(time);
    drawn = world.draw(town, time, { focus: past?.scene ?? attended, own, ...(!past && { walker: foresight }) });
    lookAhead(now());
    sound.follow(drawn, time, weatherAt(town, time)?.weather);
    const speech = drawn.scene && speakingAt(drawn.scene, time - drawn.scene.from);
    said = speech ? `${nameIn(town, speech.who)}: ${speech.text}` : (drawn.caption ?? "");
  };
  running = requestAnimationFrame(frame);

  return {
    /** Passes on what was done to the town. Knowing something twice does no harm, and something changed replaces what it was. */
    learn: (events: readonly StoredEvent[]) => {
      const fresh = events.filter((event) => event.at > opening.time && JSON.stringify(stored.get(event.id)) !== JSON.stringify(event));
      if (!fresh.length) return;
      for (const event of fresh) stored.set(event.id, event);
      history.know(eventsFrom([...stored.values()], already));
    },
    knows: (id: string) => stored.has(id),
    setClock: (serverNow: number) => { skew = serverNow - Date.now(); },
    now, goLive, sound,
    /** Draws nothing while something else fills the screen. */
    setCovered: (covered: boolean) => { isCovered = covered; },
    setOwn: (id: string | undefined) => { own = id; },
    /** One's own character sets off at once. */
    walkTo: (to: Way) => { goLive(); foresight.walkTo(to, now()); },
    /** They were told to do something, and are seen to have heard it. With somewhere to do it, they set off at once. */
    heard: (to?: Way) => { if (own !== undefined) world.hop(own); if (to) foresight.expectAt(to, now()); },
    /** The town would not have it. */
    unheard: foresight.drop,
    hold: world.hold,
    watch: (watching: Watching) => { attended = undefined; world.watch(watching); },
    attend: (scene: string) => { goLive(); attended = scene; world.watch({ kind: "action" }); },
    zoom: world.zoom, cover: world.cover, pick: world.pick, visit: world.lookAt, visitStreet: world.lookAtStreet, visitPlot: world.lookAtPlot,
    /** Shows somebody who passes by, for as long as they do. */
    lookAtSpot: (spot: { readonly x: number; readonly z: number }) => { goLive(); world.lookAtSpot(spot); },
    visitPassing: (id: string) => { const spot = CRITTERS.find((one) => one.id === id)?.at(now()); if (spot) { goLive(); world.lookAtSpot(spot); } },
    /** The spot on the road in the middle of the picture. */
    lookingAt: () => drawn?.x ?? LENGTH / 2,
    /** Shows something again, wherever it was. */
    replay: ({ id, from, until, title }: Moment) => { goLive(); past = { scene: id, from: from - 1, since: performance.now(), until: Math.min(until, now()), title }; world.watch({ kind: "action" }); },
    /** Something that can still be shown again. Older ones are only in the written log. */
    sceneOf: (id: string): Moment | undefined => { const town = present(); const scene = town.log.find((one) => one.id === id); return scene && momentIn(town, scene); },
    lookOf: (id: string): Look | undefined => everybodyIn(present()).find((one) => one.id === id)?.look,
    /** By lot or plot, or by who lives there. */
    houseOf: (id: string): House | undefined => { const time = now(); const town = history.at(time); return housesAt(town, time).get(town.settlers.find((one) => one.id === id)?.home ?? id); },
    snapshot: (): Snapshot => {
      const time = now();
      const town = history.at(time);
      const scenes = scenesAt(town, time);
      return {
        ...(own !== undefined && { ownLife: lifeNow(town, own) }), questions: town.asked.filter(({ to, until }) => to === own && until > time).map(({ id, deed, who }) => ({ id, deed, from: cardIn(town, who) })), around: own === undefined ? [] : aroundOne(town, own, ownSpot(town, time), time), errands: own === undefined ? [] : errandsNow({ life: lifeOf(town, own), bonds: bondsOf(town, own) }), passing: CRITTERS.filter(({ at }) => at(time)).map(({ id, name }) => ({ id, name })), spot: ownSpot(town, time), at: own === undefined ? undefined : placeAt(ownSpot(town, time))?.id,
        time, clock: clockFace(time), day: dayOf(time) + 1, said, ...(past && { past: { title: past.title, clock: clockFace(past.from) } }), stretch: drawn?.stretch ?? 0,
        population: everybodyIn(town).length, streets: streetsIn(town, time), story: storyIn(town, time, own), sagas: town.sagas, weather: weatherAt(town, time)?.weather, ideasNow: scenes.filter(({ form }) => form === "idea").length, mostIdeas: MOST_IDEAS_AT_ONCE, now: scenes.map((scene) => momentIn(town, scene)),
        next: comingAfter(time).slice(0, LISTED).map((scene) => ({ ...momentIn(town, scene), in: scene.from - time })),
        feuds: pairsIn(town, time, -1), friends: pairsIn(town, time, 1), awake: placesIn(town, time, scenes).filter((one) => doing(one).activity !== "asleep").length,
        gossip: [...town.rumours].sort((a, b) => b.told - a.told || b.last - a.last).flatMap(({ scene, told, knownTo }) => {
          const truth = town.log.find(({ id }) => id === scene);
          if (!truth) return [];
          const twisted = truth.whispers[Math.min(told, truth.whispers.length) - 1];
          return [{ truth: momentIn(town, truth), now: sentence(twisted ?? truth.told), isTwisted: twisted !== undefined, heardBy: knownTo.length, ears: knownTo.slice(0, MOST_EARS) }];
        }).slice(0, WHISPERS),
      };
    },
    portrait: (id: string): Portrait | undefined => {
      const time = now();
      const town = history.at(time);
      const about = placesIn(town, time).find(({ resident }) => resident.id === id);
      if (!about) return undefined;
      const { name, job, want, home, look } = about.resident;
      const lately = [
        ...town.log.filter(({ script, until }) => until <= time && script.cast.includes(id)).map((one) => ({ id: one.id, at: one.from, told: sentence(one.told), scene: momentIn(town, one) })),
        ...town.notes.filter(({ who, at }) => at <= time && who.includes(id)).map((note) => ({ id: note.id, at: note.at, told: sentence(note.told) })),
      ].sort((a, b) => b.at - a.at).slice(0, LISTED);
      const felt = (sign: 1 | -1) => Object.entries(town.feelings).filter(([key, by]) => key.startsWith(`${id}>`) && by * sign >= 1).sort(([, a], [, b]) => (b - a) * sign).slice(0, 3).map(([key]) => cardIn(town, key.split(">")[1]!));
      return { life: lifeNow(town, id), id, name, job, want, home: stretchName(plotOf(home)?.stretch ?? 0), house: housesAt(town, time).get(home), look, isFirstTwelve: RESIDENTS.some((one) => one.id === id), belongsToSomebody: town.settlers.some((one) => one.id === id), ...doing(about), likes: felt(1), hates: felt(-1), lately: lately.map(({ at, ...one }) => ({ ...one, clock: clockFace(at) })) };
    },
    /** What has happened after a moment, latest first, for everybody or one of them. */
    since: (at: number, who?: string): readonly LogEntry[] => {
      const [time, town] = [now(), present()];
      return [
        ...town.log.filter(({ from, until, script }) => from > at && until <= time && (!who || script.cast.includes(who))).map(({ id, from, title, told, form }): LogEntry => ({ id, at: from, title, told, kind: form === "idea" || form === "chapter" ? form : "scene", scene: id })),
        ...town.notes.filter((note) => note.at > at && note.at <= time && (!who || note.who.includes(who))).map((note): LogEntry => ({ id: note.id, at: note.at, told: note.told, kind: "note" })),
      ].sort((a, b) => b.at - a.at);
    },
    neighbours: (): readonly Card[] => everybodyIn(present()).map(({ id, name }) => ({ id, name })),
    /** Kept once the town has been drawn for the first time. */
    whenShown: world.whenShown,
    close: () => { cancelAnimationFrame(running); sound.close(); world.close(); },
  };
};
export type LiveTown = ReturnType<typeof openLive>;
