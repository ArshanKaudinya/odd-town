import assert from "node:assert/strict";
import { test } from "node:test";
import { STANDING, type Pose } from "../../render/src/pose.ts";
import { HOUR } from "../src/clock.ts";
import { keepsake } from "../src/keepsakes.ts";
import { MOVEMENTS } from "../src/movements.ts";
import { MOVE_NAMES, readMove, type MoveName } from "../src/moves.ts";
import { PLACES } from "../src/places.ts";
import { cuesOf, GETS_THERE, lengthOf, type Step } from "../src/script.ts";
import { openTown, scenesAt, type Scene, type TownState } from "../src/town.ts";
import { passing } from "./acting.ts";
import { handOf } from "./contacts.ts";
import { HANDS_OVER, HITS, RELEASES } from "./performing.ts";
import { leadsBack, momentOf, movedBy, moving, playingOf } from "./moving.ts";
import { placesIn, stage } from "./staging.ts";

const START = 15 * HOUR;
const FRAME = 1 / 60;
const CAST = ["kevin", "odile", "gus"] as const;
const LETTER = keepsake("letter");
const town = openTown();
const kevin = placesIn(town, START).find(({ resident }) => resident.id === "kevin")!.resident;
const { performers: [{ role: { build } }] } = passing(kevin, { x: 0, z: 0 }, { t: 0, action: "stand", mood: "happy", since: 9 });
const numbersIn = ({ x, y, z, yaw, lean, roll, stretch, crouch, leftArm, rightArm, elbows, legs }: Pose) => [x, y, z, stretch, crouch, ...leftArm, ...rightArm, ...elbows, ...legs, ...[yaw, lean, roll].flatMap((turn) => [Math.sin(turn), Math.cos(turn)])];

const playedAs = (steps: readonly Step[], more: Partial<Scene> = {}, holds?: typeof LETTER): { readonly town: TownState; readonly scene: Scene } => {
  const [x, z] = [more.x ?? 30, more.z ?? 0];
  const scene: Scene = { id: `scene-${JSON.stringify([steps, more, holds])}`, from: START, until: START + lengthOf(steps), title: "A test", x, form: "idea", script: { cast: [...CAST], things: [LETTER, keepsake("pie")], newcomers: [], steps: [...steps] }, told: "", whispers: [], because: [], feelings: [], keeps: [], settles: [], byViewer: true, ...more };
  const visits = CAST.map((who, i) => { const at = { x: x + [-0.9, 0.9, -2.2][i]!, z: z + [0.1, 0, -0.7][i]!, inside: false }; return { who, leaves: START - 5, from: at, arrives: START - 1, at, until: scene.until }; });
  return { scene, town: { ...town, time: START, log: [scene], visits, lives: holds ? { kevin: { holds, coins: 0, done: {}, paid: {}, facts: [] } } : {} } };
};
const seen = (at: TownState, into: number) => { const time = START + into; const scenes = scenesAt(at, time); return stage(at, time, placesIn(at, time, scenes), scenes, () => true); };
const personAt = (at: TownState, into: number, id: string) => seen(at, into).people.find((one) => one.id === id)!;
const heldAt = (at: TownState, into: number, id: string) => personAt(at, into, id).held?.design.name;

