import { build } from "esbuild";
import { existsSync } from "node:fs";
import puppeteer from "puppeteer-core";

const BROWSERS = ["/usr/bin/chromium", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"];

/** Bundles a page script and opens it with software graphics, because the render machines have no graphics card. */
export const openPage = async (entry: URL, readyWhen: string) => {
  const executablePath = BROWSERS.find(existsSync);
  if (!executablePath) throw new Error("3D styles need Chrome or Chromium installed");
  const bundle = await build({ entryPoints: [entry.pathname], bundle: true, format: "esm", write: false, loader: { ".ttf": "dataurl" } });
  const browser = await puppeteer.launch({ executablePath, args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--disable-dev-shm-usage"], protocolTimeout: 600_000 });
  const page = await browser.newPage();
  page.on("pageerror", (error) => console.error(error));
  page.on("console", (message) => { if (message.type() === "error") console.error(message.text().slice(0, 1200)); });
  await page.setContent(`<script type="module">${bundle.outputFiles[0]!.text.replaceAll("</script", "<\\/script")}</script>`);
  await page.waitForFunction(`window.${readyWhen}`, { timeout: 120_000 });
  return { page, close: () => browser.close() };
};
