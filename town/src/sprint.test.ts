import assert from "node:assert/strict";
import { test } from "node:test";
import { inTurn, type TownEvent } from "./events.ts";
import { FASTEST } from "./footing.ts";
import { FASTEST_PACE } from "./shop.ts";
import { lifeOf, POCKET_MONEY } from "./lives.ts";
import { RESIDENTS, type Resident } from "./residents.ts";
import { COUNTDOWN, GIVEN_UP_AFTER, isPossible, PAYS_BETTER, PAYS_FIRST, PAYS_RECORD, ran, recordsIn, TRACK, type Sprint } from "./sprint.ts";
import { openTown, runTown } from "./town.ts";

const newcomer = (id: string, plot: number): Resident => ({ ...RESIDENTS[1]!, id, name: id, look: { ...RESIDENTS[1]!.look, id, garments: [] }, home: `plot-1-${plot}` });
const moved = (...ids: string[]) => ids.map((id, i): TownEvent => ({ id: `in-${id}`, at: 50 + i, kind: "arrival", resident: newcomer(id, i) }));
const finished = (id: string, who: string, at: number, seconds: number): TownEvent => ({ id, at, kind: "order", who, order: { do: "sprint", seconds } });

/** Somebody who runs to the flag and back at one pace. */
const run = (pace: number, { up = 0, turnsAt = TRACK.flag }: { readonly up?: number; readonly turnsAt?: number } = {}) => {
  let sprint: Sprint = { phase: "counting", startsAt: COUNTDOWN };
  let [x, way] = [TRACK.line as number, 1];
  for (let time = 0; time < 200 && sprint.phase !== "done" && sprint.phase !== "off"; time += 1 / 60) {
    if (time > COUNTDOWN) { x += way * pace / 60; if (x >= turnsAt) way = -1; }
    sprint = ran(sprint, { x, z: TRACK.z, up, isBusy: false }, time);
  }
  return sprint;
};

test("whoever runs to the flag and back is told how long it took", () => {
  const sprint = run(FASTEST);
  assert.equal(sprint.phase, "done");
  if (sprint.phase === "done") { assert.ok(sprint.seconds > 14 && sprint.seconds < 16, String(sprint.seconds)); assert.ok(isPossible(sprint.seconds)); }
});
test("the fastest there is counts, and what nobody can do does not", () => {
  const sprint = run(FASTEST * FASTEST_PACE);
  assert.ok(sprint.phase === "done" && isPossible(sprint.seconds), JSON.stringify(sprint));
  for (const seconds of [0, -3, 5, NaN, Infinity, GIVEN_UP_AFTER + 1]) assert.ok(!isPossible(seconds), String(seconds));
});
test("whoever comes to the line is counted in, and whoever leaves it too early is counted in again", () => {
  const on = (x: number, z: number = TRACK.z) => ({ x, z, up: 0, isBusy: false });
  assert.equal(ran({ phase: "waiting" }, on(TRACK.line, TRACK.z + 6), 10).phase, "waiting");
  const counting = ran({ phase: "waiting" }, on(TRACK.line - 0.5), 10);
  assert.deepEqual(counting, { phase: "counting", startsAt: 10 + COUNTDOWN });
  const early = ran(counting, on(TRACK.line + 3), 12);
  assert.deepEqual(early, { phase: "waiting", isEarly: true });
  assert.equal(ran(early, on(TRACK.line), 14).phase, "counting");
});
test("nobody finishes who flies, who turns round early, or who strolls off", () => {
  assert.equal(run(FASTEST, { up: 3 }).phase, "off");
  assert.notEqual(run(FASTEST, { turnsAt: 40 }).phase, "done");
  assert.equal(run(0.5).phase, "off");
  assert.equal(ran({ phase: "out", startsAt: 0 }, { x: 20, z: TRACK.z, up: 0, isBusy: true }, 4).phase, "off");
});
test("the town keeps everybody's best, and pays for the first race, for a better one and for taking the record", () => {
  const town = runTown(openTown(), 1000, inTurn([...moved("ann", "bob"), finished("a", "ann", 100, 17), finished("b", "ann", 200, 18), finished("c", "bob", 300, 16), finished("d", "bob", 400, 15.5)]));
  assert.deepEqual(recordsIn(town), [{ who: "bob", seconds: 15.5 }, { who: "ann", seconds: 17 }]);
  assert.equal(lifeOf(town, "ann").coins, POCKET_MONEY + PAYS_FIRST + PAYS_RECORD);
  assert.equal(lifeOf(town, "bob").coins, POCKET_MONEY + PAYS_FIRST + PAYS_RECORD + PAYS_BETTER);
  assert.ok(town.notes.some(({ told }) => told === "bob ran to the flag and back in 16.0 seconds, faster than anybody before"));
});
test("a race that cannot have been run changes nothing", () => {
  const before = inTurn(moved("ann"));
  const without = runTown(openTown(), 1000, before).lives;
  /** The third is as fast as skates, which she does not have. */
  for (const seconds of [2, 16.05, 11]) assert.deepEqual(runTown(openTown(), 1000, inTurn([...before, finished("a", "ann", 100, seconds)])).lives, without, String(seconds));
});
test("nobody can have run twice in less time than it takes", () => {
  const town = runTown(openTown(), 1000, inTurn([...moved("ann"), finished("a", "ann", 100, 30), finished("b", "ann", 101, 29), finished("c", "ann", 102, 28)]));
  assert.equal(lifeOf(town, "ann").sprint?.seconds, 30);
});
