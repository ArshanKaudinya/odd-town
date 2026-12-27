/** The one story the whole town is in. It goes from chapter to chapter, one on every full hour, each played on the square. In between, everybody has something to do for it, and people decide what comes next by standing at a sign. */
import { HOUR, MINUTE } from "./clock.ts";
import { DEEDS, type Deed } from "./deeds.ts";
import type { Draft } from "./happening.ts";
import type { Thing } from "../drawing/vocabulary.ts";

export interface Choice { /** What stands on the sign. */ readonly label: string; /** What it means, as a sentence. */ readonly means: string }
/** What everybody can do for the story until the signs come down. */
export interface Task {
  /** What stands on its card. */ readonly label: string;
  /** Which of `DEEDS` count. */ readonly deeds: readonly string[]; /** How many of them it takes. */ readonly goal: number;
  /** What has changed once it is done, as a sentence. */ readonly done: string;
}
/** A task before anybody knows how many people are about. The label says `{goal}` where the number goes. */
export type TaskPlan = Omit<Task, "goal">;
export interface Chapter {
  readonly id: string;
  /** The story it belongs to, and how far along that is. The first is number 1. */ readonly saga: string; readonly sagaTitle: string; readonly number: number; readonly of: number;
  readonly heading: string;
  /** What everybody sees on the square. */ readonly draft: Draft;
  /** Asked of the town once it has been played. The last chapter asks nothing. */ readonly question: string; readonly choices: readonly Choice[];
  /** When the signs come down and the task is over, in town time. */ readonly closes: number;
  /** The last chapter has none, and neither have those from before there were tasks. */ readonly task?: Task;
  /** Whose suggestions it is made of, by id. */ readonly thanks?: readonly string[];
}
/** What is remembered of a chapter that is over. */
export interface Told { readonly id: string; readonly number: number; readonly heading: string; readonly told: string; readonly chosen?: string; readonly votes?: number; readonly task?: { readonly label: string; readonly done: string; readonly isDone: boolean } }
export interface Story {
  readonly saga: string; readonly title: string; readonly of: number;
  readonly before: readonly Told[]; readonly now: Chapter; /** When the chapter on the square began and ended. */ readonly from: number; readonly until: number;
  /** Which sign each of them chose, by id. */ readonly votes: Readonly<Record<string, number>>;
  /** How often each of them did something for the task, by id. */ readonly helped?: Readonly<Record<string, number>>;
}
/** The sign with most people at it. Without anybody, or in a draw, it is the first of those. */
export const chosenIn = ({ now: { choices }, votes }: Pick<Story, "now" | "votes">) => {
  const counts = choices.map((_, i) => Object.values(votes).filter((choice) => choice === i).length);
  const most = Math.max(0, ...counts);
  return choices.length ? { choice: counts.indexOf(most), counts } : undefined;
};
export const MOST_CHOICES = 3;
export const LONGEST_LABEL = 18;
/** Models like to number the chapters themselves. */
export const headingFrom = (written: string) => written.replace(/^(\s*chapter\s+(\d+|one|two|three|four|five)\s*[:.–—-]\s*)+/i, "").trim();

/** The next full hour by the town's own clock. */
export const onTheHour = (time: number) => (Math.floor(time / HOUR) + 1) * HOUR;
/** The signs come down this long before the next chapter, so that every choice has arrived when it is counted. */
export const COUNTING = 90;
/** After a chapter that came late, the next one waits an hour longer rather than leave nobody time to choose. */
const LEAST_TO_CHOOSE = 5 * MINUTE;
export const closesAfter = (until: number) => onTheHour(until + LEAST_TO_CHOOSE + COUNTING) - COUNTING;
export const nextChapterAt = ({ now }: Pick<Story, "now">, time: number) => Math.max(onTheHour(time), Math.ceil((now.closes + COUNTING) / HOUR) * HOUR);

/** The deeds a task can ask for: they cost nothing, need nobody's yes and can be done again at once. */
export const HELPFUL: readonly Deed[] = DEEDS.filter((deed) => deed.group !== "hands" && deed.id !== "stop" && !deed.price && !deed.paysEvery && !(deed.needs === "somebody" && (deed.asks || deed.isFeast)));
const [FOR_ONE, FOR_EACH_MORE, MOST_NEEDED] = [5, 3, 60];
const NUMBERS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
/** A task for so many people. */
export const taskFor = ({ label, ...plan }: TaskPlan, people: number): Task => {
  const goal = Math.min(MOST_NEEDED, FOR_ONE + FOR_EACH_MORE * Math.max(0, people - 1));
  return { ...plan, goal, label: label.replaceAll("{goal}", NUMBERS[goal] ?? String(goal)).replace(/^./, (letter) => letter.toUpperCase()) };
};
export const taskNow = ({ now: { task }, helped = {} }: Pick<Story, "now" | "helped">) => {
  if (!task) return undefined;
  const count = Object.values(helped).reduce((sum, times) => sum + times, 0);
  return { ...task, count, isDone: count >= task.goal };
};
/** What a chapter leaves on the square until the next one. */
export interface Showpiece { /** Of its chapter. */ readonly id: string; readonly thing: Thing; /** How often somebody did something for the task. */ readonly count: number; /** How much of the task is done, from 0 to 1. */ readonly share: number }
const TROPHY: Thing = { id: "trophy", base: "trophy", color: "natural", text: "", pieces: [] };
/** It is the first thing the chapter was about, once that has been played. */
export const showpieceOf = (story: Pick<Story, "now" | "helped" | "until">, time: number): Showpiece | undefined => {
  if (time < story.until) return undefined;
  const task = taskNow(story);
  return { id: story.now.id, thing: story.now.draft.script.things[0] ?? TROPHY, count: task?.count ?? 0, share: task ? Math.min(1, task.count / task.goal) : 1 };
};
/** The story once a scene is over, which may have been something for the task. */
export const helpedBy = (story: Story, { deed, by, until }: { readonly deed?: string; readonly by?: string; readonly until: number }): Story =>
  deed && by && until <= story.now.closes && story.now.task?.deeds.includes(deed) ? { ...story, helped: { ...story.helped, [by]: (story.helped?.[by] ?? 0) + 1 } } : story;

/** A saga that is over, and its chapters by id. */
export interface Past { readonly title: string; readonly ended: string; readonly chapters: readonly string[] }
export const chaptersOf = ({ before, now }: Pick<Story, "before" | "now">) => [...before.map(({ id }) => id), now.id];
/** Finished sagas the town can look back on. */
export const SAGAS_KEPT = 6;
