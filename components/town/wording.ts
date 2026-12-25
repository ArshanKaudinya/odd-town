import type { Portrait } from "@/town/live/engine";
import { clockFace, dayOf } from "@/town/src/clock";
import type { BondKind } from "@/town/src/lives";
import { shortName } from "@/town/src/residents";

export const capital = (text: string) => text.replace(/^./, (letter) => letter.toUpperCase());
export const ended = (text: string) => capital(/[.!?]$/.test(text) ? text : `${text}.`);
export const plainName = (one: string) => capital(one.replaceAll("-", " "));
export const shortCard = <Card extends { readonly name: string }>(card: Card): Card => ({ ...card, name: shortName(card.name) });
export const article = (word: string) => (/^[aeiou]/i.test(word) ? `an ${word}` : `a ${word}`);
/** On its own line, without the name in front. Somebody nobody has seen yet is still on the way. */
export const doingLine = (who: Portrait | undefined) => (who ? capital(who.told.replace(/^is /, "")) : "On the way in, with one suitcase");
export const doingClass = (who: Portrait | undefined) => `lv-doing${who?.activity === "asleep" ? " is-asleep" : !who || who.activity === "busy" ? " is-busy" : ""}`;
export const countdown = (seconds: number) => { const whole = Math.max(0, Math.floor(seconds)); return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`; };
export const waitText = (seconds: number) => (seconds > 90 ? `in ${Math.ceil(seconds / 60)} minutes` : seconds === 1 ? "in 1 second" : `in ${seconds} seconds`);
/** For something that is a while off, where seconds would only make people nervous. */
export const roughly = (seconds: number) => (seconds < 60 ? "less than a minute" : `${Math.round(seconds / 60)} min`);
export const coinsText = (coins: number) => `${coins} ${coins === 1 ? "coin" : "coins"}`;
export const whenText = (at: number, now: number) => (dayOf(at) === dayOf(now) ? clockFace(at) : `Day ${dayOf(at) + 1}, ${clockFace(at)}`);
const BONDS: Readonly<Record<BondKind, string>> = { friends: "Friends", rivals: "Rivals", sweethearts: "Sweethearts", engaged: "Engaged", married: "Married" };
export const bondText = (kind: BondKind, since: string) => `${BONDS[kind]} since ${since}`;
