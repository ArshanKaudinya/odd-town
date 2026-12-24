/** One machine's share of a reel: render-chunk.ts <style> <production.json> <from> <to> <out.mp4>. Prints one JSON progress line per second of video.
 * The chunk that holds the cover's moment also draws the cover, to <out>-cover.jpg. */
import { createCanvas } from "@napi-rs/canvas";
import { readFileSync, writeFileSync } from "node:fs";
import type { ChunkProgress } from "./chunk-progress.ts";
import { COVER, coverFrameOf } from "./cover.ts";
import { encodeFrames } from "./encode.ts";
import type { Production } from "./production.ts";
import { isStyle, STYLES } from "./style-names.ts";
import { createRenderer, pictureOf } from "./styles/index.ts";
import { FPS, HEIGHT, WIDTH } from "./timing.ts";

const PREVIEW_SCALE = 0.25;

const [style = "", productionFile = "", fromArgument, toArgument, out = ""] = process.argv.slice(2);
if (!isStyle(style) || !out) throw new Error(`usage: render-chunk.ts <${STYLES.join("|")}> <production.json> <from> <to> <out.mp4>`);
const production: Production = JSON.parse(readFileSync(productionFile, "utf8"));
const from = Number(fromArgument);
const to = Number(toArgument);
const renderer = await createRenderer(style, production);
const coverFrame = coverFrameOf(production);
const ownsCover = coverFrame >= from && coverFrame < to;
/** The cover comes after every frame of the video, so drawing it can never change one. */
const drawCover = async () => {
  const file = out.replace(/\.mp4$/, "") + "-cover.jpg";
  const picture = createCanvas(WIDTH, HEIGHT);
  picture.getContext("2d").drawImage(await pictureOf(renderer, await renderer.frame(COVER)), 0, 0);
  writeFileSync(file, picture.toBuffer("image/jpeg", 90));
  return file;
};
const small = createCanvas(WIDTH * PREVIEW_SCALE, HEIGHT * PREVIEW_SCALE);
await encodeFrames(renderer, from, to, out, async (frame, drawn) => {
  const framesDone = frame - from + 1;
  if (framesDone % FPS !== 0 && frame !== to - 1) return;
  small.getContext("2d").drawImage(await pictureOf(renderer, drawn), 0, 0, small.width, small.height);
  const progress: ChunkProgress = { frame, framesDone, preview: small.toBuffer("image/jpeg", 70).toString("base64"), ...(ownsCover && frame === to - 1 ? { cover: await drawCover() } : {}) };
  console.log(JSON.stringify(progress));
});
/** The video is written, so nothing is worth waiting for: closing the browser politely can hang, and exiting ends it too. */
process.exit();
