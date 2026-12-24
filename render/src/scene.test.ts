import assert from "node:assert/strict";
import { test } from "node:test";
import { createThings } from "./design/thing.ts";
import { placementAt } from "./journey.ts";
import type { TimedShot } from "./production.ts";
import { layOutScenes, type Scene } from "./scene.ts";
import { SAMPLES } from "./samples.ts";
import { storyProblems, tidied, type Act, type CastMember, type Shot, type Story } from "./story-spec.ts";

const SHOT_SECONDS = 6;
const cat: CastMember = { who: "cat", where: "on", action: "sit", mood: "calm", moodAfter: "calm", holds: "", says: "", effect: "none", pileOf: "", level: 0, levelAfter: 0 };
const owner: CastMember = { ...cat, who: "owner", where: "beside", action: "stand" };
const act = (does: Act["does"], thing = "", to = "", who = "cat", at = 1): Act => ({ at, who, does, thing, to });
const shot = (acts: Act[], cast: CastMember[] = [cat], place = "kitchen"): Shot => ({ startWord: 0, hitWord: 1, place, framing: "wide", focus: "", camera: [], cast, exhibits: [], acts, sticker: "", crowd: false });
const tale = (...shots: Shot[]): Story => tidied({ ...SAMPLES["cats-and-tables"], lines: shots.map((one) => ({ text: "One two three four.", highlight: "two", shots: [one] })) });

const laidOut = (story: Story): Scene[] => {
  const shots = story.lines.map(({ shots: [one] }, i): TimedShot => ({ line: i, index: i, shot: one!, from: i * SHOT_SECONDS, until: (i + 1) * SHOT_SECONDS, hitAt: i * SHOT_SECONDS + 1 }) as TimedShot);
  return layOutScenes({ story, shots, things: createThings(story), secondOf: ({ from }, word) => from + word, extentOf: () => ({ halfWidth: 0.25, top: 1 }), landmarkOf: (_, name) => (name === "fridge" ? [-1, 1, -2] : undefined) });
};
const whereIs = (scene: Scene, name: string, second: number) => { const { start, happenings, body } = scene.items.find((item) => item.name === name)!; return placementAt(start, happenings, body, scene.timed.from + second); };

test("a glass pushed off the table falls, breaks and still lies there in the next shot of that place", () => {
  const [pushed, later] = laidOut(tale(shot([act("push-off", "mug")]), shot([], [cat, owner])));
  const before = whereIs(pushed!, "mug", 0.5);
  assert.equal(before.broken, 0);
  assert.ok(before.y > 0.5, "it starts on the table");
  const after = whereIs(pushed!, "mug", 4);
  assert.ok(after.broken > 0 && after.y === 0);
  const seenAgain = whereIs(later!, "mug", 0);
  assert.ok(seenAgain.broken > 0);
  assert.deepEqual([seenAgain.x, seenAgain.z], [after.x, after.z]);
});

test("another place starts with everything whole", () => {
  const [, elsewhere] = laidOut(tale(shot([act("push-off", "mug")]), shot([], [cat], "lab")));
  assert.equal(whereIs(elsewhere!, "best-vase", 0).broken, 0);
});

test("what somebody picked up is still in their hand in the next shot, until they give it away", () => {
  const [, later] = laidOut(tale(shot([act("pick-up", "mug")]), shot([act("give", "mug", "owner")], [cat, owner])));
  assert.equal(whereIs(later!, "mug", 0.5).holder, "cat");
  assert.equal(whereIs(later!, "mug", 5).holder, "owner");
});

test("a thing is caught by a person and disappears into a thing", () => {
  const [caught] = laidOut(tale(shot([act("pick-up", "mug", "", "cat", 0), act("throw", "mug", "owner", "cat", 2)], [cat, owner])));
  assert.equal(whereIs(caught!, "mug", 5).holder, "owner");
  const [gone] = laidOut(tale(shot([act("pick-up", "mug", "", "cat", 0), act("throw", "mug", "fridge", "cat", 2)])));
  assert.equal(whereIs(gone!, "mug", 5).scale, 0);
});

test("nobody and nothing on the centre piece overlaps, and nobody changes sides at a cut", () => {
  const [first, second] = laidOut(tale(shot([], [cat, owner]), shot([act("tap", "mug")], [owner, cat])));
  assert.equal(first!.spots[1]!.x, second!.spots[0]!.x);
  const mug = second!.items.find(({ name }) => name === "mug")!;
  assert.ok(Math.abs(mug.slot[0] - second!.spots[1]!.x) >= 0.25 + mug.design.width / 2 - 0.001);
});

