import { expect, test } from "vitest";
import { atMost, ERROR_REPORTS } from "./error-reports";

test("a page that keeps failing stops reporting", () => {
  const limited = atMost<string>(2);
  expect([limited("first"), limited("second"), limited("third")]).toEqual(["first", "second", null]);
});

test("a refusal is not reported as a fault, and a broken server is", () => {
  const isIgnored = (message: string) => ERROR_REPORTS.ignoreErrors.some((pattern) => pattern.test(message));
  expect(isIgnored('[CONVEX M(town/own:tell)] ConvexError {"problem": "One moment.", "waitMs": 900}')).toBe(true);
  expect(isIgnored("[CONVEX M(town/own:tell)] [Request ID: 0a1b2c3d4e5f6071] Server Error")).toBe(false);
});
