import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const here = (file: string) => fileURLToPath(new URL(file, import.meta.url));
const engine = createRequire(new URL("../../render/package.json", import.meta.url));
const { build } = engine("esbuild") as typeof import("../../render/node_modules/esbuild/lib/main.js");

/** One script with the drawing engine in it, for a browser or for this machine, and with the town's own picture size. */
export const bundled = async (entry: string, place: "browser" | "node", format: "iife" | "esm" = place === "browser" ? "iife" : "esm") => {
  const { outputFiles } = await build({
    entryPoints: [here(`../${entry}`)], bundle: true, minify: place === "browser", format, platform: place === "browser" ? "browser" : "node", target: "es2022", write: false,
    plugins: [{
      name: "town", setup: ({ onResolve }) => {
        onResolve({ filter: /timing\.ts$/ }, () => ({ path: here("../stage/picture.ts") }));
        onResolve({ filter: /^@napi-rs\/canvas$/ }, () => (place === "browser" ? { path: here("browser-canvas.ts") } : { path: engine.resolve("@napi-rs/canvas"), external: true }));
      },
    }],
    /** The engine finds its font file from here. In a browser the page brings the font, so any address will do. */
    define: { "import.meta.url": JSON.stringify(place === "browser" ? "https://oddtown.invalid/render/src/styles/style/renderer.ts" : new URL("../../render/src/styles/style/renderer.ts", import.meta.url).href) },
  });
  return outputFiles[0]!.text;
};
