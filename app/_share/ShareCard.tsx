import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { ReactNode } from "react";
import { PRODUCT } from "@/lib/product";
import type { Style } from "../../render/src/style-names.ts";

/** The picture a link to the site unfolds into. It is drawn without a browser, so it brings its own fonts and repeats the colours of `globals.css`. */
export const SHARE_CARD = { size: { width: 1200, height: 630 }, contentType: "image/png" } as const;
const COLOURS = { paper: "#F5F1E8", sheet: "#FFFDF8", ink: "#1D1B18", soft: "#5E584E" };
const MARGIN = 64;
const EXAMPLES: readonly Style[] = ["flat-storybook", "blocky-toon", "toy-diorama"];
const LONG_TITLE = 28;

/** Each folder is spelled out, because that is how the build knows which files to take along. */
const fontIn = (file: string) => readFile(join(process.cwd(), "app/_share", file));
const exampleOf = (style: Style) => readFile(join(process.cwd(), "public/examples", `${style}.jpg`));
const jpeg = (picture: Uint8Array) => `data:image/jpeg;base64,${Buffer.from(picture).toString("base64")}`;

const Cover = ({ src, width }: { src: string; width: number }) => (
  // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text -- drawn into a picture, never shown in a page
  <img src={src} width={width} height={(width * 16) / 9} style={{ objectFit: "cover", borderRadius: width * 0.055 }} />
);
const PlaySign = () => (
  <div style={{ position: "absolute", left: 97, top: 203, display: "flex", alignItems: "center", justifyContent: "center", width: 96, height: 96, borderRadius: 48, border: `4px solid ${COLOURS.ink}`, background: COLOURS.sheet }}>
    <svg width="42" height="42" viewBox="0 0 34 34"><path d="M10 5.5v23L29 17z" fill={COLOURS.ink} stroke={COLOURS.ink} strokeWidth="3" strokeLinejoin="round" /></svg>
  </div>
);

const draw = async ({ title, note, pictures }: { title: string; note: string; pictures: ReactNode }) => {
  const [display, text] = await Promise.all([fontIn("BagelFatOne-Latin.ttf"), fontIn("Onest-SemiBold-Latin.ttf")]);
  const card = new ImageResponse(
    <div style={{ display: "flex", width: "100%", height: "100%", padding: `0 ${MARGIN}px`, gap: MARGIN, alignItems: "center", justifyContent: "space-between", background: COLOURS.paper, color: COLOURS.ink, fontFamily: "text" }}>
      <div style={{ display: "flex", flex: 1, flexDirection: "column", justifyContent: "space-between", height: 502 }}>
        <div style={{ fontFamily: "display", fontSize: 44 }}>{PRODUCT.name}</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={{ display: "block", fontFamily: "display", fontSize: title.length > LONG_TITLE ? 66 : 84, lineHeight: 1.04, lineClamp: 4, wordBreak: "break-word" }}>{title}</div>
          <div style={{ fontSize: 30, lineHeight: 1.35, color: COLOURS.soft }}>{note}</div>
        </div>
      </div>
      {pictures}
    </div>,
    { ...SHARE_CARD.size, fonts: [{ name: "display", data: display }, { name: "text", data: text }] },
  );
  /** Drawing happens while the answer is read, so reading it here is what makes a failure catchable. */
  return new Response(await card.arrayBuffer(), { headers: card.headers });
};

export const drawSiteCard = async () => {
  const examples = await Promise.all(EXAMPLES.map(exampleOf));
  return draw({
    title: PRODUCT.promise, note: "Type an idea, choose a look, and it is written, narrated and drawn for you.",
    pictures: <div style={{ display: "flex", gap: 16 }}>{examples.map((picture, i) => <Cover key={EXAMPLES[i]} src={jpeg(picture)} width={190} />)}</div>,
  });
};

export const drawReelCard = (title: string, note: string, cover: Uint8Array) => draw({
  title, note, pictures: <div style={{ position: "relative", display: "flex" }}><Cover src={jpeg(cover)} width={290} /><PlaySign /></div>,
});
