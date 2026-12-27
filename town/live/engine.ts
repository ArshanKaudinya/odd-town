/** The live town for a page: works out what is going on, shows it, and answers what the page wants to know. The page only passes on what the server sent and what people press. */
import { clockFace, dayOf, townTime } from "../src/clock.ts";
import { createHistory } from "../src/history.ts";
import { CRITTERS } from "../src/critters.ts";
import type { Order } from "../src/events.ts";
import type { House } from "../src/house.ts";
import { bondsOf, lifeOf, type BondKind, type Life } from "../src/lives.ts";
import type { Look } from "../src/look.ts";
import { housesAt, weatherAt } from "../src/makeovers.ts";
import { RESIDENTS, type Resident } from "../src/residents.ts";
import { jobsFor, ODD_JOBS } from "../src/odd-jobs.ts";
import type { Weather } from "../src/script.ts";
import { PICKED_UP_WITHIN, socksLeft, type Sock } from "../src/socks.ts";
import { ran, recordsIn, TRACK, type Sprint } from "../src/sprint.ts";
import { RELEASE } from "../src/scenes/index.ts";
import { eventsFrom, type StoredEvent } from "../src/stored.ts";
import type { Seeker } from "../src/secrets/needs.ts";
import { chosenIn, nextChapterAt, taskNow, type Task, type Told } from "../src/story.ts";
import type { Token } from "../src/beats.ts";
import { gestureWith, type GestureId, type KnownFooting } from "../src/footing.ts";
import { roomOf, type Room } from "../src/room.ts";
import { roomOfResident } from "../src/rooms-of-residents.ts";
import { looseGooseAt, occasionAt, occasionsAfter, type Timed } from "../src/occasions.ts";
import { placeAt, placeCalled, type PlaceId } from "../src/places.ts";
import { doorOf, isTurned, LENGTH, LOTS, placeNear, PLOTS, plotId, plotOf, SIGNPOSTS, stretchName, type Ground } from "../src/street.ts";
import { everybodyIn, isUp, justDid, MOST_IDEAS_AT_ONCE, openTown, readTown, scenesAt, type Scene, type TownState } from "../src/town.ts";
import { speakingAt } from "../world/acting.ts";
import type { Covered, Watching } from "../world/camera.ts";
import type { PartOfDay } from "../world/hours.ts";
import { roadOf, mapOf, onMap, streetZ } from "../world/map.ts";
import { doing, nameIn, placesIn, type Activity, type Whoabouts } from "../world/staging.ts";
import type { Point } from "../world/terrain.ts";
import { createWorld, type Asker, type Drawn, type Pressed, type Ring, type Take } from "../world/world.ts";
import { AT, BESIDE, createCompany, type Means, type Practice, type Target } from "./company.ts";
import { createPursuits, droppedAround, type Deliver, type Following } from "./pursuits.ts";
import { createSound, type SoundName } from "./sound.ts";

export type { Following, Practice, Sprint, Take };
/** Races are timed by the clock of the page. The town's own jumps a little whenever it is set. */
const stopwatch = () => performance.now() / 1000;
export { openFittingRoom, pictureOf, pictureOfHouse, pictureOfThing, type FittingRoom } from "../world/fitting-room.ts";
export { RELEASE };
export type { Activity, Covered, PartOfDay, Pressed, Ring, Watching };
/** Milliseconds. On screens that are faster than this, every other picture is enough. */
const LEAST_GAP = 9;
/** Seconds. */
const LONGEST_PICTURE = 0.1;
/** Metres: out from the houses in front of a door, and before a sign. */
const [DOORSTEP, BEFORE_SIGN] = [-1.6, 2.6];
/** As a scene begins, so that nobody turns once more for it. */
const [TO_THE_FRONT, TO_THE_RIGHT, TO_THE_BACK] = [0, Math.PI / 2, Math.PI];
const NO_SOCKS: readonly Sock[] = [];
const NOBODY_ASKS: readonly Asker[] = [];
/** Metres above the ground up to which somebody can pick something up, and seconds after the answer until a sock that the town knows nothing of lies there again. */
const [WITHIN_REACH, SEEN_AGAIN_AFTER] = [1.2, 8];
/** Seconds, and metres they have to have gone. */
const POINTS_AGAIN = { after: 0.5, metres: 1 } as const;
const RECORDS_SHOWN = 5;
const RACING: ReadonlySet<Sprint["phase"]> = new Set(["counting", "out", "back"]);
/** Milliseconds. */
const [SMILES_AFTER, LOOKS_EVERY] = [750, 100];
/** Milliseconds until whoever opened the small door is through it. */
const DOOR_CLOSES_AFTER = 2000;
/** So many looks later the picture is taken wherever the camera is. */
const ARRIVES_WITHIN = 40;
const rest = (milliseconds: number) => new Promise<void>((over) => { setTimeout(over, milliseconds); });
const [LISTED, PAIRS, WHISPERS, MOST_EARS] = [6, 5, 4, 3];
/** Seconds. */
const [LOOKED_AHEAD, LOOK_AHEAD_EVERY] = [600, 10];
/** Feelings this far from nothing are worth telling. */
const STRONG = 2;

