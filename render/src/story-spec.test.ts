import assert from "node:assert/strict";
import { test } from "node:test";
import { SAMPLES } from "./samples.ts";
import { rewriteLine, storyProblems, tidied, type Piece, type Story } from "./story-spec.ts";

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

test("a line has room for long words, but not for one that never ends", () => {
  const saying = (text: string): Story => ({ ...story, lines: story.lines.map((line, i) => (i ? line : rewriteLine(line, text))) });
  assert.deepEqual(storyProblems(saying("a".repeat(160))), []);
  assert.deepEqual(storyProblems(saying("a".repeat(161))), ["Line 1 is longer than 160 characters."]);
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

test("a near miss finds the thing that was meant", () => {
  const shown = (thing: string) => tidied(withShot({ exhibits: [{ thing, motion: "still", onTop: false }] })).lines[0]!.shots[0]!.exhibits[0]!.thing;
  assert.deepEqual(["old-wooden-barrel", "Street Lamp", "bulb", "crates"].map(shown), ["barrel", "street-lamp", "light-bulb", "crate"]);
});

test("a name that means nothing is still sent back to the writer", () => {
  assert.match(storyProblems(tidied(withShot({ exhibits: [{ thing: "nonsense", motion: "still", onTop: false }] }))).join(), /nonsense/);
});

test("a thing is never shown twice in one picture", () => {
  const laptop = { ...story.characters[0]!, id: "screen", species: "thing" as const, madeOf: "laptop" };
  const [first] = story.lines[0]!.shots;
  const twice = { ...story, characters: [...story.characters, laptop], lines: story.lines.map((line, i) => (i ? line : { ...line, shots: [{ ...first!, cast: [{ ...first!.cast[0]!, who: "screen", holds: "laptop" }], exhibits: [{ thing: "laptop", motion: "still" as const, onTop: false }] }] })) };
  const [shot] = tidied(twice).lines[0]!.shots;
  assert.deepEqual([shot!.exhibits, shot!.cast[0]!.holds], [[], ""]);
});

test("movement stays within reach and inside its own shot, also after the line is reworded", () => {
  const cast = [{ ...story.lines[0]!.shots[0]!.cast[0]!, beats: [{ at: 99, part: "lean" as const, to: 900, pace: "snap" as const, repeats: 0 }] }];
  const line = tidied(withShot({ cast })).lines[0]!;
  assert.deepEqual([line.shots[0]!.cast[0]!.beats![0]!.at, line.shots[0]!.cast[0]!.beats![0]!.to], [4, 70]);
  assert.equal(rewriteLine(line, "Cats plan.").shots[0]!.cast[0]!.beats![0]!.at, 1);
});
