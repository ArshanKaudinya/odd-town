/** What one's own character is after just now: the step they are at of an odd job, and whatever the whole town is out to catch. */
import type { Line, Spot, Token } from "../src/beats.ts";
import type { Order } from "../src/events.ts";
import type { GestureId } from "../src/footing.ts";
import type { Life } from "../src/lives.ts";
import { changedBy, isDone, isOffered, jobCalled, jobGivenAt, stepsDone, stepsOf, type OddJob } from "../src/odd-jobs.ts";
import { catchesOf, fallingOn, looseGooseAt, occasionAt, occasionCalled, WARY_FOR, type Timed } from "../src/occasions.ts";
import { placeCalled, PLACES, type PlaceId } from "../src/places.ts";
import type { Burst } from "../src/script.ts";
import { STRIDE } from "../src/street.ts";
import { mapOf, streetNear } from "../world/map.ts";
import type { Dropped, Lying, Popped, Quarry, Said } from "../world/world.ts";
import { createBeats, type Scene } from "./beats.ts";
import { createTalk } from "./talk.ts";

/** The step they are at, for whoever reads about it. */
export interface Following extends Pick<Scene, "told" | "hint" | "found" | "wanted" | "answers" | "bestWalked" | "bestStill"> { readonly job: OddJob; readonly step: number; readonly of: number; readonly goal?: Spot }
export interface Hunter { readonly life: Life; readonly at: Spot; /** Metres a second. */ readonly speed: number; /** Metres above the ground. */ readonly height: number; /** From how far golden socks come to them by themselves. */ readonly attracts: number; readonly streets: number }
export type Deliver = Extract<Order, { readonly do: "job" | "caught" }>;

/** Metres. */
const [WITHIN_REACH, CAUGHT_WITHIN] = [1.2, 1.45];
/** Seconds after which nothing is left of what went off. */
const WATCHED_FOR = 8;
/** Metres from which something they helped greets them, and from which it has seen them off. */
const [GREETS_WITHIN, SEEN_OFF] = [7, 12];
/** Metres a second at which a sock is drawn to a magnet. */
const DRAWN_AT = 9;
/** Seconds between two times that the town hears of catches, and until something it was told and never answered can be done again. */
const [TOLD_EVERY, ANSWERS_WITHIN] = [10, 8];
/** Metres above the ground from which nobody reaches down. */
const OUT_OF_REACH = 1.2;
const [NOTHING_LIES, NOTHING_FALLS]: readonly [Pick<Quarry, "lying">, Pick<Quarry, "falling">] = [{ lying: [] }, { falling: [] }];
/** Metres from the middle of a place to where it speaks, for all that is not of the usual height. */
const MOUTHS: Readonly<Record<string, readonly [x: number, up: number, z: number]>> = { lighthouse: [-1.2, 3.1, 3.4], "spare-moon": [0, 3.1, 0.6], "echo-horn": [0, 3.2, 0.6], "wrong-tree": [0, 3.4, 0.8], "lone-door": [0, 2.9, 0.4], sandpit: [0, 0.9, 0], "model-town": [0, 1.9, 0.4], "mushroom-ring": [0, 1.7, -1.6], "dance-floor": [0, 0.8, 0], "big-toe": [0.6, 3.4, 1.2], bobble: [0, 3, 0.6] };
const USUALLY_UP = 2.7;
/** The same for whatever is about, over its feet. */
const SPEAKS_AT: Readonly<Partial<Record<Token, number>>> = { firefly: 1.3, mushroom: 0.95, slipper: 0.8, dark: 1.1, flower: 0.8, sheet: 1.2, leaf: 0.5, cloud: 0.7, hand: 2.6, sheep: 1 };
const TOKEN_NAMES: Readonly<Record<Token, string>> = { firefly: "A firefly", key: "The key", doorbell: "The doorbell", cloud: "The small cloud", slipper: "A slipper", mushroom: "A mushroom", minutes: "The minutes", sheet: "The sheet", "watering-can": "The watering can", leaf: "A leaf", word: "The echo", dark: "The dark", flower: "A flower", glove: "The glove", hand: "A hand", sheep: "A sheep" };
const capital = (text: string) => `${text[0]!.toUpperCase()}${text.slice(1)}`;
/** Who says it, and where that is just now. Whatever has gone is heard from where they are themselves. */
const saidBy = ([by, text]: Line, at: Spot, lying: readonly Lying[]): Said => {
  if (typeof by !== "string") return { name: by.name, text, x: by.x, z: by.z, up: by.up, standsThere: true };
  const place = placeCalled(by);
  if (place) { const [dx, up, dz] = MOUTHS[by] ?? [0, USUALLY_UP, 0]; return { name: capital(place.name), text, x: place.at.x + dx, z: place.at.z + dz, up, standsThere: true }; }
  const token = by as Token;
  const one = lying.find((other) => other.token === token) ?? { ...at, up: USUALLY_UP };
  return { name: TOKEN_NAMES[token], text, x: one.x, z: one.z, up: (one.up ?? 0) + (SPEAKS_AT[token] ?? 1.4), standsThere: false };
};
const apart = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.z - b.z);

