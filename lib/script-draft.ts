import { LIMITS, wordsOf } from "../render/src/story-spec.ts";

/** A line being edited. The key stays with it while others are added and removed around it. */
export interface DraftLine { readonly key: number; readonly text: string }

/** How long a narrator takes over one word, gaps between lines included. */
const SECONDS_PER_WORD = 0.42;

const isWritten = ({ text }: DraftLine) => wordsOf(text).length > 0;
const wordsIn = (draft: readonly DraftLine[]) => draft.reduce((sum, { text }) => sum + wordsOf(text).length, 0);

export const tallyOf = (draft: readonly DraftLine[]) => {
  const words = wordsIn(draft);
  return `${words} of ${LIMITS.words[1]} words, about ${Math.round(words * SECONDS_PER_WORD)} seconds`;
};

/** Why this draft can't be made yet, or nothing. */
export const problemWith = (draft: readonly DraftLine[]) => {
  const [fewestWords, mostWords] = LIMITS.words;
  const [fewestLines] = LIMITS.lines;
  const long = draft.findIndex(({ text }) => wordsOf(text).length > LIMITS.wordsPerLine);
  if (long >= 0) return `Line ${long + 1} has ${wordsOf(draft[long]!.text).length} words. Keep each line to ${LIMITS.wordsPerLine}.`;
  const words = wordsIn(draft);
  if (words > mostWords) return `The script has ${words} words. Cut it to ${mostWords} or fewer.`;
  if (draft.filter(isWritten).length < fewestLines) return `The script needs at least ${fewestLines} lines.`;
  if (words < fewestWords) return `The script has ${words} words. It needs at least ${fewestWords}.`;
  return "";
};

export const addAfter = (draft: readonly DraftLine[], at: number): DraftLine[] =>
  draft.toSpliced(at + 1, 0, { key: Math.max(...draft.map(({ key }) => key)) + 1, text: "" });

export interface StagedLine { readonly text: string; readonly from: number }

/** Saves drafts one after another, because each save counts its lines from the one before. A new line is staged like the line above it. */
export const scriptSaver = (original: readonly DraftLine[], send: (lines: StagedLine[]) => Promise<unknown>) => {
  let saved = original;
  let queue: Promise<unknown> = Promise.resolve();
  return (draft: readonly DraftLine[]) => {
    const script = draft.filter(isWritten);
    const save = queue.then(async () => {
      const unchanged = script.length === saved.length && script.every(({ key, text }, i) => key === saved[i]!.key && text === saved[i]!.text);
      if (unchanged) return;
      const keys = saved.map(({ key }) => key);
      let from = 0;
      await send(script.map(({ key, text }) => {
        const known = keys.indexOf(key);
        if (known >= 0) from = known;
        return { text, from };
      }));
      saved = script;
    });
    queue = save.catch(() => {});
    return save;
  };
};
