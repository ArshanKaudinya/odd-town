/** Makes the watch page: node town/build/watch.ts */
import { copyFile, mkdir, writeFile } from "node:fs/promises";
import { bundled } from "./bundle.ts";

const out = new URL("../out/watch/", import.meta.url);
await mkdir(out, { recursive: true });
await writeFile(new URL("oddtown.js", out), await bundled("watch/main.ts", "browser"));
await copyFile(new URL("../watch/index.html", import.meta.url), new URL("index.html", out));
