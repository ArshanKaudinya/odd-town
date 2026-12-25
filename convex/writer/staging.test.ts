import { expect, test } from "vitest";
import { SAMPLES } from "../../render/src/samples.ts";
import { storyProblems, tidied } from "../../render/src/story-spec.ts";
import { salvaged, withoutUnknown } from "./staging";

test("a prop that was never described is left out, and everything else stays", () => {
  const story = tidied(SAMPLES["cats-and-tables"]);
  const [first, ...others] = story.lines;
  const [shot, ...shots] = first!.shots;
  const haunted = {
    ...story,
    places: story.places.map((place) => ({ ...place, things: [...place.things, { thing: "ghost-lamp", row: "behind" as const }] })),
    lines: [{ ...first!, shots: [{ ...shot!, cast: shot!.cast.map((member) => ({ ...member, holds: "ghost-lamp" })) }, ...shots] }, ...others],
  };
  expect(storyProblems(haunted)).not.toEqual([]);
  const settled = withoutUnknown(haunted);
  expect(storyProblems(settled)).toEqual([]);
  expect(settled.places).toEqual(story.places);
  expect(settled.lines.slice(1)).toEqual(story.lines.slice(1));
});

test("a shot of somebody who does not exist shows the lead instead", () => {
  const story = tidied(SAMPLES["cats-and-tables"]);
  const [first, ...others] = story.lines;
  const settled = withoutUnknown({ ...story, lines: [{ ...first!, shots: [{ ...first!.shots[0]!, place: "nowhere", exhibits: [], cast: [{ ...first!.shots[0]!.cast[0]!, who: "a stranger" }] }] }, ...others] });
  expect(storyProblems(settled)).toEqual([]);
  expect(settled.lines[0]!.shots[0]!.cast.map(({ who }) => who)).toEqual([story.characters[0]!.id]);
});

test("when there are too many people, those seen most stay and the rest leave the story", () => {
  const story = tidied(SAMPLES["cats-and-tables"]);
  const [lead] = story.characters;
  const crowd = Array.from({ length: 6 }, (_, i) => ({ ...lead!, id: `extra-${i}` }));
  const settled = salvaged({ ...story, characters: [...crowd, ...story.characters] });
  expect(storyProblems(settled)).toEqual([]);
  expect(settled.characters.map(({ id }) => id)).toEqual(expect.arrayContaining(story.characters.map(({ id }) => id)));
});

test("scenery that somebody wants to push over is only touched", () => {
  const story = tidied(SAMPLES["cats-and-tables"]);
  const [first, ...others] = story.lines;
  const [shot, ...shots] = first!.shots;
  const who = shot!.cast[0]!.who;
  const pushing = {
    ...story, places: story.places.map((place) => ({ ...place, things: [{ thing: "fridge", row: "behind" as const }, ...place.things] })),
    lines: [{ ...first!, shots: [{ ...shot!, acts: [{ at: 0, who, does: "push-off" as const, thing: "fridge", to: "" }] }, ...shots] }, ...others],
  };
  expect(storyProblems(pushing)).not.toEqual([]);
  const settled = salvaged(pushing);
  expect(storyProblems(settled)).toEqual([]);
  expect(settled.lines[0]!.shots[0]!.acts).toMatchObject([{ does: "touch", thing: "fridge" }]);
});
