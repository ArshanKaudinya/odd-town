import assert from "node:assert/strict";
import { test } from "node:test";
import { HOUR, MINUTE } from "./clock.ts";
import { lifeOf } from "./lives.ts";
import { fallingOn, isCounted, looseGooseAt, OCCASIONS, occasionAt, occasionNumber, occasionsAfter, paidForCatches, type OccasionId } from "./occasions.ts";
import { openTown } from "./town.ts";

const WHO = "bea";
const firstOf = (id: OccasionId) => Array.from({ length: 12 }, (_, nth) => occasionNumber(nth)).find((one) => one.id === id)!;

test("it rains socks on every hour, for twenty minutes, and everything else gets its turn", () => {
  for (const hour of [0, 5, 77]) { assert.equal(occasionAt(hour * HOUR + 1)?.id, "shower"); assert.equal(occasionAt(hour * HOUR + OCCASIONS.shower.lasts + 1), undefined); }
  assert.deepEqual(new Set(occasionsAfter(0, 12).map(({ id }) => id)), new Set(Object.keys(OCCASIONS)));
  assert.ok(occasionsAfter(100, 3).every(({ from }, i, all) => from > 100 && (!i || from > all[i - 1]!.from)));
});
test("socks lie about for a while on every street, and none are left once it is over", () => {
  for (const stretch of [0, 3]) {
    const lying = fallingOn(stretch, 5 * MINUTE);
    assert.ok(lying.length >= 10 && new Set(lying.map(({ id }) => id)).size === lying.length);
    const later = new Map(fallingOn(stretch, 5 * MINUTE + 1).map((one) => [one.id, one]));
    assert.ok(lying.filter(({ id }) => later.has(id)).every((one) => later.get(one.id)!.x === one.x), "one of them moved");
    assert.deepEqual(fallingOn(stretch, OCCASIONS.shower.lasts + 1), []);
  }
});
test("the goose runs without jumping from one spot to another", () => {
  const { from } = firstOf("goose");
  let before = looseGooseAt(from)!;
  for (let t = 0.1; t < 130; t += 0.1) { const now = looseGooseAt(from + t)!; assert.ok(Math.hypot(now.x - before.x, now.z - before.z) < 1, `at ${t.toFixed(1)}`); before = now; }
});
test("catches pay as they add up, each once, up to fifty coins", () => {
  for (const id of ["shower", "goose"] as const) {
    const [{ nth, from }, { each, most }] = [firstOf(id), OCCASIONS[id].pays];
    const start = openTown();
    const some = paidForCatches(start, WHO, { nth, total: 2 }, from + 60)!;
    assert.equal(lifeOf(some.town, WHO).coins - lifeOf(start, WHO).coins, 2 * each);
    assert.equal(paidForCatches(some.town, WHO, { nth, total: 2 }, from + 61), undefined);
    const all = paidForCatches(some.town, WHO, { nth, total: most }, from + 90)!;
    assert.equal(lifeOf(all.town, WHO).coins - lifeOf(start, WHO).coins, 50);
    assert.ok(all.told && !some.told);
    assert.ok(!isCounted({ nth, total: most + 1 }, from + 90) && !isCounted({ nth, total: 1 }, from - 1) && !isCounted({ nth, total: 1 }, from + HOUR));
  }
  assert.ok(!isCounted({ nth: firstOf("small").nth, total: 1 }, firstOf("small").from + 1));
});