test("one person does one thing at a time", () => {
  const [{ acts }] = laidOut(tale(shot([act("tap", "mug"), act("look-at", "mug"), act("push-off", "mug")]))) as [Scene];
  acts.slice(1).forEach(({ time }, i) => assert.ok(time - acts[i]!.time >= 0.5));
});

test("things too big to lift become scenery, and acts by people who are not here are dropped", () => {
  const story = tidied({ ...tale(shot([act("tap", "mug", "", "owner")])), places: SAMPLES["cats-and-tables"].places.map((place) => ({ ...place, props: [...(place.props ?? []), "bed"] })) });
  const [kitchen] = story.places;
  assert.ok(!kitchen!.props!.includes("bed"));
  assert.ok(kitchen!.things.some(({ thing }) => thing === "bed"));
  assert.deepEqual(story.lines[0]!.shots[0]!.acts, []);
});

test("a thing that somebody handles is in the shot even if nobody listed it", () => {
  const story = tale(shot([act("tap", "cake")]), shot([]));
  assert.deepEqual(story.lines[0]!.shots[0]!.exhibits.map(({ thing }) => thing), ["cake"]);
  assert.deepEqual(storyProblems(story), []);
});

test("somebody who comes in does not also run on the spot", () => {
  const story = tale(shot([act("enter", "", "", "owner")], [cat, { ...owner, action: "run" }]));
  assert.equal(story.lines[0]!.shots[0]!.cast[1]!.action, "stand");
});

test("a close-up with a bubble, or of a thing in a hand, is of the person", () => {
  const focusWith = (member: Partial<CastMember>) => tale({ ...shot([], [{ ...cat, ...member }]), framing: "close", focus: "cake" }).lines[0]!.shots[0]!.focus;
  assert.equal(focusWith({ says: "Oops." }), "cat");
  assert.equal(focusWith({ holds: "cake" }), "cat");
  assert.equal(focusWith({}), "cake");
});

test("somebody short still reaches over the furniture they work behind", () => {
  const [behind] = laidOut(tale(shot([], [{ ...cat, where: "behind" }])));
  assert.ok(behind!.spots[0]!.y + 0.58 >= behind!.centre!.height - 0.001);
});

test("scenery can be looked at but not picked up", () => {
  const problemsWith = (does: Act["does"]) => storyProblems(tale(shot([act(does, "fridge")]))).filter((problem) => problem.includes("fridge"));
  assert.equal(problemsWith("look-at").length, 0);
  assert.equal(problemsWith("pick-up").length, 1);
});

test("on a crowded table the tall thing stands behind the short one it would run into", () => {
  const resting = (...onTheTable: CastMember[]) => {
    const [scene] = laidOut(tale(shot([act("touch", "mug"), act("touch", "best-vase")], onTheTable)));
    return { mug: whereIs(scene!, "mug", 0), vase: whereIs(scene!, "best-vase", 0) };
  };
  const [roomy, crowded] = [resting(cat), resting(cat, { ...owner, where: "on" })];
  assert.equal(roomy.vase.z, roomy.mug.z);
  assert.ok(crowded.vase.z < crowded.mug.z);
  assert.equal(crowded.mug.z, roomy.mug.z);
});

test("a thing carried off is back once a shot without its holder is about it, and gone until then", () => {
  const taken = shot([act("pick-up", "mug", "", "owner")], [cat, owner]);
  const [, unmentioned, wanted] = laidOut(tale(taken, shot([]), shot([act("push-off", "mug")])));
  assert.equal(whereIs(unmentioned!, "mug", 0).holder, "owner");
  const { holder, y } = whereIs(wanted!, "mug", 0);
  assert.ok(!holder && y > 0.5);
  assert.ok(whereIs(wanted!, "mug", 4).broken > 0);
});

test("nothing stands inside the back of a sofa, however crowded it is", () => {
  const story = tale(shot([act("touch", "mug"), act("touch", "best-vase")], [cat, { ...owner, where: "on" }]));
  const [scene] = laidOut({ ...story, places: story.places.map((place) => ({ ...place, centre: "sofa" })) });
  const backrest = Math.max(...scene!.centre!.design.blocks.filter(({ width, y }) => y > 0.4 && width > 1).map(({ z, depth }) => z + depth / 2));
  for (const { design, slot } of scene!.items) assert.ok(slot[2] - design.depth / 2 >= backrest - 1e-9, design.name);
});
