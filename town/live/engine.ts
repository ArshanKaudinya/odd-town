/** The live town for a page: works out what is going on, draws it, and answers what the page wants to know. The page only passes on what the server sent and what people press. */
import { clockFace, dayOf, townTime } from "../src/clock.ts";
import { createHistory } from "../src/history.ts";
import { nameFrom, type Resident } from "../src/residents.ts";
import { RELEASE } from "../src/scenes/index.ts";
import { eventsFrom, type StoredEvent } from "../src/stored.ts";
import { LENGTH, PLOTS, plotId, plotOf, placeNear, plotX, stretchAt, stretchName, STRIDE } from "../src/street.ts";
import { everybodyIn, openTown, scenesAt, whereabouts, type Scene, type TownState } from "../src/town.ts";
import { speakingAt } from "../stage/acting.ts";
import { createStage, type Drawn, type View } from "../stage/stage.ts";
import { createSound } from "../watch/sound.ts";

export { RELEASE };
const FRAME = 1000 / 30;
const [CLOSEST, WIDEST] = [7, 42];
const LISTED = 6;
/** In a picture narrower than this, words are drawn larger. */
const FULL_SIZE_WORDS = 620;
/** Feelings this far from nothing are worth telling. */
const STRONG = 2;

export interface Card { readonly id: string; readonly name: string }
export interface Moment { readonly id: string; readonly title: string; readonly told: string; readonly from: number; readonly until: number; readonly x: number; readonly place: string; readonly clock: string }
export interface Street { readonly stretch: number; readonly name: string; readonly x: number; readonly homes: number; readonly free: readonly string[]; readonly busy: boolean }
export interface Snapshot {
  readonly time: number; readonly clock: string; readonly day: number; readonly said: string;
  readonly past?: { readonly title: string; readonly clock: string };
  readonly view: { readonly kind: "director" | "roaming" | "following"; readonly who?: string; readonly x: number; readonly stretch: number };
  readonly population: number; readonly streets: readonly Street[]; readonly now: readonly Moment[]; readonly next: readonly (Moment & { readonly in: number })[]; readonly earlier: readonly Moment[];
  readonly feuds: readonly { readonly pair: readonly [Card, Card]; readonly strength: number }[]; readonly friends: readonly { readonly pair: readonly [Card, Card]; readonly strength: number }[];
  readonly gossip: readonly { readonly truth: Moment; readonly now: string; readonly heardBy: number }[];
}
export interface LogEntry { readonly id: string; readonly at: number; readonly title?: string; readonly told: string; readonly kind: "scene" | "idea" | "note"; readonly scene?: string }
export interface Portrait {
  readonly id: string; readonly name: string; readonly job: string; readonly want: string; readonly place: string; readonly home: string; readonly doing: string; readonly settled: boolean;
  readonly feelings: readonly { readonly about: Card; readonly by: number }[]; readonly lately: readonly { readonly id: string; readonly clock: string; readonly told: string; readonly scene?: Moment }[];
}

const sentence = (clause: string) => `${clause[0]!.toUpperCase()}${clause.slice(1)}${/[.!?]$/.test(clause) ? "" : "."}`;
const momentOf = ({ id, title, told, from, until, x }: Scene): Moment => ({ id, title, told: sentence(told), from, until, x, place: stretchName(stretchAt(x)), clock: clockFace(from) });
const cardOf = (town: TownState, id: string): Card => ({ id, name: everybodyIn(town).find((one) => one.id === id)?.name ?? nameFrom(id) });

const pairsIn = (town: TownState, sign: 1 | -1) => {
  const known = new Set(everybodyIn(town).map(({ id }) => id));
  const seen = new Map<string, { readonly pair: readonly [string, string]; readonly strength: number }>();
  for (const [key, by] of Object.entries(town.feelings)) {
    const [a, b] = key.split(">") as [string, string];
    const both = [a, b].sort().join(">");
    if (!seen.has(both) && known.has(a) && known.has(b)) seen.set(both, { pair: [a, b], strength: by + (town.feelings[`${b}>${a}`] ?? 0) });
  }
  return [...seen.values()].filter(({ strength }) => strength * sign >= STRONG).sort((one, other) => (other.strength - one.strength) * sign).slice(0, 5).map(({ pair: [a, b], strength }) => ({ pair: [cardOf(town, a), cardOf(town, b)] as const, strength: Math.abs(strength) }));
};
const streetsIn = (town: TownState, scenes: readonly Scene[]): Street[] => {
  const homes = new Set(town.settlers.map(({ home }) => home));
  const furthest = Math.max(0, ...town.settlers.map(({ home }) => plotOf(home)?.stretch ?? 0));
  /** There is always a whole street left to build on. */
  return [...Array(furthest + 2).keys()].map((stretch) => {
    const plots = stretch ? [...Array(PLOTS).keys()].map((number) => plotId({ stretch, number })) : [];
    const free = plots.filter((plot) => !homes.has(plot));
    return { stretch, name: stretchName(stretch), x: stretch * STRIDE + LENGTH / 2, homes: stretch ? PLOTS - free.length : 12, free, busy: scenes.some(({ x }) => stretchAt(x) === stretch) };
  });
};

