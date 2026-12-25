/** The live town for a page: works out what is going on, shows it, and answers what the page wants to know. The page only passes on what the server sent and what people press. */
import { COLORS, type Color } from "../../render/src/colors.ts";
import { clockFace, dayOf, townTime } from "../src/clock.ts";
import { createHistory } from "../src/history.ts";
import type { Resident } from "../src/residents.ts";
import { RELEASE } from "../src/scenes/index.ts";
import { eventsFrom, type StoredEvent } from "../src/stored.ts";
import { isTurned, LENGTH, LOTS, PLOTS, plotId, plotOf, stretchAt, stretchName } from "../src/street.ts";
import { everybodyIn, openTown, scenesAt, type Scene, type TownState } from "../src/town.ts";
import { speakingAt } from "../world/acting.ts";
import type { Covered, Watching } from "../world/camera.ts";
import { faceOf } from "../world/fitting-room.ts";
import type { PartOfDay } from "../world/hours.ts";
import { doing, nameIn, placesIn, type Activity } from "../world/staging.ts";
import { createWorld, type Drawn, type Pressed } from "../world/world.ts";
import { createSound } from "./sound.ts";

export { openFittingRoom, type FittingRoom } from "../world/fitting-room.ts";
export { RELEASE };
export type { Activity, Covered, PartOfDay, Pressed, Watching };
/** A screen that is faster than this gains nothing. */
const FRAME = 1000 / 60;
const [LISTED, PAIRS, WHISPERS, MOST_EARS] = [6, 5, 4, 3];
/** Seconds. */
const [LOOKED_AHEAD, LOOK_AHEAD_EVERY] = [600, 10];
/** Feelings this far from nothing are worth telling. */
const STRONG = 2;

export interface Card { readonly id: string; readonly name: string }
export interface Moment { readonly id: string; readonly title: string; readonly told: string; readonly from: number; readonly until: number; readonly x: number; readonly place: string; readonly clock: string; readonly cast: readonly string[] }
/** One place for a house on the map. Main Street's have names, and the others can be built on. */
export interface Plot { readonly id: string; readonly house?: { readonly wall: string; readonly roof: string } }
export interface Street { readonly stretch: number; readonly name: string; readonly plots: readonly Plot[] }
export interface Pair { readonly pair: readonly [Card, Card]; readonly why: string }
export interface Snapshot {
  readonly time: number; readonly clock: string; readonly day: number; readonly said: string;
  readonly past?: { readonly title: string; readonly clock: string }; readonly stretch: number; readonly population: number;
  readonly streets: readonly Street[]; readonly now: readonly Moment[]; readonly next: readonly (Moment & { readonly in: number })[];
  readonly feuds: readonly Pair[]; readonly friends: readonly Pair[]; readonly awake: number;
  readonly gossip: readonly { readonly truth: Moment; readonly now: string; readonly isTwisted: boolean; readonly heardBy: number; readonly ears: readonly string[] }[];
}
export interface LogEntry { readonly id: string; readonly at: number; readonly title?: string; readonly told: string; readonly kind: "scene" | "idea" | "note"; readonly scene?: string }
export interface Portrait {
  readonly id: string; readonly name: string; readonly job: string; readonly want: string; readonly home: string; readonly told: string; readonly activity: Activity;
  readonly likes: readonly Card[]; readonly hates: readonly Card[]; readonly lately: readonly { readonly id: string; readonly clock: string; readonly told: string; readonly scene?: Moment }[];
  readonly wearing: Pick<Resident["look"], "hat" | "outfit" | "top">;
}

const sentence = (clause: string) => `${clause[0]!.toUpperCase()}${clause.slice(1)}${/[.!?]$/.test(clause) ? "" : "."}`;
const momentIn = (town: TownState, { id, title, told, from, until, x, script }: Scene): Moment => ({ id, title, told: sentence(told), from, until, x, place: stretchName(stretchAt(x)), clock: clockFace(from), cast: script.cast.map((who) => nameIn(town, who)) });
const cardIn = (town: TownState, id: string): Card => ({ id, name: nameIn(town, id) });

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
const painted = (house: { readonly wall: Color; readonly roof: Color } | undefined) => house && { wall: COLORS[house.wall], roof: COLORS[house.roof] };
const streetsIn = (town: TownState): Street[] => {
  const homes = new Map(town.settlers.map(({ home, house }) => [home, house]));
  const furthest = Math.max(0, ...town.settlers.map(({ home }) => plotOf(home)?.stretch ?? 0));
  /** There is always a whole street left to build on. */
  return [...Array(furthest + 2).keys()].map((stretch) => {
    const plots: Plot[] = stretch ? [...Array(PLOTS).keys()].map((number) => { const id = plotId({ stretch, number }); return { id, house: painted(homes.get(id)) }; }) : LOTS.map(({ id, wall, roof }) => ({ id, house: { wall, roof } }));
    /** In the order in which they are seen. */
    return { stretch, name: stretchName(stretch), plots: isTurned(stretch) ? plots.reverse() : plots };
  });
};

