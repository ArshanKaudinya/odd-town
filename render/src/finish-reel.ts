/** Joins the chunks and adds the sound: finish-reel.ts <production.json> <voice.pcm> <out.mp4> <poster.jpg> <chunk.mp4>... */
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { mixSound } from "./mix.ts";
import { frameCount, timedShots, type Production } from "./production.ts";
import { FPS } from "./timing.ts";

const [productionFile = "", voice = "", out = "", poster = "", ...chunks] = process.argv.slice(2);
if (!chunks.length) throw new Error("usage: finish-reel.ts <production.json> <voice.pcm> <out.mp4> <poster.jpg> <chunk.mp4>...");
const production: Production = JSON.parse(readFileSync(productionFile, "utf8"));
const work = mkdtempSync(join(tmpdir(), "reel-"));
const sound = join(work, "sound.wav");
const list = join(work, "chunks.txt");
await mixSound(production, voice, sound);
writeFileSync(list, chunks.map((chunk) => `file '${resolve(chunk)}'`).join("\n"));
const ffmpeg = (...options: string[]) => execFileSync("ffmpeg", ["-v", "error", "-y", ...options], { stdio: "inherit" });
ffmpeg("-f", "concat", "-safe", "0", "-i", list, "-i", sound, "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-t", `${frameCount(production) / FPS}`, "-movflags", "+faststart", out);
/** The last shot is the payoff, so it makes the best cover. */
const { hitAt, until } = timedShots(production).at(-1)!;
ffmpeg("-ss", `${Math.min(hitAt + 0.6, until - 0.1)}`, "-i", out, "-frames:v", "1", "-q:v", "3", poster);
rmSync(work, { recursive: true });