export interface Opening { readonly canvas: HTMLCanvasElement; /** The last copy of the town, as text. */ readonly copy?: string; readonly onPick: (who: string | undefined) => void }
export const openLive = ({ canvas, copy, onPick }: Opening) => {
  const opening = copy ? (JSON.parse(copy) as TownState) : openTown();
  const already = [...opening.settlers, ...opening.newcomers].map(({ id }) => id);
  const history = createHistory(opening);
  const stored = new Map<string, StoredEvent>();
  const draw = createStage(canvas as unknown as Parameters<typeof createStage>[0]);
  const sound = createSound();
  let skew = 0;
  let view: View | undefined;
  let drawn: Drawn | undefined;
  let said = "";
  /** Watching an earlier moment. Without one, it is live. */
  let past: { readonly from: number; readonly since: number; readonly until: number; readonly title: string } | undefined;
  const now = () => townTime(Date.now() + skew);
  const shown = () => (past ? past.from + (performance.now() - past.since) / 1000 : now());
  const goLive = () => { past = undefined; sound.forget(); };

  let drawnAt = 0;
  let running = 0;
  const frame = (at: number) => {
    running = requestAnimationFrame(frame);
    if (at - drawnAt < FRAME - 2) return;
    drawnAt = at;
    if (past && shown() > past.until) goLive();
    const time = shown();
    const town = history.at(time);
    drawn = draw(town, time, view, Math.min(1.6, Math.max(1, FULL_SIZE_WORDS / (canvas.clientWidth || FULL_SIZE_WORDS))));
    sound.follow(drawn.scene, time);
    const speech = drawn.scene && speakingAt(drawn.scene, time - drawn.scene.from);
    said = speech ? `${cardOf(town, speech.who).name}: ${speech.text}` : (drawn.caption ?? "");
  };

  const roam = (x: number, wide: number) => {
    const end = streetsIn(history.at(now()), []).length * STRIDE - 4;
    const width = Math.min(WIDEST, Math.max(CLOSEST, wide));
    view = { x: Math.min(end - width / 2, Math.max(width / 2 - 4, x)), wide: width };
  };
  const whereNow = () => (view && "x" in view ? view : { x: drawn?.x ?? LENGTH / 2, wide: Math.max(18, drawn?.wide ?? 18) });

  /** Dragging moves along the road, two fingers or the wheel move closer, and a press that stays put picks whoever is there. */
  const fingers = new Map<number, { x: number; y: number }>();
  let moved = 0;
  const apart = () => { const [a, b] = [...fingers.values()]; return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0; };
  const listeners = {
    pointerdown: (event: PointerEvent) => { if (!fingers.size) moved = 0; fingers.set(event.pointerId, { x: event.clientX, y: event.clientY }); canvas.setPointerCapture(event.pointerId); },
    pointermove: (event: PointerEvent) => {
      const before = fingers.get(event.pointerId);
      if (!before) return;
      const spread = apart();
      fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      moved += Math.abs(event.clientX - before.x) + (fingers.size > 1 ? 99 : 0);
      if (moved < 8) return;
      const { x, wide } = whereNow();
      if (fingers.size > 1) return roam(x, wide * (spread / Math.max(1, apart())));
      roam(x - ((event.clientX - before.x) / canvas.clientWidth) * wide, wide);
    },
    pointerup: (event: PointerEvent) => {
      const isPress = fingers.has(event.pointerId) && moved < 8;
      fingers.delete(event.pointerId);
      if (!isPress || !drawn) return;
      const box = canvas.getBoundingClientRect();
      const [px, py] = [(event.clientX - box.left) / box.width, (event.clientY - box.top) / box.height];
      onPick(drawn.seen.filter(({ left, right, top, bottom }) => px >= left && px <= right && py >= top - 0.02 && py <= bottom + 0.02).sort((a, b) => Math.abs((a.left + a.right) / 2 - px) - Math.abs((b.left + b.right) / 2 - px))[0]?.id);
    },
    pointercancel: (event: PointerEvent) => { fingers.delete(event.pointerId); },
    /** Only with a modifier, or sideways, so that the page can still be scrolled past the picture. */
    wheel: (event: WheelEvent) => {
      const { x, wide } = whereNow();
      if (event.ctrlKey || event.metaKey) { event.preventDefault(); return roam(x, wide * Math.exp(event.deltaY * 0.004)); }
      if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) { event.preventDefault(); roam(x + (event.deltaX / canvas.clientWidth) * wide, wide); }
    },
  };
  canvas.addEventListener("pointerdown", listeners.pointerdown);
  canvas.addEventListener("pointermove", listeners.pointermove);
  canvas.addEventListener("pointerup", listeners.pointerup);
  canvas.addEventListener("pointercancel", listeners.pointercancel);
  canvas.addEventListener("wheel", listeners.wheel, { passive: false });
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
    now,
    direct: () => { view = undefined; },
    follow: (who: string) => { view = { follow: who }; },
    lookAt: (x: number) => roam(x, 18),
    step: (metres: number) => { const { x, wide } = whereNow(); roam(x + metres, wide); },
    zoom: (by: number) => { const { x, wide } = whereNow(); roam(x, wide * by); },
    goLive,
    /** Shows something again, wherever it was. */
    replay: ({ from, until, x, title }: Pick<Moment, "from" | "until" | "x" | "title">) => { goLive(); past = { from: from - 1, since: performance.now(), until: Math.min(until, now()), title }; view = { x, wide: 15 }; },
    /** Something that can still be shown again. Older ones are only in the written log. */
    sceneOf: (id: string): Moment | undefined => { const scene = history.at(now()).log.find((one) => one.id === id); return scene && momentOf(scene); },
    sound,
    snapshot: (): Snapshot => {
      const time = now();
      const town = history.at(time);
      const scenes = scenesAt(town, time);
      const x = drawn?.x ?? LENGTH / 2;
      const over = town.log.filter(({ until }) => until <= time);
      return {
        time, clock: clockFace(time), day: dayOf(time) + 1, said, ...(past && { past: { title: past.title, clock: clockFace(past.from) } }),
        view: { kind: !view ? "director" : "follow" in view ? "following" : "roaming", ...(view && "follow" in view && { who: view.follow }), x, stretch: stretchAt(x) },
        population: everybodyIn(town).length, streets: streetsIn(town, scenes), now: scenes.map(momentOf),
        next: town.log.filter(({ from }) => from > time).sort((a, b) => a.from - b.from).slice(0, LISTED).map((scene) => ({ ...momentOf(scene), in: scene.from - time })),
        earlier: over.slice(-LISTED).reverse().map(momentOf),
        feuds: pairsIn(town, -1), friends: pairsIn(town, 1),
        gossip: town.rumours.flatMap((rumour) => { const truth = town.log.find(({ id }) => id === rumour.scene); const latest = truth?.whispers[Math.min(rumour.told, truth.whispers.length) - 1]; return truth && latest ? [{ truth: momentOf(truth), now: sentence(latest), heardBy: rumour.knownTo.length }] : []; }).slice(-4).reverse(),
      };
    },
    portrait: (id: string): Portrait | undefined => {
      const time = now();
      const town = history.at(time);
      const resident: Resident | undefined = everybodyIn(town).find((one) => one.id === id);
      if (!resident) return undefined;
      const { spot, walking, pastime, says } = whereabouts(town, resident, time);
      const scene = scenesAt(town, time).find(({ script }) => script.cast.includes(id));
      const lately = [
        ...town.log.filter(({ script, until }) => until <= time && script.cast.includes(id)).map((one) => ({ id: one.id, at: one.from, told: sentence(one.told), scene: momentOf(one) })),
        ...town.notes.filter(({ who, at }) => at <= time && who.includes(id)).map((note) => ({ id: note.id, at: note.at, told: sentence(note.told) })),
      ].sort((a, b) => b.at - a.at).slice(0, LISTED);
      const plot = plotOf(resident.home);
      return {
        id, name: resident.name, job: resident.job, want: resident.want, place: placeNear(spot.x), home: plot ? stretchName(plot.stretch) : stretchName(0), settled: town.settlers.includes(resident),
        doing: scene ? `is in “${scene.title}” right now` : spot.inside ? "is indoors" : walking ? "is on the way somewhere" : says ? "is saying something" : pastime.told,
        feelings: Object.entries(town.feelings).filter(([key, by]) => key.startsWith(`${id}>`) && Math.abs(by) >= 1).sort(([, a], [, b]) => Math.abs(b) - Math.abs(a)).slice(0, 5).map(([key, by]) => ({ about: cardOf(town, key.split(">")[1]!), by })),
        lately: lately.map(({ at, ...one }) => ({ ...one, clock: clockFace(at) })),
      };
    },
    /** What has happened after a moment, latest first, for everybody or one of them. */
    since: (at: number, who?: string): readonly LogEntry[] => {
      const [time, town] = [now(), history.at(now())];
      return [
        ...town.log.filter(({ from, until, script }) => from > at && until <= time && (!who || script.cast.includes(who))).map(({ id, from, title, told, form }): LogEntry => ({ id, at: from, title, told, kind: form === "idea" ? "idea" : "scene", scene: id })),
        ...town.notes.filter((note) => note.at > at && note.at <= time && (!who || note.who.includes(who))).map((note): LogEntry => ({ id: note.id, at: note.at, told: note.told, kind: "note" })),
      ].sort((a, b) => b.at - a.at);
    },
    neighbours: (): readonly Card[] => everybodyIn(history.at(now())).map(({ id, name }) => ({ id, name })),
    plotAt: (plot: string) => { const place = plotOf(plot); return place && plotX(place); },
    close: () => {
      cancelAnimationFrame(running);
      void sound.turnOff();
      for (const [name, listener] of Object.entries(listeners)) canvas.removeEventListener(name, listener as EventListener);
    },
  };
};
export type LiveTown = ReturnType<typeof openLive>;
