import { expect, test } from "vitest";
import { USUAL_OPTIONS } from "../convex/options";
import { minutesToDraw, minutesToMake } from "./waits";

const long = { ...USUAL_OPTIONS, length: "long" } as const;

test("a style that is slower to draw has a longer wait", () => {
  expect(minutesToDraw(USUAL_OPTIONS, "blocky-toon")).toBe("3 to 5 minutes");
  expect(minutesToDraw(USUAL_OPTIONS, "flat-storybook")).toBe("1 to 2 minutes");
});

test("a reel that needs a second round of machines waits for both", () => {
  expect(minutesToDraw(long, "blocky-toon")).toBe("6 to 9 minutes");
  expect(minutesToDraw(long, "flat-storybook")).toBe("1 to 2 minutes");
});

test("the recording decides the wait once there is one, and the rest of the work is added to it", () => {
  expect(minutesToDraw(USUAL_OPTIONS, "blocky-toon", 1800)).toBe(minutesToDraw(long, "blocky-toon"));
  expect(minutesToMake(USUAL_OPTIONS, "blocky-toon")).toBe("6 to 10 minutes");
});
