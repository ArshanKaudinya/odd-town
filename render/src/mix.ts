/** Mixes the narration with effects and music made from scratch, then levels it for phones. */
import { execFileSync, spawnSync } from "node:child_process";
import { noise } from "./geometry.ts";
import { VOICE_RATE } from "./narration.ts";
import type { Production } from "./production.ts";
import { soundEvents, type SoundName } from "./sounds.ts";

const RATE = 48000;

const CHORDS = [[0, 4, 7], [9, 12, 16], [5, 9, 12], [7, 11, 14]] as const;
const BEAT = 0.27;
const TAIL = 0.9;

/** Loudness in LUFS. The music and effects are written to sit under a voice at `VOICE_LOUDNESS`. */
const VOICE_LOUDNESS = -17;
const REEL_LOUDNESS = -14;
/** Leaves room for the small overshoots AAC adds. */
const CEILING = 10 ** (-2 / 20);
const RAW = ["-f", "f32le", "-ar", `${RATE}`, "-ac", "1", "-i", "-"];

const bytesOf = (samples: Float32Array) => new Uint8Array(samples.buffer, samples.byteOffset, samples.byteLength);
const loudnessOf = (samples: Float32Array) => {
  const report = spawnSync("ffmpeg", ["-hide_banner", ...RAW, "-af", "ebur128", "-f", "null", "-"], { input: bytesOf(samples), encoding: "utf8" }).stderr;
  const loudness = Number(/Integrated loudness:\s+I:\s+(-?[\d.]+)/.exec(report)?.[1]);
  if (!Number.isFinite(loudness)) throw new Error(`could not measure the sound: ${report.slice(-300)}`);
  return loudness;
};
const amplify = (samples: Float32Array, decibels: number) => samples.map((sample) => sample * 10 ** (decibels / 20));

/** Raises the mix to the target. Limiting the peaks costs some loudness, so it measures and corrects. */
const master = (mix: Float32Array) => {
  let gain = REEL_LOUDNESS - loudnessOf(mix);
  for (let pass = 1; ; pass++) {
    const output = execFileSync("ffmpeg", ["-v", "error", ...RAW, "-af", `aresample=${RATE * 4},alimiter=limit=${CEILING}:attack=3:release=60:level=false,aresample=${RATE}`, "-f", "f32le", "-"], { input: bytesOf(amplify(mix, gain)), maxBuffer: 1 << 28 });
    const levelled = new Float32Array(new Uint8Array(output).buffer);
    const shortfall = REEL_LOUDNESS - loudnessOf(levelled);
    if (Math.abs(shortfall) < 0.3 || pass === 5) return levelled;
    gain += shortfall;
  }
};

export const mixSound = ({ story, timing }: Production, voiceFile: string, out: string) => {
  const voice = execFileSync("ffmpeg", ["-v", "error", "-f", "s16le", "-ar", `${VOICE_RATE}`, "-ac", "1", "-i", voiceFile, "-ar", `${RATE}`, "-f", "f32le", "-"], { maxBuffer: 1 << 28 });
  const recorded = new Float32Array(new Uint8Array(voice).buffer);
  const spoken = amplify(recorded, VOICE_LOUDNESS - loudnessOf(recorded));
  const mix = new Float32Array(Math.ceil(timing.duration * RATE));
  const paint = (at: number, seconds: number, wave: (t: number) => number) => {
    const from = Math.max(0, Math.round(at * RATE));
    for (let i = 0; i < seconds * RATE && from + i < mix.length; i++) mix[from + i]! += wave(i / RATE);
  };
  const sweep = (from: number, to: number, seconds: number) => (t: number) => Math.sin(2 * Math.PI * (from * t + ((to - from) * t * t) / (2 * seconds)));
  const play: Record<SoundName, (at: number, pitch: number) => void> = {
    grow: (at, p) => paint(at, 0.32, (t) => 0.3 * sweep(210 * p, 720 * p, 0.32)(t) * Math.exp(-7 * t) * Math.min(1, t * 200)),
    shrink: (at, p) => paint(at, 0.16, (t) => 0.2 * sweep(900 * p, 420 * p, 0.16)(t) * Math.exp(-16 * t) * Math.min(1, t * 300)),
    thud: (at, p) => paint(at, 0.3, (t) => 0.5 * sweep(140 * p, 55, 0.3)(t) * Math.exp(-14 * t)),
    whoosh: (at) => paint(at, 0.3, (t) => 0.06 * (noise(t * 9001) * 2 - 1) * Math.sin((Math.PI * t) / 0.3)),
    rise: (at) => paint(at, 1.3, (t) => 0.26 * sweep(48, 150, 1.3)(t) * Math.min(1, t * 6) * Math.exp(-1.2 * t)),
  };
  for (const { at, sound, pitch } of soundEvents({ story, timing })) play[sound](at, pitch);

  const key = 220 * 2 ** (Math.floor(noise(story.title.length + story.lines.length * 7) * 7) / 12);
  const note = (semitone: number) => key * 2 ** (semitone / 12);
  for (let i = 0; i * BEAT < timing.duration - TAIL; i++) {
    const chord = CHORDS[Math.floor(i / 8) % CHORDS.length]!;
    const pluck = note(chord[[0, 1, 2, 1][i % 4]!]! + 12);
    paint(i * BEAT, 0.4, (t) => 0.03 * (Math.sin(2 * Math.PI * pluck * t) + 0.35 * Math.sin(4 * Math.PI * pluck * t)) * Math.exp(-11 * t));
    if (i % 4 === 0) {
      const bass = note(chord[0] - 12);
      paint(i * BEAT, 0.9, (t) => 0.05 * Math.sin(2 * Math.PI * bass * t) * Math.exp(-3.5 * t) * Math.min(1, t * 80));
    }
  }
  for (let i = 0; i < Math.min(spoken.length, mix.length); i++) mix[i]! += spoken[i]!;
  execFileSync("ffmpeg", ["-v", "error", "-y", ...RAW, out], { input: bytesOf(master(mix)) });
};
