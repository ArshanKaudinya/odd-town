import assert from "node:assert/strict";
import { test } from "node:test";
import { HOUR } from "./clock.ts";
import type { TownEvent } from "./events.ts";
import { createHistory } from "./history.ts";
import { RESIDENTS, type Resident } from "./residents.ts";
import { openTown, runTown } from "./town.ts";

const TEA_TIME = 16 * HOUR;
const BEA: Resident = { ...RESIDENTS[0]!, id: "bea", name: "Bea", home: "plot-1-3", work: "plot-1-3" };
const ARRIVES: TownEvent = { id: "in", at: TEA_TIME + 20, kind: "arrival", resident: BEA };
const at = (time: number, events: readonly TownEvent[] = []) => runTown(openTown(), time, events);

test("looking back moment by moment shows the same as looking there at once", () => {
  const history = createHistory();
  history.at(TEA_TIME);
  for (let time = TEA_TIME - 1500; time < TEA_TIME - 1400; time += 0.5) history.at(time);
  assert.deepEqual(history.at(TEA_TIME - 1400).log, at(TEA_TIME - 1400).log);
  assert.deepEqual(history.at(TEA_TIME - 1450).log, at(TEA_TIME - 1450).log);
});
test("something new in the past changes what is seen when looking back", () => {
  const history = createHistory();
  history.at(TEA_TIME + 100);
  history.at(TEA_TIME + 50);
  history.know([ARRIVES]);
  assert.ok(history.at(TEA_TIME + 51).settlers.some(({ id }) => id === "bea"));
});
test("a forecast that is worked out bit by bit comes to the same", () => {
  const history = createHistory();
  assert.deepEqual(history.ahead(TEA_TIME, TEA_TIME + 600).log, at(TEA_TIME + 600).log);
  for (let time = TEA_TIME; time < TEA_TIME + 60; time += 1) history.ahead(time, TEA_TIME + 900);
  assert.deepEqual(history.ahead(TEA_TIME + 60, TEA_TIME + 900).log, at(TEA_TIME + 900).log);
});
test("until a new forecast is done, the old one is still there", () => {
  const history = createHistory();
  const before = history.ahead(TEA_TIME, TEA_TIME + 600);
  history.know([ARRIVES]);
  assert.equal(history.ahead(TEA_TIME + 1, TEA_TIME + 600), before);
  for (let i = 0; i < 200; i++) history.ahead(TEA_TIME + 1, TEA_TIME + 600);
  assert.deepEqual(history.ahead(TEA_TIME + 1, TEA_TIME + 600).log, at(TEA_TIME + 600, [ARRIVES]).log);
});