test("every movement is one that could also have been written by somebody else", () => {
  for (const id of MOVE_NAMES) {
    const { seconds, near, frames } = MOVEMENTS[id];
    const read = readMove(MOVEMENTS[id]);
    assert.ok(read, `${id} cannot be read`);
    assert.deepEqual([read.id, read.seconds, read.near, read.frames.length], [id, seconds, near, frames.length]);
    /** Only arms may differ: they are worked out from where hands should be, and go further back than others can ask for. */
    frames.forEach((frame, i) => assert.deepEqual({ ...read.frames[i], leftArm: frame.leftArm, rightArm: frame.rightArm, elbows: frame.elbows }, { ...frame, leftArm: frame.leftArm, rightArm: frame.rightArm, elbows: frame.elbows }, `${id}, frame ${i}`));
  }
});
test("whoever is done with a movement is back where it began, unless it is one to stay in", () => {
  assert.deepEqual(MOVE_NAMES.filter((id) => !leadsBack(MOVEMENTS[id])).sort(), ["faint", "kneel"]);
  for (const id of MOVE_NAMES) {
    const move = MOVEMENTS[id];
    if (!leadsBack(move)) continue;
    const at = (time: number) => numbersIn(movedBy(STANDING, build, momentOf(playingOf(move, 0, move.seconds * 3), time), { facing: 0 }));
    const [before, after] = [at(move.seconds - 1e-4), at(move.seconds + 1e-4)];
    before.forEach((value, i) => assert.ok(Math.abs(value - after[i]!) < 0.02, `${id} jumps at its seam: ${value} and ${after[i]}`));
  }
});
test("nobody goes head over heels, or round and round, a second time to get back up", () => {
  for (const id of MOVE_NAMES) {
    const move = MOVEMENTS[id];
    const playing = playingOf(move, 0, move.seconds * 2);
    let last: number[] | undefined;
    for (let time = playing.until - 0.35; time < playing.until + 0.1; time += FRAME) {
      const { yaw, lean, roll } = moving(STANDING, build, playing, time, { facing: 0 });
      const now = [yaw, lean, roll];
      last?.forEach((value, i) => { const by = Math.abs(value - now[i]!) % (Math.PI * 2); assert.ok(Math.min(by, Math.PI * 2 - by) < 0.45, `${id} turned by ${by.toFixed(2)} in one picture, ${(playing.until - time).toFixed(2)} s before its end`); });
      last = now;
    }
  }
});
test("no part of a body jumps during a movement", () => {
  for (const id of MOVE_NAMES) {
    const move = MOVEMENTS[id];
    let last: number[] | undefined;
    for (let time = 0; time < move.seconds; time += FRAME) {
      const now = numbersIn(movedBy(STANDING, build, momentOf(playingOf(move, 0, move.seconds), time), { facing: 0.4 }));
      assert.ok(now.every(Number.isFinite), `${id} at ${time}`);
      last?.forEach((value, i) => assert.ok(Math.abs(value - now[i]!) < 1.3, `${id} at ${time.toFixed(2)}: number ${i} went from ${value.toFixed(2)} to ${now[i]!.toFixed(2)}`));
      last = now;
    }
  }
});
test("two who do something together stand as far apart as it takes", () => {
  for (const move of MOVE_NAMES.filter((id) => MOVEMENTS[id].near)) {
    const steps: readonly Step[] = [{ kind: "perform", who: "kevin", with: "odile", move, times: 1 }];
    const { town: at } = playedAs(steps);
    const into = cuesOf(steps)[0]!.from + GETS_THERE;
    const [one, other] = [personAt(at, into, "kevin"), personAt(at, into, "odile")];
    const apart = Math.hypot(one.pose.x - other.pose.x, one.pose.z - other.pose.z);
    const near = (MOVEMENTS[move].near! * (one.look.height + other.look.height)) / 2;
    assert.ok(apart > near - 0.15 && apart < near + 0.75, `${move}: ${apart.toFixed(2)} m instead of ${near.toFixed(2)}`);
  }
});
test("hands meet when two clap them together", () => {
  const steps: readonly Step[] = [{ kind: "perform", who: "kevin", with: "odile", move: "high-five", times: 1 }];
  const { town: at } = playedAs(steps);
  const { from, until } = cuesOf(steps)[0]!;
  const into = from + GETS_THERE + 0.47 * (until - from - GETS_THERE);
  const [one, other] = [personAt(at, into, "kevin"), personAt(at, into, "odile")];
  const hands = ([-1, 1] as const).flatMap((a) => ([-1, 1] as const).map((b) => { const [p, q] = [handOf({ build: one.role.build, pose: one.pose }, a), handOf({ build: other.role.build, pose: other.pose }, b)]; return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); }));
  assert.ok(Math.min(...hands) < 0.12, `${Math.min(...hands).toFixed(2)} m apart`);
});
test("a thing that is given goes from one hand to the other, and does not stand on the ground as well", () => {
  const steps: readonly Step[] = [{ kind: "hold", who: "kevin", thing: "letter" }, { kind: "give", who: "kevin", to: "odile", thing: "letter" }, { kind: "say", who: "odile", text: "For me? Oh.", mood: "happy" }];
  const { town: at } = playedAs(steps);
  const { from } = cuesOf(steps)[1]!;
  const inHands = (into: number) => [heldAt(at, into, "kevin"), heldAt(at, into, "odile")];
  assert.deepEqual(inHands(0.1), [undefined, undefined]);
  for (const into of [from, from + HANDS_OVER - 0.05]) assert.deepEqual(inHands(into), ["letter", undefined]);
  for (const into of [from + HANDS_OVER + 0.05, from + 3]) assert.deepEqual(inHands(into), [undefined, "letter"]);
  for (let into = 0; into < lengthOf(steps); into += 0.1) assert.ok(!seen(at, into).things.some(({ design }) => design.name === "letter"));
});
test("a thing that is thrown is in the air until somebody catches it, or until it hits them", () => {
  const thrown: Step = { kind: "throw", who: "kevin", to: "odile", thing: "pie" };
  const isInTheAir = (at: TownState, into: number) => seen(at, into).things.some(({ key }) => key.includes("thrown"));
  const caught = playedAs([thrown, { kind: "hold", who: "odile", thing: "pie" }]).town;
  const { from } = cuesOf([thrown])[0]!;
  assert.deepEqual([heldAt(caught, from + RELEASES - 0.05, "kevin"), isInTheAir(caught, from + RELEASES - 0.05)], ["pie", false]);
  assert.deepEqual([heldAt(caught, from + RELEASES + 0.05, "kevin"), isInTheAir(caught, from + RELEASES + 0.05)], [undefined, true]);
  assert.deepEqual([heldAt(caught, from + HITS + 0.05, "odile"), isInTheAir(caught, from + HITS + 0.05)], ["pie", false]);
  const hit = playedAs([thrown]).town;
  assert.equal(heldAt(hit, from + HITS + 0.05, "odile"), undefined);
  assert.ok(seen(hit, from + HITS + 0.05).effects.some(({ burst }) => burst === "splat"));
});
test("what somebody always carries stays in their hand, unless that has to hold something else", () => {
  const steps: readonly Step[] = [{ kind: "say", who: "kevin", text: "Look.", mood: "happy" }, { kind: "hold", who: "kevin", thing: "pie" }, { kind: "throw", who: "kevin", to: "odile", thing: "pie" }, { kind: "say", who: "odile", text: "Thank you so much.", mood: "angry" }];
  const { town: at } = playedAs(steps, {}, LETTER);
  const cues = cuesOf(steps);
  assert.equal(heldAt(at, cues[0]!.from + 0.3, "kevin"), "letter");
  assert.equal(heldAt(at, cues[1]!.until - 0.05, "kevin"), "pie");
  assert.equal(heldAt(at, cues[3]!.from + 0.3, "kevin"), "letter");
});
test("a brawl is one cloud, and both stand next to each other afterwards", () => {
  const steps: readonly Step[] = [{ kind: "brawl", who: "kevin", with: "odile" }, { kind: "say", who: "gus", text: "Please, you two.", mood: "worried" }];
  const { town: at } = playedAs(steps);
  const { from, until } = cuesOf(steps)[0]!;
  assert.equal(seen(at, from + 1.5).effects.filter(({ burst }) => burst === "brawl").length, 1);
  assert.ok(!seen(at, until).effects.some(({ burst }) => burst === "brawl"));
  const [one, other] = [personAt(at, until, "kevin").pose, personAt(at, until, "odile").pose];
  assert.ok(Math.hypot(one.x - other.x, one.z - other.z) > 0.6);
});
test("whoever a place is for stands on it, as high as it is, in a scene and out of one", () => {
  const steps: readonly Step[] = [{ kind: "act", who: "kevin", action: "wave", mood: "happy" }];
  for (const { id, spot, up } of PLACES) {
    if (!up) continue;
    const { town: at } = playedAs(steps, { x: spot.x, z: spot.z, place: id });
    const { pose } = personAt(at, lengthOf(steps) - 0.2, "kevin");
    assert.ok(Math.hypot(pose.x - spot.x, pose.z - spot.z) < 0.4 && pose.y > up.height - 0.05, `${id}: ${JSON.stringify([pose.x, pose.y, pose.z])}`);
    assert.ok(passing(kevin, spot, { t: 3, action: "stand", mood: "happy", since: 3 }).performers[0].pose.y > up.height - 0.05, id);
  }
});
test("the same moment of a movement always looks the same, whatever was looked at before", () => {
  const all = (["punch", "waltz", "juggle", "throw"] satisfies MoveName[]).map((move): Step => ({ kind: "perform", who: "kevin", with: move === "juggle" ? undefined : "odile", move, times: 1 }));
  const { town: at } = playedAs([...all, { kind: "brawl", who: "gus", with: "kevin" }]);
  const picture = (into: number) => { const { people, things, effects } = seen(at, into); return JSON.stringify([people.map(({ pose }) => pose), things.map(({ at: spot }) => spot), effects]); };
  const moments = [1.4, 3.1, 6.2, 8.8];
  const pictures = moments.map(picture);
  assert.deepEqual([...moments].reverse().map(picture).reverse(), pictures);
});
test("whoever is only about does their movement again and again, and carries what is theirs wherever they go", () => {
  const poseAt = (since: number) => passing(kevin, { x: 0, z: 0 }, { t: since, action: "stand", mood: "happy", since, move: "bounce", holds: LETTER }).performers[0];
  for (const from of [0, 20]) assert.ok(Math.max(...Array.from({ length: 80 }, (_, i) => poseAt(from + i * 0.1).pose.y)) > 0.3);
  assert.equal(poseAt(1).held?.design.name, "letter");
  const walking = passing(kevin, { x: 0, z: 0 }, { t: 3, action: "stand", mood: "happy", since: 3, holds: LETTER, walking: { heading: 1, gone: 2, far: 9, speed: 1.3, share: 0.2, seconds: 2 } }).performers[0];
  assert.equal(walking.held?.design.name, "letter");
});

