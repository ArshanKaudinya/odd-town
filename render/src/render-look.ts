/** node src/render-look.ts <look>: draws one proposed style to out/looks/<look>.png. */
import { mkdirSync, writeFileSync } from "node:fs";
import { openPage } from "./browser.ts";
import { isLook, LOOKS } from "./looks/index.ts";

const [look = ""] = process.argv.slice(2);
if (!isLook(look)) throw new Error(`usage: render-look.ts <${LOOKS.join("|")}>`);
const { page, close } = await openPage(new URL("./looks/page.ts", import.meta.url), "drawLook");
const image = (await page.evaluate(`window.drawLook("${look}")`)) as string;
await close();
mkdirSync("out/looks", { recursive: true });
writeFileSync(`out/looks/${look}.png`, Buffer.from(image, "base64"));
