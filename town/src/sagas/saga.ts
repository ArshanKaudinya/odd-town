/** Stories for the whole town that were written by hand. They are played when no model can write one. */
import type { Choice, TaskPlan } from "../story.ts";

/** Whichever way people choose, a story is over after this many. */
export const CHAPTERS_IN_A_SAGA = 5;

/** `next` is the chapter it leads to. */
export interface SagaChoice extends Choice { readonly next: string }
export interface SagaChapter {
  readonly heading: string;
  /** In the form in which a model answers, so that it is read by `readDraft` like everything else. */ readonly draft: Readonly<Record<string, unknown>>;
  /** The last chapter asks nothing and has no choices. */ readonly question: string; readonly choices: readonly SagaChoice[];
  /** What everybody can do for it in the meantime. The last chapter has nothing left to do. */ readonly task?: TaskPlan;
}
export interface Saga { readonly id: string; readonly title: string; readonly opening: string; readonly chapters: Readonly<Record<string, SagaChapter>> }
