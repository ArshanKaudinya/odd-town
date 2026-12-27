/** What lasts of somebody's life apart from their looks: what is in their hands, what they keep doing, what they own, what they did, and what they are to each other. */
import type { Action, Mood, Thing } from "../drawing/vocabulary.ts";
import type { AnyMove } from "./moves.ts";
import type { Gait } from "./script.ts";
import type { FurnitureId, Room } from "./room.ts";
import type { BelongingId, WareId } from "./shop.ts";

/** Something they do from now on whenever they have a moment. */
export interface Habit { /** As it follows their name: "is dancing". */ readonly told: string; readonly action?: Action; readonly move?: AnyMove; readonly gait?: Gait; readonly mood?: Mood; readonly says?: readonly string[] }
export interface Fact { readonly text: string; readonly at: number; /** What it came from. */ readonly from: string }
export interface Life {
  readonly holds?: Thing; readonly habit?: Habit; /** Pretend money. */ readonly coins: number; /** What they bought or were given. Lives from before there was a shop do not say. */ readonly owns?: readonly BelongingId[];
  /** Their best race along Main Street, when that was, and when they last ran it at all. */ readonly sprint?: { readonly seconds: number; readonly at: number; readonly last: number };
  /** Which golden socks they found on the last day that they found any. */ readonly socks?: { readonly day: number; readonly found: readonly number[] };
  /** How many steps of each odd job they have done. */ readonly jobs?: Readonly<Record<string, number>>; /** Which answer they gave in each, counted from 0. */ readonly chose?: Readonly<Record<string, number>>;
  /** What they caught the last time that there was anything to catch. */ readonly caught?: { readonly nth: number; readonly total: number };
  /** What is behind their door, unless it is as they found it, and the furniture that they bought. */ readonly room?: Room; readonly furniture?: readonly FurnitureId[];
  /** How often they did each deed. */ readonly done: Readonly<Record<string, number>>;
  /** When a deed that only pays now and then last did. */ readonly paid: Readonly<Record<string, number>>;
  /** What everybody knows of them since they came, the latest last. */ readonly facts: readonly Fact[];
}
export const BONDS = ["friends", "rivals", "sweethearts", "engaged", "married"] as const;
export type BondKind = (typeof BONDS)[number];
export interface Bond { readonly kind: BondKind; readonly since: number }
/** Somebody waits for an answer from a person who plays the other one. */
export interface Asked { readonly id: string; readonly deed: string; readonly who: string; readonly to: string; readonly at: number; readonly until: number }

/** What a scene leaves behind besides looks. */
export type Lasting =
  | { readonly kind: "holds"; readonly who: string; /** Without it, their hands are free again. */ readonly thing?: Thing }
  | { readonly kind: "habit"; readonly who: string; /** Without it, they stop. */ readonly habit?: Habit }
  | { readonly kind: "coins"; readonly who: string; readonly by: number }
  | { readonly kind: "fact"; readonly who: string; readonly text: string }
  | { readonly kind: "bond"; readonly a: string; readonly b: string; /** Without it, they are nothing to each other. */ readonly bond?: BondKind }
  | { readonly kind: "asked"; readonly who: string; readonly to: string; readonly deed: string }
  | { readonly kind: "answered"; readonly who: string; readonly to: string };

export const POCKET_MONEY = 20;
export const MOST_COINS = 999;
const [FACTS_KEPT, ANSWERS_WITHIN] = [12, 24 * 3600];
export const NEW_LIFE: Life = { coins: POCKET_MONEY, done: {}, paid: {}, facts: [] };
export interface Lives { readonly lives: Readonly<Record<string, Life>>; readonly bonds: Readonly<Record<string, Bond>>; readonly asked: readonly Asked[] }
export const lifeOf = ({ lives }: Pick<Lives, "lives">, who: string): Life => (Object.hasOwn(lives, who) ? lives[who]! : NEW_LIFE);
const pairOf = (a: string, b: string) => (a < b ? `${a}>${b}` : `${b}>${a}`);
export const bondBetween = ({ bonds }: Pick<Lives, "bonds">, a: string, b: string) => bonds[pairOf(a, b)];
export const bondsOf = ({ bonds }: Pick<Lives, "bonds">, who: string) => Object.entries(bonds).flatMap(([pair, bond]) => { const [a, b] = pair.split(">") as [string, string]; return a === who ? [{ other: b, ...bond }] : b === who ? [{ other: a, ...bond }] : []; });
/** Nobody can be engaged or married to two at once. */
const PROMISED: readonly BondKind[] = ["engaged", "married"];
export const promisedTo = (town: Pick<Lives, "bonds">, who: string) => bondsOf(town, who).find(({ kind }) => PROMISED.includes(kind));
export const areFreeToPromise = (town: Pick<Lives, "bonds">, a: string, b: string) => !promisedTo(town, a) && !promisedTo(town, b);
/** Only parting ends a promise. Neither another promise nor a friendship does. */
const canBecome = (town: Pick<Lives, "bonds">, a: string, b: string, kind: BondKind) => {
  const before = bondBetween(town, a, b)?.kind;
  if (!PROMISED.includes(kind)) return !before || !PROMISED.includes(before);
  return [promisedTo(town, a), promisedTo(town, b)].every((one) => !one || one.other === a || one.other === b) && !(before === "married" && kind === "engaged");
};

