import { expect, test } from "vitest";
import { SAMPLES } from "../../render/src/samples.ts";
import { storyProblems, tidied } from "../../render/src/story-spec.ts";
import { mended } from "./review";

const story = tidied(SAMPLES["cats-and-tables"]);
const nothing = { characters: [], things: [], places: [], lines: [] };

test("a review replaces the shots and places it names and keeps every spoken word", () => {
  const [first] = story.lines;
  const place = { ...story.places[0]!, wall: "pink" as const };
  const shot = { ...first!.shots[0]!, framing: "close" as const, startWord: 0 };
  const lines = [{ line: 1, highlight: first!.highlight, shots: [shot] }] as unknown as Parameters<typeof mended>[1]["lines"];
  const after = mended(story, { ...nothing, places: [place], lines });
  expect(after.lines.map(({ text }) => text)).toEqual(story.lines.map(({ text }) => text));
  expect(after.lines[0]!.shots).toHaveLength(1);
  expect(after.lines[0]!.shots[0]!.framing).toBe("close");
  expect(after.lines.slice(1)).toEqual(story.lines.slice(1));
  expect(after.places.map(({ id }) => id)).toEqual(story.places.map(({ id }) => id));
  expect(after.places[0]!.wall).toBe("pink");
  expect(storyProblems(after)).toEqual([]);
});

test("a thing that a review replaces everywhere makes room for the new one", () => {
  const old = story.lines.flatMap(({ shots }) => shots.flatMap(({ exhibits }) => exhibits))[0]!.thing;
  const added = { id: "new-thing", base: "crate", color: "red", text: "", pieces: [] } as const;
  const swapped = <Named,>(value: Named): Named => JSON.parse(JSON.stringify(value).replaceAll(`"${old}"`, `"${added.id}"`));
  const lines = story.lines.map(({ highlight, shots }, l) => ({ line: l + 1, highlight, shots: swapped(shots) })) as unknown as Parameters<typeof mended>[1]["lines"];
  const after = mended(story, { ...nothing, characters: swapped(story.characters), things: [{ ...added, pieces: [] }], places: swapped(story.places), lines });
  const ids = after.things.map(({ id }) => id);
  expect(ids).toContain(added.id);
  expect(ids).not.toContain(old);
});
