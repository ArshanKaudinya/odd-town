import assert from "node:assert/strict";
import { test } from "node:test";
import { spotsOf, type Beat } from "../src/beats.ts";
import { LAST_JOB, ODD_JOBS, type OddJob } from "../src/odd-jobs.ts";
import { mountainFaces } from "../src/mountain.ts";
import { PLACES } from "../src/places.ts";
import { LENGTH, OUTSKIRTS, SQUARE } from "../src/street.ts";
import { lawnEdgeOf } from "./island.ts";
import { roadOf, mapOf, streetZ } from "./map.ts";
import { createTerrain, type Point } from "./terrain.ts";

const terrain = createTerrain(4);
const kept = (at: Point) => mapOf(roadOf(at));
const far = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);
const lengthOf = (from: Point, way: readonly Point[]) => way.reduce((sum, one, i) => sum + far(i ? way[i - 1]! : from, one), 0);

test("somebody can stand wherever a place is used", () => {
  for (const { id, spot } of PLACES) assert.ok(terrain.isOpen(spot), id);
});
test("wherever an odd job sends somebody they can stand and get to, however many streets there are", () => {
  const jobs: readonly OddJob[] = [...ODD_JOBS, LAST_JOB];
  const comes = (beat: Beat) => (beat.kind === "wait" ? beat.comes ?? [] : []);
  for (const streets of [2, 6]) {
    const land = createTerrain(streets);
    for (const { id, legs } of jobs) for (const { beats } of legs) for (const beat of beats) {
      for (const spot of [...spotsOf(beat), ...(beat.grows ?? []), ...comes(beat)]) assert.ok(land.isOpen(spot), `${id}: ${beat.told}, ${spot.x} ${spot.z}`);
      for (const spot of spotsOf(beat)) { const ends = land.wayTo({ x: 20, z: 4 }, spot).at(-1)!; assert.ok(land.slideAt(spot) ? land.slideAt(ends) : far(ends, spot) < 0.1, `${id}: nobody gets to ${spot.x} ${spot.z}`); }
    }
  }
});
test("every place can be walked to from everywhere else, in a way that never leaves open ground", () => {
  const from = { x: LENGTH / 2, z: streetZ(2) + 2 };
  for (const { id, spot } of PLACES) {
    const way = terrain.wayTo(from, spot);
    assert.ok(far(way.at(-1)!, spot) < 0.1, `${id} ends elsewhere`);
    [from, ...way.slice(0, -1)].forEach((one, i) => { for (let k = 0; k <= 1; k += 0.1) { const at = { x: one.x + (way[i]!.x - one.x) * k, z: one.z + (way[i]!.z - one.z) * k }; assert.ok(far(terrain.settle(at), at) < 0.12, `${id} goes through something at ${at.x.toFixed(1)}, ${at.z.toFixed(1)}`); } });
  }
});
test("whoever walks through walls goes straight through houses, and still never off the land", () => {
  const [behind, street] = [{ x: 20, z: streetZ(1) + 2 }, { x: 20, z: 2 }];
  assert.deepEqual(terrain.wayTo(behind, street, true), [street]);
  const town = [behind, street, { x: 20, z: -6 }, { x: SQUARE.left + 12, z: -5 }, { x: LENGTH - 2, z: streetZ(2) }];
  for (const from of town) for (const { id, spot } of PLACES) {
    const way = terrain.wayTo(from, spot, true);
    assert.ok(far(way.at(-1)!, spot) < 0.1, `${id} ends elsewhere`);
    [from, ...way.slice(0, -1)].forEach((one, i) => { for (let k = 0; k <= 1; k += 0.05) { const at = { x: one.x + (way[i]!.x - one.x) * k, z: one.z + (way[i]!.z - one.z) * k }; assert.ok(far(terrain.throughWalls(at), at) < 0.12, `${id} leaves the land at ${at.x.toFixed(1)}, ${at.z.toFixed(1)}`); } });
  }
});
test("nobody walks through houses, into the water or into the woods", () => {
  for (const at of [{ x: 20, z: -6 }, { x: 20, z: 60 }, { x: -70, z: 30 }, { x: -50, z: -12 }, { x: LENGTH + 40, z: -20 }, { x: 11, z: 7 }, { x: 20, z: streetZ(3) - 20 }]) assert.ok(!terrain.isOpen(at), `${at.x}, ${at.z}`);
});
test("whoever is moved out of the way stands on open ground", () => {
  for (let x = -60; x < LENGTH + 30; x += 3.1) for (let z = -80; z < 50; z += 2.7) { const at = terrain.settle({ x, z }); assert.ok(far(terrain.settle(at), at) < 0.25, `${x}, ${z}`); }
});
test("the pier can be walked to its end, and the ground never jumps on the way", () => {
  const from = { x: 40, z: 4 };
  const way = terrain.wayTo(from, { x: 49, z: 35 });
  assert.ok(way.at(-1)!.z > 28);
  let [at, height] = [from as Point, terrain.heightAt(from)];
  for (const to of way) { const steps = Math.ceil(far(at, to) / 0.2); for (let i = 1; i <= steps; i++) { const now = terrain.heightAt({ x: at.x + ((to.x - at.x) * i) / steps, z: at.z + ((to.z - at.z) * i) / steps }); assert.ok(Math.abs(now - height) < 0.2, `a step of ${(now - height).toFixed(2)} m`); height = now; } at = to; }
});
test("a way is found quickly, and is not much longer than it has to be", () => {
  const [from, to] = [{ x: 30, z: 2 }, { x: 30, z: streetZ(1) + 2 }];
  assert.ok(lengthOf(from, terrain.wayTo(from, to)) < 2 * (LENGTH / 2) + 30);
  const quickest = Math.min(...[1, 2, 3, 4].map(() => { const at = performance.now(); createTerrain(6).wayTo({ x: -38, z: 0 }, { x: 60, z: streetZ(5) }); return performance.now() - at; }));
  assert.ok(quickest < 250, `${quickest.toFixed(0)} ms`);
});
test("the mountain stands on dry land that does not change, however many streets there are", () => {
  for (const streets of [1, 3, 9]) { const edge = lawnEdgeOf(streets); mountainFaces((corners) => { for (const [x, z, y] of corners) assert.ok(y <= 0 || edge(x, z) < 0, `${x}, ${z} with ${streets} streets`); }); }
});
test("the way up the mountain climbs all the way without a jump, and the map leads to its beginning", () => {
  const { arrival } = OUTSKIRTS.riser;
  assert.ok(far(terrain.wayTo({ x: 28, z: 1 }, arrival).at(-1)!, arrival) < 0.1);
  const top = PLACES.find(({ id }) => id === "bobble")!.spot;
  let at: Point = arrival;
  for (const to of terrain.wayTo(arrival, top)) {
    const steps = Math.ceil(far(at, to) / 0.1);
    for (let i = 1; i <= steps; i++) {
      const [before, now] = [i - 1, i].map((step) => ({ x: at.x + ((to.x - at.x) * step) / steps, z: at.z + ((to.z - at.z) * step) / steps })) as [Point, Point];
      assert.ok(Math.abs(terrain.heightAt(now) - terrain.heightAt(before)) < 0.12, `${now.x.toFixed(1)}, ${now.z.toFixed(1)}`);
      assert.equal(terrain.slideAt(now), undefined, "taken down again");
    }
    at = to;
  }
  assert.ok(terrain.heightAt(at) > 21);
});
test("a scene can be played near wherever somebody walks", () => {
  for (const at of [
    { x: 20, z: 2 }, { x: 20, z: streetZ(1) + 2 }, { x: 20, z: streetZ(2) + 2 }, { x: -25, z: 0 },
    /** The lawn, the beach, the end of the pier, beside the first and the last house, and the same on the next street. */
    { x: 20, z: 12 }, { x: 30, z: 22 }, { x: -20, z: 20 }, { x: 49, z: 34 }, { x: -3, z: 1 }, { x: LENGTH + 9, z: 3 }, { x: LENGTH + 9, z: 14 }, { x: -9, z: streetZ(1) }, { x: LENGTH + 9, z: streetZ(1) + 3 },
  ]) assert.ok(far(kept(at), at) < 0.01, `${at.x}, ${at.z}: ${JSON.stringify(roadOf(at))}`);
  assert.ok(terrain.isOpen(kept({ x: 20, z: 17 })));
});
