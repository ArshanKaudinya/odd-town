import assert from "node:assert/strict";
import { test } from "node:test";
import { createCanvas } from "@napi-rs/canvas";
import { anglesFor, areaOf, projectPoint, shareWithin, type Camera } from "./camera.ts";
import { coverFrameOf } from "./cover.ts";
import { createDirector, headOf } from "./director.ts";
import type { Manner } from "./manner.ts";
import { createOverlay } from "./overlay.ts";
import { timedShots, type Production } from "./production.ts";
import { SAMPLES } from "./samples.ts";
import { tidied, wordsOf, type CastMember, type Shot } from "./story-spec.ts";
import { STORYBOOK_PHYSIQUE } from "./styles/flat-storybook/body.ts";
import { FPS, HEIGHT, WIDTH } from "./timing.ts";

const STILL: Manner = { pose: (pose) => pose, camera: (camera) => camera };
const cat: CastMember = { who: "cat", where: "on", action: "sit", mood: "calm", holds: "", says: "", effect: "none", pileOf: "", level: 0, levelAfter: 0 };
const owner: CastMember = { ...cat, who: "owner", where: "beside", action: "stand" };
/** Every shot gets a line of its own, one word a second for five seconds. */
const filmed = (...shots: Partial<Shot>[]): Production => {
  const text = "One two three four five.";
  const base: Shot = { startWord: 0, hitWord: 1, place: "kitchen", framing: "medium", focus: "", camera: [], cast: [cat], exhibits: [], acts: [], sticker: "", crowd: false };
  const story = tidied({ ...SAMPLES["cats-and-tables"], lines: shots.map((shot) => ({ text, highlight: "", shots: [{ ...base, ...shot }] })) });
  const lines = story.lines.map((line, l) => { const words = wordsOf(line.text).map((word, i) => ({ text: word, start: l * 5 + i + 0.1, end: l * 5 + i + 0.9 })); return { start: words[0]!.start, end: words.at(-1)!.end, words }; });
  return { story, timing: { duration: shots.length * 5, lines } };
};
const cameraOf = (production: Production) => { const { stageAt } = createDirector(production, STORYBOOK_PHYSIQUE, STILL); return (t: number) => stageAt(t).camera; };
const distanceOf = ({ eye, target }: Camera) => Math.hypot(eye[0] - target[0], eye[1] - target[1], eye[2] - target[2]);

const comesIn = filmed({}, { cast: [cat, owner], acts: [{ at: 3, who: "owner", does: "enter", thing: "", to: "" }] });
const ENTERS_AT = 5 + 3.1 - 0.3;
test("the picture is of whoever is there until somebody else comes in", () => {
  const [entering, alone, both] = [comesIn, filmed({}, {}), filmed({}, { cast: [cat, owner] })].map(cameraOf);
  const t = ENTERS_AT - 0.5;
  assert.ok(Math.abs(distanceOf(entering!(t)) - distanceOf(alone!(t))) < 0.01);
  assert.ok(distanceOf(both!(t)) > distanceOf(entering!(t)) * 1.1);
  assert.ok(Math.abs(distanceOf(entering!(9.5)) / distanceOf(both!(9.5)) - 1) < 0.15);
});

test("the camera makes room smoothly, and in time for the face", () => {
  const { stageAt } = createDirector(comesIn, STORYBOOK_PHYSIQUE, STILL);
  let before = stageAt(ENTERS_AT - 0.4).camera;
  for (let t = ENTERS_AT - 0.4; t < ENTERS_AT + 1; t += 1 / FPS) {
    const { camera, performers } = stageAt(t);
    assert.ok(Math.hypot(camera.eye[0] - before.eye[0], camera.eye[2] - before.eye[2]) < 0.35, `jumps at ${t}`);
    before = camera;
    const { pose } = performers.find(({ role }) => role.character.id === "owner")!;
    const settled = Math.abs(pose.x - stageAt(9.5).performers.find(({ role }) => role.character.id === "owner")!.pose.x) < 0.1;
    const [x] = projectPoint(camera, [pose.x, 1.4, pose.z])!;
    if (settled) assert.ok(x > 40 && x < WIDTH - 40, `the face is at ${x} at ${t}`);
  }
});

test("the camera stays with whoever throws a thing at nobody", () => {
  const cameraAt = cameraOf(filmed({ framing: "wide", cast: [owner], acts: [{ at: 2, who: "owner", does: "throw", thing: "ball", to: "" }] }));
  const before = distanceOf(cameraAt(2));
  for (let t = 2; t < 5; t += 1 / FPS) assert.ok(distanceOf(cameraAt(t)) <= before + 0.05, `at ${t.toFixed(2)}`);
});

test("a reel opens further away and has settled within half a second", () => {
  const camera = cameraOf(filmed({}, {}));
  const [first, soon] = [distanceOf(camera(0)), distanceOf(camera(0.45))];
  assert.ok(first > soon * 1.05 && first < soon * 1.2);
  assert.ok(Math.abs(distanceOf(camera(0.6)) - soon) < 0.03);
});

