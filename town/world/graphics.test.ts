import assert from "node:assert/strict";
import { test } from "node:test";
import { claimsGraphics, GRAPHICS } from "./graphics.ts";

const canvasWith = (graphics: object | null) => {
  const asked: unknown[][] = [];
  const getContext = ((...how: unknown[]) => { asked.push(how); return graphics; }) as HTMLCanvasElement["getContext"];
  return { asked, getContext };
};

test("a browser without 3D graphics has none to claim", () => {
  assert.equal(claimsGraphics(canvasWith(null)), false);
});

test("graphics are claimed once, as the town wants them", () => {
  const canvas = canvasWith({});
  assert.equal(claimsGraphics(canvas), true);
  assert.deepEqual(canvas.asked, [["webgl2", GRAPHICS]]);
});
