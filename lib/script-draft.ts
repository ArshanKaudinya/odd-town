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
  const long = draft.findIndex(({ text }) => wordsOf(text).length > LIMITS.wordsPerLine);
  if (long >= 0) return `Line ${long + 1} has ${wordsOf(draft[long]!.text).length} words. Keep each line to ${LIMITS.wordsPerLine}.`;
  const words = wordsIn(draft);
  if (words > mostWords) return `The script has ${words} words. Cut it to ${mostWords} or fewer.`;
  if (words < fewestWords) return `The script has ${words} words. It needs at least ${fewestWords}.`;
  return "";
};

export const addAfter = (draft: readonly DraftLine[], at: number): DraftLine[] =>
  draft.toSpliced(at + 1, 0, { key: Math.max(...draft.map(({ key }) => key)) + 1, text: "" });

const asSaved = (text: string) => wordsOf(text).join(" ");
const wordingOf = (draft: readonly DraftLine[]) => draft.filter(isWritten).map(({ text }) => asSaved(text));
export const linesOf = (script: readonly string[]): DraftLine[] => script.map((text, key) => ({ key, text }));

/** Whether both would be the same script once saved. */
export const saysTheSame = (draft: readonly DraftLine[], script: readonly string[]) => JSON.stringify(wordingOf(draft)) === JSON.stringify(wordingOf(linesOf(script)));

/** The same draft as an edit of another script. A line belongs to the one with its words, or else to the one in its place, unless that one is taken. */
export const rebase = (draft: readonly DraftLine[], script: readonly string[]): DraftLine[] => {
  const free = new Set(script.keys());
  const take = (at: number | undefined) => (at !== undefined && free.delete(at) ? at : undefined);
  const worded = draft.map(({ text }) => take([...free].find((at) => asSaved(script[at]!) === asSaved(text))));
  return draft.map(({ text }, i) => ({ key: worded[i] ?? take(i) ?? script.length + i, text }));
};

export interface StagedLine { readonly text: string; readonly from: number }

/** Saves drafts one after another, because each save counts its lines from the one before. A new line is staged like the line above it. */
export const scriptSaver = (original: readonly DraftLine[], send: (lines: StagedLine[], editedFrom: string[]) => Promise<unknown>) => {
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
      }), wordingOf(saved));
      saved = script;
    });
    queue = save.catch(() => {});
    return save;
  };
};

/** What is typed but not saved yet, with the saved script it was typed over. */
interface UnsavedScript { readonly saved: readonly string[]; readonly lines: readonly { readonly text: string; readonly from: number | null }[] }

export const packUnsaved = (saved: readonly DraftLine[], draft: readonly DraftLine[]) => {
  const base = saved.filter(isWritten);
  const lines = draft.map(({ key, text }) => {
    const from = base.findIndex((line) => line.key === key);
    return { text, from: from < 0 ? null : from };
  });
  return JSON.stringify({ saved: wordingOf(base), lines } satisfies UnsavedScript);
};

/** The draft as it was left, and the script it was typed over, which may have been replaced since. */
export const unpackUnsaved = (packed: string) => {
  const { saved, lines } = JSON.parse(packed) as UnsavedScript;
  return { saved: linesOf(saved), draft: lines.map(({ text, from }, i): DraftLine => ({ key: from ?? saved.length + i, text })) };
};
