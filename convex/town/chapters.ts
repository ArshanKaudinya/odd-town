/** Works out the next chapter of the town's story: the one that the town chose, the first of a story it has not heard for the longest time, or an ending for a story that nobody can go on with. */
import { writtenDown } from "../../town/src/happening.ts";
import { shortened } from "../../town/src/reading.ts";
import { CHAPTERS_IN_A_SAGA, FINALE, SAGAS, type Saga, type SagaChapter } from "../../town/src/sagas/index.ts";
import { chosenIn, LONGEST_LABEL, type Choice, type Story, type TaskPlan } from "../../town/src/story.ts";
import { everybodyIn, type TownState } from "../../town/src/town.ts";

/** A chapter before it is on the square. The draft is text. */
export interface Coming {
  readonly saga: string; readonly sagaTitle: string; readonly number: number; readonly of: number; readonly heading: string; readonly draft: string; readonly question: string;
  readonly choices: Choice[]; readonly task?: TaskPlan;
}

/** Goes through a story from its opening, the way the town chose. */
const chapterAfter = ({ opening, chapters }: Saga, story: Story): SagaChapter | undefined => {
  const { before, now } = story;
  const chosen = chosenIn(story);
  const labels = [...before.map((one) => one.chosen), chosen && now.choices[chosen.choice]?.label];
  return labels.reduce((chapter, label) => { const next = chapter?.choices.find((one) => shortened(one.label, LONGEST_LABEL) === label)?.next; return next === undefined ? undefined : chapters[next]; }, now.number === labels.length ? chapters[opening] : undefined);
};
/** The one that was told the longest ago, or never. */
const nextSaga = ({ sagas, story }: TownState) => {
  const told = [...sagas.map(({ title }) => title), ...(story ? [story.title] : [])];
  return SAGAS.reduce((best, one) => (told.lastIndexOf(one.title) < told.lastIndexOf(best.title) ? one : best));
};
const upNext = (town: TownState): Pick<Coming, "saga" | "sagaTitle" | "number" | "of"> & { readonly chapter: SagaChapter } => {
  const { story } = town;
  if (!story || story.now.number >= story.of) {
    const { id, title, opening, chapters } = nextSaga(town);
    return { saga: id, sagaTitle: title, number: 1, of: CHAPTERS_IN_A_SAGA, chapter: chapters[opening]! };
  }
  const known = SAGAS.find(({ id }) => id === story.saga);
  const [number, chapter] = [story.now.number + 1, known && chapterAfter(known, story)];
  /** For a while, models wrote stories, too, and only they knew how those go on. */
  return { saga: story.saga, sagaTitle: story.title, number, ...(chapter ? { of: story.of, chapter } : { of: number, chapter: FINALE }) };
};
export const nextChapter = (town: TownState): Coming => {
  const { chapter: { heading, draft, question, choices, task }, ...place } = upNext(town);
  return { ...place, heading, draft: writtenDown(draft, everybodyIn(town).map(({ id }) => id)), question, choices: choices.map(({ label, means }) => ({ label, means })), ...(task && { task }) };
};