test("neighbouring shots never look from the same side, and one with something in the way gets a better angle", () => {
  const blockedFromTheRight = (angle: number) => (angle > 0 ? 1 : 0);
  for (const costs of [Array(20).fill(undefined), [undefined, undefined, blockedFromTheRight, undefined], [blockedFromTheRight, blockedFromTheRight, blockedFromTheRight]]) {
    const angles = anglesFor(costs);
    assert.equal(angles.length, costs.length);
    angles.slice(1).forEach((angle, i) => assert.ok(Math.abs(angle - angles[i]!) >= 0.2));
  }
  assert.ok(anglesFor([undefined, undefined, blockedFromTheRight, undefined])[2]! < 0);
});

const coverShot = (...shots: Partial<Shot>[]) => { const production = filmed(...shots); const t = coverFrameOf(production) / FPS; return timedShots(production).findLast(({ from }) => t >= from)!; };
test("the cover is the earliest near shot of the lead's face, just after its hit word", () => {
  const wide = { framing: "wide" } as const;
  const ofThing = { framing: "close", focus: "mug" } as const;
  const leaving = { acts: [{ at: 1, who: "cat", does: "leave", thing: "", to: "" } as const] };
  assert.equal(coverShot(wide, ofThing, leaving, { cast: [{ ...cat, action: "sleep" }] }, {}, {}).index, 4);
  assert.equal(coverShot(wide, wide).index, 0);
  assert.equal(coverShot(ofThing, ofThing).index, 1);
  const production = filmed({});
  assert.ok(Math.abs(coverFrameOf(production) / FPS - (timedShots(production)[0]!.hitAt + 0.4)) <= 1 / FPS);
});

test("nobody blinks on the cover", () => {
  for (let hitWord = 0; hitWord < 5; hitWord++) for (const who of [cat, { ...owner, where: "beside" as const }]) {
    const { stageAt, coverFrame } = createDirector(filmed({ hitWord, cast: [who] }), STORYBOOK_PHYSIQUE, STILL);
    assert.ok(stageAt(coverFrame() / FPS).performers[0]!.pose.expression.eyeOpen > 0.3);
  }
});

test("the cover is one of the reel's own frames, however short its first shot is", () => {
  const production = filmed({}, {});
  const [first, ...others] = production.timing.lines;
  const hurried = { ...production, timing: { duration: 5.8, lines: [{ ...first!, start: 0.12, end: 0.12, words: first!.words.map((word) => ({ ...word, start: 0.12, end: 0.12 })) }, ...others.map((line) => ({ ...line, start: 0.12, words: line.words.map((word, i) => ({ ...word, start: i ? word.start : 0.12 })) }))] } };
  assert.ok(timedShots(hurried)[0]!.until < 0.1);
  assert.ok(coverFrameOf(hurried) >= 0);
});

test("a camera never sinks to the floor, not even as a reel opens on a low shot", () => {
  for (const cast of [[cat], [{ ...owner, effect: "size" as const, level: 4, levelAfter: 4 }], [cat, owner]]) {
    const camera = cameraOf(filmed({ framing: "low", cast }, { framing: "low", cast, exhibits: [{ thing: "fridge", motion: "drop-in", onTop: false }] }));
    for (let t = 0; t < 10; t += 0.1) assert.ok(camera(t).eye[1] >= 0.35 - 1e-9, `${camera(t).eye[1]} at ${t}`);
  }
});

test("the title on the cover never hides the lead's face", () => {
  const ctx = createCanvas(WIDTH, HEIGHT).getContext("2d");
  const production = filmed({});
  const staged = createDirector(production, STORYBOOK_PHYSIQUE, STILL).stageAt(1);
  const draw = createOverlay(production, "storybook");
  for (const down of [-0.6, -0.3, 0, 0.3]) {
    const { eye, target } = staged.camera;
    const camera = { ...staged.camera, eye: [eye[0], eye[1] + down, eye[2]] as const, target: [target[0], target[1] + down, target[2]] as const };
    const { at, radius } = headOf(staged.performers[0]!);
    const face = areaOf(camera, at, radius, radius)!;
    ctx.clearRect(0, 0, WIDTH, HEIGHT);
    draw(ctx as unknown as CanvasRenderingContext2D, { ...staged, camera }, true);
    const { data } = ctx.getImageData(0, 0, WIDTH, HEIGHT);
    const rows = Array.from({ length: HEIGHT }, (_, y) => y).filter((y) => data[(y * WIDTH + WIDTH / 2) * 4 + 3]! > 0);
    const title = { left: 150, right: WIDTH - 150, top: rows[0]!, bottom: rows.at(-1)! };
    assert.ok(shareWithin(face, title) < 0.25, `the face is at ${face.top} to ${face.bottom}, the title at ${title.top} to ${title.bottom}`);
  }
});
