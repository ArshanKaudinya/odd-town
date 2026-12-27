import assert from "node:assert/strict";
import { test } from "node:test";
import { isAtTheMountain, isSnowy, mountainFaces, mountainHeight, NIGHTCAP, offThePath, PATH_HALF, PATH_UP, SLIDE, SLIDE_HALF, slideAt, standsOnMountain, WAY_THERE, type Bend } from "./mountain.ts";
import { LENGTH, LOTS, OUTSKIRTS, SQUARE } from "./street.ts";

const alongside = (line: readonly Bend[], visit: (at: { x: number; z: number }, next: { x: number; z: number }) => void) => line.slice(1).forEach(([x, z], i) => visit({ x: line[i]![0], z: line[i]![1] }, { x, z }));

test("the ground is a mountain where one lies, and level everywhere else", () => {
  assert.ok(mountainHeight({ x: -50.4, z: -55.2 }) > 20);
  assert.equal(mountainHeight(OUTSKIRTS.riser.arrival), 0);
  for (const { x } of LOTS) assert.equal(mountainHeight({ x, z: 0 }), 0);
  for (let x = SQUARE.left; x <= LENGTH; x += 1.7) for (let z = SQUARE.back; z < 9; z += 1.3) assert.equal(mountainHeight({ x, z }), 0, `${x}, ${z}`);
});
test("the ground has no step in it, not even where the mountain begins", () => {
  for (let x = -90; x < -15; x += 0.37) for (let z = -84; z < -8; z += 0.41) {
    const [here, next] = [mountainHeight({ x, z }), mountainHeight({ x: x + 0.02, z: z + 0.02 })];
    assert.ok(Math.abs(here - next) < 0.35, `${x.toFixed(2)}, ${z.toFixed(2)}: from ${here.toFixed(2)} to ${next.toFixed(2)}`);
  }
});
test("the path goes from the square to the top, and is never steep", () => {
  assert.ok(mountainHeight({ x: PATH_UP.at(-1)!.at(-1)![0], z: PATH_UP.at(-1)!.at(-1)![1] }) > 21.5);
  for (const line of [WAY_THERE, ...PATH_UP]) alongside(line, (from, to) => {
    const steep = Math.abs(mountainHeight(to) - mountainHeight(from)) / Math.hypot(to.x - from.x, to.z - from.z);
    assert.ok(steep < 0.5, `${steep.toFixed(2)} at ${from.x.toFixed(1)}, ${from.z.toFixed(1)}`);
  });
});
test("the path is as level from one side to the other as a path is", () => {
  for (const line of PATH_UP) alongside(line.slice(2, -2), (from, to) => {
    const long = Math.hypot(to.x - from.x, to.z - from.z);
    const [dx, dz] = [(to.x - from.x) / long, (to.z - from.z) / long];
    const [left, right] = [-1, 1].map((side) => mountainHeight({ x: from.x - dz * side, z: from.z + dx * side })) as [number, number];
    assert.ok(Math.abs(left - right) < 0.75, `${Math.abs(left - right).toFixed(2)} at ${from.x.toFixed(1)}, ${from.z.toFixed(1)}`);
  });
});
test("the slide goes down all the way, and lets go of everybody at the end", () => {
  alongside(SLIDE, (from, to) => assert.ok(mountainHeight(to) < mountainHeight(from) + 0.01, `up at ${to.x.toFixed(1)}, ${to.z.toFixed(1)}`));
  const [middle, end] = [SLIDE[Math.floor(SLIDE.length / 2)]!, SLIDE.at(-1)!];
  assert.ok(slideAt({ x: middle[0], z: middle[1] })!.drops > 0.2);
  assert.equal(slideAt({ x: end[0], z: end[1] }), undefined);
  assert.ok(mountainHeight({ x: end[0], z: end[1] }) < 0.1);
});
test("nobody who goes up on foot is taken down the slide", () => {
  for (const line of PATH_UP) for (const [x, z] of line) assert.equal(slideAt({ x, z }), undefined, `${x.toFixed(1)}, ${z.toFixed(1)}`);
});
test("whoever is in the rocks is put on the path, the slide or a ledge, and stays there", () => {
  const isBesideTheSlide = (at: { x: number; z: number }) => SLIDE.some(([x, z]) => Math.hypot(at.x - x, at.z - z) < SLIDE_HALF + 0.6);
  for (let x = -80; x < -25; x += 1.9) for (let z = -72; z < -24; z += 1.7) {
    const at = standsOnMountain({ x, z });
    const again = standsOnMountain(at);
    assert.ok(Math.hypot(again.x - at.x, again.z - at.z) < 0.01, `${x}, ${z}`);
    assert.ok(offThePath(at) < PATH_HALF || isBesideTheSlide(at) || mountainHeight(at) < 0.5, `${x}, ${z} is put at ${at.x.toFixed(1)}, ${at.z.toFixed(1)}`);
  }
});
test("what is drawn is the ground that people stand on", () => {
  mountainFaces((corners) => {
    const [x, z, y] = [0, 1, 2].map((axis) => (corners[0][axis]! + corners[1][axis]! + corners[2][axis]!) / 3) as unknown as Bend;
    if (corners.every((one) => one[2] > 0)) assert.ok(Math.abs(mountainHeight({ x, z }) - y) < 1e-3, `${x}, ${z}`);
  });
});
test("there is snow at the top and none at the foot, and hardly any of the mountain reaches out of its own land", () => {
  assert.equal(isSnowy({ x: -50.4, z: -55.2 }), true);
  assert.equal(isSnowy({ x: -56, z: -29.8 }), false);
  assert.ok(isAtTheMountain(NIGHTCAP));
  mountainFaces((corners) => { for (const [x, z] of corners) assert.ok(Math.hypot(x - OUTSKIRTS.riser.x, z - OUTSKIRTS.riser.z) < OUTSKIRTS.riser.radius + 4, `${x}, ${z}`); });
});
