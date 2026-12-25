import assert from "node:assert/strict";
import { test } from "node:test";
import { createPace } from "./pace.ts";

const LEVELS = 5;
/** What a device makes of each level, for so many pictures. */
const levelsOn = (secondsAt: (level: number, picture: number) => number, { pictures = 6000, finest = 0 } = {}) => {
  const next = createPace(LEVELS, finest);
  const shown: number[] = [];
  let level = finest;
  for (let i = 0; i < pictures; i++) shown.push((level = next(secondsAt(level, i))));
  return shown;
};
const share = (shown: readonly number[], level: number) => shown.filter((one) => one === level).length / shown.length;

test("a quick device always gets the finest picture", () => {
  assert.equal(share(levelsOn(() => 1 / 60, { finest: 1 }), 1), 1);
});
test("a weak one soon gets the finest that it can draw in time, and mostly stays there", () => {
  const shown = levelsOn((level) => Math.max(1 / 60, 0.05 / (level + 1)));
  assert.equal(shown[200], 2);
  assert.ok(share(shown.slice(200), 2) > 0.85);
});
test("coarser pictures are taken back when they are no quicker", () => {
  assert.ok(share(levelsOn(() => 1 / 30), 0) > 0.95);
});
test("the picture gets finer again once there is time for it", () => {
  assert.equal(levelsOn((level, picture) => (picture < 1000 ? Math.max(1 / 60, 0.05 / (level + 1)) : 1 / 60)).at(-1), 0);
});
test("a few late pictures change nothing", () => {
  assert.equal(share(levelsOn((_, picture) => (picture % 5 ? 1 / 60 : 0.2)), 0), 1);
});
