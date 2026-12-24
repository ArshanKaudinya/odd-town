/** Mixes the narration with effects and music made from scratch, then levels it for phones. */
import { execFileSync, spawnSync } from "node:child_process";
import { noise } from "./geometry.ts";
import { VOICE_RATE } from "./narration.ts";
import type { Production } from "./production.ts";
import { scoreFor, type Voice } from "./score.ts";
import { soundEvents, type SoundName } from "./sounds.ts";

const RATE = 48000;

/** Loudness in LUFS. The effects are written to sit under a voice at `VOICE_LOUDNESS`, and the music 14 to 15 below it. A phone plays almost nothing under 300 Hz, so whatever is low also sounds higher up. */
const VOICE_LOUDNESS = -17;
const REEL_LOUDNESS = -14;
/** The very end fades, so that nothing still ringing stops with a click. */
const LAST_FADE = RATE * 0.02;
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
  const narration = execFileSync("ffmpeg", ["-v", "error", "-f", "s16le", "-ar", `${VOICE_RATE}`, "-ac", "1", "-i", voiceFile, "-ar", `${RATE}`, "-f", "f32le", "-"], { maxBuffer: 1 << 28 });
  const recorded = new Float32Array(new Uint8Array(narration).buffer);
  const spoken = amplify(recorded, VOICE_LOUDNESS - loudnessOf(recorded));
  const mix = new Float32Array(Math.ceil(timing.duration * RATE));
  const paint = (at: number, seconds: number, sound: (t: number) => number) => {
    const from = Math.max(0, Math.round(at * RATE));
    for (let i = 0; i < seconds * RATE && from + i < mix.length; i++) mix[from + i]! += sound(i / RATE);
  };
  const sweep = (from: number, to: number, seconds: number) => (t: number) => Math.sin(2 * Math.PI * (from * t + ((to - from) * t * t) / (2 * seconds)));
  const wave = (frequency: number, t: number) => Math.sin(2 * Math.PI * frequency * t);
  /** The first few thousandths of a second of a blow. */
  const click = (t: number) => (noise(t * 9001) * 2 - 1) * Math.exp(-160 * t);
  const play: Record<SoundName, (at: number, pitch: number) => void> = {
    grow: (at, p) => paint(at, 0.32, (t) => 0.3 * sweep(210 * p, 720 * p, 0.32)(t) * Math.exp(-7 * t) * Math.min(1, t * 200)),
    shrink: (at, p) => paint(at, 0.16, (t) => 0.2 * sweep(900 * p, 420 * p, 0.16)(t) * Math.exp(-16 * t) * Math.min(1, t * 300)),
    thud: (at, p) => paint(at, 0.3, (t) => 0.42 * sweep(140 * p, 55, 0.3)(t) * Math.exp(-14 * t) + 0.3 * sweep(560 * p, 200 * p, 0.3)(t) * Math.exp(-34 * t) + 0.16 * click(t)),
    whoosh: (at) => paint(at, 0.3, (t) => 0.06 * (noise(t * 9001) * 2 - 1) * Math.sin((Math.PI * t) / 0.3)),
    pop: (at, p) => paint(at, 0.09, (t) => 0.22 * sweep(380 * p, 980 * p, 0.09)(t) * Math.exp(-22 * t) * Math.min(1, t * 400)),
    step: (at, p) => paint(at, 0.08, (t) => 0.1 * wave(170 * p, t) * Math.exp(-60 * t) + 0.1 * wave(640 * p, t) * Math.exp(-80 * t) + 0.06 * click(t)),
    rattle: (at) => paint(at, 0.35, (t) => 0.05 * wave(310, t) * Math.max(0, wave(24, t)) * Math.sin((Math.PI * t) / 0.35)),
    tap: (at, p) => paint(at, 0.08, (t) => 0.2 * wave(620 * p, t) * Math.exp(-70 * t) + 0.08 * wave(1900 * p, t) * Math.exp(-90 * t)),
    smash: (at, p) => paint(at, 0.7, (t) => 0.2 * (noise(t * 9001) * 2 - 1) * Math.exp(-26 * t) + [2300, 3170, 4090, 5230].reduce((sum, ring, i) => sum + 0.05 * wave(ring * p, t) * (t > i * 0.045 ? Math.exp(-12 * (t - i * 0.045)) : 0), 0)),
    rise: (at) => paint(at, 1.3, (t) => [0.17, 0.14, 0.14, 0.13, 0.11, 0.09].reduce((sum, loudness, i) => sum + loudness * sweep(48 * (i + 1), 150 * (i + 1), 1.3)(t), 0) * Math.min(1, t * 6, (1.3 - t) * 20) * Math.exp(-1.2 * t)),
  };
  for (const { at, sound, pitch } of soundEvents({ story, timing })) play[sound](at, pitch);

  const instruments: Record<Voice, (f: number, t: number, seconds: number) => number> = {
    pluck: (f, t) => 0.072 * (wave(f, t) + 0.35 * wave(f * 2, t)) * Math.exp(-11 * t),
    mallet: (f, t) => 0.076 * (wave(f, t) + 0.25 * wave(f * 3.93, t) * Math.exp(-30 * t)) * Math.exp(-7 * t),
    reed: (f, t, seconds) => 0.04 * (wave(f, t) + 0.4 * wave(f * 3, t) + 0.15 * wave(f * 5, t)) * Math.sin(Math.PI * Math.min(1, t / seconds)) ** 0.6,
    bass: (f, t) => 0.072 * (wave(f, t) + 0.6 * wave(f * 2, t) + 0.45 * wave(f * 3, t) + 0.25 * wave(f * 4, t) + 0.12 * wave(f * 5, t)) * Math.exp(-3.5 * t),
    tick: (_, t) => 0.038 * (noise(t * 9001) * 2 - 1) * Math.exp(-90 * t),
  };
  for (const { at, seconds, pitch, voice, loudness } of scoreFor({ story, timing })) {
    const frequency = 220 * 2 ** (pitch / 12);
    paint(at, seconds, (t) => loudness * instruments[voice](frequency, t, seconds) * Math.min(1, t * 200, (seconds - t) * 60));
  }
  for (let i = 0; i < Math.min(spoken.length, mix.length); i++) mix[i]! += spoken[i]!;
  for (let i = 0; i < LAST_FADE; i++) mix[mix.length - 1 - i]! *= i / LAST_FADE;
  execFileSync("ffmpeg", ["-v", "error", "-y", ...RAW, out], { input: bytesOf(master(mix)) });
};
