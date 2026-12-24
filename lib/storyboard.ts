import { FPS } from "../render/src/timing.ts";

export interface Preview { readonly frame: number; readonly url: string | null }
export interface Share { readonly frames: number; readonly framesDone: number }

export const lineAt = (lineStarts: readonly number[], seconds: number) => Math.max(0, lineStarts.findLastIndex((start) => start <= seconds));

const isDrawn = (shares: readonly Share[], frame: number) => {
  let before = 0;
  for (const { frames, framesDone } of shares) {
    if (frame < before + frames) return frame < before + framesDone;
    before += frames;
  }
  return false;
};

export const framesDrawn = (shares: readonly Share[]) => shares.reduce((sum, { framesDone }) => sum + framesDone, 0);

/** The picture for each spoken line, once the middle of that line has been drawn. */
export const storyboard = (lineStarts: readonly number[], frames: number, shares: readonly Share[], previews: readonly Preview[]) =>
  lineStarts.map((start, i) => {
    const middle = Math.floor((start * FPS + (i + 1 < lineStarts.length ? lineStarts[i + 1]! * FPS : frames)) / 2);
    if (!previews.length || !isDrawn(shares, middle)) return null;
    return previews.reduce((best, preview) => (Math.abs(preview.frame - middle) < Math.abs(best.frame - middle) ? preview : best)).url;
  });
