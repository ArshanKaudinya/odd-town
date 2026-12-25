/** Reads what is stored about the town. Every device does this for itself and trusts none of it. */
import { ACTIONS, MOODS } from "../../render/src/story-spec.ts";
import { HURRY, ideaEvent, inTurn, type Order, type TownEvent } from "./events.ts";
import { readWritten, type Happening } from "./happening.ts";
import { readHouseChange } from "./house.ts";
import { readLookChange } from "./look.ts";
import { HOLDS } from "./making.ts";
import { list, number, oneOf, record, shortened } from "./reading.ts";
import { readResident, RESIDENTS } from "./residents.ts";
import { LONGEST_LABEL, MOST_CHOICES, type Chapter } from "./story.ts";

/** A chapter as it is stored: like an idea, its draft is kept as text, by `writtenDown`. The id is that of its event. */
export type StoredChapter = Omit<Chapter, "id" | "draft"> & { readonly draft: string };
/** An event as it is stored and sent. Those from before there were looks have plainer people and orders in them, so what is in them is only known once it is read. */
export interface StoredEvent {
  readonly id: string; readonly at: number;
  readonly done:
    | { readonly kind: "idea"; readonly draft: string; readonly x: number; readonly by?: string }
    | { readonly kind: "arrival"; readonly resident: { readonly id: string } }
    | { readonly kind: "departure"; readonly who: string }
    | { readonly kind: "order"; readonly who: string; readonly order: { readonly do: string } }
    | { readonly kind: "chapter"; readonly chapter: StoredChapter };
}

/** Where people went before they could choose how far from the houses. */
const ON_THE_PAVEMENT = -0.9;
const orderFrom = (value: unknown): Order | undefined => {
  const { do: what, x, z, action, mood, holds, text, other, change, hat, outfit, top, choice } = record(value);
  const felt = oneOf(MOODS, mood, "happy");
  switch (what) {
    case "go": return { do: "go", x: number(x, 0), z: number(z, ON_THE_PAVEMENT) };
    case "act": return { do: "act", action: oneOf(ACTIONS, action, "stand"), mood: felt, ...(HOLDS.includes(holds as never) && { holds: oneOf(HOLDS, holds, "cup") }) };
    case "say": return { do: "say", text: String(text ?? ""), mood: felt };
    case "meet": return { do: "meet", other: String(other ?? "") };
    /** Before there were looks, it was a hat, an outfit and a colour. */
    case "wear": return { do: "wear", change: readLookChange(change ?? { hat, paint: { top }, on: [outfit] }) };
    case "build": return { do: "build", change: readHouseChange(change) };
    case "vote": return { do: "vote", choice: number(choice, 0) };
    case "rest": return { do: "rest" };
    default: return undefined;
  }
};
const chapterFrom = (id: string, stored: StoredChapter, residents: readonly string[]): Chapter[] => {
  try {
    const { saga, sagaTitle, number: nth, of, heading, draft, question, choices, closes } = stored;
    return [{ id, saga, sagaTitle, number: nth, of, heading, question, closes, draft: readWritten(draft, residents), choices: list(choices).slice(0, MOST_CHOICES).map((choice) => { const { label, means } = record(choice); return { label: shortened(label, LONGEST_LABEL), means: String(means ?? "") }; }) }];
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
      case "order": { const order = orderFrom(done.order); return order ? [{ id, at, kind: "order", who: done.who, order }] : []; }
      case "chapter": return chapterFrom(id, done.chapter, residents).map((chapter) => ({ id, at, kind: "chapter", chapter }));
    }
  }));
};
