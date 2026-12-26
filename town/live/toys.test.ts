import assert from "node:assert/strict";
import { test } from "node:test";
import { isOverRoofs, risen } from "./flight.ts";
import { createToys, type User } from "./toys.ts";
import { BEAM, doorAt, DOORS } from "../src/contraptions.ts";
import { GESTURES, gestureWith, LEVELS } from "../src/footing.ts";
import { BELONGING_IDS, belongingCalled } from "../src/shop.ts";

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
/** Whoever uses something, picture by picture, for so many seconds. */
const usedFor = (seconds: number, more: (since: number) => Partial<User>) => {
  const toys = createToys();
  for (let t = 0; t < seconds; t += 1 / 60) toys.follow(100 + t, [user(t, more(t))], []);
  return toys;
};
test("everything that is held in a hand can be used, and nothing else", () => {
  for (const id of BELONGING_IDS) assert.equal(gestureWith(id) !== undefined, belongingCalled(id).toy !== undefined, id);
});
test("the beam goes round twice, and lights up whoever is near each time", () => {
  const heard: string[] = [];
  const toys = createToys((what) => heard.push(what));
  for (let t = 0; t < 6; t += 1 / 60) toys.follow(100 + t, [user(t, { toy: "pocket-lighthouse" })], [at("near", 4, 0), at("far", -BEAM.reaches - 2, 0), at("above", 0, -4, 9), at("a", 0, 0)]);
  assert.deepEqual(heard, ["beam", ...Array.from({ length: BEAM.turns }, () => "glint")]);
});
test("the beam and the sparks go along with whoever holds them, and a door does not", () => {
  const goesBy = (toy: User["toy"]) => { const [first, later] = [1, 2].map((seconds) => usedFor(seconds, (t) => ({ toy, x: t * 3 })).effects(100 + seconds)[0]!.at[0]); return later! - first!; };
  assert.ok(goesBy("pocket-lighthouse") > 2.5 && goesBy("sock-magnet") > 2.5);
  assert.equal(goesBy("pocket-door"), 0);
});
test("a biscuit crumbles, then there is a poof, and that is all for as long as they are small", () => {
  const heard: string[] = [];
  const toys = createToys((what) => heard.push(what));
  for (let t = 0; t < GESTURES.biscuit.shrinks.lasts; t += 1 / 30) toys.follow(100 + t, [user(t, { toy: "biscuits" })], []);
  assert.deepEqual(heard, ["crumbs", "poof"]);
});
test("what small people let off is as small as they are, and as low", () => {
  const [tall, small] = [1, 0.4].map((size) => usedFor(1, () => ({ toy: "sock-magnet", size })).effects(101)[0]!);
  assert.equal(small!.size, 0.4);
  assert.ok(Math.abs(small!.at[1] - tall!.at[1] * 0.4) < 1e-9);
});
test("a door grows, opens, goes over whoever opened it, closes and is gone", () => {
  const { opens, passes, closes, lasts, ahead } = DOORS.door;
  assert.ok(doorAt("door", 0).size < 0.01 && doorAt("door", lasts).size < 0.01);
  assert.ok(opens.until <= passes.from && passes.until <= closes.from);
  assert.ok(doorAt("door", passes.from).open > 0.99 && ahead[0] > 0 && ahead[1] < 0);
});
test("whoever arrives steps out of one door, however often it is told", () => {
  const toys = createToys();
  for (const time of [100, 100.1, 100.2]) toys.arrive({ id: "a", nth: 1, x: 5, y: 0, z: 2, heading: 0 }, time);
  assert.deepEqual(toys.effects(100.3).map(({ burst, at: [x] }) => [burst, x]), [["door-out", 5]]);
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
