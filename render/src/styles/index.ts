import { createCanvas, ImageData, loadImage, type Canvas, type Image } from "@napi-rs/canvas";
import type { Production } from "../production.ts";
import type { BrowserStyle, Style } from "../style-names.ts";
import { HEIGHT, WIDTH } from "../timing.ts";

/** Encoded or raw picture, ready to pipe to ffmpeg. */
export interface Renderer {
  readonly pixelFormat: "rgba" | "jpeg";
  /** Frames are counted from 0; `COVER` stands for the cover. */
  readonly frame: (index: number) => Promise<Buffer>;
  readonly close: () => Promise<void>;
}

/** A frame that has been drawn, as something to draw with. */
export const pictureOf = async ({ pixelFormat }: Renderer, frame: Buffer): Promise<Canvas | Image> => {
  if (pixelFormat === "jpeg") return loadImage(frame);
  const canvas = createCanvas(WIDTH, HEIGHT);
  canvas.getContext("2d").putImageData(new ImageData(new Uint8ClampedArray(frame.buffer, frame.byteOffset, frame.length), WIDTH, HEIGHT), 0, 0);
  return canvas;
};

/** Styles drawn without a browser. Each loads only what it needs, so their machines never start one. */
const DRAWN_IN_NODE: Record<Exclude<Style, BrowserStyle>, (production: Production) => Promise<(index: number) => Canvas>> = {
  "paper-blocks": async (production) => (await import("./paper-blocks/renderer.ts")).createPaperRenderer(production),
  "flat-storybook": async (production) => (await import("./flat-storybook/renderer.ts")).createStorybookRenderer(production),
};
const isDrawnInNode = (style: Style): style is keyof typeof DRAWN_IN_NODE => style in DRAWN_IN_NODE;

export const createRenderer = async (style: Style, production: Production): Promise<Renderer> => {
  if (!isDrawnInNode(style)) return (await import("./browser-renderer.ts")).createBrowserRenderer(style, production);
  const draw = await DRAWN_IN_NODE[style](production);
  return { pixelFormat: "rgba", frame: async (index) => draw(index).data(), close: async () => {} };
};
