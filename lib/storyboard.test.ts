import { expect, test } from "vitest";
import { lineAt, storyboard } from "./storyboard";

test("a line gets its nearest picture once its middle is drawn", () => {
  const shares = [{ frames: 60, framesDone: 20 }, { frames: 60, framesDone: 60 }];
  const previews = [{ frame: 5, url: "early" }, { frame: 65, url: "middle" }, { frame: 110, url: "late" }];
  expect(storyboard([0.1, 2, 3], 120, shares, previews)).toEqual([null, "middle", "late"]);
  expect(storyboard([0.1, 2, 3], 120, shares, [])).toEqual([null, null, null]);
});

test("the line being read is the last one to have started", () => {
  expect([0, 1.9, 2, 99].map((seconds) => lineAt([0.1, 2, 3], seconds))).toEqual([0, 0, 1, 2]);
});
