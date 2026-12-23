import assert from "node:assert/strict";
import { test } from "node:test";
import type { Production } from "./production.ts";
import { SAMPLES } from "./samples.ts";
import { layered, type Piece } from "./styles/flat-storybook/order.ts";
import { createStorybookRenderer } from "./styles/flat-storybook/renderer.ts";

const piece = (name: string, owner: number, rank: number, near: number, far: number, low: number, high: number, extra: Partial<Piece> = {}) =>
  ({ name, owner, rank, near, far, low, high, left: 0, right: 100, top: 0, bottom: 100, ...extra });
const names = (pieces: readonly ReturnType<typeof piece>[]) => layered(pieces).map(({ name }) => name);

test("whoever is nearer covers whoever is further away", () => {
  assert.deepEqual(names([piece("near", 1, 0, 2, 2.5, 0, 1), piece("far", 2, 0, 4, 4.5, 0, 1)]), ["far", "near"]);
});

test("what stands on a table is drawn over it, even at its back", () => {
  assert.deepEqual(names([piece("cup", 1, 0, 3.8, 4, 0.8, 1), piece("table", 2, 0, 3, 4, 0, 0.8)]), ["table", "cup"]);
});

test("somebody on a sofa is drawn between its back and whatever is in front", () => {
  assert.deepEqual(names([piece("back", 1, 0, 4, 4.2, 0.4, 1), piece("sitter", 2, 0, 3.4, 3.8, 0.45, 1.5), piece("arm", 1, 1, 3, 3.2, 0, 0.7)]), ["back", "sitter", "arm"]);
});

test("a hand covers what it holds, wherever its depth puts it", () => {
  assert.deepEqual(names([piece("hand", 1, 0, 4, 4.1, 0.8, 0.9, { over: 2 }), piece("ball", 2, 0, 3.7, 4, 0.7, 1)]), ["ball", "hand"]);
});

test("a ring of pieces is opened where it shows least, and takes nobody apart", () => {
  const order = names([
    piece("torso", 1, 0, 3, 3.2, 0.6, 1.2), piece("head", 1, 1, 5, 5.2, 0.6, 1.2, { bottom: 5 }),
    piece("post", 2, 0, 4, 4.2, 0.6, 1.2), piece("cup", 3, 0, 1, 1.2, 0.6, 1.2),
  ]);
  assert.deepEqual(order, ["post", "torso", "head", "cup"]);
});

test("a ring never puts a hand behind what it holds", () => {
  const order = names([
    piece("arm", 1, 0, 3, 3.4, 0.8, 1.2, { over: 2 }), piece("head", 1, 1, 3.5, 3.7, 0.8, 1.2),
    piece("ball", 2, 0, 3, 3.2, 0.8, 1.2),
  ]);
  assert.deepEqual(order, ["ball", "arm", "head"]);
});

test("a frame depends only on its number, not on what was drawn before", () => {
  const story = SAMPLES["cats-and-tables"];
  const lines = story.lines.map(({ text }, i) => ({ start: i * 2, end: i * 2 + 1.8, words: text.split(" ").map((word, w, all) => ({ text: word, start: i * 2 + (w * 1.8) / all.length, end: i * 2 + ((w + 1) * 1.8) / all.length })) }));
  const production: Production = { story, timing: { lines, duration: lines.length * 2 } };
  const pixels = (draw: ReturnType<typeof createStorybookRenderer>, frame: number) => Buffer.from(draw(frame).data());
  const seasoned = createStorybookRenderer(production);
  for (const frame of [0, 300, 40]) seasoned(frame);
  assert.ok(pixels(seasoned, 200).equals(pixels(createStorybookRenderer(production), 200)));
});