export const afterwards = <Town extends Lives>(town: Town, changes: readonly Lasting[], { id, time }: { readonly id: string; readonly time: number }): Town => changes.reduce<Town>((now, change) => {
  const lived = (who: string, by: (life: Life) => Partial<Life>): Town => ({ ...now, lives: { ...now.lives, [who]: { ...lifeOf(now, who), ...by(lifeOf(now, who)) } } });
  switch (change.kind) {
    case "holds": return lived(change.who, () => ({ holds: change.thing }));
    case "habit": return lived(change.who, () => ({ habit: change.habit }));
    case "coins": return lived(change.who, ({ coins }) => ({ coins: Math.min(MOST_COINS, Math.max(0, coins + change.by)) }));
    case "fact": return lived(change.who, ({ facts }) => ({ facts: [...facts.filter(({ text }) => text !== change.text), { text: change.text, at: Math.round(time), from: id }].slice(-FACTS_KEPT) }));
    case "bond": {
      if (change.bond && !canBecome(now, change.a, change.b, change.bond)) return now;
      const { [pairOf(change.a, change.b)]: before, ...rest } = now.bonds;
      return { ...now, bonds: change.bond ? { ...rest, [pairOf(change.a, change.b)]: { kind: change.bond, since: before?.kind === change.bond ? before.since : time } } : rest };
    }
    case "asked": return { ...now, asked: [...now.asked.filter(({ who, until }) => who !== change.who && until > time), { id, deed: change.deed, who: change.who, to: change.to, at: time, until: time + ANSWERS_WITHIN }] };
    case "answered": return { ...now, asked: now.asked.filter(({ who, to }) => who !== change.who || to !== change.to) };
  }
}, town);
export const bought = <Town extends Lives>(town: Town, who: string, { id, price }: { readonly id: WareId; readonly price: number }): Town => { const life = lifeOf(town, who); return { ...town, lives: { ...town.lives, [who]: { ...life, coins: life.coins - price, owns: [...(life.owns ?? []), id] } } }; };
export const countedDeed = <Town extends Lives>(town: Town, who: string, deed: string, /** If it only pays now and then. */ paidAt?: number): Town => {
  const life = lifeOf(town, who);
  return { ...town, lives: { ...town.lives, [who]: { ...life, done: { ...life.done, [deed]: (life.done[deed] ?? 0) + 1 }, ...(paidAt !== undefined && { paid: { ...life.paid, [deed]: Math.round(paidAt) } }) } } };
};
/** Lets go of everything known about anybody that says one of these words. */
export const unsaid = <Town extends Lives>(town: Town, words: readonly string[]): Town => {
  const plain = words.map((word) => word.toLowerCase()).filter(Boolean);
  const saysIt = (text: string) => plain.some((word) => ` ${text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ")} `.includes(` ${word.replace(/[^\p{L}\p{N}]+/gu, " ").trim()} `));
  return plain.length ? { ...town, lives: Object.fromEntries(Object.entries(town.lives).map(([who, life]) => [who, life.facts.some(({ text }) => saysIt(text)) ? { ...life, facts: life.facts.filter(({ text }) => !saysIt(text)) } : life])) } : town;
};
/** Somebody has left town, and nobody is anything to them any more. */
export const forgotten = <Town extends Lives>(town: Town, who: string): Town => ({
  ...town, lives: Object.fromEntries(Object.entries(town.lives).filter(([id]) => id !== who)), bonds: Object.fromEntries(Object.entries(town.bonds).filter(([pair]) => !pair.split(">").includes(who))), asked: town.asked.filter((one) => one.who !== who && one.to !== who),
});
