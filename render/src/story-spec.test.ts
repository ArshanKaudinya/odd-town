import assert from "node:assert/strict";
import { test } from "node:test";
import { SAMPLES } from "./samples.ts";
import { storyProblems, tidied, type Piece, type Story } from "./story-spec.ts";

const story: Story = SAMPLES["cats-and-tables"];
const withShot = (change: Partial<Story["lines"][number]["shots"][number]>): Story => ({
  ...story, lines: story.lines.map((line, i) => (i ? line : { ...line, shots: [{ ...line.shots[0]!, ...change }] })),
});

test("every sample can be filmed, and tidying leaves it filmable", () => {
  for (const sample of Object.values(SAMPLES)) {
    assert.deepEqual(storyProblems(sample), []);
    assert.deepEqual(storyProblems(tidied(sample)), []);
  }
});

test("a hit outside its shot is moved inside", () => {
  assert.equal(tidied(withShot({ hitWord: 99 })).lines[0]!.shots[0]!.hitWord, story.lines[0]!.text.split(" ").length - 1);
});

test("a thing built off to one side is centred on the floor", () => {
  const box: Piece = { shape: "box", color: "red", width: 1, height: 1, depth: 1, x: 5, y: -3, z: 2, facing: "up", tilt: 0, text: "" };
  const { things } = tidied({ ...story, things: [{ id: "lump", base: "custom", color: "natural", text: "", pieces: [box] }] });
  assert.deepEqual([things[0]!.pieces[0]!.x, things[0]!.pieces[0]!.y, things[0]!.pieces[0]!.z], [0, 0, 0]);
});

test("floating pieces slide in until the thing is whole", () => {
  const box: Piece = { shape: "box", color: "red", width: 1, height: 1, depth: 1, x: 0, y: 0, z: 0, facing: "up", tilt: 0, text: "" };
  const lump = tidied({ ...story, things: [...story.things, { id: "lump", base: "custom", color: "natural", text: "", pieces: [box, { ...box, y: 1.5 }, { ...box, x: 3, y: 1.5 }] }] });
  assert.deepEqual(lump.things.at(-1)!.pieces.map(({ x, y }) => [x, y]), [[-0.5, 0], [-0.5, 1], [0.5, 1.5]]);
  assert.deepEqual(storyProblems(lump), []);
});

test("a standing thing is taken off the wall, a hanging one stays", () => {
  const { places } = tidied({ ...story, places: [{ ...story.places[0]!, indoors: true, things: [{ thing: "signpost", row: "wall" }, { thing: "clock", row: "wall" }] }] });
  assert.deepEqual(places[0]!.things.map(({ row }) => row), ["behind", "wall"]);
});

test("a name that means nothing is still sent back to the writer", () => {
  assert.match(storyProblems(tidied(withShot({ exhibits: [{ thing: "nonsense", motion: "still", onTop: false }] }))).join(), /nonsense/);
});
