/** Turns one recording of a whole script into timed lines. */
import { VOICE_RATE, type SpokenAudio } from "./narration.ts";
import { wordsOf } from "./story-spec.ts";

export interface HeardWord { readonly text: string; readonly start: number; readonly end: number }

const letters = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

/**
 * Matches the words somebody wrote to the words a transcriber heard, so each written word gets a time.
 * `agreement` is the share of written words that were heard exactly.
 */
export const matchWords = (written: readonly string[], heard: readonly HeardWord[]) => {
  const cost = Array.from({ length: written.length + 1 }, (_, i) => Array.from({ length: heard.length + 1 }, (_, j) => (i ? (j ? 0 : i) : j)));
  const same = (i: number, j: number) => letters(written[i]!) === letters(heard[j]!.text);
  for (let i = 1; i <= written.length; i++) for (let j = 1; j <= heard.length; j++) {
    cost[i]![j] = Math.min(cost[i - 1]![j - 1]! + (same(i - 1, j - 1) ? 0 : 1), cost[i - 1]![j]! + 1, cost[i]![j - 1]! + 1);
  }
  const partner: (number | null)[] = written.map(() => null);
  let exact = 0;
  for (let i = written.length, j = heard.length; i && j;) {
    if (cost[i]![j] === cost[i - 1]![j - 1]! + (same(i - 1, j - 1) ? 0 : 1)) {
      if (same(i - 1, j - 1)) exact++;
      partner[--i] = --j;
    } else if (cost[i]![j] === cost[i - 1]![j]! + 1) i--;
    else j--;
  }
  const words = written.map((_, i) => {
    const own = partner[i];
    if (own != null) return { start: heard[own]!.start, end: heard[own]!.end };
    const before = partner.slice(0, i).findLast((p) => p !== null);
    const after = partner.slice(i + 1).find((p) => p !== null);
    const start = before != null ? heard[before]!.end : 0;
    return { start, end: Math.max(start, after != null ? heard[after]!.start : start) };
  });
  return { words, agreement: exact / written.length };
};

const WINDOW = Math.round(VOICE_RATE * 0.01);
/** The quietest moment near the join between two lines, because transcribed times can be a few hundredths off. */
const quietest = (samples: Int16Array, from: number, to: number) => {
  let best = from;
  let least = Infinity;
  for (let at = from; at + WINDOW <= to; at += WINDOW) {
    let loudness = 0;
    for (let i = at; i < at + WINDOW; i++) loudness += Math.abs(samples[i]!);
    if (loudness < least) [least, best] = [loudness, at + WINDOW / 2];
  }
  return Math.round(best);
};

export const splitIntoLines = (texts: readonly string[], { samples, words }: SpokenAudio): SpokenAudio[] => {
  let next = 0;
  const lines = texts.map((text) => words.slice(next, (next += wordsOf(text).length)));
  const SLACK = 0.06;
  const cuts = lines.slice(1).map((line, i) => quietest(
    samples,
    Math.max(0, Math.round((lines[i]!.at(-1)!.end - SLACK) * VOICE_RATE)),
    Math.min(samples.length, Math.round((line[0]!.start + SLACK) * VOICE_RATE)),
  ));
  return lines.map((line, i) => {
    const from = cuts[i - 1] ?? 0;
    const to = cuts[i] ?? samples.length;
    const inside = (seconds: number) => Math.min((to - from) / VOICE_RATE, Math.max(0, seconds - from / VOICE_RATE));
    return { samples: samples.subarray(from, to), words: line.map(({ start, end }) => ({ start: inside(start), end: inside(end) })) };
  });
};
