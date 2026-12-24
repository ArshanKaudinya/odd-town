/** node src/render-stills.ts <style> <production.json> <out.jpg>: two moments from every shot, to check before any full render. */
import { createCanvas } from "@napi-rs/canvas";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { timedShots, type Production, type TimedShot } from "./production.ts";
import { actedAt } from "./scene.ts";
import { isStyle, STYLES } from "./style-names.ts";
import { createRenderer, pictureOf } from "./styles/index.ts";
import { FPS, HEIGHT, WIDTH } from "./timing.ts";

const [style = "", productionFile = "", out = ""] = process.argv.slice(2);
if (!isStyle(style) || !out) throw new Error(`usage: render-stills.ts <${STYLES.join("|")}> <production.json> <out.jpg>`);
const production: Production = JSON.parse(readFileSync(productionFile, "utf8"));
/** The moment a hand lands on something, if any does. */
const touchedAt = ({ line, from, until, shot }: TimedShot) => {
  const act = shot.acts?.find(({ does, thing }) => thing && does !== "look-at");
  return act && Math.min(until - 0.05, actedAt(act.does, production.timing.lines[line]!.words[act.at]!.start, from) + 0.05);
};
/** Halfway to the hit, or as something is touched; then once all of it has happened. */
const momentsOf = (timed: TimedShot) => {
  const { from, until, hitAt } = timed;
  const touched = touchedAt(timed);
  return [touched ?? (from + hitAt) / 2, Math.min(until - 0.05, Math.max(hitAt + 0.55, (touched ?? 0) + 1))];
};
const frames = timedShots(production).flatMap(momentsOf).map((t) => Math.round(t * FPS));
const columns = Math.min(8, frames.length);
const w = WIDTH / 4;
const h = HEIGHT / 4;
const sheet = createCanvas(columns * w, Math.ceil(frames.length / columns) * h);
const ctx = sheet.getContext("2d");
const renderer = await createRenderer(style, production);
for (const [i, frame] of frames.entries()) ctx.drawImage(await pictureOf(renderer, await renderer.frame(frame)), (i % columns) * w, Math.floor(i / columns) * h, w, h);
await renderer.close();
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, sheet.toBuffer("image/jpeg", 88));
