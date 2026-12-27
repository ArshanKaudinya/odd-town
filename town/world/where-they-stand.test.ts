import assert from "node:assert/strict";
import { test } from "node:test";
import { HOUR } from "../src/clock.ts";
import type { TownEvent } from "../src/events.ts";
import { RESIDENTS } from "../src/residents.ts";
import { eventsFrom, type StoredEvent } from "../src/stored.ts";
import { inTheOpen, LENGTH, workspotOf } from "../src/street.ts";
import { openTown, readTown, runTown, scenesAt, type TownState } from "../src/town.ts";
import { roadOf, streetZ } from "./map.ts";
import { placesIn, stage } from "./staging.ts";
import { createTerrain, type Point } from "./terrain.ts";

const NOON = 12 * HOUR;
const terrain = createTerrain(3);
const somebody = (id: string, home: string) => ({ ...RESIDENTS[1]!, id, name: id, home, work: home, wakes: 0, sleeps: 24, look: { ...RESIDENTS[1]!.look, id } });
const arrivals = [["ann", "plot-1-0"], ["ben", "plot-1-1"]].map(([id, home], i): TownEvent => ({ id: `in-${id}`, at: NOON - 700 + i, kind: "arrival", resident: somebody(id!, home!) }));
const town = runTown(openTown(), NOON, arrivals);
const LEFT = NOON + 0.1;
/** As the server stores it and every page reads it. */
const orderedAt = (order: { readonly do: string; readonly [key: string]: unknown }, stood: Readonly<Record<string, Point>>): TownState => {
  const stored: StoredEvent = { id: "asked", at: NOON + 0.5, done: { kind: "order", who: "ann", order, stood: Object.entries(stood).map(([who, at]) => ({ who, ...roadOf(at), left: LEFT })) } };
  return runTown(town, NOON + 1, eventsFrom([stored], ["ann", "ben"]));
};
const sceneOf = (state: TownState) => { const scene = state.log.findLast(({ by }) => by === "ann"); assert.ok(scene, "nothing is played"); return scene; };
const seenAt = (state: TownState, time: number, who: string) => stage(state, time, placesIn(state, time), scenesAt(state, time), () => true, new Map(), terrain).people.find(({ id }) => id === who)!.pose;
const off = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);

const SPOTS: Readonly<Record<string, Point>> = {
  "the road": { x: 30, z: 2 }, "the lawn": { x: 20, z: 12 }, "the beach": { x: 30, z: 22 }, "the beach before the square": { x: -20, z: 20 }, "the pier": { x: 49, z: 34 },
  "beside the first house": { x: -3, z: 1 }, "past the last house": { x: LENGTH + 8, z: 3 }, "the lawn past the last house": { x: LENGTH + 8, z: 13 }, "a corner of the next street": { x: -8, z: streetZ(1) + 1 }, "the next street": { x: 20, z: streetZ(1) + 2 },
  "the foot of the mountain": { x: -52, z: -23.6 }, "halfway up the mountain": { x: -53.2, z: -37.9 }, "a bend in the path": { x: -39.6, z: -42 }, "the top of the mountain": { x: -50.4, z: -54.6 },
};
for (const [name, at] of Object.entries(SPOTS)) {
  test(`what somebody does on their own is done where they stand: ${name}`, () => {
    assert.ok(terrain.isOpen(at), "nobody can stand there");
    for (const deed of ["worm", "bow"]) {
      const state = orderedAt({ do: "deed", deed }, { ann: at });
      const { from, until } = sceneOf(state);
      assert.ok(from < NOON + 1.5, "it takes too long to begin");
      for (const time of [from + 0.05, (from + until) / 2, until - 0.05]) assert.ok(off(seenAt(state, time, "ann"), at) < 1.3, `${deed} is done ${off(seenAt(state, time, "ann"), at).toFixed(1)} m away`);
    }
  });
  test(`two people do something together where they stand: ${name}`, () => {
    const beside = terrain.settle({ x: at.x + 1.3, z: at.z });
    const state = orderedAt({ do: "deed", deed: "high-five", other: "ben" }, { ann: at, ben: beside });
    const { from, until } = sceneOf(state);
    for (const time of [from + 0.05, (from + until) / 2]) for (const [who, spot] of [["ann", at], ["ben", beside]] as const) assert.ok(off(seenAt(state, time, who), spot) < 1.6, `${who} is ${off(seenAt(state, time, who), spot).toFixed(1)} m away`);
  });
}
test("on the beach they stand on the sand, and on the pier on its planks", () => {
  for (const name of ["the beach", "the pier"]) {
    const at = SPOTS[name]!;
    const state = orderedAt({ do: "deed", deed: "bow" }, { ann: at });
    const pose = seenAt(state, sceneOf(state).from + 0.6, "ann");
    assert.ok(Math.abs(pose.y - terrain.heightAt(pose)) < 0.25 && terrain.heightAt(at) < -0.1, `${name}: ${pose.y.toFixed(2)} on ground at ${terrain.heightAt(pose).toFixed(2)}`);
  }
});
test("up the mountain they stand on its ground, and so does everybody else there", () => {
  for (const name of ["halfway up the mountain", "the top of the mountain"]) {
    const at = SPOTS[name]!;
    const beside = terrain.settle({ x: at.x + 1.3, z: at.z });
    const state = orderedAt({ do: "deed", deed: "high-five", other: "ben" }, { ann: at, ben: beside });
    for (const who of ["ann", "ben"]) { const pose = seenAt(state, sceneOf(state).from + 0.6, who); assert.ok(terrain.heightAt(pose) > 9 && Math.abs(pose.y - terrain.heightAt(pose)) < 0.35, `${who}, ${name}: ${pose.y.toFixed(2)} on ground at ${terrain.heightAt(pose).toFixed(2)}`); }
  }
});
test("nobody can say that they stand out at sea or nowhere", () => {
  const state = orderedAt({ do: "deed", deed: "bow" }, { ann: SPOTS["the beach"]! });
  assert.equal(sceneOf(state).beside, 0);
  assert.deepEqual(readTown(JSON.stringify(state)).log.at(-1)!.beside, state.log.at(-1)!.beside);
  const [far] = eventsFrom([{ id: "a", at: 1, done: { kind: "order", who: "ann", order: { do: "go" }, stood: [{ who: "ann", x: 1e9, z: -1e9, beside: 0, left: 0 }] } }]) as readonly Extract<TownEvent, { kind: "order" }>[];
  assert.ok(far!.stood![0]!.x < 200 && far!.stood![0]!.z > -100);
});
test("whoever talks to Dot at work does so in front of the counter", () => {
  const { x, z } = workspotOf("stand");
  assert.deepEqual(inTheOpen({ x: x + 0.6, z, inside: false }), { x, z: 0.6, inside: false });
  assert.deepEqual(inTheOpen({ x: x + 3, z, inside: false }), { x: x + 3, z, inside: false });
});
