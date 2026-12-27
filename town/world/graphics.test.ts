import assert from "node:assert/strict";
import { test } from "node:test";
import { claimGraphics, NoGraphics } from "./graphics.ts";

const canvasWith = (graphics: object | null) => {
  const asked: unknown[][] = [];
  const getContext = ((...how: unknown[]) => { asked.push(how); return graphics; }) as HTMLCanvasElement["getContext"];
  return { asked, getContext };
};

test("a browser without 3D graphics is told apart from a town that is broken", () => {
  assert.throws(() => claimGraphics(canvasWith(null), {}), NoGraphics);
});

test("graphics are claimed once, as they were wanted", () => {
  const canvas = canvasWith({});
  claimGraphics(canvas, { antialias: true, powerPreference: "high-performance" });
  assert.deepEqual(canvas.asked, [["webgl2", { antialias: true, powerPreference: "high-performance" }]]);
});
