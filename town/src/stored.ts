/** Reads what is stored about the town. Every device does this for itself and trusts none of it. */
import type { TownEvent } from "./events.ts";
import { HURRY, inTurn } from "./events.ts";
import { ideasFrom } from "./ideas.ts";

/** An event as it is stored and sent. */
export interface StoredEvent {
  readonly id: string; readonly at: number;
  readonly done: { readonly kind: "idea"; readonly draft: string; readonly x: number; readonly until: number } | StoredPlain;
}
type StoredPlain = WithoutPlace<Exclude<TownEvent, { kind: "idea" }>>;
type WithoutPlace<Event> = Event extends unknown ? Omit<Event, "id" | "at"> : never;

const parsed = (draft: string): unknown => { try { return JSON.parse(draft); } catch { return undefined; } };
/** `already` are the residents who were there before the first of these events. */
export const eventsFrom = (stored: readonly StoredEvent[], already: readonly string[] = []): TownEvent[] => {
  const settlers = [...already, ...stored.flatMap(({ done }) => (done.kind === "arrival" ? [done.resident.id] : []))];
  const ideas = ideasFrom(stored.flatMap(({ id, at, done }) => (done.kind === "idea" ? [{ id, from: at + HURRY, answer: parsed(done.draft), x: done.x }] : [])), settlers);
  const plain = stored.flatMap(({ id, at, done }): TownEvent[] => (done.kind === "idea" ? [] : [{ id, at, ...done } as TownEvent]));
  return inTurn([...plain, ...ideas]);
};
