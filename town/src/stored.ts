/** Reads what is stored about the town. Every device does this for itself and trusts none of it. */
import { ACTIONS, MOODS } from "../drawing/vocabulary.ts";
import { deedCalled } from "./deeds.ts";
import { HURRY, ideaEvent, inTurn, type Order, type Stood, type TownEvent } from "./events.ts";
import { readWritten, type Happening } from "./happening.ts";
import { readHouseChange } from "./house.ts";
import { readLookChange } from "./look.ts";
import { list, number, oneOf, record, shortened } from "./reading.ts";
import { readResident, RESIDENTS } from "./residents.ts";
import { isFurniture, readRoom } from "./room.ts";
import { isWare } from "./shop.ts";
import { believed, type Ground } from "./street.ts";
import { headingFrom, LONGEST_LABEL, MOST_CHOICES, type Chapter, type Task } from "./story.ts";

/** A chapter as it is stored: like an idea, its draft is kept as text, by `writtenDown`. The id is that of its event. */
export type StoredChapter = Omit<Chapter, "id" | "draft"> & { readonly draft: string };
/** An event as it is stored and sent. Those from before there were looks have plainer people and orders in them, so what is in them is only known once it is read. */
export interface StoredEvent {
  readonly id: string; readonly at: number;
  readonly done:
    | { readonly kind: "idea"; readonly draft: string; readonly x: number; readonly by?: string }
    | { readonly kind: "arrival"; readonly resident: { readonly id: string } }
    | { readonly kind: "departure"; readonly who: string }
    | { readonly kind: "order"; readonly who: string; readonly order: { readonly do: string }; readonly stood?: readonly Stood[] }
    | { readonly kind: "chapter"; readonly chapter: StoredChapter };
}

/** Where people went before they could choose how far from the houses. */
const ON_THE_PAVEMENT = -0.9;
const groundFrom = (value: unknown): Ground => { const { x, z, beside } = record(value); const { inside: _, ...ground } = believed({ x: number(x, 0), z: number(z, ON_THE_PAVEMENT), ...(typeof beside === "number" && { beside }) }); return ground; };
const orderFrom = (value: unknown): Order | undefined => {
  const { do: what, action, mood, text, other, change, hat, outfit, top, choice, deed, always, reply, feels, warmth, yes, chat, ware, seconds, day, nth, job, step, chose, total, furniture, room } = record(value);
  const felt = oneOf(MOODS, mood, "happy");
  switch (what) {
    case "go": return { do: "go", ...groundFrom(value) };
    case "act": return { do: "act", action: oneOf(ACTIONS, action, "stand"), mood: felt };
    case "say": return { do: "say", text: String(text ?? ""), mood: felt };
    case "meet": return { do: "meet", other: String(other ?? "") };
    case "deed": return { do: "deed", deed: String(deed ?? ""), ...(typeof other === "string" && { other }), ...(always === true && { always }) };
    case "chat": return { do: "chat", other: String(other ?? ""), chat: String(chat ?? "") };
    case "talk": return { do: "talk", other: String(other ?? ""), text: String(text ?? ""), mood: felt, reply: String(reply ?? ""), feels: oneOf(MOODS, feels, "calm"), warmth: Math.sign(number(warmth, 0)) };
    case "answer": return { do: "answer", other: String(other ?? ""), yes: yes === true };
    /** Before there were looks, it was a hat, an outfit and a colour. */
    case "wear": return { do: "wear", change: readLookChange(change ?? { hat, paint: { top }, on: [outfit] }) };
    case "build": return { do: "build", change: readHouseChange(change) };
    case "buy": return isWare(ware) ? { do: "buy", ware } : undefined;
    case "sprint": return { do: "sprint", seconds: number(seconds, Infinity) };
    case "sock": return { do: "sock", day: number(day, -1), nth: number(nth, -1) };
    case "job": return { do: "job", job: String(job ?? ""), step: number(step, -1), ...(typeof chose === "number" && { chose }) };
    case "caught": return { do: "caught", nth: number(nth, -1), total: number(total, 0) };
    case "acquire": return isFurniture(furniture) ? { do: "acquire", furniture } : undefined;
    case "furnish": return { do: "furnish", room: readRoom(room) };
    case "vote": return { do: "vote", choice: number(choice, 0) };
    case "rest": return { do: "rest" };
    default: return undefined;
  }
};
const stoodFrom = (value: unknown): Stood[] => list(value).map(record).flatMap(({ who, left, ...at }) => (typeof who === "string" ? [{ who, ...groundFrom(at), left: number(left, 0) }] : []));
const taskFrom = (value: unknown): Task | undefined => {
  const { label, deeds, goal, done } = record(value);
  const known = list(deeds).map(String).filter(deedCalled);
  return known.length ? { label: String(label ?? ""), deeds: known, goal: Math.max(1, number(goal, 1)), done: String(done ?? "") } : undefined;
};
const chapterFrom = (id: string, stored: StoredChapter, residents: readonly string[]): Chapter[] => {
  try {
    const { saga, sagaTitle, number: nth, of, heading, draft, question, choices, closes, thanks } = stored;
    const task = taskFrom(stored.task);
    return [{ id, saga, sagaTitle, number: nth, of, heading: headingFrom(heading), question, closes, ...(task && { task }), ...(thanks?.length && { thanks: thanks.map(String) }), draft: readWritten(draft, residents), choices: list(choices).slice(0, MOST_CHOICES).map((choice) => { const { label, means } = record(choice); return { label: shortened(label, LONGEST_LABEL), means: String(means ?? "") }; }) }];
  } catch { return []; }
};
const ideaFrom = ({ id, at }: StoredEvent, { draft, x, by }: Extract<StoredEvent["done"], { kind: "idea" }>, residents: readonly string[]): Happening[] => {
  try { return [{ ...readWritten(draft, residents), id, from: at + HURRY, x: Number.isFinite(x) ? x : undefined, ...(by && { by }) }]; } catch { return []; }
};
/** `already` are the residents who were there before the first of these events. */
export const eventsFrom = (stored: readonly StoredEvent[], already: readonly string[] = []): TownEvent[] => {
  const residents = [...RESIDENTS.map(({ id }) => id), ...already, ...stored.flatMap(({ done }) => (done.kind === "arrival" ? [done.resident.id] : []))];
  return inTurn(stored.filter(({ at }) => Number.isFinite(at)).flatMap((event): TownEvent[] => {
    const { id, at, done } = event;
    switch (done.kind) {
      case "idea": return ideaFrom(event, done, residents).map(ideaEvent);
      case "arrival": return [{ id, at, kind: "arrival", resident: readResident(done.resident) }];
      case "departure": return [{ id, at, kind: "departure", who: done.who }];
      case "order": { const order = orderFrom(done.order); return order ? [{ id, at, kind: "order", who: done.who, order, ...(done.stood && { stood: stoodFrom(done.stood) }) }] : []; }
      case "chapter": return chapterFrom(id, done.chapter, residents).map((chapter) => ({ id, at, kind: "chapter", chapter }));
    }
  }));
};
