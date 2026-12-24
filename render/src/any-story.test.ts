import assert from "node:assert/strict";
import { test } from "node:test";
import { coverFrameOf } from "./cover.ts";
import { createDirector } from "./director.ts";
import { noise } from "./geometry.ts";
import type { Manner } from "./manner.ts";
import { layOut, VOICE_RATE } from "./narration.ts";
import { frameCount, timedShots } from "./production.ts";
import { SAMPLES } from "./samples.ts";
import { soundEvents } from "./sounds.ts";
import { ACTIONS, DEEDS, EFFECTS, FRAMINGS, MOODS, MOTIONS, storyProblems, tidied, WHERES, wordsOf, type Shot, type Story } from "./story-spec.ts";
import { STORYBOOK_PHYSIQUE } from "./styles/flat-storybook/body.ts";

const STILL: Manner = { pose: (pose) => pose, camera: (camera) => camera };
const TEXT = "One two three four five six.";
/** A story nobody would write, the same one for the same seed. */
const oddStory = (seed: number): Story => {
  let drawn = seed * 1000;
  const among = <T>(options: readonly T[]) => options[Math.floor(noise(drawn++) * options.length)]!;
  const upTo = (most: number) => Math.floor(noise(drawn++) * (most + 1));
  const sample = among(Object.values(SAMPLES)) as Story;
  const things = [...sample.things.map(({ id }) => id), "vase", "ball", "book"];
  const places = sample.places.map((place) => ({ ...place, centre: among(["", "table", "sofa", "fridge", "boat"]), props: Array.from({ length: upTo(3) }, () => among(things)) }));
  const shot = (): Shot => {
    const people = sample.characters.map(({ id }) => id).filter(() => upTo(2) > 0).slice(0, 3);
    const place = among(places);
    const exhibits = Array.from({ length: upTo(2) }, () => ({ thing: among([...things, "fridge"]), motion: among(MOTIONS), onTop: !upTo(1), beats: [] }));
    const here = [...place.props, ...exhibits.map(({ thing }) => thing)];
    const anybody = [...people, ...here, ""];
    return {
      startWord: 0, hitWord: upTo(5), place: place.id, framing: among(FRAMINGS), focus: among(anybody), camera: [], sticker: upTo(1) ? "CRASH" : "", crowd: !upTo(5), exhibits,
      cast: people.map((who) => { const effect = among(EFFECTS); return { who, where: among(WHERES), action: among(ACTIONS), mood: among(MOODS), holds: upTo(3) ? "" : among(things), says: "", effect, pileOf: effect === "pile" ? among(things) : "", level: upTo(4), levelAfter: upTo(4) }; }),
      acts: people.length && here.length ? Array.from({ length: upTo(4) }, () => ({ at: upTo(5), who: among(people), does: among(DEEDS), thing: among(here), to: upTo(2) ? "" : among(anybody) })) : [],
    };
  };
  return tidied({ ...sample, places, lines: Array.from({ length: 4 }, () => ({ text: TEXT, highlight: "", shots: [shot()] })) });
};

test("any story without problems can be filmed from its first frame to its last", () => {
  let filmed = 0;
  for (let seed = 0; seed < 400; seed++) {
    const story = oddStory(seed);
    if (storyProblems(story).length) continue;
    filmed++;
    const { timing } = layOut(story, story.lines.map(({ text }) => ({ samples: new Int16Array(VOICE_RATE * 3), words: wordsOf(text).map((_, i) => ({ start: i * 0.3, end: i * 0.3 + 0.25 })) })));
    const production = { story, timing };
    const { stageAt, coverFrame } = createDirector(production, STORYBOOK_PHYSIQUE, STILL);
    assert.ok(coverFrameOf(production) >= 0 && coverFrame() < frameCount(production), `story ${seed}`);
    assert.ok(soundEvents(production).every(({ at }) => Number.isFinite(at)), `story ${seed}`);
    for (const { from, until, hitAt } of timedShots(production)) for (const t of [from, hitAt, hitAt + 0.5, until - 0.01]) assert.ok(stageAt(Math.min(t, until - 0.01)).camera.eye.every(Number.isFinite), `story ${seed} at ${t}`);
  }
  assert.ok(filmed > 100, `${filmed} filmed`);
});
