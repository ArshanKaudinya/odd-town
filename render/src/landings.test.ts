import assert from "node:assert/strict";
import { test } from "node:test";
import { createDirector } from "./director.ts";
import { landingsIn, type Landing } from "./landings.ts";
import type { Manner } from "./manner.ts";
import { timedShots, type Production } from "./production.ts";
import { SAMPLES } from "./samples.ts";
import { soundEvents } from "./sounds.ts";
import { stickersOf, stickerStart } from "./stickers.ts";
import { tidied, wordsOf, type Act, type CastMember, type Exhibit, type Shot } from "./story-spec.ts";
import { STORYBOOK_PHYSIQUE } from "./styles/flat-storybook/body.ts";
import { PAPER_PHYSIQUE } from "./styles/paper-blocks/figure.ts";
import { VOXEL_PHYSIQUE } from "./styles/voxel-world/figure.ts";

const STILL: Manner = { pose: (pose) => pose, camera: (camera) => camera };
const push: Act = { at: 1, who: "cat", does: "push-off", thing: "mug", to: "" };
const [cat] = SAMPLES["cats-and-tables"].lines[3]!.shots[0]!.cast as [CastMember];
const owner: CastMember = { ...cat, who: "owner", where: "beside", action: "stand" };
/** The kitchen of the first sample, one word a second, with a second line for whatever happens afterwards. */
const filmed = (shot: Partial<Shot>, title = "Kevin"): Production => {
  const sample = SAMPLES["cats-and-tables"];
  const cast = sample.lines[3]!.shots[0]!.cast;
  const base: Shot = { startWord: 0, hitWord: 1, place: "kitchen", framing: "wide", focus: "", camera: [], cast, exhibits: [], acts: [], sticker: "", crowd: false };
  const text = "One two three four five.";
  const story = tidied({ ...sample, title, lines: [{ text, highlight: "", shots: [{ ...base, ...shot }] }, { text, highlight: "", shots: [base] }] });
  const lines = story.lines.map((line, l) => { const words = wordsOf(line.text).map((word, i) => ({ text: word, start: l * 6 + i + 0.2, end: l * 6 + i + 0.9 })); return { start: words[0]!.start, end: words.at(-1)!.end, words }; });
  return { story, timing: { duration: 12, lines } };
};
/** When the thing is first seen on the floor, frame by frame. */
const seenOnFloor = (production: Production, thing: string, physique = STORYBOOK_PHYSIQUE) => {
  const { stageAt } = createDirector(production, physique, STILL);
  for (let frame = 0; frame < 180; frame++) if (stageAt(frame / 30).things.some(({ design, at, inHand }) => (design.whole ?? design).name === thing && !inHand && at[7]! < 0.02)) return frame / 30;
  return undefined;
};

test("a thing pushed off a table lands when the picture shows it land", () => {
  const production = filmed({ acts: [push] });
  const [landing, ...others] = landingsIn(production);
  assert.equal(others.length, 0);
  assert.ok(landing!.breaks);
  assert.ok(Math.abs(landing!.at - seenOnFloor(production, "mug")!) < 0.05, `${landing!.at} and ${seenOnFloor(production, "mug")}`);
});

test("what never falls never lands", () => {
  const acts = (...does: Act["does"][]) => landingsIn(filmed({ acts: does.map((deed, i) => ({ ...push, does: deed, at: i + 1 })) }));
  assert.deepEqual(acts("tap"), []);
  assert.deepEqual(acts("pick-up", "push-off"), []);
  assert.equal(acts("smash", "push-off").length, 1);
});

test("what somebody lets go of lands when the picture shows it, in every style and at every size", () => {
  for (const [level, levelAfter] of [[0, 0], [3, 3], [-2, -2], [0, 4]] as const) {
    const production = filmed({ hitWord: 3, cast: [{ ...owner, effect: "size", level, levelAfter }], acts: [{ ...push, who: "owner", does: "pick-up" }, { ...push, who: "owner", at: 3, does: "drop" }] });
    const [{ at }, ...others] = landingsIn(production) as [Landing, ...Landing[]];
    assert.equal(others.length, 0);
    for (const physique of [STORYBOOK_PHYSIQUE, PAPER_PHYSIQUE, VOXEL_PHYSIQUE]) {
      const seen = seenOnFloor(production, "mug", physique)!;
      assert.ok(Math.abs(at - seen) < 0.05, `size ${level} to ${levelAfter}: heard at ${at}, seen at ${seen}`);
    }
  }
});

