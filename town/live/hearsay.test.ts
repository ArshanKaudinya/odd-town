import assert from "node:assert/strict";
import { test } from "node:test";
import type { KnownFooting } from "../src/footing.ts";
import { createHearsay } from "./hearsay.ts";

const row = (who: string, x: number, at: number, vx = 0): KnownFooting => ({ who, x, z: 3, vx, vz: 0, heading: 0, left: 0, at, page: who });
const whoIn = (hearsay: ReturnType<typeof createHearsay>) => hearsay.rows().map(({ who }) => who).sort();

test("people far away are known roughly, and those close by as they are", () => {
  const hearsay = createHearsay();
  hearsay.all([row("ann", 10, 100), row("ben", 90, 100)]);
  hearsay.near([row("ann", 14, 105)], 12, 105);
  assert.deepEqual(whoIn(hearsay), ["ann", "ben"]);
  hearsay.all([row("ann", 10, 100), row("ben", 80, 110)]);
  assert.deepEqual(hearsay.rows().map(({ x }) => x).sort(), [14, 80], "older news replaced newer");
});
test("whoever leaves is gone at once from the picture, and elsewhere with the next news of everybody", () => {
  const hearsay = createHearsay();
  hearsay.all([row("ann", 10, 100), row("ben", 90, 100)]);
  hearsay.near([row("ann", 10, 100)], 12, 100);
  hearsay.near([], 12, 101);
  assert.deepEqual(whoIn(hearsay), ["ben"]);
  hearsay.all([]);
  assert.deepEqual(whoIn(hearsay), []);
});
test("whoever walks out of the picture is not lost", () => {
  const hearsay = createHearsay();
  hearsay.near([row("ann", 52, 100, 3)], 12, 100);
  hearsay.near([], 12, 102);
  assert.deepEqual(whoIn(hearsay), ["ann"]);
});
