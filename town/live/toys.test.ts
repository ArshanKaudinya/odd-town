import assert from "node:assert/strict";
import { test } from "node:test";
import { isOverRoofs, risen } from "./flight.ts";
import { createToys, type User } from "./toys.ts";
import { LEVELS } from "../src/footing.ts";

const user = (since: number, more: Partial<User> = {}): User => ({ id: "a", nth: 1, toy: "water-pistol", since, x: 0, y: 0, z: 0, heading: 0, ...more });
/** Everything seen while somebody uses something once. */
const used = (more: Partial<User>, bystanders: Parameters<ReturnType<typeof createToys>["follow"]>[2]) => {
  const toys = createToys();
  for (let t = 0; t < 1.1; t += 1 / 60) toys.follow(100 + t, [user(t, more)], bystanders);
  return toys;
};
const at = (id: string, x: number, z: number, y = 0) => ({ id, x, y, z });

test("a jet soaks the first one in front, and nobody behind, beside or above", () => {
  const toys = used({}, [at("first", 0, 3), at("second", 0, 5), at("behind", 0, -3), at("beside", 3, 3), at("above", 0, 2, 9), at("a", 0, 0)]);
  const wet = ["first", "second", "behind", "beside", "above", "a"].filter((id) => toys.shivering(id, 101));
  assert.deepEqual(wet, ["first"]);
  assert.equal(toys.effects(101).filter(({ burst }) => burst === "splash").length, 1);
  assert.equal(toys.effects(101).filter(({ burst }) => burst === "jet").length, 1);
});
test("whoever was soaked is dry again soon", () => {
  const toys = used({}, [at("first", 0, 3)]);
  toys.follow(104, [], []);
  assert.equal(toys.shivering("first", 104), undefined);
});
test("the other toys soak nobody and go off once", () => {
  for (const toy of ["confetti-popper", "bubble-wand", "pocket-fireworks"] as const) {
    const toys = used({ toy }, [at("first", 0, 1.5)]);
    assert.equal(toys.shivering("first", 101), undefined);
    assert.equal(toys.effects(101).length, 1);
  }
});
test("whoever flies gets to every height and back within a few seconds, without going past it", () => {
  for (const to of LEVELS) {
    let height = 0;
    for (let t = 0; t < 4; t += 1 / 60) { height = risen(height, to, 1 / 60); assert.ok(height <= to); }
    assert.ok(to - height < 0.1);
    for (let t = 0; t < 4; t += 1 / 60) { height = risen(height, 0, 1 / 60); assert.ok(height >= 0); }
    assert.ok(height < 0.1);
  }
  assert.ok(!isOverRoofs(LEVELS[0]) && isOverRoofs(LEVELS[1]));
});
