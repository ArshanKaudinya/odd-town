/** Reads what is stored about viewers' ideas. Storage is shared, so nothing in it is taken on trust: every draft is read and checked again on every device. */
import { inLine, readDraft, type Happening } from "./happening.ts";
import { RESIDENTS } from "./residents.ts";
import { NEWCOMERS_KEPT } from "./town.ts";

export interface StoredIdea { readonly id: string; readonly from: unknown; readonly answer: unknown }

export const ideasFrom = (stored: readonly StoredIdea[]): Happening[] => {
  const known = RESIDENTS.map(({ id }) => id);
  const settled: string[] = [];
  const ideas = stored.filter((one): one is StoredIdea & { from: number } => typeof one.from === "number" && Number.isFinite(one.from) && one.from > 0)
    .sort((a, b) => a.from - b.from || (a.id < b.id ? -1 : 1))
    .flatMap(({ id, from, answer }): Happening[] => {
      try {
        const draft = readDraft(answer, [...known, ...settled.slice(-NEWCOMERS_KEPT)]);
        settled.push(...draft.settles.map((one) => one.id));
        return [{ ...draft, id, from }];
      } catch { return []; }
    });
  return inLine(ideas);
};
