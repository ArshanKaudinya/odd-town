/** Places each spoken line on the reel's timeline. The lines' own lengths decide how long the reel is. */
import { landingsIn } from "./landings.ts";
import { wordsOf, type Story } from "./story-spec.ts";
import type { SpokenLine, Timing } from "./timing.ts";

/** The narration file: raw 16-bit mono samples covering the whole reel. */
export const VOICE_RATE = 24000;

export interface SpokenAudio {
  readonly samples: Int16Array;
  /** Seconds from the start of `samples`, one per word of the line. */
  readonly words: readonly { readonly start: number; readonly end: number }[];
}

const LEAD_IN = 0.12;
const LINE_GAP = 0.17;
/** The last line gets a beat of silence before it. */
const PUNCHLINE_GAP = 0.45;
/** Room for the last word, the closing chord and the final picture. Any longer and a viewer leaves before the reel starts again. */
const OUTRO = 0.8;
/** What lands after the last word is seen and heard for this long. */
const AFTERMATH = 0.5;
/** Longer than anything still going on after the last word can take. */
const LONG_ENOUGH = 10;
const BREATH = 0.05;
/** Samples over which each line fades in and out, so the joins never click. */
const FADE = VOICE_RATE * 0.008;

/** How long the reel goes on once its lines are spoken: until whatever the last shot set falling is down. */
export const timingOf = (story: Story, lines: readonly SpokenLine[]): Timing => {
  const { end } = lines.at(-1)!;
  const landings = landingsIn({ story, timing: { duration: end + LONG_ENOUGH, lines } });
  return { duration: Math.max(end + OUTRO, ...landings.map(({ at }) => at + AFTERMATH)), lines };
};

export const layOut = (story: Story, spoken: readonly SpokenAudio[]): { timing: Timing; voice: Int16Array } => {
  let cursor = LEAD_IN;
  const placed = story.lines.map(({ text }, l) => {
    const { samples, words } = spoken[l]!;
    const written = wordsOf(text);
    if (words.length !== written.length) throw new Error(`line ${l + 1}: ${written.length} words written, ${words.length} spoken`);
    const cutFrom = Math.max(0, Math.floor((words[0]!.start - BREATH) * VOICE_RATE));
    const cutTo = Math.min(samples.length, Math.ceil((words.at(-1)!.end + BREATH * 3) * VOICE_RATE));
    if (l === story.lines.length - 1) cursor += PUNCHLINE_GAP - LINE_GAP;
    const shift = cursor - cutFrom / VOICE_RATE;
    const line: SpokenLine = { start: words[0]!.start + shift, end: words.at(-1)!.end + shift, words: written.map((w, i) => ({ text: w, start: words[i]!.start + shift, end: words[i]!.end + shift })) };
    const at = Math.round(cursor * VOICE_RATE);
    cursor = line.end + LINE_GAP;
    return { line, at, audio: samples.subarray(cutFrom, cutTo) };
  });
  const timing = timingOf(story, placed.map(({ line }) => line));
  const voice = new Int16Array(Math.ceil(timing.duration * VOICE_RATE));
  for (const { at, audio } of placed) audio.subarray(0, Math.max(0, voice.length - at)).forEach((sample, i) => {
    voice[at + i] = sample * Math.min(1, i / FADE, (audio.length - i) / FADE);
  });
  return { timing, voice };
};
