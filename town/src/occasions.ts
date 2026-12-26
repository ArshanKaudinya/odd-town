/** What comes over the whole town for a while. It follows from the time alone, so it is the same for everybody, and nothing has to be sent. */
import { lerp, smooth } from "../drawing/geometry.ts";
import { chanceFor } from "./chance.ts";
import { HOUR, MINUTE } from "./clock.ts";
import { along } from "./critters.ts";
import { lifeOf, MOST_COINS, type Life, type Lives } from "./lives.ts";
import type { Powers } from "./shop.ts";
import { LENGTH } from "./street.ts";

interface Occasion {
  readonly title: string; /** Seconds. */ readonly lasts: number; /** While it is on. */ readonly told: string; /** What to do about it. */ readonly hint: string;
  /** Coins for each thing caught, how many of them pay, and what is told of whoever has caught all of those. */ readonly pays?: { readonly each: number; readonly most: number; readonly told: string };
  /** Times as tall. */ readonly size?: number; readonly gives?: Partial<Powers>;
}
export const OCCASIONS = {
  shower: { title: "Golden sock shower", lasts: 20 * MINUTE, told: "It is raining golden socks", hint: "They fall on every street and the square. Run over them before they go off.", pays: { each: 2, most: 25, told: "came out of the sock shower with full pockets" } },
  goose: { title: "The goose is loose", lasts: 12 * MINUTE, told: "Somebody left the gate open", hint: "Catch it on Main Street or the square. It pays to be let go.", pays: { each: 10, most: 5, told: "caught the goose until the goose was tired of it" } },
  small: { title: "The small hour", lasts: 8 * MINUTE, told: "Everybody is small", hint: "It wears off. Have a look at the town from down there.", size: 0.42 },
  floating: { title: "Gravity’s day off", lasts: 8 * MINUTE, told: "Gravity has the day off", hint: "Jump. Coming down takes a while.", gives: { leap: 4, floats: 1.9 } },
} as const satisfies Readonly<Record<string, Occasion>>;
export type OccasionId = keyof typeof OCCASIONS;
export const occasionCalled = (id: OccasionId): Occasion => OCCASIONS[id];

/** On the hour it is always the same, so that people can come back for it. On the half hour it is one of the others. */
const [ON_THE_HOUR, ON_THE_HALF] = ["shower", ["goose", "floating", "small"]] as const satisfies readonly [OccasionId, readonly OccasionId[]];
const EVERY = HOUR / 2;
export interface Timed { readonly id: OccasionId; /** Which one since the town opened. */ readonly nth: number; readonly from: number; readonly until: number }
export const occasionNumber = (nth: number): Timed => { const [id, from]: readonly [OccasionId, number] = [nth % 2 ? ON_THE_HALF[((nth - 1) / 2) % ON_THE_HALF.length]! : ON_THE_HOUR, nth * EVERY]; return { id, nth, from, until: from + OCCASIONS[id].lasts }; };
export const occasionAt = (time: number): Timed | undefined => { const now = occasionNumber(Math.floor(time / EVERY)); return time >= 0 && time < now.until ? now : undefined; };
/** Seconds in which it comes over everybody, and wears off. */
const COMES_OVER = 1.5;
/** Times as tall as usual. */
export const sizeAt = (time: number) => { const now = occasionAt(time); const { size = 1 } = now ? occasionCalled(now.id) : {}; return size === 1 ? 1 : lerp(1, size, smooth(Math.min(1, (time - now!.from) / COMES_OVER, (now!.until - time) / COMES_OVER))); };
/** The ones to come, the soonest first. */
export const occasionsAfter = (time: number, count: number): readonly Timed[] => Array.from({ length: count }, (_, i) => occasionNumber(Math.floor(time / EVERY) + 1 + i));

