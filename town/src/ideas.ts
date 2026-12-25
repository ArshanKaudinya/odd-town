/** Reads what is stored about viewers' ideas. Storage is shared, so nothing in it is taken on trust: every draft is read and checked again on every device. */
import { ideaEvent, type TownEvent } from "./events.ts";
import { inLine, readDraft, type Happening } from "./happening.ts";
import { RESIDENTS } from "./residents.ts";
import { NEWCOMERS_KEPT } from "./town.ts";

export interface StoredIdea { readonly id: string; readonly from: unknown; readonly answer: unknown; /** Where along the road it happens. */ readonly x?: number }

/** `settlers` are the residents people made, who may be part of an idea too. */
export const ideasFrom = (stored: readonly StoredIdea[], settlers: readonly string[] = []): TownEvent[] => {
  const known = [...RESIDENTS.map(({ id }) => id), ...settlers];
  const settled: string[] = [];
  const ideas = stored.filter((one): one is StoredIdea & { from: number } => typeof one.from === "number" && Number.isFinite(one.from) && one.from > 0)
    .sort((a, b) => a.from - b.from || (a.id < b.id ? -1 : 1))
    .flatMap(({ id, from, answer, x }): Happening[] => {
      try {
        const draft = readDraft(answer, [...known, ...settled.slice(-NEWCOMERS_KEPT)]);
        settled.push(...draft.settles.map((one) => one.id));
        return [{ ...draft, id, from, x }];
      } catch { return []; }
    });
  return inLine(ideas).map(ideaEvent);
};
