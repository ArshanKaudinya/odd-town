/** What a deed is, and the few things most of them leave behind. */
import type { Thing } from "../../drawing/vocabulary.ts";
import type { Chance } from "../chance.ts";
import type { Habit, Lasting, Lives } from "../lives.ts";
import type { PlaceId } from "../places.ts";
import type { Resident } from "../residents.ts";
import type { Feeling } from "../town.ts";

export const GROUPS = { moves: "On your own", people: "With somebody", places: "Around town", hands: "In your hands" } as const;
export type Group = keyof typeof GROUPS;
export interface Around { readonly me: Resident; readonly town: Lives & { readonly feelings: Readonly<Record<string, number>> }; readonly chance: Chance }
export interface Between extends Around { readonly them: Resident; /** Somebody else plays them, so nobody can say yes on their behalf. */ readonly isSomebodys: boolean }
export interface Enacted {
  readonly title: string; readonly told: string; readonly whispers?: readonly string[]; readonly things?: readonly Thing[];
  /** In the short form of `play.ts`. */ readonly play: string;
  readonly feelings?: readonly Feeling[]; readonly leaves?: readonly Lasting[];
  /** It did not come to what was wanted, so it does not count as done. */ readonly isInVain?: true;
  /** Which of `SECRETS` it turned out to be. */ readonly found?: string;
}
interface Described {
  readonly id: string; /** `passing` can only be done while something passes by, and `petition` when it is time for it, so they are on no list. */ readonly group: Group | "passing" | "petition"; /** On a button. */ readonly label: string; /** What comes of it, for whoever looks it up. */ readonly about: string;
  /** How people ask for it in their own words. */ readonly words: readonly string[];
  readonly place?: PlaceId; /** Pretend money it takes. */ readonly price?: number; /** Seconds before it pays again. */ readonly paysEvery?: number;
}
export type Deed = Described & (
  | { readonly needs: "nobody"; readonly enact: (around: Around) => Enacted; /** Done for good, if they are to do it always. */ readonly habit?: Habit }
  | { readonly needs: "somebody"; readonly enact: (between: Between) => Enacted; /** The other one has to agree. */ readonly asks?: boolean; /** How it goes on once they have answered. */ readonly answered?: (between: Between, yes: boolean) => Enacted; /** Everybody comes to watch. */ readonly isFeast?: boolean }
);

export const warmly = (a: Resident, b: Resident, by = 1): Feeling[] => [{ who: a.id, about: b.id, by }, { who: b.id, about: a.id, by }];
export const holds = (who: Resident, one?: Thing): Lasting => ({ kind: "holds", who: who.id, thing: one });
export const coins = (who: Resident, by: number): Lasting => ({ kind: "coins", who: who.id, by });
export const fact = (who: Resident, text: string): Lasting => ({ kind: "fact", who: who.id, text });