export interface Falling { /** The same on every page. */ readonly id: string; /** On the ground of a stretch. */ readonly stretch: number; readonly x: number; readonly z: number; /** Seconds until it is down. */ readonly lands: number; /** Seconds until it is gone. */ readonly left: number }
/** Seconds between two of them over the same piece of ground, on the way down, and on the ground. */
const [FALLS_EVERY, FALLS_FOR, LIES_FOR] = [2.2, 2.6, 24];
/** Clear of whatever stands about: a street, and the open middle of the square. */
const GROUNDS = { street: { left: 1.5, right: LENGTH - 1.5, back: -1.3, front: 3 }, square: { left: -35, right: -11, back: -2.2, front: 4.6 } } as const;
/** What is on its way down to a stretch, or lies there. The square belongs to the first. */
export const fallingOn = (stretch: number, time: number): readonly Falling[] => {
  const now = occasionAt(time);
  if (now?.id !== "shower") return [];
  const latest = Math.floor((time - now.from) / FALLS_EVERY);
  const grounds = stretch ? [GROUNDS.street] : [GROUNDS.street, GROUNDS.square];
  return Array.from({ length: Math.ceil((FALLS_FOR + LIES_FOR) / FALLS_EVERY) }, (_, i) => latest - i).filter((nth) => nth >= 0).flatMap((nth) => grounds.flatMap(({ left, right, back, front }, i): Falling[] => {
    const since = time - now.from - nth * FALLS_EVERY;
    const chance = chanceFor("shower", now.nth, stretch, i, nth);
    return since < FALLS_FOR + LIES_FOR ? [{ id: `${now.nth} ${stretch} ${i} ${nth}`, stretch, x: chance.between(left, right), z: chance.between(back, front), lands: Math.max(0, FALLS_FOR - since), left: FALLS_FOR + LIES_FOR - since }] : [];
  }));
};

/** Seconds once round, from the square to the end of Main Street and back. It has to get its breath now and then. */
const ROUND = 62;
const runs = along([-31, 2.4], [-20, -2.6, 1.6], [-13, 3.4], [-4, 1.2, 1.4], [9, 3], [21, 0, 1.6], [33, 2.8], [45, 0.4, 1.6], [58, 2.6, 1.8], [49, 3.2], [38, 0.2, 1.4], [24, 3.2], [12, 0, 1.6], [-2, 2.6], [-12, -1.6, 1.4], [-24, 4.4], [-31, 2.4]);
/** Where the loose goose is, on the map. */
export const looseGooseAt = (time: number) => { const now = occasionAt(time); return now?.id === "goose" ? runs((time - now.from) % ROUND, ROUND, 0) : undefined; };
/** Seconds. It is on its guard for a while after it got away. */
export const WARY_FOR = 9;

/** The last catches may be told a little after it is over. */
const TOLD_WITHIN = MINUTE;
export const catchesOf = ({ caught }: Pick<Life, "caught">, nth: number) => (caught?.nth === nth ? caught.total : 0);
export const isCounted = ({ nth, total }: { readonly nth: number; readonly total: number }, time: number) => {
  if (!Number.isInteger(nth) || !Number.isInteger(total) || nth < 0) return false;
  const { id, from, until } = occasionNumber(nth);
  return time >= from && time < until + TOLD_WITHIN && total > 0 && total <= (occasionCalled(id).pays?.most ?? 0);
};
/** `total` is all that they have caught this time, so that hearing the same twice changes nothing. Nothing, if there is no more to it than before. */
export const paidForCatches = <Town extends Lives>(town: Town, who: string, { nth, total }: { readonly nth: number; readonly total: number }, time: number): { readonly town: Town; /** Once they have caught all that pay. */ readonly told?: string } | undefined => {
  const life = lifeOf(town, who);
  const more = total - catchesOf(life, nth);
  if (!isCounted({ nth, total }, time) || more <= 0) return undefined;
  const { each, most, told } = occasionCalled(occasionNumber(nth).id).pays!;
  return { ...(total === most && { told }), town: { ...town, lives: { ...town.lives, [who]: { ...life, coins: Math.min(MOST_COINS, life.coins + more * each), caught: { nth, total } } } } };
};
