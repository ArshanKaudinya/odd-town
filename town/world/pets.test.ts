import assert from "node:assert/strict";
import { test } from "node:test";
import { besideThem, trotted, type Pet } from "./pets.ts";

const FRAME = 1 / 60;
const at = (x: number, z = 0, up = 0) => ({ x, z, yaw: 0, up });
/** With whoever it belongs to going at so many metres a second. */
const walked = (pet: Pet, speed: number, seconds: number, from = 0) => {
  let [now, x, furthest, fastest] = [pet, from, 0, 0];
  for (let i = 0; i < seconds / FRAME; i++) {
    x += speed * FRAME;
    const next = trotted(now, at(x), FRAME);
    fastest = Math.max(fastest, Math.hypot(next.x - now.x, next.z - now.z) / FRAME);
    now = next;
    furthest = Math.max(furthest, Math.hypot(now.x - x, now.z));
  }
  return { pet: now, x, furthest, fastest };
};

test("a puppy keeps up with whoever walks, runs or skates, and never jumps", () => {
  for (const speed of [2.5, 7.6, 12]) {
    const { furthest, fastest } = walked(besideThem(at(0)), speed, 6);
    assert.ok(furthest < 6, `${furthest.toFixed(1)} m behind at ${speed}`);
    assert.ok(fastest < 18.1, `${fastest.toFixed(1)} m a second at ${speed}`);
  }
});
test("it stops beside them without running into them, and stays there", () => {
  const { pet, x } = walked(besideThem(at(0)), 5, 3);
  const { pet: rested } = walked(pet, 0, 3, x);
  const away = Math.hypot(rested.x - x, rested.z);
  assert.ok(away > 0.9 && away < 1.7, `${away.toFixed(2)} m`);
  assert.ok(rested.stoodFor > 1.4 && rested.speed < 0.01);
  assert.deepEqual([walked(rested, 0, 1, x).pet.x, walked(rested, 0, 1, x).pet.z], [rested.x, rested.z]);
});
test("it goes up with whoever flies, comes down again, and is simply there when they are far away", () => {
  let pet = besideThem(at(0));
  for (let i = 0; i < 180; i++) pet = trotted(pet, at(0, 0, 9), FRAME);
  assert.ok(pet.up > 8 && pet.up < 9, `${pet.up.toFixed(1)}`);
  for (let i = 0; i < 240; i++) pet = trotted(pet, at(0, 0, 0), FRAME);
  assert.ok(pet.up < 0.05);
  assert.ok(Math.hypot(trotted(pet, at(60), FRAME).x - 60) < 1.5);
});