export interface Card { readonly id: string; readonly name: string }
/** Metres from one's own character, or endless for whoever is behind a door. */
export interface Nearby extends Card { readonly away: number }
/** Somebody whose person is here, too. */
export interface Present extends Nearby { readonly told: string }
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
  /** What becomes of one's own character, and what others want to know from it. */ readonly ownLife?: LifeNow; /** The same as far as secrets go by it. */ readonly seeking?: Seeker; readonly questions: readonly Question[]; /** Their own character is in the air. */ readonly isUp: boolean; readonly practice: Practice; /** Whoever is close enough to do something with, the nearest first. */ readonly around: readonly Nearby[]; /** Where one's own character is on the map, or nowhere. */ readonly spot: Point; /** Everybody else whose person is here just now. */ readonly here: readonly Present[]; /** What they stand at. */ readonly at?: PlaceId;
  /** What is on all over town, and what comes next. */ readonly occasion: OccasionNow; /** The step of an odd job that they are at. */ readonly following?: Following;
  readonly past?: { readonly title: string; readonly clock: string }; readonly stretch: number; readonly population: number;
  readonly streets: readonly Street[]; readonly now: readonly Moment[]; readonly next: readonly (Moment & { readonly in: number })[];
  readonly feuds: readonly Pair[]; readonly friends: readonly Pair[]; readonly awake: number;
  readonly gossip: readonly { readonly truth: Moment; readonly now: string; readonly isTwisted: boolean; readonly heardBy: number; readonly ears: readonly string[] }[];
}
export interface OccasionNow { readonly now?: Timed & { readonly endsIn: number; /** How much of it one's own character has caught. */ readonly caught: number }; /** The soonest first. */ readonly next: readonly (Timed & { readonly in: number })[] }
export interface LogEntry { readonly id: string; readonly at: number; readonly title?: string; readonly told: string; readonly kind: "scene" | "idea" | "chapter" | "note"; readonly scene?: string }
/** What has become of somebody since they came. */
export interface LifeNow extends Life { readonly bonds: readonly (Card & { readonly kind: BondKind; readonly since: string })[] }
/** A question that waits for one's own character to answer it. */
export interface Question { readonly id: string; readonly deed: string; readonly from: Card }
export interface Portrait {
  readonly life: LifeNow;
  readonly id: string; readonly name: string; readonly job: string; readonly want: string; /** What the one they live in is called. */ readonly street: string; readonly told: string; readonly activity: Activity;
  readonly likes: readonly Card[]; readonly hates: readonly Card[]; readonly lately: readonly { readonly id: string; readonly clock: string; readonly told: string; readonly scene?: Moment }[];
  readonly look: Look; readonly house?: House; readonly isFirstTwelve: boolean; readonly belongsToSomebody: boolean;
}

