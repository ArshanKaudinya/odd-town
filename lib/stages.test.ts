import { expect, test } from "vitest";
import { shortStageNote, STAGE_NAMES, stageNote, STOPPING, tabTitle, type Stage } from "./stages";

test("a tab says how far a reel is before it says which reel", () => {
  const reel = { title: "Cats", framesDone: 342, frames: 900 };
  expect(tabTitle({ ...reel, stage: "drawing" })).toBe("Drawing 38%: Cats | Oddtown");
  expect(tabTitle({ ...reel, stage: "queued" })).toBe("Waiting its turn: Cats | Oddtown");
  expect(tabTitle({ ...reel, stage: "script" })).toBe("Cats | Oddtown");
  expect(tabTitle({ ...reel, stage: "done" })).toBe("Cats | Oddtown");
});

test("drawing counts as finished only with the last frame, and has no share before the length is known", () => {
  expect(shortStageNote({ stage: "drawing", framesDone: 899, frames: 900 })).toBe("Drawing 99%");
  expect(shortStageNote({ stage: "drawing", framesDone: 0 })).toBe("Drawing");
});

test("nothing is counted until it is known how much is drawn", () => {
  expect(shortStageNote({ stage: "drawing", frames: 900 })).toBe("Drawing");
  expect(stageNote({ stage: "drawing", frames: 900 })).toBe("Drawing");
  expect(stageNote({ stage: "drawing", frames: 900, framesDone: 0 })).toBe("Drawing, 0 of 900");
});

test("everything that is being worked on can be stopped, and nothing else", () => {
  const resting: Stage[] = ["script", "done", "failed"];
  expect(Object.keys(STOPPING).sort()).toEqual(Object.keys(STAGE_NAMES).filter((stage) => !resting.includes(stage as Stage)).sort());
});