/** All that lies or falls on the street somebody is in, and on those next to it. */
export const droppedAround = ({ z }: Pick<Spot, "z">, streets: number, time: number): readonly Dropped[] => {
  if (occasionAt(time)?.id !== "shower") return [];
  const here = streetNear(z, streets);
  return [here - 1, here, here + 1].filter((stretch) => stretch >= 0 && stretch < streets).flatMap((stretch) => fallingOn(stretch, time).map(({ id, x, z: out, lands, left }): Dropped => { const at = mapOf({ x: stretch * STRIDE + x, z: out, beside: stretch }); return { id, x: at.x, z: at.z, lands, left }; }));
};

export const createPursuits = ({ deliver, onFound, onCaught, onStartled, onPop, onSnore, onGesture }: {
  readonly deliver: (order: Deliver) => Promise<void>; /** One of so many. */ readonly onFound: (found: number, wanted: number) => void; /** It pays so much. */ readonly onCaught: (coins: number) => void;
  /** It has seen them, or has got them. Without a token it is the goose. */ readonly onStartled: (token?: Token) => void; /** Something goes off beside them. */ readonly onPop: (burst: Burst | "dust") => void; /** Somebody they had better not wake. */ readonly onSnore: () => void; /** What their own character does with an answer. */ readonly onGesture: (gesture: GestureId) => void;
}) => {
  let followed: string | undefined;
  let handedIn: { readonly job: string; readonly step: number; readonly at: number } | undefined;
  let catches: { readonly nth: number; readonly ids: Set<string>; readonly drawn: Map<string, Spot>; total: number; told: number; toldAt: number; waryUntil: number } | undefined;
  let now: Following | undefined;
  let [asked, clock]: [{ readonly job: string; readonly step: number } | undefined, number] = [undefined, 0];
  let popped: readonly (Omit<Popped, "since"> & { readonly from: number })[] = [];
  /** Whoever was in it stays for the last words of a job. */
  let parting: readonly Lying[] = [];
  /** Which of those they have helped they are with. */
  let greeted: PlaceId | undefined;
  const talk = createTalk();
  const beats = createBeats(talk, {
    onFound, onStartled, onSnore, onGesture,
    onPop: (burst, { x, z }) => { popped = [...popped.filter(({ from }) => clock - from < WATCHED_FOR), { key: `job ${clock} ${popped.length}`, burst, x, z, from: clock }]; onPop(burst); },
    onOver: (chose) => {
      const { job, step } = asked!;
      handedIn = { job, step, at: clock };
      void deliver({ do: "job", job, step, ...(chose !== undefined && { chose }) }).catch(() => {});
    },
  });

  /** The town answers a moment later, and nobody waits for that. */
  const stepOf = (life: Life, job: OddJob) => Math.max(stepsDone(life, job.id), handedIn?.job === job.id ? handedIn.step + 1 : 0);
  /** What it never heard of is there to be done again, but not at once, or a page without a connection would never stop asking. */
  const lookBack = (life: Life, time: number) => {
    if (!handedIn || time - handedIn.at < ANSWERS_WITHIN) return;
    for (let step = stepsDone(life, handedIn.job); step <= handedIn.step; step++) beats.again(handedIn.job, step);
    handedIn = undefined;
  };
  const nextAfter = ({ id, sendsTo }: OddJob, life: Life) => { const next = sendsTo && jobCalled(sendsTo.job); return next && isOffered({ jobs: { ...life.jobs, [id]: Infinity } }, next) ? [sendsTo.says] : []; };
  const bid = (job: OddJob, life: Life, lying: readonly Lying[]) => { [parting, greeted] = [lying.map((one) => ({ ...one, isTaken: true })), job.giver]; talk.goOn(nextAfter(job, life)); };
  const work = ({ life, at, speed, height }: Hunter, time: number, seconds: number): Pick<Quarry, "lying" | "goal"> => {
    now = undefined;
    const job = followed === undefined ? undefined : jobCalled(followed);
    if (talk.quietFor(time)) parting = [];
    lookBack(life, time);
    if (!job || !isOffered(life, job)) return { lying: parting };
    const step = stepOf(life, job);
    if (step >= stepsOf(job).length) return { lying: parting };
    [asked, clock] = [{ job: job.id, step }, time];
    const scene = beats.next(job, step, { at, speed, isLow: height < OUT_OF_REACH }, time, seconds);
    if (!scene) return NOTHING_LIES;
    const { lying, goal, ...told } = scene;
    if (handedIn?.at === time && step === stepsOf(job).length - 1) bid(job, life, lying);
    now = { job, step, of: stepsOf(job).length, ...told, ...(goal && { goal }) };
    return { lying, ...(goal && { goal }) };
  };

  /** Whoever they have helped has something to say whenever they come by. */
  const greetings = new Map<string, number>();
  const greet = ({ life, at }: Hunter, time: number) => {
    if (greeted && apart(placeCalled(greeted)!.spot, at) > SEEN_OFF) greeted = undefined;
    if (greeted || talk.quietFor(time) < 1 || now) return;
    const place = PLACES.find(({ id, spot }) => apart(spot, at) < GREETS_WITHIN && jobGivenAt(id));
    const job = place && jobGivenAt(place.id)!;
    if (!job || !isDone(life, job)) return;
    greeted = place.id;
    const nth = greetings.get(place.id) ?? 0;
    greetings.set(place.id, nth + 1);
    const lines = job.later[changedBy(life).get(place.id)!] ?? job.later[0]!;
    talk.goOn([lines[nth % lines.length]!, ...nextAfter(job, life)]);
  };

  const hand = (order: Deliver) => { void deliver(order).catch(() => {}); };
  const chase = ({ life, at, height, attracts, streets }: Hunter, time: number, seconds: number): Pick<Quarry, "falling" | "goose"> => {
    const timed = occasionAt(time);
    const pays = timed && occasionCalled(timed.id).pays;
    if (!timed || !pays) { if (catches && catches.told < catches.total) { hand({ do: "caught", nth: catches.nth, total: catches.total }); catches.told = catches.total; } return NOTHING_FALLS; }
    if (catches?.nth !== timed.nth) { const total = catchesOf(life, timed.nth); catches = { nth: timed.nth, ids: new Set(), drawn: new Map(), total, told: total, toldAt: time, waryUntil: -Infinity }; }
    const mine = catches;
    mine.total = Math.max(mine.total, catchesOf(life, timed.nth));
    const isLow = height < OUT_OF_REACH;
    const isFull = mine.total >= pays.most;
    const caught = () => { mine.total++; onCaught(pays.each); };
    const goose = looseGooseAt(time);
    if (goose && isLow && !isFull && time > mine.waryUntil && apart(goose, at) < CAUGHT_WITHIN) { mine.waryUntil = time + WARY_FOR; caught(); }
    const falling = droppedAround(at, streets, time).flatMap((one): Dropped[] => {
      const { id, lands } = one;
      if (mine.ids.has(id)) return [];
      const lies = mine.drawn.get(id) ?? one;
      const away = apart(lies, at);
      if (lands > 0 || !isLow || isFull) return [one];
      if (away < WITHIN_REACH) { mine.ids.add(id); mine.drawn.delete(id); caught(); return []; }
      if (away > attracts) return [{ ...one, x: lies.x, z: lies.z }];
      const by = Math.min(1, (DRAWN_AT * seconds) / away);
      const drawn = { x: lies.x + (at.x - lies.x) * by, z: lies.z + (at.z - lies.z) * by };
      mine.drawn.set(id, drawn);
      return [{ ...one, ...drawn }];
    });
    if (mine.total > mine.told && (time - mine.toldAt > TOLD_EVERY || mine.total === pays.most)) { [mine.told, mine.toldAt] = [mine.total, time]; hand({ do: "caught", nth: mine.nth, total: mine.total }); }
    return { falling, ...(goose && { goose: { x: goose.x, z: goose.z, heading: goose.heading, isWary: time < mine.waryUntil } }) };
  };

  return {
    /** Nothing calls it off. */
    follow: (job: string | undefined) => { if (job !== undefined && job !== followed) talk.hush(); followed = job; now = undefined; },
    followed: () => followed,
    /** To what they are asked just now, counted from 0. */
    answer: beats.answer,
    /** Everything there is to pick up within reach is picked up. */
    next: (hunter: Hunter, time: number, seconds: number): Quarry => {
      const { lying, goal } = work(hunter, time, seconds);
      greet(hunter, time);
      const line = talk.now(time);
      return { lying, popped: popped.map(({ from, ...one }) => ({ ...one, since: time - from })), ...(goal && { goal }), ...(line && { said: saidBy(line, hunter.at, lying) }), ...chase(hunter, time, seconds) };
    },
    following: () => now,
    /** How much they have caught of what is out there just now. */
    caught: (timed: Timed) => (catches?.nth === timed.nth ? catches.total : 0),
    /** Before the page is put away. */
    handIn: () => { if (catches && catches.total > catches.told) { catches.told = catches.total; hand({ do: "caught", nth: catches.nth, total: catches.total }); } },
  };
};
