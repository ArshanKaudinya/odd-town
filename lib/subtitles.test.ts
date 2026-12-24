import { expect, test } from "vitest";
import { subtitlesOf } from "./subtitles";

test("each line is shown until the next one starts, and the last until the reel ends", () => {
  expect(subtitlesOf(["Cats push mugs.", "It’s science."], [0.1, 2.3456], 61.5)).toBe(
    "1\n00:00:00,100 --> 00:00:02,346\nCats push mugs.\n\n2\n00:00:02,346 --> 00:01:01,500\nIt’s science.\n",
  );
});

test("a moment just short of a second is rounded into it", () => {
  expect(subtitlesOf(["Late."], [59.9996], 3661)).toContain("00:01:00,000 --> 01:01:01,000");
});
