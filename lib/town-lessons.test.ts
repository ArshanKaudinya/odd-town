import { expect, test } from "vitest";
import { SECRETS } from "../town/src/secrets";
import { learnedBy, LESSONS, nextLesson, NOTHING_YET, type Progress } from "./town-lessons";

const lessonFor = (now: Partial<Progress>, { since = NOTHING_YET, from = 0 } = {}) => LESSONS[nextLesson(learnedBy({ ...NOTHING_YET, ...now }, since), from)]?.id;
const everything: Progress = { walked: 80, jumps: 4, done: { twist: 2, hug: 1, [SECRETS[0]!.id]: 1 }, picks: 3, shopVisits: 1, owned: 1 };

test("somebody new begins with walking, and a step or two is not a walk", () => {
  expect([lessonFor({}), lessonFor({ walked: 2 }), lessonFor({ walked: 6 })]).toEqual(["walk", "walk", "jump"]);
});
test("whatever was done before its lesson came up is not asked for", () => {
  expect(lessonFor({ jumps: 1, done: { twist: 1 }, picks: 1 })).toBe("walk");
  expect(lessonFor({ walked: 6, jumps: 1, done: { twist: 1 }, picks: 1 })).toBe("secret");
  expect(lessonFor({ walked: 6, jumps: 1, shopVisits: 1 })).toBe("deed");
});
test("somebody with a history only learns what is new to them", () => {
  expect(lessonFor({ done: everything.done, owned: 1 })).toBe("walk");
  expect(lessonFor({ walked: 6, jumps: 1, done: everything.done, owned: 1 })).toBeUndefined();
});
test("anything done with somebody counts as choosing them, and so does a talk", () => {
  const upToThere = { walked: 6, jumps: 1 };
  expect(lessonFor({ ...upToThere, done: { twist: 1 } })).toBe("press");
  expect(lessonFor({ ...upToThere, done: { hug: 1 } })).toBe("secret");
  expect(lessonFor({ ...upToThere, done: { chat: 1 } })).toBe("secret");
});
test("an errand that was paid for is nothing they did", () => { expect(lessonFor({ walked: 6, jumps: 1, done: { "errand:say-hello": 1 } })).toBe("deed"); });
test("whoever wants to be shown again is taught everything from the start", () => {
  expect(lessonFor(everything)).toBeUndefined();
  expect(lessonFor(everything, { since: everything })).toBe("walk");
  expect(lessonFor({ ...everything, walked: 90, jumps: 5 }, { since: everything })).toBe("deed");
  expect(lessonFor({ ...everything, walked: 90, jumps: 5, done: { ...everything.done, twist: 3 } }, { since: everything })).toBe("press");
});
test("a lesson that is over does not come back", () => { expect(lessonFor({}, { from: 2 })).toBe("deed"); });
test("neither a sock picked up in passing nor a race counts as doing something", () => { expect(lessonFor({ walked: 6, jumps: 1, done: { "golden-sock": 1, sprint: 1 } })).toBe("deed"); });
