import { expect, test } from "vitest";
import { learnedBy, LESSONS, nextLesson, NOTHING_YET, type Progress } from "./town-lessons";

const lessonFor = (now: Partial<Progress>, { since = NOTHING_YET, from = 0 } = {}) => LESSONS[nextLesson(learnedBy({ ...NOTHING_YET, ...now }, since), from)]?.id;

test("somebody new begins with walking, and a step or two is not a walk", () => {
  expect([lessonFor({}), lessonFor({ walked: 2 }), lessonFor({ walked: 6 })]).toEqual(["walk", "walk", "jump"]);
});
test("whatever was done before its lesson came up is not asked for", () => {
  expect(lessonFor({ jumps: 1 })).toBe("walk");
  expect(lessonFor({ walked: 6, jumps: 1 })).toBeUndefined();
});
test("whoever wants to be shown again is taught everything from the start", () => {
  const before = { walked: 80, jumps: 4 };
  expect(lessonFor(before)).toBeUndefined();
  expect(lessonFor(before, { since: before })).toBe("walk");
  expect(lessonFor({ walked: 90, jumps: 4 }, { since: before })).toBe("jump");
});
test("a lesson that is over does not come back, and neither do those there once were", () => { expect([lessonFor({}, { from: 1 }), lessonFor({}, { from: 6 })]).toEqual(["jump", undefined]); });
