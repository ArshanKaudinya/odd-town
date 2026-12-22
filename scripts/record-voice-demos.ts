/** Records every narrator reading the same lines: node --env-file=.env.keys scripts/record-voice-demos.ts */
import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { NARRATORS } from "../convex/narrators.ts";
import { narrate } from "../convex/voice/index.ts";
import { layOut, VOICE_RATE } from "../render/src/narration.ts";
import { SAMPLES } from "../render/src/samples.ts";

const story = SAMPLES["cats-and-tables"];
const demo = { ...story, lines: story.lines.slice(0, 4) };
const keys = { deepgram: process.env.DEEPGRAM_API_KEY!, assemblyai: process.env.ASSEMBLYAI_API_KEY! };
mkdirSync("public/voices", { recursive: true });
await Promise.all(NARRATORS.map(async ({ id }) => {
  const { voice, timing } = layOut(demo, await narrate(demo.lines.map(({ text }) => text), id, keys));
  execFileSync("ffmpeg", ["-v", "error", "-y", "-f", "s16le", "-ar", `${VOICE_RATE}`, "-ac", "1", "-i", "-", "-af", "loudnorm=I=-16:TP=-1.5", "-ar", "44100", "-b:a", "96k", `public/voices/${id}.mp3`], { input: new Uint8Array(voice.buffer) });
  console.log(id, `${timing.duration.toFixed(1)} s`);
}));
