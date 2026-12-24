/** Breaks the narration into captions of one or two lines that read as phrases. */
import type { Production } from "./production.ts";
import type { Word } from "./timing.ts";

export interface CaptionWord { readonly text: string; readonly start: number; /** Part of the line's highlighted phrase. */ readonly key: boolean }
export interface Caption { readonly lines: readonly (readonly CaptionWord[])[]; readonly start: number; readonly end: number }

/** They lean on the word after them, so a line never ends on one if it can be helped. */
const SMALL_WORDS: ReadonlySet<string> = new Set("a an the of to in on at by for from with as and or but so if than that is are was were be has have had his her its your our their my not very".split(" "));
const ENDS_SENTENCE = /[.?!:]["')\]]*$/;
const PAUSES = /[,;.?!:]["')\]]*$/;

export const plain = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N} ]/gu, "").trim();
/** Whether a word says little by itself. */
export const isSmall = (word: string) => SMALL_WORDS.has(plain(word));

/** What a caption costs, in captions. The cheapest way through a line wins. */
const HANGING = 3;
const SPLIT_HIGHLIGHT = 4;
const SENTENCES_JOINED = 2.5;
const MID_PHRASE = 0.4;
const READING_SECONDS = 0.7;
const PER_SECOND_SHORT = 4;
/** A break inside a caption is seen at once, so it matters less than one between captions. */
const WITHIN_CAPTION = 0.5;
/** For every character one line is longer than the other. */
const UNEVEN = 0.3;

const lengthOf = (words: readonly CaptionWord[]) => words.map(({ text }) => text).join(" ").length;
/** What it costs to break between two neighbours. */
const breakCost = (last: CaptionWord, next: CaptionWord) => (isSmall(last.text) && !PAUSES.test(last.text) ? HANGING : 0) + (last.key && next.key ? SPLIT_HIGHLIGHT : 0);

/** The words on one line, or on two that break in the best place, or nothing if they need more. A word too long for any line has one to itself. */
const linesOf = (words: readonly CaptionWord[], charactersPerLine: number): Caption["lines"] | undefined => {
  const fits = (line: readonly CaptionWord[]) => line.length === 1 || lengthOf(line) <= charactersPerLine;
  if (fits(words)) return [words];
  const splits = words.slice(1).map((next, i) => {
    const [upper, lower] = [words.slice(0, i + 1), words.slice(i + 1)];
    return { lines: [upper, lower], cost: WITHIN_CAPTION * breakCost(words[i]!, next) + UNEVEN * Math.abs(lengthOf(upper) - lengthOf(lower)) };
  }).filter(({ lines }) => lines.every(fits));
  return splits.length ? splits.reduce((best, split) => (split.cost < best.cost ? split : best)).lines : undefined;
};

/** Every caption of one spoken line, given how many characters fit across the picture. */
const captionsIn = (words: readonly CaptionWord[], until: number, charactersPerLine: number): Caption[] => {
  interface Way { readonly cost: number; readonly captions: readonly Caption[] }
  const ways: Way[] = [{ cost: 0, captions: [] }];
  for (let end = 1; end <= words.length; end++) {
    const next = words[end];
    const last = words[end - 1]!;
    let best: Way = { cost: Infinity, captions: [] };
    for (let from = end - 1; from >= 0; from--) {
      const group = words.slice(from, end);
      const lines = linesOf(group, charactersPerLine);
      if (!lines) break;
      const caption: Caption = { lines, start: group[0]!.start, end: next?.start ?? until };
      const cost = ways[from]!.cost + 1 + PER_SECOND_SHORT * Math.max(0, READING_SECONDS - (caption.end - caption.start))
        + SENTENCES_JOINED * group.slice(0, -1).filter(({ text }) => ENDS_SENTENCE.test(text)).length
        + (next ? breakCost(last, next) + (PAUSES.test(last.text) ? 0 : MID_PHRASE) : 0);
      if (cost < best.cost) best = { cost, captions: [...ways[from]!.captions, caption] };
    }
    ways.push(best);
  }
  return [...ways.at(-1)!.captions];
};

/** The words of a line that make up its highlighted phrase. */
const phraseIn = (words: readonly Word[], phrase: string): ReadonlySet<Word> => {
  const wanted = plain(phrase).split(" ").filter(Boolean);
  const from = wanted.length ? words.findIndex((_, i) => wanted.every((w, k) => plain(words[i + k]?.text ?? "") === w)) : -1;
  return new Set(from < 0 ? [] : words.slice(from, from + wanted.length));
};

/** How long a caption stays after its line has been spoken. */
const LINGER = 0.12;
export const captionsOf = ({ story, timing }: Production, charactersPerLine: number): Caption[] => timing.lines.flatMap((line, l) => {
  const highlighted = phraseIn(line.words, story.lines[l]!.highlight);
  const next = timing.lines[l + 1];
  /** The last words stay for the whole ending: that is where a viewer pauses or starts again. */
  const until = next ? Math.min(line.end + LINGER, next.start) : timing.duration;
  return captionsIn(line.words.map((word) => ({ text: word.text.toUpperCase(), start: word.start, key: highlighted.has(word) })), until, charactersPerLine);
});
