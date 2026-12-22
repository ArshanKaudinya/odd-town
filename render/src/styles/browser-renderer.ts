import { loadImage } from "@napi-rs/canvas";
import { openPage } from "../browser.ts";
import type { Production } from "../production.ts";
import type { BrowserStyle } from "../style-names.ts";
import type { Renderer } from "./index.ts";

export const createBrowserRenderer = async (style: BrowserStyle, production: Production): Promise<Renderer> => {
  const { page, close } = await openPage(new URL("./browser-page.ts", import.meta.url), "load");
  const device = String(await page.evaluate(`window.load(${JSON.stringify(style)}, ${JSON.stringify(production)})`));
  if (!/swiftshader/i.test(device)) throw new Error(`expected software graphics, got ${device}`);
  const frame = async (index: number) => Buffer.from((await page.evaluate(`window.drawFrame(${index})`)) as string, "base64");
  return { pixelFormat: "jpeg", frame, still: async (index) => loadImage(await frame(index)), close };
};
