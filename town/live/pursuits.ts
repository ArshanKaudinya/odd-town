/** What one's own character is after just now: the step they are at of an odd job, and whatever the whole town is out to catch. */
import type { Order } from "../src/events.ts";
import type { Life } from "../src/lives.ts";
import { isDone, jobCalled, stepsDone, stepsOf, type OddJob, type Spot } from "../src/odd-jobs.ts";
import { catchesOf, fallingOn, looseGooseAt, occasionAt, occasionCalled, WARY_FOR, type Timed } from "../src/occasions.ts";
import { STRIDE } from "../src/street.ts";
import { mapOf, streetNear } from "../world/map.ts";
import type { Dropped, Quarry } from "../world/world.ts";

/** The step they are at, for whoever reads about it. */
export interface Following { readonly job: OddJob; readonly step: number; readonly of: number; readonly told: string; readonly hint: string; /** Of the things to pick up. */ readonly found: number; readonly wanted: number; readonly goal: Spot }
export interface Hunter { readonly life: Life; readonly at: Spot; /** Metres above the ground. */ readonly height: number; /** From how far golden socks come to them by themselves. */ readonly attracts: number; readonly streets: number }
export type Deliver = Extract<Order, { readonly do: "job" | "caught" }>;

/** Metres. */
const [WITHIN_REACH, THERE, CAUGHT_WITHIN] = [1.2, 1.7, 1.45];
/** From how near somebody makes it run away. */
const STARTLED_WITHIN = 3.6;
/** Metres a second at which a sock is drawn to a magnet. */
const DRAWN_AT = 9;
/** Seconds between two times that the town hears of catches, and until something it was told and never answered can be done again. */
const [TOLD_EVERY, ANSWERS_WITHIN] = [10, 8];
/** Metres above the ground from which nobody reaches down. */
const OUT_OF_REACH = 1.2;
const [NOTHING_LIES, NOTHING_FALLS]: readonly [Pick<Quarry, "lying">, Pick<Quarry, "falling">] = [{ lying: [] }, { falling: [] }];
const apart = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.z - b.z);
const nearest = (at: Spot, spots: readonly Spot[]) => spots.reduce((best, one) => (apart(one, at) < apart(best, at) ? one : best));

/** All that lies or falls on the street somebody is in, and on those next to it. */
export const droppedAround = ({ z }: Pick<Spot, "z">, streets: number, time: number): readonly Dropped[] => {
  if (occasionAt(time)?.id !== "shower") return [];
  const here = streetNear(z, streets);
  return [here - 1, here, here + 1].filter((stretch) => stretch >= 0 && stretch < streets).flatMap((stretch) => fallingOn(stretch, time).map(({ id, x, z: out, lands, left }): Dropped => { const at = mapOf({ x: stretch * STRIDE + x, z: out, beside: stretch }); return { id, x: at.x, z: at.z, lands, left }; }));
};

export const createPursuits = ({ deliver, onFound, onCaught, onStartled }: {
  readonly deliver: (order: Deliver) => Promise<void>; /** One of so many. */ readonly onFound: (found: number, wanted: number) => void; /** It pays so much. */ readonly onCaught: (coins: number) => void; readonly onStartled: () => void;
}) => {
  let followed: string | undefined;
  /** What has been found in the step they are at, by its number, or how often the only one has run away. */
  let search: { readonly step: string; found: ReadonlySet<number>; hops: number } = { step: "", found: new Set(), hops: 0 };
  let handedIn: { readonly job: string; readonly step: number; readonly at: number } | undefined;
  let catches: { readonly nth: number; readonly ids: Set<string>; readonly drawn: Map<string, Spot>; total: number; told: number; toldAt: number; waryUntil: number } | undefined;
  let now: Following | undefined;

  /** The town answers a moment later, and nobody waits for that. */
  const stepOf = (life: Life, job: OddJob, time: number) => Math.max(stepsDone(life, job.id), handedIn?.job === job.id && time - handedIn.at < ANSWERS_WITHIN ? handedIn.step + 1 : 0);
  const work = ({ life, at, height }: Hunter, time: number): Pick<Quarry, "lying" | "goal"> => {
    now = undefined;
    const job = followed === undefined ? undefined : jobCalled(followed);
    if (!job || isDone(life, job)) return NOTHING_LIES;
    const [steps, step] = [stepsOf(job), stepOf(life, job, time)];
    const errand = steps[step];
    if (!errand) return NOTHING_LIES;
    const key = `${job.id} ${step}`;
    if (search.step !== key) search = { step: key, found: new Set(), hops: 0 };
    const { spots, token, runsAway } = errand;
    const isLow = height < OUT_OF_REACH;
    if (runsAway && isLow && search.hops < spots.length - 1 && apart(at, spots[search.hops]!) < STARTLED_WITHIN) { search.hops++; onStartled(); }
    const left = runsAway ? [search.hops] : spots.flatMap((_, i) => (search.found.has(i) ? [] : [i]));
    const wanted = runsAway ? 1 : spots.length;
    const reached = isLow ? left.find((i) => apart(at, spots[i]!) < (token ? WITHIN_REACH : THERE)) : undefined;
    if (reached !== undefined) {
      search.found = new Set([...search.found, reached]);
      onFound(search.found.size, wanted);
      if (search.found.size === wanted) { handedIn = { job: job.id, step, at: time }; void deliver({ do: "job", job: job.id, step }).catch(() => { handedIn = undefined; }); return NOTHING_LIES; }
    }
    const remaining = left.filter((i) => i !== reached);
    const goal = nearest(at, remaining.map((i) => spots[i]!));
    now = { job, step, of: steps.length, told: errand.told, hint: errand.hint, found: search.found.size, wanted, goal };
    return { goal, lying: token ? remaining.map((i) => ({ key: runsAway ? key : `${key} ${i}`, token, ...spots[i]! })) : [] };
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
    follow: (job: string | undefined) => { followed = job; now = undefined; },
    followed: () => followed,
    /** Everything there is to pick up within reach is picked up. */
    next: (hunter: Hunter, time: number, seconds: number): Quarry => ({ ...work(hunter, time), ...chase(hunter, time, seconds) }),
    following: () => now,
    /** How much they have caught of what is out there just now. */
    caught: (timed: Timed) => (catches?.nth === timed.nth ? catches.total : 0),
    /** Before the page is put away. */
    handIn: () => { if (catches && catches.total > catches.told) { catches.told = catches.total; hand({ do: "caught", nth: catches.nth, total: catches.total }); } },
  };
};
