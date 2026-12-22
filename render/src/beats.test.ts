import assert from "node:assert/strict";
import { test } from "node:test";
import { partAt } from "./beats.ts";
import { keepingInSight, projectPoint } from "./camera.ts";
import type { Beat } from "./story-spec.ts";

const lean = (at: number, to: number, repeats = 0): Beat<"lean"> => ({ at, part: "lean", to, pace: "quick", repeats });
/** One word a second. */
const at = (beats: Beat<"lean">[], t: number) => partAt(beats, "lean", 5, (word) => t - word);

test("a part rests until its beat, arrives, and leaves from there on the next one", () => {
  const beats = [lean(1, 30), lean(3, -10)];
  assert.deepEqual([at(beats, 0.9), at(beats, 2.9), at(beats, 5)], [5, 30, -10]);
});

test("a repeating beat goes there and back", () => {
  const beats = [lean(1, 30, 2)];
  assert.deepEqual([at(beats, 1.25), at(beats, 1.5)].map(Math.round), [30, 5]);
});

test("a face stays in the picture when the camera flies past or into it", () => {
  const head = { at: [0.8, 1.5, 0] as const, radius: 0.4 };
  for (const eye of [[0.8, 1.5, 0.1], [-2, 1.2, 3], [4, 3, 2]] as const) {
    const camera = keepingInSight({ eye, target: [eye[0] - 0.2, 1.2, eye[2] - 3], fovDegrees: 45, roll: 0 }, [head]);
    const [x, y] = projectPoint(camera, head.at)!;
    assert.ok(x > 100 && x < 980 && y > 300 && y < 1250, `${x}, ${y}`);
  }
});
