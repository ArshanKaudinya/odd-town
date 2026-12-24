import { expect, test } from "vitest";
import { allowanceNote, canMake, minuteAfter, minuteOf } from "./allowance";

const at = (day: number, hour: number, minute: number, second = 0) => new Date(2026, 0, day, hour, minute, second).getTime();
const morning = { isFree: false, now: at(5, 9, 0), language: "en-GB" };

test("says how many reels are left, and when the next one opens once there are none", () => {
  expect(allowanceNote({ left: 3, nextAt: null }, morning)).toBe("3 reels left today.");
  expect(allowanceNote({ left: 1, nextAt: at(5, 10, 0) }, morning)).toBe("1 reel left today.");
  expect(allowanceNote({ left: 0, nextAt: at(5, 16, 30) }, morning)).toBe("No reels left today. The next one opens at 16:30.");
  expect(allowanceNote({ left: 0, nextAt: at(6, 10, 5) }, morning)).toBe("No reels left today. The next one opens at 10:05 tomorrow.");
});

test("never names a time at which the reel is not there yet", () => {
  expect(allowanceNote({ left: 0, nextAt: at(5, 16, 30, 1) }, morning)).toContain("16:31");
  expect(minuteAfter(at(5, 16, 30))).toBe(at(5, 16, 30));
  expect(minuteOf(at(5, 16, 30, 59))).toBe(at(5, 16, 30));
});

test("a promised try can be made with nothing left, and says that it does not count", () => {
  const none = { left: 0, nextAt: at(5, 16, 30) };
  expect(canMake(none, false)).toBe(false);
  expect(canMake(none, true)).toBe(true);
  expect(allowanceNote(none, { ...morning, isFree: true })).toBe("This try won’t count towards today’s reels.");
});