const sentence = (clause: string) => `${clause[0]!.toUpperCase()}${clause.slice(1)}${/[.!?]$/.test(clause) ? "" : "."}`;
const momentIn = (town: TownState, scene: Scene): Moment => { const { id, title, told, from, until, x, script } = scene; return { id, title, told: sentence(told), from, until, x, place: placeNear(scene), clock: clockFace(from), cast: script.cast.map((who) => nameIn(town, who)) }; };
const cardIn = (town: TownState, id: string): Card => ({ id, name: nameIn(town, id) });
const lifeNow = (town: TownState, id: string): LifeNow => ({ ...lifeOf(town, id), bonds: bondsOf(town, id).map(({ other, kind, since }) => ({ ...cardIn(town, other), kind, since: clockFace(since) })) });
const OCCASIONS_AHEAD = 4;
const NEAREST = 12;
/** Whoever is walked about by hand is awake, whatever their character usually does at this hour. */
const isAwake = (resident: Resident, walked: ReadonlySet<string>, time: number) => walked.has(resident.id) || isUp(resident, time);
const awayFrom = (here: Point, { spot }: Whoabouts) => { const { x, z } = mapOf(spot); return Math.hypot(x - here.x, z - here.z); };
/** `here` is where that one is to be seen. */
const aroundOne = (places: readonly Whoabouts[], id: string, here: Point, isAbout: (resident: Resident) => boolean): Nearby[] =>
  places.filter(({ resident }) => resident.id !== id && isAbout(resident)).map((one) => ({ id: one.resident.id, name: one.resident.name, isInside: one.spot.inside, away: awayFrom(here, one) }))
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
  readonly host: HTMLElement; /** One that has claimed its graphics. */ readonly canvas: HTMLCanvasElement; /** The last copy of the town, as text. */ readonly copy?: string; /** The visitor's own character. */ readonly own?: string;
  readonly onPress: (pressed: Pressed | undefined) => void; /** How everybody else hears where one's own character is. */ readonly walks: Omit<Means, "onLetOff" | "onFootfall">; readonly onWatching: (watching: Watching) => void; /** Tells the town what they have found or caught. Settles once it has answered. */ readonly deliver: (found: Deliver | Extract<Order, { readonly do: "sock" }>) => Promise<void>; readonly onPartOfDay: (part: PartOfDay) => void;
}
export const openLive = ({ host, canvas, copy, own: ownAtFirst, onPress, walks, onWatching, onPartOfDay, deliver }: Opening) => {
  const opening = copy ? readTown(copy) : openTown();
  const already = [...opening.settlers, ...opening.newcomers].map(({ id }) => id);
  const history = createHistory(opening);
  const stored = new Map<string, StoredEvent>();
  const sound = createSound();
  const world = createWorld(host, canvas, { onPress, onPoke: (name) => sound.play(name), onWatching, onPartOfDay });
  const company = createCompany({ ...walks, onLetOff: (what) => sound.play(what), onFootfall: (what) => sound.play(`foot-${what}`) });
  company.setOwn(ownAtFirst);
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

  const NOWHERE: Point = { x: Infinity, z: Infinity };
  /** Where everybody can be seen. */
  const placesNow = (town: TownState, time: number) => company.seen()?.places ?? placesIn(town, time);
  /** Gets one's own character there. Answers where they stand then, unless something else came up on the way. */
  const doorstepOf = (whose: string): Point => { const { home } = everybodyIn(present()).find(({ id }) => id === whose)!; return onMap(doorOf(home).x, DOORSTEP); };
  const reach = async (target: Target): Promise<Ground | undefined> => {
    goLive();
    return (await company.approach(target, now())) ? roadOf(company.stopsAt()!) : undefined;
  };

  /** What some things sound like when somebody startles them, or is caught by them. */
  const STARTLED: Partial<Record<Token, SoundName>> = { doorbell: "bicycle", cloud: "sniff", sheet: "clonk" };
  const pursuits = createPursuits({
    deliver, onStartled: (token) => sound.play(token === undefined ? "press" : STARTLED[token] ?? "press"), onPop: (burst) => sound.play(burst === "dust" ? "rustle" : "found"), onSnore: () => sound.play("snore"), onGesture: (gesture) => company.gesture(gesture, now()),
    onFound: (found, wanted) => { sound.play("found"); if (wanted > 1) world.rise(`${found}/${wanted}`); },
    onCaught: (coins) => { sound.play("step"); world.rise(`+${coins}`); },
  });
  /** The next corner on the way to what they are after, looked up again now and then. */
  let pointing: { readonly from: Point; readonly goal: Point; readonly at: number; readonly corner?: Point } | undefined;
  const cornerTo = (goal: Point, from: Point, time: number) => {
    const isOld = !pointing || pointing.goal.x !== goal.x || pointing.goal.z !== goal.z || (time - pointing.at > POINTS_AGAIN.after && Math.hypot(from.x - pointing.from.x, from.z - pointing.from.z) > POINTS_AGAIN.metres);
    if (isOld) pointing = { from: { x: from.x, z: from.z }, goal, at: time, corner: company.nextCorner(goal) };
    return pointing!.corner;
  };
  /** Everything there is to pick up or to catch around them. Whoever only watches sees what falls in the picture. */
  const quarryNow = (town: TownState, time: number, seconds: number) => {
    if (past) return undefined;
    const at = company.ownSpot();
    if (own === undefined || !at || !town.settlers.some(({ id }) => id === own)) { const goose = looseGooseAt(time); return { lying: [], falling: droppedAround({ z: streetZ(drawn?.stretch ?? 0) }, company.streets(), time), ...(goose && { goose: { ...goose, isWary: false } }) }; }
    const quarry = pursuits.next({ life: lifeOf(town, own), at, speed: Math.hypot(at.vx, at.vz), height: company.isBusy() ? Infinity : company.ownHeight(), attracts: company.attracts(), streets: company.streets() }, time, seconds);
    return { ...quarry, ...(quarry.goal && { corner: cornerTo(quarry.goal, at, time) }) };
  };

  let asking: { readonly jobs: Life["jobs"]; readonly followed?: string; readonly askers: readonly Asker[] } | undefined;
  /** Whoever still needs a hand. The very first odd job is shown by itself, and the one they are at by its trail. */
  const askersNow = (town: TownState): readonly Asker[] => {
    if (own === undefined || past || !town.settlers.some(({ id }) => id === own)) return NOBODY_ASKS;
    const [life, followed] = [lifeOf(town, own), pursuits.followed()];
    if (asking?.jobs !== life.jobs || asking?.followed !== followed || !asking) {
      const open = jobsFor(life);
      asking = { jobs: life.jobs, followed, askers: followed && open.length === ODD_JOBS.length ? NOBODY_ASKS : open.filter(({ id }) => id !== followed).map(({ id, title, giver }) => { const { x, z } = placeCalled(giver)!.spot; return { id, title, x, z }; }) };
    }
    return asking.askers;
  };

  let sprint: Sprint | undefined;
  /** Those that were picked up a moment ago, which the town has yet to hear of. */
  const pocketed = new Map<string, number>();
  const socksToFind = (town: TownState, time: number): readonly Sock[] => {
    if (own === undefined || past || !town.settlers.some(({ id }) => id === own)) return NO_SOCKS;
    return socksLeft(lifeOf(town, own), time).filter(({ nth }) => time - (pocketed.get(`${dayOf(time)} ${nth}`) ?? -Infinity) > SEEN_AGAIN_AFTER);
  };
  /** Races and socks follow from where one's own character is, in every picture. */
  const keepTrack = (time: number, socks: readonly Sock[]) => {
    const at = company.ownSpot();
    if (!at || past) return;
    if (sprint) sprint = ran(sprint, { ...at, up: company.ownHeight(), isBusy: company.isBusy() }, stopwatch());
    const sock = company.ownHeight() < WITHIN_REACH ? socks.find(({ x, z }) => Math.hypot(x - at.x, z - at.z) < Math.max(PICKED_UP_WITHIN, company.attracts())) : undefined;
    if (!sock) return;
    const [day, nth] = [dayOf(time), sock.nth];
    /** It stays in the pocket until the town has answered, however long that takes. */
    const pocket = (since: number) => { pocketed.set(`${day} ${nth}`, since); };
    pocket(Infinity);
    sound.play("found");
    void deliver({ do: "sock", day, nth }).catch(() => {}).finally(() => pocket(now()));
  };

  const occasionNow = (time: number): OccasionNow => {
    const timed = occasionAt(time);
    return { ...(timed && { now: { ...timed, endsIn: timed.until - time, caught: pursuits.caught(timed) } }), next: occasionsAfter(time, OCCASIONS_AHEAD).map((one) => ({ ...one, in: one.from - time })) };
  };

  let drawnAt = 0;
  let running = 0;
  let isCovered = false;
  const frame = (at: number) => {
    running = requestAnimationFrame(frame);
    if (isCovered || at - drawnAt < LEAST_GAP) return;
    const seconds = Math.min(LONGEST_PICTURE, (at - drawnAt) / 1000);
    drawnAt = at;
    if (past && shown() > past.until) goLive();
    const time = shown();
    const town = history.at(time);
    const socks = socksToFind(town, time);
    drawn = world.draw(town, time, { focus: past?.scene ?? attended, own, socks, quarry: quarryNow(town, time, seconds), askers: askersNow(town), isRacing: sprint !== undefined && RACING.has(sprint.phase), ...(!past && { walked: company }) });
    keepTrack(time, socks);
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
    setOwn: (id: string | undefined) => { own = id; company.setOwn(id); },
    /** Where everybody is walked who is walked by hand, and how many are watching. */
    meet: (rows: readonly KnownFooting[]) => company.learn(rows), setWatchers: company.setWatchers, setSparing: company.setSparing,
    /** One's own character sets off at once, to somewhere on the map or to somebody's door. */
    walkTo: (to: Point) => { goLive(); void company.approach({ to: () => to, near: AT }, now()); },
    walkToDoor: (whose: string) => { goLive(); void company.approach({ to: () => doorstepOf(whose), near: AT }, now()); },
    getToDoor: (whose: string) => reach({ to: () => doorstepOf(whose), near: AT, faces: TO_THE_BACK }), doorstepOf: (whose: string) => doorstepOf(whose),
    /** Wherever they are, to somebody, to a place or to a sign, so that it can be done there. */
    getReady: () => reach({ to: () => company.ownSpot(), near: 1, faces: TO_THE_FRONT }),
    getToSomebody: (id: string) => reach({ to: () => company.spotOf(id), near: BESIDE, who: id }),
    getToPlace: (id: PlaceId) => { const { spot, faces } = placeCalled(id)!; return reach({ to: () => spot, near: AT, faces }); },
    getToSign: (choice: number) => { const post = SIGNPOSTS[choice]!; return reach({ to: () => ({ x: post.x, z: post.z + BEFORE_SIGN }), near: BESIDE }); },
    /** Lets a few letters rise from one's own character. */
    letRise: world.rise,
    stop: company.stop,
    /** The odd job whose next step is shown. */
    followJob: pursuits.follow,
    /** To the next thing to do for it, and on until they have to do something themselves. Whatever is there is picked up on the way past. */
    goOnWithJob: () => {
      const next = pursuits.following();
      if (!next?.goal) return;
      goLive();
      void company.approach({ to: () => { const now = pursuits.following(); return now?.job === next.job && now.step === next.step ? now.goal : undefined; }, near: AT, strolls: () => pursuits.following()?.bestWalked ?? false, waits: () => pursuits.following()?.bestStill ?? false }, now());
    },
    /** What they say to something that asks them, counted from 0. */
    answerJob: pursuits.answer,
    /** For whoever has just managed something. */
    cheer: () => { if (own === undefined || company.isBusy()) return; company.turnTo(world.seenFrom()); company.gesture("cheer", now()); },
    /** After the goose for as long as it is loose, wherever it runs. */
    chaseGoose: () => { goLive(); void company.approach({ to: () => looseGooseAt(now()), near: AT }, now()); },
    /** Before the page is put away, the town hears what they still have in their pockets. */
    handIn: pursuits.handIn,
    /** Through the small door, to anywhere at all. */
    passThrough: async (to: Point) => {
      goLive();
      const door = gestureWith("pocket-door");
      if (!door || company.isBusy()) return;
      company.gesture(door, now());
      await rest(DOOR_CLOSES_AFTER);
      if (!company.isBusy()) company.appearAt(to, now());
    },
    /** Goes to the line. They are counted in as soon as they are there, even if somebody walks them the last part by hand. */
    race: () => {
      goLive();
      sprint = { phase: "waiting" };
      void company.approach({ to: () => ({ x: TRACK.line, z: TRACK.z }), near: AT, faces: TO_THE_RIGHT }, now());
    },
    /** Whoever comes by a friend's link starts next to them. Answers whether that friend is anywhere to be found. */
    startBeside: (id: string) => { goLive(); return company.appearBeside(id, now()); },
    /** One's own character turns round and cheers, and a moment later the picture is taken. */
    photo: async (take: Take) => {
      goLive();
      if (own !== undefined) world.watch({ kind: "person", who: own });
      for (let i = 0; i < ARRIVES_WITHIN && world.isOnTheWay(); i++) await rest(LOOKS_EVERY);
      if (own !== undefined && !company.isBusy()) { company.turnTo(world.seenFrom()); company.gesture("cheer", now()); await rest(SMILES_AFTER); }
      world.photograph(take);
    },
    /** `time` is by the same clock as the race. */
    sprint: () => sprint && { ...sprint, time: stopwatch() },
    stopRacing: () => { if (sprint?.phase === "waiting") company.stop(); sprint = undefined; },
    /** The fastest there have been, the best first. */
    records: (): readonly (Card & { readonly seconds: number })[] => { const town = present(); return recordsIn(town).slice(0, RECORDS_SHOWN).map(({ who, seconds }) => ({ ...cardIn(town, who), seconds })); },
    /** Seen at once by everybody who is there. */
    gesture: (id: GestureId) => { goLive(); company.gesture(id, now()); },
    /** For whoever has wings. */
    climb: (way: 1 | 0 | -1) => { if (way) goLive(); company.climb(way, now()); }, land: () => company.land(now()),
    push: world.push,
    /** They were told to do something, and are seen to have heard it. */
    heard: () => { if (own !== undefined) world.hop(own); },
    hold: world.hold,
    watch: (watching: Watching) => { attended = undefined; world.watch(watching); },
    attend: (scene: string) => { goLive(); attended = scene; world.watch({ kind: "action" }); },
    zoom: world.zoom, cover: world.cover, pick: world.pick, visit: world.lookAt, visitStreet: world.lookAtStreet, visitLand: world.lookAtLand, visitPlot: world.lookAtPlot,
    /** On the map. */
    lookAtSpot: (spot: { readonly x: number; readonly z: number }) => { goLive(); world.lookAtSpot(spot); },
    /** Shows somebody who passes by, for as long as they do. */
    visitPassing: (id: string) => { const spot = CRITTERS.find((one) => one.id === id)?.at(now()); if (spot) { goLive(); world.lookAtSpot(onMap(spot.x, spot.z)); } },
    /** The spot on the road in the middle of the picture. */
    lookingAt: () => drawn?.x ?? LENGTH / 2,
    /** The same on the map, from left to right. */
    lookingAcross: () => onMap(drawn?.x ?? LENGTH / 2).x,
    /** Shows something again, wherever it was. */
    replay: ({ id, from, until, title }: Moment) => { goLive(); past = { scene: id, from: from - 1, since: performance.now(), until: Math.min(until, now()), title }; world.watch({ kind: "action" }); },
    /** Something that can still be shown again. Older ones are only in the written log. */
    sceneOf: (id: string): Moment | undefined => { const town = present(); const scene = town.log.find((one) => one.id === id); return scene && momentIn(town, scene); },
    lookOf: (id: string): Look | undefined => everybodyIn(present()).find((one) => one.id === id)?.look,
    /** What is behind the front door of whoever lives there. */
    roomOf: (id: string): Room => { const town = present(); return town.settlers.some((one) => one.id === id) ? roomOf(lifeOf(town, id)) : roomOfResident(id); },
    /** By lot or plot, or by who lives there. */
    houseOf: (id: string): House | undefined => { const time = now(); const town = history.at(time); return housesAt(town, time).get(town.settlers.find((one) => one.id === id)?.home ?? id); },
    snapshot: (): Snapshot => {
      const time = now();
      const town = history.at(time);
      const scenes = company.seen()?.scenes ?? scenesAt(town, time);
      const [places, spot] = [placesNow(town, time), company.ownSpot() ?? NOWHERE];
      const others = new Set(company.others(time));
      const isAbout = (resident: Resident) => isAwake(resident, others, time);
      return {
        ...(own !== undefined && { ownLife: lifeNow(town, own), seeking: { life: lifeOf(town, own), before: justDid(town, own, time), place: placeAt(spot)?.id, weather: weatherAt(town, time)?.weather } }), isUp: company.isUp(), practice: company.practice(), questions: town.asked.filter(({ to, until }) => to === own && until > time).map(({ id, deed, who }) => ({ id, deed, from: cardIn(town, who) })), around: own === undefined ? [] : aroundOne(places, own, spot, isAbout), here: places.filter(({ resident }) => others.has(resident.id)).map((one) => ({ id: one.resident.id, name: one.resident.name, away: awayFrom(spot, one), told: doing(one).told })).sort((a, b) => a.away - b.away), spot, at: own === undefined ? undefined : placeAt(spot)?.id,
        occasion: occasionNow(time), ...(pursuits.following() && { following: pursuits.following() }),
        time, clock: clockFace(time), day: dayOf(time) + 1, said, ...(past && { past: { title: past.title, clock: clockFace(past.from) } }), stretch: drawn?.stretch ?? 0,
        population: everybodyIn(town).length, streets: streetsIn(town, time), story: storyIn(town, time, own), sagas: town.sagas, weather: weatherAt(town, time)?.weather, ideasNow: scenes.filter(({ form }) => form === "idea").length, mostIdeas: MOST_IDEAS_AT_ONCE, now: scenes.map((scene) => momentIn(town, scene)),
        next: comingAfter(time).slice(0, LISTED).map((scene) => ({ ...momentIn(town, scene), in: scene.from - time })),
        feuds: pairsIn(town, time, -1), friends: pairsIn(town, time, 1), awake: places.filter((one) => doing(one).activity !== "asleep").length,
        gossip: [...town.rumours].sort((a, b) => b.told - a.told || b.last - a.last).flatMap(({ scene, told, knownTo }) => {
          const truth = town.log.find(({ id }) => id === scene);
          if (!truth) return [];
          const twisted = truth.whispers[Math.min(told, truth.whispers.length) - 1];
          return [{ truth: momentIn(town, truth), now: sentence(twisted ?? truth.told), isTwisted: twisted !== undefined, heardBy: knownTo.length, ears: knownTo.slice(0, MOST_EARS) }];
        }).slice(0, WHISPERS),
      };
    },
    /** Whether they are neither behind a door nor asleep, so that something can be done with them. */
    isOut: (id: string): boolean => {
      const time = now();
      const one = placesNow(history.at(time), time).find(({ resident }) => resident.id === id);
      return one !== undefined && !one.spot.inside && isAwake(one.resident, new Set(company.others(time)), time);
    },
    portrait: (id: string): Portrait | undefined => {
      const time = now();
      const town = history.at(time);
      const about = placesNow(town, time).find(({ resident }) => resident.id === id);
      if (!about) return undefined;
      const { name, job, want, home, look } = about.resident;
      const lately = [
        ...town.log.filter(({ script, until }) => until <= time && script.cast.includes(id)).map((one) => ({ id: one.id, at: one.from, told: sentence(one.told), scene: momentIn(town, one) })),
        ...town.notes.filter(({ who, at }) => at <= time && who.includes(id)).map((note) => ({ id: note.id, at: note.at, told: sentence(note.told) })),
      ].sort((a, b) => b.at - a.at).slice(0, LISTED);
      const felt = (sign: 1 | -1) => Object.entries(town.feelings).filter(([key, by]) => key.startsWith(`${id}>`) && by * sign >= 1).sort(([, a], [, b]) => (b - a) * sign).slice(0, 3).map(([key]) => cardIn(town, key.split(">")[1]!));
      return { life: lifeNow(town, id), id, name, job, want, street: stretchName(plotOf(home)?.stretch ?? 0), house: housesAt(town, time).get(home), look, isFirstTwelve: RESIDENTS.some((one) => one.id === id), belongsToSomebody: town.settlers.some((one) => one.id === id), ...doing(about), likes: felt(1), hates: felt(-1), lately: lately.map(({ at, ...one }) => ({ ...one, clock: clockFace(at) })) };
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
