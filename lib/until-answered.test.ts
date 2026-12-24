import { expect, test } from "vitest";
import { untilAnswered } from "./until-answered";

const failing = (times: number, answer: string | undefined) => {
  let left = times;
  return async () => {
    if (left-- > 0) throw new Error("no connection");
    return answer;
  };
};

test("a failure is asked again after longer and longer pauses, up to a limit", async () => {
  const pauses: number[] = [];
  expect(await untilAnswered(failing(6, "pass"), () => false, async (ms) => { pauses.push(ms); })).toBe("pass");
  expect(pauses).toEqual([1000, 2000, 4000, 5000, 5000, 5000]);
});

test("an empty answer is an answer", async () => {
  expect(await untilAnswered(failing(1, undefined), () => false, async () => {})).toBeUndefined();
});

test("a failure that asking again can't change is passed on at once", async () => {
  await expect(untilAnswered(failing(9, "pass"), () => true, () => { throw new Error("asked again"); })).rejects.toThrow("no connection");
});
