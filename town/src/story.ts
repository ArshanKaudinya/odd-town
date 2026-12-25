/** The one story the whole town is in. It goes from chapter to chapter, each played on the square, and people decide what comes next by standing at a sign. */
import type { Draft } from "./happening.ts";

export interface Choice { /** What stands on the sign. */ readonly label: string; /** What it means, as a sentence. */ readonly means: string }
export interface Chapter {
  readonly id: string;
  /** The story it belongs to, and how far along that is. The first is number 1. */ readonly saga: string; readonly sagaTitle: string; readonly number: number; readonly of: number;
  readonly heading: string;
  /** What everybody sees on the square. */ readonly draft: Draft;
  /** Asked of the town once it has been played. The last chapter asks nothing. */ readonly question: string; readonly choices: readonly Choice[];
  /** When the signs come down, in town time. */ readonly closes: number;
}
/** What is remembered of a chapter that is over. */
export interface Told { readonly id: string; readonly number: number; readonly heading: string; readonly told: string; readonly chosen?: string; readonly votes?: number }
export interface Story {
  readonly saga: string; readonly title: string; readonly of: number;
  readonly before: readonly Told[]; readonly now: Chapter; /** When the chapter on the square began and ended. */ readonly from: number; readonly until: number;
  /** Which sign each of them chose, by id. */ readonly votes: Readonly<Record<string, number>>;
}
/** The sign with most people at it. Without anybody, or in a draw, it is the first of those. */
export const chosenIn = ({ now: { choices }, votes }: Pick<Story, "now" | "votes">) => {
  const counts = choices.map((_, i) => Object.values(votes).filter((choice) => choice === i).length);
  const most = Math.max(0, ...counts);
  return choices.length ? { choice: counts.indexOf(most), counts } : undefined;
};
export const MOST_CHOICES = 3;
export const LONGEST_LABEL = 18;
/** A saga that is over, and its chapters by id. */
export interface Past { readonly title: string; readonly ended: string; readonly chapters: readonly string[] }
export const chaptersOf = ({ before, now }: Pick<Story, "before" | "now">) => [...before.map(({ id }) => id), now.id];
/** Finished sagas the town can look back on. */
export const SAGAS_KEPT = 6;