export interface Opening {
  readonly host: HTMLElement; /** The last copy of the town, as text. */ readonly copy?: string;
  readonly onPress: (pressed: Pressed | undefined) => void; readonly onWatching: (watching: Watching) => void; readonly onPartOfDay: (part: PartOfDay) => void;
}
export const openLive = ({ host, copy, onPress, onWatching, onPartOfDay }: Opening) => {
  const opening = copy ? (JSON.parse(copy) as TownState) : openTown();
  const already = [...opening.settlers, ...opening.newcomers].map(({ id }) => id);
  const history = createHistory(opening);
  const stored = new Map<string, StoredEvent>();
  const world = createWorld(host, { onPress, onWatching, onPartOfDay });
  const sound = createSound();
  let skew = 0;
  let drawn: Drawn | undefined;
  let said = "";
  /** Watching an earlier moment. Without one, it is live. */
  let past: { readonly scene: string; readonly from: number; readonly since: number; readonly until: number; readonly title: string } | undefined;
  let coming: { readonly at: number; readonly scenes: readonly Scene[] } | undefined;
  /** A scene somebody asked to see, to stay with while it lasts. */
  let attended: string | undefined;
  const comingAfter = (time: number) => {
    if (!coming || time < coming.at || time - coming.at > LOOK_AHEAD_EVERY) coming = { at: time, scenes: history.ahead(time, time + LOOKED_AHEAD).log };
    return coming.scenes.filter(({ from }) => from > time).sort((a, b) => a.from - b.from);
  };
  const now = () => townTime(Date.now() + skew);
  const shown = () => (past ? past.from + (performance.now() - past.since) / 1000 : now());
  const goLive = () => { past = undefined; sound.forget(); };
  const present = () => history.at(now());

  let drawnAt = 0;
  let running = 0;
  const frame = (at: number) => {
    running = requestAnimationFrame(frame);
    if (at - drawnAt < FRAME - 4) return;
    drawnAt = at;
    if (past && shown() > past.until) goLive();
    const time = shown();
    const town = history.at(time);
    drawn = world.draw(town, time, past?.scene ?? attended);
    sound.follow(drawn.scene, time);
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
      coming = undefined;
      history.know(eventsFrom([...stored.values()], already));
    },
    knows: (id: string) => stored.has(id),
    setClock: (serverNow: number) => { skew = serverNow - Date.now(); },
    now, goLive, sound,
    watch: (watching: Watching) => { attended = undefined; world.watch(watching); },
    attend: (scene: string) => { goLive(); attended = scene; world.watch({ kind: "action" }); },
    zoom: world.zoom, cover: world.cover, pick: world.pick, visit: world.lookAt, visitStreet: world.lookAtStreet, visitPlot: world.lookAtPlot,
    /** The spot on the road in the middle of the picture. */
    lookingAt: () => drawn?.x ?? LENGTH / 2,
    /** Shows something again, wherever it was. */
    replay: ({ id, from, until, title }: Moment) => { goLive(); past = { scene: id, from: from - 1, since: performance.now(), until: Math.min(until, now()), title }; world.watch({ kind: "action" }); },
    /** Something that can still be shown again. Older ones are only in the written log. */
    sceneOf: (id: string): Moment | undefined => { const town = present(); const scene = town.log.find((one) => one.id === id); return scene && momentIn(town, scene); },
    faceOf: (id: string): string | undefined => { const who = everybodyIn(present()).find((one) => one.id === id); return who && faceOf(who.look); },
    snapshot: (): Snapshot => {
      const time = now();
      const town = history.at(time);
      const scenes = scenesAt(town, time);
      return {
        time, clock: clockFace(time), day: dayOf(time) + 1, said, ...(past && { past: { title: past.title, clock: clockFace(past.from) } }), stretch: drawn?.stretch ?? 0,
        population: everybodyIn(town).length, streets: streetsIn(town), now: scenes.map((scene) => momentIn(town, scene)),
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
      const { name, job, want, home, look: { hat, outfit, top } } = about.resident;
      const lately = [
        ...town.log.filter(({ script, until }) => until <= time && script.cast.includes(id)).map((one) => ({ id: one.id, at: one.from, told: sentence(one.told), scene: momentIn(town, one) })),
        ...town.notes.filter(({ who, at }) => at <= time && who.includes(id)).map((note) => ({ id: note.id, at: note.at, told: sentence(note.told) })),
      ].sort((a, b) => b.at - a.at).slice(0, LISTED);
      const felt = (sign: 1 | -1) => Object.entries(town.feelings).filter(([key, by]) => key.startsWith(`${id}>`) && by * sign >= 1).sort(([, a], [, b]) => (b - a) * sign).slice(0, 3).map(([key]) => cardIn(town, key.split(">")[1]!));
      return { id, name, job, want, home: stretchName(plotOf(home)?.stretch ?? 0), ...doing(about), likes: felt(1), hates: felt(-1), lately: lately.map(({ at, ...one }) => ({ ...one, clock: clockFace(at) })), wearing: { hat, outfit, top } };
    },
    /** What has happened after a moment, latest first, for everybody or one of them. */
    since: (at: number, who?: string): readonly LogEntry[] => {
      const [time, town] = [now(), present()];
      return [
        ...town.log.filter(({ from, until, script }) => from > at && until <= time && (!who || script.cast.includes(who))).map(({ id, from, title, told, form }): LogEntry => ({ id, at: from, title, told, kind: form === "idea" ? "idea" : "scene", scene: id })),
        ...town.notes.filter((note) => note.at > at && note.at <= time && (!who || note.who.includes(who))).map((note): LogEntry => ({ id: note.id, at: note.at, told: note.told, kind: "note" })),
      ].sort((a, b) => b.at - a.at);
    },
    neighbours: (): readonly Card[] => everybodyIn(present()).map(({ id, name }) => ({ id, name })),
    close: () => { cancelAnimationFrame(running); void sound.turnOff(); world.close(); },
  };
};
export type LiveTown = ReturnType<typeof openLive>;
