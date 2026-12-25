/** What a secret can wait for, in words that can be put together. */
import type { Keepsake } from "../keepsakes.ts";
import type { PlaceId } from "../places.ts";
import type { Weather } from "../script.ts";
import type { Moment } from "../secrets.ts";

export type When = (moment: Moment) => boolean;
export const both = (one: When, other: When): When => (moment) => one(moment) && other(moment);
export const withWhom = (id: string): When => ({ them }) => them?.id === id;
export const at = (where: PlaceId): When => ({ place }) => place === where;
export const holding = (what: Keepsake): When => ({ life }) => life.holds?.id === what;
export const whileIt = (falls: Weather): When => ({ weather }) => weather === falls;
/** From one hour to another, also over midnight. */
export const between = (from: number, until: number): When => ({ hour }) => (from < until ? hour >= from && hour < until : hour >= from || hour < until);
export const afterDark = between(19, 5);
/** One of these was the very last thing they did. */
export const rightAfter = (...deeds: readonly string[]): When => ({ before }) => deeds.includes(before.at(-1) ?? "");
/** They did all of these a moment ago, in any order. */
export const soonAfter = (...deeds: readonly string[]): When => ({ before }) => deeds.every((one) => before.includes(one));
export const onceDone = (id: string): When => ({ life }) => Boolean(life.done[id]);
export const notYet = (id: string): When => ({ life }) => !life.done[id];
/** Every third time, say, that they do it. */
export const everyNth = (nth: number): When => ({ deed, life }) => (life.done[deed.id] ?? 0) % nth === nth - 1;
/** At once for whoever has yet to find it, and after that only now and then, so that the ordinary deed is still to be had. */
export const seldomAgain = (id: string): When => (moment) => notYet(id)(moment) || everyNth(3)(moment);
