import assert from "node:assert/strict";
import { test } from "node:test";
import { HOUR } from "../src/clock.ts";
import type { TownEvent } from "../src/events.ts";
import { RESIDENTS, type Resident } from "../src/residents.ts";
import { LENGTH } from "../src/street.ts";
import { openTown, runTown, scenesAt } from "../src/town.ts";
import { placesIn } from "../world/staging.ts";
import { createForesight, reached } from "./foresight.ts";

const person = (id: string, name: string, home: string): Resident => ({ id, name, look: { ...RESIDENTS[1]!.look, id }, job: "beekeeper", voice: "optimist", house: { style: "cottage", wall: "#f4c62f", roof: "#8a5a36", door: "#8a5a36", trim: "#fbfaf6", yard: "flowers", sign: "" }, home, work: home, want: "a quiet afternoon", known: "They keep bees.", wakes: 7, sleeps: 23 });
const BEA = person("bea", "Bea", "plot-1-3");
const NOON = 13.2 * HOUR;
/** The town hears of an order this much later. */
const NOTICE = 1.5;
const FRAME = 1 / 30;
const opened = () => {
  const events: TownEvent[] = [{ id: "in", at: NOON, kind: "arrival", resident: BEA }, { id: "first", at: NOON + 1, kind: "order", who: "bea", order: { do: "go", x: 20, z: 1 } }];
  let time = NOON + 120;
  let town = runTown(openTown(), time, events);
  let isTaking = true;
  const told: { x: number; z: number }[] = [];
  const foresight = createForesight(async (to) => { told.push(to); if (isTaking) events.push({ id: `go${told.length}`, at: time + NOTICE, kind: "order", who: "bea", order: { do: "go", ...to } }); return isTaking; });
  const frame = async () => {
    time += FRAME;
    town = runTown(town, time, events.filter(({ at }) => at > town.time));
    const scenes = scenesAt(town, time);
    const places = placesIn(town, time, scenes);
    const seen = foresight.ahead(places, scenes, "bea", time).places.find(({ resident }) => resident.id === "bea")!;
    await Promise.resolve();
    return { seen, known: places.find(({ resident }) => resident.id === "bea")! };
  };
  return { foresight, told, frame, now: () => time, refuse: () => { isTaking = false; } };
};
type Opened = ReturnType<typeof opened>;
const runFor = async ({ frame }: Opened, seconds: number, each?: (one: Awaited<ReturnType<Opened["frame"]>>) => void) => { let last = await frame(); for (let t = 0; t < seconds; t += FRAME) { last = await frame(); each?.(last); } return last; };

test("whoever presses the ground is off at once, and ends up where the town has them", async () => {
  const one = opened();
  const { seen: before } = await one.frame();
  one.foresight.walkTo({ x: 27, z: 3 }, one.now());
  const { seen, known } = await runFor(one, 0.5);
  assert.ok(Math.hypot(seen.spot.x - before.spot.x, seen.spot.z - before.spot.z) > 1.2);
  assert.deepEqual(known.spot, before.spot);
  let last = seen.spot;
  const { seen: after, known: there } = await runFor(one, 8, ({ seen: { spot } }) => { assert.ok(Math.hypot(spot.x - last.x, spot.z - last.z) < 0.3, "jumped"); last = spot; });
  assert.deepEqual(after, there);
  assert.deepEqual(after.spot, { x: 27, z: 3, inside: false });
  assert.equal(one.told.length, 1);
});

test("a held key goes on for as long as it is held, stops when let go, and tells the town little", async () => {
  const one = opened();
  await one.frame();
  for (let t = 0; t < 9; t += FRAME) { one.foresight.steer({ x: 1, z: 0 }, one.now()); await one.frame(); }
  one.foresight.steer(undefined, one.now());
  const { seen } = await one.frame();
  assert.ok(seen.spot.x > 48 && seen.spot.x < 53, `at ${seen.spot.x}`);
  assert.equal(seen.walking, undefined);
  assert.ok(one.told.length <= 4, `${one.told.length} orders`);
  const { seen: after, known } = await runFor(one, 7);
  assert.ok(Math.abs(after.spot.x - seen.spot.x) < 0.2);
  assert.deepEqual(after, known);
});

test("the edge of the road is followed, not run into", () => {
  assert.deepEqual(reached({ x: 20, z: 6 }, { x: 0.7, z: 0.7 }), { x: 42, z: 6, inside: false });
  const { x, z } = reached({ x: 20, z: 2 }, { x: 0.8, z: 0.6 });
  assert.ok(Math.abs(x - (20 + (4 / 0.6) * 0.8)) < 1e-6 && z === 6);
  assert.equal(reached({ x: 20, z: 6 }, { x: 0, z: 1 }).x, 20);
  assert.ok(reached({ x: LENGTH - 2, z: 0 }, { x: 1, z: 0 }).x > LENGTH + 7);
});

test("what the town does not take is taken back", async () => {
  const one = opened();
  const { seen: before } = await one.frame();
  one.refuse();
  one.foresight.walkTo({ x: 30, z: 2 }, one.now());
  const { seen } = await runFor(one, 0.2);
  assert.deepEqual(seen.spot, before.spot);
});
