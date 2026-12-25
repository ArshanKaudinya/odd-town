import assert from "node:assert/strict";
import { test } from "node:test";
import { createTerrain } from "../world/terrain.ts";
import { DAY } from "./clock.ts";
import { inTurn, type TownEvent } from "./events.ts";
import { lifeOf, POCKET_MONEY } from "./lives.ts";
import { RESIDENTS } from "./residents.ts";
import { HIDING_PLACES, PAYS_A_SOCK, PAYS_ALL_SOCKS, SOCKS_A_DAY, socksLeft, socksOf, socksOn } from "./socks.ts";
import { openTown, runTown } from "./town.ts";

const ANN: TownEvent = { id: "in", at: 50, kind: "arrival", resident: { ...RESIDENTS[1]!, id: "ann", name: "Ann", look: { ...RESIDENTS[1]!.look, id: "ann" }, home: "plot-1-3" } };
const sock = (at: number, nth: number, day = 0): TownEvent => ({ id: `s${at}`, at, kind: "order", who: "ann", order: { do: "sock", day, nth } });

test("every hiding place can be walked to", () => {
  const ground = createTerrain(2);
  for (const { x, z, hint } of HIDING_PLACES) {
    const near = ground.settle({ x, z });
    assert.ok(Math.hypot(near.x - x, near.z - z) < 0.02, `${hint} (${x}, ${z}) is inside something, try ${near.x.toFixed(1)}, ${near.z.toFixed(1)}`);
    const last = ground.wayTo({ x: 5, z: 3 }, { x, z }).at(-1)!;
    assert.ok(Math.hypot(last.x - x, last.z - z) < 0.1, `nobody gets to: ${hint}`);
  }
});
test("there are five a day, in different places, and others the day after", () => {
  for (const day of [0, 1, 2, 30]) assert.equal(new Set(socksOn(day).map(({ hint }) => hint)).size, SOCKS_A_DAY);
  assert.notDeepEqual(socksOn(1).map(({ hint }) => hint), socksOn(2).map(({ hint }) => hint));
  assert.deepEqual(socksOn(7), socksOn(7));
});
test("each pays once, and all of them pay more", () => {
  const town = runTown(openTown(), 1000, inTurn([ANN, sock(100, 0), sock(110, 0), sock(120, 9), ...[1, 2, 3, 4].map((nth) => sock(130 + nth, nth))]));
  assert.equal(lifeOf(town, "ann").coins, POCKET_MONEY + SOCKS_A_DAY * PAYS_A_SOCK + PAYS_ALL_SOCKS);
  assert.deepEqual(socksLeft(lifeOf(town, "ann"), 1000), []);
});
test("the next day there are five again, and yesterday's cannot be picked up any more", () => {
  const town = runTown(openTown(), DAY + 200, inTurn([ANN, sock(100, 0), sock(DAY + 100, 1), sock(DAY + 110, 2, 1)]));
  assert.deepEqual(socksOf(lifeOf(town, "ann"), DAY + 200), [2]);
  assert.equal(socksLeft(lifeOf(town, "ann"), DAY + 200).length, SOCKS_A_DAY - 1);
});
