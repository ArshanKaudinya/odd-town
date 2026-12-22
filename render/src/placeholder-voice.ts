/**
 * node src/placeholder-voice.ts <sample|story.json>: narrates a sample or any story with the macOS voice, for work without a voice service.
 * Writes the same two files the real voice step does: out/<name>/production.json and voice.pcm.
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { layOut, VOICE_RATE, type SpokenAudio } from "./narration.ts";
import { isSample, SAMPLES } from "./samples.ts";
import { storyProblems, wordsOf, type Story } from "./story-spec.ts";

const [source = ""] = process.argv.slice(2);
if (!isSample(source) && !source.endsWith(".json")) throw new Error(`usage: placeholder-voice.ts <${Object.keys(SAMPLES).join("|")}|story.json>`);
const name = basename(source, ".json");
const story: Story = isSample(source) ? SAMPLES[source] : JSON.parse(readFileSync(source, "utf8"));
const problems = storyProblems(story);
if (problems.length) throw new Error(problems.join("\n"));

const speak = (text: string, index: number): SpokenAudio => {
  const file = join(tmpdir(), `reel-line-${process.pid}-${index}.aiff`);
  execFileSync("say", ["-v", "Samantha", "-r", "205", "-o", file, text]);
  const raw = execFileSync("ffmpeg", ["-v", "error", "-i", file, "-ac", "1", "-ar", `${VOICE_RATE}`, "-f", "s16le", "-"], { maxBuffer: 1 << 28 });
  const samples = new Int16Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength));
  const seconds = samples.length / VOICE_RATE;
  const words = wordsOf(text);
  const weight = (w: string) => w.length + 1.5 + (/[,?.!]$/.test(w) ? 2 : 0);
  const total = words.reduce((sum, w) => sum + weight(w), 0);
  let at = 0;
  return { samples, words: words.map((w) => ({ start: at, end: (at += (seconds * weight(w)) / total) })) };
};

const { timing, voice } = layOut(story, story.lines.map(({ text }, i) => speak(text, i)));
mkdirSync(`out/${name}`, { recursive: true });
writeFileSync(`out/${name}/production.json`, JSON.stringify({ story, timing }));
writeFileSync(`out/${name}/voice.pcm`, new Uint8Array(voice.buffer));
console.log(`${name}: ${timing.duration.toFixed(1)} s`);