test("what is thrown at nobody is heard as it lands", () => {
  const production = filmed({ acts: [{ ...push, does: "pick-up" }, { ...push, at: 2, does: "throw" }] });
  const { at } = landingsIn(production)[0]!;
  assert.ok(Math.abs(at - seenOnFloor(production, "mug")!) < 0.05);
  assert.ok(soundEvents(production).some((event) => event.at === at && event.sound === "smash"));
});

test("a tap does not stop a fall, but a hand does", () => {
  const falling = (does: Act["does"]) => landingsIn(filmed({ cast: [cat, owner], acts: [push, { ...push, who: "owner", at: 2, does }] }));
  assert.ok(Math.abs(falling("tap")[0]!.at - landingsIn(filmed({ cast: [cat, owner], acts: [push] }))[0]!.at) < 1e-9);
  assert.deepEqual(falling("pick-up"), []);
});

test("what somebody handles on the hit word no longer falls by itself", () => {
  const exhibited = (motion: Exhibit["motion"], does: Act["does"]) => landingsIn(filmed({ exhibits: [{ thing: "best-vase", motion, onTop: true }], acts: [{ ...push, does, thing: "best-vase" }] })).map(({ at }) => at);
  const pushed = landingsIn(filmed({ acts: [push] }))[0]!.at;
  assert.deepEqual(exhibited("tip-over", "tap"), []);
  assert.deepEqual(exhibited("fall-off", "pick-up"), []);
  assert.deepEqual(exhibited("break", "smash").map((at) => at.toFixed(3)), ["1.200"]);
  assert.deepEqual(exhibited("fall-off", "push-off").map((at) => at.toFixed(3)), [pushed.toFixed(3)]);
  assert.deepEqual(exhibited("drop-in", "pick-up").map((at) => at.toFixed(3)), ["1.200"]);
});

test("one landing is one sound, at the same moment", () => {
  const production = filmed({ acts: [push], sticker: "CRASH" });
  const { at } = landingsIn(production)[0]!;
  assert.deepEqual(soundEvents(production).filter(({ sound }) => sound === "smash" || sound === "thud").map((event) => event.at), [at]);
});

test("the camera shakes for a landing and is still again soon after", () => {
  const shows = (motion: Exhibit["motion"]) => filmed({ cast: [], exhibits: [{ thing: "fridge", motion, onTop: false }] });
  const heightAt = (production: Production, t: number) => createDirector(production, STORYBOOK_PHYSIQUE, STILL).stageAt(t).camera.target[1];
  const shift = (t: number) => Math.abs(heightAt(shows("drop-in"), t) - heightAt(shows("still"), t));
  assert.ok(shift(1.24) > 0.01);
  assert.ok(shift(1.1) < 1e-9 && shift(1.6) < 1e-9);
});

const landing = (at: number, shotIndex = 0): Landing => ({ at, shotIndex, weight: 1, breaks: false });
test("a sticker waits for a landing in its own shot that leaves time to read it", () => {
  const [timed] = timedShots(filmed({ sticker: "CRASH" }));
  const { hitAt, until } = timed!;
  assert.equal(stickerStart(timed!, []), hitAt);
  assert.equal(stickerStart(timed!, [landing(hitAt - 0.5), landing(hitAt + 0.9)]), hitAt + 0.9);
  assert.equal(stickerStart(timed!, [landing(hitAt + 0.9, 1)]), hitAt);
  assert.equal(stickerStart(timed!, [landing(until - 0.2)]), hitAt);
});

test("the title opens the reel unless there is something else to read or hear", () => {
  const opening = (shot: Partial<Shot>, title: string) => stickersOf(filmed(shot, title), []).filter(({ text }) => text === title);
  const [title] = opening({}, "Why Cats Push Things");
  assert.ok(title!.start < 0 && title!.end <= 1.5);
  assert.equal(opening({ sticker: "OH NO" }, "Why Cats Push Things").length, 0);
  assert.equal(opening({}, "One Two And The Cat").length, 0);
  assert.equal(opening({ cast: [{ ...filmed({}).story.lines[0]!.shots[0]!.cast[0]!, says: "Hello." }] }, "Why Cats Push Things").length, 0);
});
