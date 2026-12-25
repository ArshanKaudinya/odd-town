/** Puts the live town where the site can serve it: node town/build/live.ts */
import { copyFile, mkdir, writeFile } from "node:fs/promises";
import { bundled } from "./bundle.ts";

const out = new URL("../../public/town/", import.meta.url);
await mkdir(out, { recursive: true });
await writeFile(new URL("engine.js", out), await bundled("live/engine.ts", "browser", "esm"));
await copyFile(new URL("../../render/assets/fonts/LilitaOne-Regular.ttf", import.meta.url), new URL("font.ttf", out));
