/** node town/build/stills.ts <folder> <second>...: draws the town at these seconds of town time. */
import { mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { bundled } from "./bundle.ts";

const [folder = "", ...seconds] = process.argv.slice(2);
if (!folder || !seconds.length) throw new Error("usage: node town/build/stills.ts <folder> <second>...");
mkdirSync(folder, { recursive: true });
const script = resolve(folder, "stage.mjs");
writeFileSync(script, await bundled("stage/drawn.ts", "node"));
const { drawnAt } = await import(pathToFileURL(script).href) as typeof import("../stage/drawn.ts");
const { createCanvas } = createRequire(new URL("../../render/package.json", import.meta.url))("@napi-rs/canvas") as typeof import("../../render/node_modules/@napi-rs/canvas/index.js");
const canvas = createCanvas(1920, 1080);
const draw = drawnAt(canvas);
for (const second of seconds.map(Number)) {
  const began = performance.now();
  draw(second);
  console.log(`${second}: ${Math.round(performance.now() - began)} ms`);
  writeFileSync(join(folder, `${second}.jpg`), canvas.toBuffer("image/jpeg", 85));
}
