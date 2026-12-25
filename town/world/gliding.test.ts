import assert from "node:assert/strict";
import { test } from "node:test";
import { STANDING } from "../drawing/pose.ts";
import { createGliding } from "./gliding.ts";

const FRAME = 1 / 60;
const at = (x: number, z = 0) => [{ key: "gus#0", id: "gus", led: "town" as const, pose: { ...STANDING, x, z } }];
const drawn = (xs: readonly number[], flying: readonly string[] = []) => { const glide = createGliding(); return xs.map((x) => glide(at(x), FRAME, new Set(flying))[0]!.pose.x); };

test("whoever is suddenly somewhere else is seen to go there", () => {
  const seen = drawn([...Array(5).fill(0), ...Array(120).fill(5)]);
  const steps = seen.slice(1).map((x, i) => x - seen[i]!);
  assert.ok(Math.max(...steps) < 0.4, `${Math.max(...steps)} m in one picture`);
  assert.ok(Math.abs(seen.at(-1)! - 5) < 0.02);
});
test("somebody who walks, or who is shown at quite another place, is left alone", () => {
  const walk = Array.from({ length: 60 }, (_, i) => i * 0.1);
  assert.deepEqual(drawn(walk), walk);
  assert.deepEqual(drawn([0, 0, 40, 40]), [0, 0, 40, 40]);
  assert.deepEqual(drawn([0, 2, 4, 6], ["gus"]), [0, 2, 4, 6]);
});
