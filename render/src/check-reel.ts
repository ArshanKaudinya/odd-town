/** Checks a finished reel: check-reel.ts <production.json> <reel.mp4> [sheet.jpg] */
import { execFileSync, spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { frameCount } from "./production.ts";
import { HEIGHT, WIDTH } from "./timing.ts";

const [productionFile = "", file = "", sheet] = process.argv.slice(2);
const frames = frameCount(JSON.parse(readFileSync(productionFile, "utf8")));
const probe = JSON.parse(execFileSync("ffprobe", ["-v", "error", "-count_packets", "-show_streams", "-show_format", "-of", "json", file], { encoding: "utf8" }));
const stream = (type: string) => probe.streams.find((s: { codec_type: string }) => s.codec_type === type);
const video = stream("video");
const audio = stream("audio");
const analysis = spawnSync("ffmpeg", ["-hide_banner", "-i", file, "-vf", "blackdetect=d=0.05,freezedetect=n=0.0003:d=0.6", "-af", "ebur128=peak=true", "-f", "null", "-"], { encoding: "utf8" }).stderr;
const loudness = Number(/Integrated loudness:\s+I:\s+(-?[\d.]+)/.exec(analysis)?.[1]);
const peak = Number(/True peak:\s+Peak:\s+(-?[\d.]+)/.exec(analysis)?.[1]);

const checks: [string, boolean, string][] = [
  ["size", video.width === WIDTH && video.height === HEIGHT, `${video.width}x${video.height}`],
  ["every frame present", Number(video.nb_read_packets) === frames, `${video.nb_read_packets} of ${frames}`],
  ["sound matches picture", Math.abs(audio.duration - video.duration) < 0.1, `${video.duration} s video, ${audio.duration} s audio`],
  ["no black frames", !analysis.includes("black_start"), ""],
  ["no frozen stretches", !analysis.includes("freeze_start"), [...analysis.matchAll(/freeze_start: ([\d.]+)/g)].map((m) => m[1]).join(", ")],
  ["loudness near -14", Math.abs(loudness + 14) <= 1.5, `${loudness} LUFS`],
  ["peak under -1", peak <= -1, `${peak} dBTP`],
];
console.log(`${file} (${(Number(probe.format.size) / 1e6).toFixed(1)} MB)`);
for (const [name, passed, detail] of checks) console.log(`  ${passed ? "ok  " : "FAIL"} ${name} ${detail}`);
if (sheet) execFileSync("ffmpeg", ["-v", "error", "-y", "-i", file, "-vf", "fps=1.5,scale=270:-1,tile=10x2", "-frames:v", "1", sheet]);
process.exitCode = checks.every(([, passed]) => passed) ? 0 : 1;
