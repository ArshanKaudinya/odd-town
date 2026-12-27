import assert from "node:assert/strict";
import { test } from "node:test";
import { SLIDE, slideAt } from "../src/mountain.ts";
import { createTerrain } from "../world/terrain.ts";
import { createWalker, turnedTo } from "./walker.ts";

const terrain = createTerrain(3);
const DT = 1 / 60;
/** Every picture of so many seconds. */
const walk = (walker: ReturnType<typeof createWalker>, seconds: number, wish?: (time: number) => { readonly x: number; readonly z: number } | undefined) => Array.from({ length: Math.round(seconds / DT) }, (_, i) => { { const to = wish?.(i * DT); walker.step(to && { ...to, runs: false }, DT, terrain); }; return walker.now(); });

test("they get going and come to a stop softly", () => {
  const walker = createWalker({ x: 20, z: 2 }, Math.PI / 2);
  const speeds = walk(walker, 1.6, (time) => (time < 1 ? { x: 1, z: 0 } : undefined)).map(({ vx, vz }) => Math.hypot(vx, vz));
  speeds.slice(1).forEach((one, i) => assert.ok(Math.abs(one - speeds[i]!) < 0.35, `a jerk of ${(one - speeds[i]!).toFixed(2)} m/s`));
  assert.ok(Math.max(...speeds) > 3 && speeds.at(-1) === 0);
});
test("a change of keys is a curve and never a corner", () => {
  for (const second of [{ x: 0, z: 1 }, { x: -1, z: 0 }, { x: -0.7, z: -0.7 }]) {
    const walker = createWalker({ x: 30, z: 3 }, Math.PI / 2);
    const pictures = walk(walker, 1.6, (time) => (time < 0.6 ? { x: 1, z: 0 } : second));
    pictures.slice(1).forEach((one, i) => assert.ok(Math.abs(turnedTo(pictures[i]!.heading, one.heading)) < 0.15, "too sharp"));
    assert.ok(Math.abs(turnedTo(pictures.at(-1)!.heading, Math.atan2(second.x, second.z))) < 0.05, "never got round");
  }
});
test("whoever steps onto the slide goes down it to the lawn by themselves, faster than anybody runs, and can walk on from there", () => {
  const walker = createWalker({ x: -47.6, z: -55.2 }, Math.PI / 2);
  walk(walker, 0.8, () => ({ x: 1, z: 0 }));
  const pictures = walk(walker, 8);
  const quickest = Math.max(...pictures.map(({ vx, vz }) => Math.hypot(vx, vz)));
  assert.ok(quickest > 9 && quickest < 20, `${quickest.toFixed(1)} m/s`);
  pictures.slice(1).forEach((one, i) => assert.ok(Math.hypot(one.x - pictures[i]!.x, one.z - pictures[i]!.z) < 0.35, "jumped"));
  const last = pictures.at(-1)!;
  assert.ok(terrain.heightAt(last) < 0.1 && last.vx === 0 && last.vz === 0, `ends at ${last.x.toFixed(1)}, ${last.z.toFixed(1)}`);
  walk(walker, 1, () => ({ x: -1, z: 0 }));
  assert.ok(walker.now().x < last.x - 2);
});
test("whoever comes onto the slide over its edge is not thrown to the middle", () => {
  const on = slideAt({ x: SLIDE[8]![0], z: SLIDE[8]![1] })!;
  const edge = [1.1, 1, 0.9, 0.8].map((aside) => ({ x: on.x - on.dz * aside, z: on.z + on.dx * aside })).find((at) => slideAt(at))!;
  const walker = createWalker(edge, 0);
  const [first] = walk(walker, DT);
  assert.ok(Math.hypot(first!.x - edge.x, first!.z - edge.z) < 0.1);
});
test("they slide along a wall instead of stopping at it", () => {
  const walker = createWalker({ x: 20, z: 0 });
  const pictures = walk(walker, 2, () => ({ x: 0.7, z: -0.7 }));
  assert.ok(pictures.at(-1)!.x > 23.5, `only got to ${pictures.at(-1)!.x}`);
  for (const at of pictures) assert.ok(terrain.isOpen(at));
});
test("they find their way round the houses and stop where they were sent", () => {
  const [from, to] = [{ x: 50, z: 1 }, { x: 50, z: -16 }];
  const walker = createWalker(from);
  walker.follow(terrain.wayTo(from, to));
  const pictures = walk(walker, 16);
  const last = pictures.at(-1)!;
  assert.ok(Math.hypot(last.x - to.x, last.z - to.z) < 0.15, `${last.x}, ${last.z}`);
  assert.equal(walker.isUnderWay(), false);
  assert.equal(Math.hypot(last.vx, last.vz), 0);
});
test("a key takes over from a walk to somewhere", () => {
  const walker = createWalker({ x: 20, z: 2 });
  walker.follow([{ x: 40, z: 2 }]);
  walk(walker, 0.5);
  walk(walker, 0.1, () => ({ x: -1, z: 0 }));
  assert.equal(walker.isUnderWay(), false);
});
test("they stop where they are expected to", () => {
  const walker = createWalker({ x: 20, z: 3 }, Math.PI / 2);
  walk(walker, 1.5, () => ({ x: 1, z: 0 }));
  const { x } = walker.stopsAt();
  walk(walker, 1);
  assert.ok(Math.abs(walker.now().x - x) < 0.08, `${Math.abs(walker.now().x - x).toFixed(2)} m off`);
});
