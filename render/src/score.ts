/** Writes a reel's music from its own story: each line's feeling picks the harmony, the pulse and how busy it is. */
import { noise } from "./geometry.ts";
import type { Production } from "./production.ts";
import type { Mood } from "./story-spec.ts";

export type Voice = "pluck" | "mallet" | "reed" | "bass" | "tick";
export interface Note { readonly at: number; readonly seconds: number; /** Semitones from A3. */ readonly pitch: number; readonly voice: Voice; readonly loudness: number }

/** Four chords, as semitones above the key, and a pattern of eighth notes: numbers pick chord notes, dots rest. */
interface Character { readonly chords: readonly (readonly [number, number, number])[]; readonly patterns: readonly string[]; readonly lead: Voice; readonly drive: boolean }
const CHARACTERS = {
  bright: { chords: [[0, 4, 7], [5, 9, 12], [9, 12, 16], [7, 11, 14]], patterns: ["0.12.121", "01.2.1.2", "0.2.1.21"], lead: "pluck", drive: true },
  sneaky: { chords: [[0, 3, 7], [1, 5, 8], [0, 3, 7], [7, 11, 14]], patterns: ["0..1..2.", "0.1.....", "0..2.1.."], lead: "pluck", drive: false },
  tense: { chords: [[0, 3, 6], [1, 4, 7], [0, 3, 6], [-1, 2, 5]], patterns: ["00000000", "0.0.0.01", "0000.000"], lead: "mallet", drive: true },
  wistful: { chords: [[0, 3, 7], [8, 12, 15], [3, 7, 10], [10, 14, 17]], patterns: ["0...1...", "0..1..2.", "0.....2."], lead: "reed", drive: false },
  deadpan: { chords: [[0, 4, 7], [2, 5, 9], [0, 4, 7], [7, 11, 14]], patterns: ["0...0.1.", "0.1...1.", "0..0..1."], lead: "mallet", drive: false },
} as const satisfies Record<string, Character>;
const FEELS: Record<Mood, keyof typeof CHARACTERS> = {
  happy: "bright", delighted: "bright", proud: "bright", calm: "deadpan", tired: "deadpan", sly: "sneaky",
  worried: "sneaky", shocked: "tense", scared: "tense", angry: "tense", sad: "wistful",
};
/** The band stops for the last line's final words, so the punchline lands in silence. */
const SILENCE_BEFORE_PUNCHLINE = 0.45;

export const scoreFor = ({ story, timing }: Production): Note[] => {
  const seed = [...story.title].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) % 9973, 7);
  const key = Math.floor(noise(seed) * 9) - 4;
  const eighth = 0.2 + noise(seed + 1) * 0.07;
  const last = timing.lines.at(-1)!;
  const punchline = last.words[story.lines.at(-1)!.shots.at(-1)!.hitWord]!.start;
  const feelings = story.lines.map(({ shots }) => FEELS[shots[0]!.cast[0]?.mood ?? "calm"]);
  const notes: Note[] = [];
  const add = (at: number, seconds: number, pitch: number, voice: Voice, loudness: number) => {
    if (at + seconds * 0.3 < punchline - SILENCE_BEFORE_PUNCHLINE || at >= punchline) notes.push({ at, seconds, pitch, voice, loudness });
  };
  const music = Math.floor((punchline - 0.02) / eighth);
  for (let i = 0; i < music; i++) {
    const at = i * eighth;
    const line = Math.max(0, timing.lines.findLastIndex(({ start }) => start <= at + 0.05));
    const { chords, patterns, lead, drive }: Character = CHARACTERS[feelings[line]!];
    const bar = Math.floor(i / 8);
    const chord = chords[bar % chords.length]!;
    const beat = i % 8;
    const step = patterns[Math.floor(noise(seed + line * 5) * patterns.length)]![beat]!;
    if (step !== ".") add(at, lead === "reed" ? 0.7 : 0.4, key + chord[Number(step)]! + 12, lead, beat ? 0.8 : 1);
    if (beat === 0 || (drive && beat === 4)) add(at, drive ? 0.45 : 0.9, key + chord[beat ? 2 : 0]! - 12, "bass", 1);
    if (drive && beat % 2) add(at, 0.05, 0, "tick", 1);
  }
  const home = CHARACTERS[feelings.at(-1)!].chords[0];
  /** The closing chord rings until the reel ends, never past it. */
  const closing = (at: number, pitch: number, voice: Voice) => add(at, timing.duration - at, key + pitch, voice, 1);
  home.forEach((pitch, i) => closing(last.end + 0.1 + i * 0.05, pitch + 12, "mallet"));
  closing(last.end + 0.1, home[0] - 12, "bass");
  return notes;
};
