import { expect, test } from "vitest";
import { STYLES } from "../render/src/style-names.ts";
import { LIMITS } from "../render/src/story-spec.ts";
import { FPS } from "../render/src/timing.ts";
import { DRAWING_SECONDS, MACHINES, SECONDS_PER_FRAME, START_SECONDS, stretchesOf } from "./drawing";
import { CHUNKS_AT_MOST, PREVIEWS_AT_MOST } from "./kept";

/** Slower than any narrator reads, pauses included. */
const SECONDS_PER_WORD = 0.45;
const LONGEST_REEL = Math.ceil(LIMITS.words[1] * SECONDS_PER_WORD) * FPS;
/** `render-chunk.ts` shows every 30th frame of a stretch, and its last one. */
const previewsIn = (frames: number) => Math.ceil(frames / 30) + 1;

const check = (frames: number, style: (typeof STYLES)[number]) => {
  const stretches = stretchesOf(style, frames);
  expect(stretches.reduce((from, stretch) => (expect(stretch.from).toBe(from), from + stretch.frames), 0)).toBe(frames);
  expect(stretches.length % MACHINES).toBe(0);
  expect(stretches.length).toBeLessThanOrEqual(CHUNKS_AT_MOST);
  expect(stretches.reduce((sum, stretch) => sum + previewsIn(stretch.frames), 0)).toBeLessThanOrEqual(PREVIEWS_AT_MOST);
  for (const stretch of stretches) expect(START_SECONDS + stretch.frames * SECONDS_PER_FRAME[style] * 1.5).toBeLessThan(DRAWING_SECONDS);
  return stretches.length / MACHINES;
};

test("every style draws the longest script in rounds that an action has time for", () => {
  for (const style of STYLES) check(LONGEST_REEL, style);
});

test("a style may take four seconds a frame without anything else having to change", () => {
  const before = SECONDS_PER_FRAME["blocky-toon"];
  try {
    SECONDS_PER_FRAME["blocky-toon"] = 4;
    expect(check(60 * FPS, "blocky-toon")).toBe(4);
    check(LONGEST_REEL, "blocky-toon");
  } finally {
    SECONDS_PER_FRAME["blocky-toon"] = before;
  }
});
