import type { Canvas, Image } from "@napi-rs/canvas";
import type { Production } from "../production.ts";
import type { BrowserStyle, Style } from "../style-names.ts";

/** Encoded or raw picture, ready to pipe to ffmpeg. */
export interface Renderer {
  readonly pixelFormat: "rgba" | "jpeg";
  readonly frame: (index: number) => Promise<Buffer>;
  readonly still: (index: number) => Promise<Canvas | Image>;
  readonly close: () => Promise<void>;
}

/** Styles drawn without a browser. Each loads only what it needs, so their machines never start one. */
const DRAWN_IN_NODE: Record<Exclude<Style, BrowserStyle>, (production: Production) => Promise<(index: number) => Canvas>> = {
  "paper-blocks": async (production) => (await import("./paper-blocks/renderer.ts")).createPaperRenderer(production),
  "flat-storybook": async (production) => (await import("./flat-storybook/renderer.ts")).createStorybookRenderer(production),
};
const isDrawnInNode = (style: Style): style is keyof typeof DRAWN_IN_NODE => style in DRAWN_IN_NODE;

export const createRenderer = async (style: Style, production: Production): Promise<Renderer> => {
  if (!isDrawnInNode(style)) return (await import("./browser-renderer.ts")).createBrowserRenderer(style, production);
  const draw = await DRAWN_IN_NODE[style](production);
  return { pixelFormat: "rgba", frame: async (index) => draw(index).data(), still: async (index) => draw(index), close: async () => {} };
};
