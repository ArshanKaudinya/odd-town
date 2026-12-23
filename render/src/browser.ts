import { build, stop } from "esbuild";
import { existsSync } from "node:fs";
import puppeteer from "puppeteer-core";

const BROWSERS = ["/usr/bin/chromium", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"];

/** Bundles a page script and opens it with software graphics, because the render machines have no graphics card. */
export const openPage = async (entry: URL, readyWhen: string) => {
  const executablePath = BROWSERS.find(existsSync);
  if (!executablePath) throw new Error("3D styles need Chrome or Chromium installed");
  const bundle = await build({ entryPoints: [entry.pathname], bundle: true, format: "esm", write: false, loader: { ".ttf": "dataurl" } });
  /** Or its helper process would keep 80 MB that Chrome needs. */
  await stop();
  const browser = await puppeteer.launch({ executablePath, args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--disable-dev-shm-usage"], protocolTimeout: 600_000 });
  const page = await browser.newPage();
  page.on("pageerror", (error) => console.error(error));
  page.on("console", (message) => { if (message.type() === "error") console.error(message.text().slice(0, 1200)); });
  /** Puppeteer keeps waiting for answers from a page that has died, so every wait races against its death. */
  const died = new Promise<never>((_, reject) => {
    page.once("error", (error) => reject(new Error("the page crashed, most likely out of memory", { cause: error })));
    page.once("close", () => reject(new Error("the page closed")));
    browser.once("disconnected", () => reject(new Error("the browser died")));
  });
  died.catch(() => {});
  const whileAlive = <T>(job: Promise<T>) => Promise.race([job, died]);
  await whileAlive(page.setContent(`<script type="module">${bundle.outputFiles[0]!.text.replaceAll("</script", "<\\/script")}</script>`));
  await whileAlive(page.waitForFunction(`window.${readyWhen}`, { timeout: 120_000 }));
  return { evaluate: (script: string): Promise<unknown> => whileAlive(page.evaluate(script)), close: () => browser.close() };
};