const ride = (steps: readonly Step[], things: readonly ReturnType<typeof keepsake>[] = []) => {
  const { town: at, scene } = playedAs(steps);
  const shown = { ...scene, script: { ...scene.script, things: [...scene.script.things, ...things] } };
  return { pictures: (from: number, until: number) => Array.from({ length: Math.floor((until - from) * 30) }, (_, i) => seen({ ...at, log: [shown] }, from + i / 30)), cues: cuesOf(steps) };
};
test("whoever rides somebody sits on their head all the way round, and gets off to go elsewhere", () => {
  const { pictures, cues } = ride([{ kind: "ride", who: "kevin", on: "odile", to: "round", gait: "run" }, { kind: "say", who: "kevin", text: "Faster than the bus.", mood: "delighted" }, { kind: "move", who: "kevin", to: "left", gait: "walk" }]);
  const both = (people: ReturnType<typeof seen>["people"]) => ["kevin", "odile"].map((who) => people.find(({ id }) => id === who)!.pose) as [Pose, Pose];
  const riding = pictures(cues[0]!.from + 1, cues[1]!.until - 0.1).map(({ people }) => both(people));
  for (const [up, under] of riding) assert.ok(up.y > under.y + 0.8 && Math.hypot(up.x - under.x, up.z - under.z) < 1.2, `${up.y} over ${under.y}`);
  assert.ok(Math.max(...riding.map(([, { x }]) => x)) - Math.min(...riding.map(([, { x }]) => x)) > 2, "they go nowhere");
  const [off] = both(pictures(cues[2]!.until, cues[2]!.until + 0.1)[0]!.people);
  assert.ok(off.y < 0.3, `still ${off.y} up`);
});
test("whatever somebody rides comes along under them, and two who ride each other do not go up for ever", () => {
  const broom = keepsake("broom");
  const { pictures, cues } = ride([{ kind: "thing", thing: "broom", motion: "pop-in" }, { kind: "ride", who: "kevin", on: "broom", to: "round", gait: "fly" }], [broom]);
  const under = pictures(cues[1]!.from + 1.1, cues[1]!.until).map(({ people, things }) => { const { pose } = people.find(({ id }) => id === "kevin")!; const { at } = things.find(({ key }) => key.endsWith("broom"))!; return Math.hypot(pose.x - at[3]!, pose.z - at[11]!); });
  assert.ok(Math.max(...under) < 0.4, `${Math.max(...under)} m off`);
  const { pictures: tower, cues: [, second] } = ride([{ kind: "ride", who: "kevin", on: "odile", to: "middle", gait: "walk" }, { kind: "ride", who: "odile", on: "kevin", to: "round", gait: "walk" }]);
  for (const { people } of tower(0, second!.until)) for (const { pose } of people) assert.ok(numbersIn(pose).every(Number.isFinite) && pose.y < 8);
});
