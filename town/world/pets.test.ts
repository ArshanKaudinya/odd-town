import assert from "node:assert/strict";
import { test } from "node:test";
import { besideThem, trotted, type Pet } from "./pets.ts";

const FRAME = 1 / 60;
const LEVEL = () => 0;
const at = (x: number, z = 0, up = 0) => ({ x, z, yaw: 0, ground: 0, up });
/** With whoever it belongs to going at so many metres a second. */
const walked = (pet: Pet, speed: number, seconds: number, from = 0) => {
  let [now, x, furthest, fastest] = [pet, from, 0, 0];
  for (let i = 0; i < seconds / FRAME; i++) {
    x += speed * FRAME;
    const next = trotted(now, at(x), FRAME, LEVEL);
    fastest = Math.max(fastest, Math.hypot(next.x - now.x, next.z - now.z) / FRAME);
    now = next;
    furthest = Math.max(furthest, Math.hypot(now.x - x, now.z));
  }
  return { pet: now, x, furthest, fastest };
};

test("a puppy keeps up with whoever walks, runs or skates, and never jumps", () => {
  for (const speed of [2.5, 7.6, 12]) {
    const { furthest, fastest } = walked(besideThem(at(0), LEVEL), speed, 6);
    assert.ok(furthest < 6, `${furthest.toFixed(1)} m behind at ${speed}`);
    assert.ok(fastest < 18.1, `${fastest.toFixed(1)} m a second at ${speed}`);
  }
});
test("it stops beside them without running into them, and stays there", () => {
  const { pet, x } = walked(besideThem(at(0), LEVEL), 5, 3);
  const { pet: rested } = walked(pet, 0, 3, x);
  const away = Math.hypot(rested.x - x, rested.z);
  assert.ok(away > 0.9 && away < 1.7, `${away.toFixed(2)} m`);
  assert.ok(rested.stoodFor > 1.4 && rested.speed < 0.01);
  assert.deepEqual([walked(rested, 0, 1, x).pet.x, walked(rested, 0, 1, x).pet.z], [rested.x, rested.z]);
});
test("it goes up with whoever flies, comes down again, and is simply there when they are far away", () => {
  let pet = besideThem(at(0), LEVEL);
  for (let i = 0; i < 180; i++) pet = trotted(pet, at(0, 0, 9), FRAME, LEVEL);
  assert.ok(pet.up > 8 && pet.up < 9, `${pet.up.toFixed(1)}`);
  for (let i = 0; i < 240; i++) pet = trotted(pet, at(0, 0, 0), FRAME, LEVEL);
  assert.ok(pet.up < 0.05);
  assert.ok(Math.hypot(trotted(pet, at(60), FRAME, LEVEL).x - 60) < 1.5);
});
test("on a slope it stands on the ground under its own paws, and over one it keeps its height", () => {
  const slope = ({ x }: { readonly x: number }) => x * 0.8;
  let pet = besideThem({ ...at(0), ground: 0 }, slope);
  for (let x = 0; x < 20; x += 6 * FRAME) { pet = trotted(pet, { ...at(x), ground: slope({ x }) }, FRAME, slope); assert.equal(pet.ground + pet.up, slope(pet)); }
  let [lowest, highest] = [Infinity, -Infinity];
  for (let x = 20; x < 60; x += 8 * FRAME) {
    pet = trotted(pet, { ...at(x), ground: slope({ x }), up: 60 - slope({ x }) }, FRAME, slope);
    if (x > 45) [lowest, highest] = [Math.min(lowest, pet.ground + pet.up), Math.max(highest, pet.ground + pet.up)];
  }
  assert.ok(highest - lowest < 0.5, `from ${lowest.toFixed(1)} to ${highest.toFixed(1)} m`);
});
