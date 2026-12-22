import type { Canvas, Image } from "@napi-rs/canvas";
import type { Production } from "../production.ts";
import type { Style } from "../style-names.ts";

/** Encoded or raw picture, ready to pipe to ffmpeg. */
export interface Renderer {
  readonly pixelFormat: "rgba" | "jpeg";
  readonly frame: (index: number) => Promise<Buffer>;
  readonly still: (index: number) => Promise<Canvas | Image>;
  readonly close: () => Promise<void>;
}

/** Each style loads only what it needs, so paper machines never touch a browser. */
export const createRenderer = async (style: Style, production: Production): Promise<Renderer> => {
  if (style !== "paper-blocks") return (await import("./browser-renderer.ts")).createBrowserRenderer(style, production);
  const draw = (await import("./paper-blocks/renderer.ts")).createPaperRenderer(production);
  return { pixelFormat: "rgba", frame: async (index) => draw(index).data(), still: async (index) => draw(index), close: async () => {} };
};
