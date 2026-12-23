import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { test } from "node:test";
import { box, madeOf, type Block } from "./design/block.ts";
import { aliveDesign, createThings } from "./design/thing.ts";
import { compose, rotateY, rotateZ } from "./geometry.ts";
import type { Production } from "./production.ts";
import { SAMPLES } from "./samples.ts";
import { READY_MADE, type Story } from "./story-spec.ts";
import { cutOutAll } from "./styles/flat-storybook/cutouts.ts";
import { layered, type Piece } from "./styles/flat-storybook/order.ts";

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

/** Whether `detail` is fixed to the front or the top of `backing`, wholly inside its edges. */
const isFixedTo = (detail: Block, backing: Block) => {
  const inside = (gap: number, small: number, big: number) => Math.abs(gap) + small / 2 <= big / 2 + 0.001;
  const sitsOn = (from: number, thickness: number, back: number, depth: number) => from <= back + depth + 0.01 && from >= back + depth / 2 && from + thickness / 2 >= back + depth - 0.001;
  const upright = inside(detail.y + detail.height / 2 - backing.y - backing.height / 2, detail.height, backing.height);
  const flat = inside(detail.z - backing.z, detail.depth, backing.depth);
  return inside(detail.x - backing.x, detail.width, backing.width)
    && ((upright && sitsOn(detail.z - detail.depth / 2, detail.depth, backing.z - backing.depth / 2, backing.depth)) || (flat && sitsOn(detail.y, detail.height, backing.y, backing.height)));
};

test("whatever is on the front or the top of a thing shows, however the thing is turned and leans", () => {
  const things = createThings({ things: [] });
  const hidden = new Set<string>();
  for (const name of READY_MADE) for (const [kind, { blocks }] of [["whole", things(name)], ["alive", aliveDesign(things(name))]] as const) {
    const fixed = blocks.flatMap((detail) => blocks.filter((backing) => isFixedTo(detail, backing)).map((backing) => ({ detail, backing })));
    for (let turn = -80; turn <= 80; turn += 20) for (const lean of [-0.4, 0, 0.4]) {
      const order = cutOutAll(blocks, compose(rotateZ(lean), rotateY((turn * Math.PI) / 180)), 0.15).map(({ block }) => block);
      for (const { detail, backing } of fixed) if (order.indexOf(detail) < order.indexOf(backing)) hidden.add(`${kind} ${name}, turned ${turn}, leaning ${lean}`);
    }
  }
  assert.deepEqual([...hidden], []);
});

test("the near wheels of a car show, however far it is turned", () => {
  for (const name of ["car", "bus"]) {
    const { blocks } = createThings({ things: [] })(name);
    const body = blocks.reduce((a, b) => (b.width * b.height * b.depth > a.width * a.height * a.depth ? b : a));
    for (const turn of [-75, -60, -46, -30, 0, 30, 46, 60, 75]) {
      const order = cutOutAll(blocks, rotateY((turn * Math.PI) / 180), 0.15).map(({ block }) => block);
      const wheels = blocks.filter(({ shape, facing, y, z }) => shape === "cylinder" && facing === "front" && y < body.y && z > 0);
      assert.ok(wheels.length >= 2 && wheels.every((wheel) => order.indexOf(wheel) > order.indexOf(body)), `${name}, turned ${turn}`);
    }
  }
});

test("only a sail is sewn together", () => {
  const letterT = [box("#cc3333", [0.25, 0.4, 0.05], [0, 0, 0]), box("#cc3333", [1, 0.4, 0.05], [0, 0.4, 0])];
  assert.equal(cutOutAll(letterT, rotateY(0), 0.1).length, 2);
  assert.equal(cutOutAll(madeOf("cloth", letterT), rotateY(0), 0.1).length, 1);
});

/** Draws the frames one after another in a program of its own, and says what the last one looks like. */
const lastOf = (production: Production, frames: readonly number[]) => execFileSync(process.execPath, ["--input-type=module", "--eval", `
  import { createHash } from "node:crypto";
  import { readFileSync } from "node:fs";
  import { createStorybookRenderer } from ${JSON.stringify(new URL("./styles/flat-storybook/renderer.ts", import.meta.url).href)};
  const { production, frames } = JSON.parse(readFileSync(0, "utf8"));
  const draw = createStorybookRenderer(production);
  const drawn = frames.map((frame) => createHash("sha256").update(draw(frame).data()).digest("hex"));
  console.log(drawn.at(-1));
`], { input: JSON.stringify({ production, frames }), encoding: "utf8" });

test("a frame depends only on its number, not on what was drawn before", () => {
  const sample = SAMPLES["cats-and-tables"];
  const [place] = sample.places;
  const skies = ["day", "underwater"] as const;
  const story: Story = { ...sample, places: skies.map((sky) => ({ ...place!, id: sky, sky, indoors: false })), lines: sample.lines.slice(0, 2).map((line, i) => ({ ...line, shots: [{ ...line.shots[0]!, place: skies[i]! }] })) };
  const lines = story.lines.map(({ text }, i) => ({ start: i * 2, end: i * 2 + 1.8, words: text.split(" ").map((word, w, all) => ({ text: word, start: i * 2 + (w * 1.8) / all.length, end: i * 2 + ((w + 1) * 1.8) / all.length })) }));
  const production: Production = { story, timing: { lines, duration: lines.length * 2 } };
  assert.equal(lastOf(production, [0, 90, 40, 100]), lastOf(production, [100]));
});
