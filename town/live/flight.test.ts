import assert from "node:assert/strict";
import { test } from "node:test";
import { chanceFor } from "../src/chance.ts";
import { CEILING, type Footing, type KnownFooting } from "../src/footing.ts";
import { HOUR } from "../src/clock.ts";
import type { TownEvent } from "../src/events.ts";
import { lifeOf } from "../src/lives.ts";
import { RESIDENTS } from "../src/residents.ts";
import { OUTSKIRTS, SQUARE } from "../src/street.ts";
import { openTown, runTown, type TownState } from "../src/town.ts";
import { onMap } from "../world/map.ts";
import { createSkyline } from "../world/skyline.ts";
import { airOver, createTerrain, type Point } from "../world/terrain.ts";
import { createCompany } from "./company.ts";
import { restsAt, soar, type Loft } from "./flight.ts";

const DT = 1 / 60;
const AT_NOON = 12 * HOUR;
const flyer = (id: string, home: string) => ({ ...RESIDENTS[1]!, id, name: id, home, work: home, wakes: 0, sleeps: 24, look: { ...RESIDENTS[1]!.look, id, garments: [{ kind: "wings" as const, color: "#ffffff" as const }] } });
const settled = runTown(openTown(), AT_NOON, [["ann", "plot-1-0"], ["ben", "plot-1-1"]].map(([id, home], i): TownEvent => ({ id: `in-${id}`, at: AT_NOON - 700 + i, kind: "arrival", resident: flyer(id!, home!) })));
const winged: TownState = { ...settled, lives: { ...settled.lives, ...Object.fromEntries(["ann", "ben"].map((id) => [id, { ...lifeOf(settled, id), owns: ["wings"] as const }])) } };
const terrain = createTerrain(3);
const clearance = createSkyline(3, terrain);

/** Ann flies about, and Ben sees it as soon as he hears of it. */
const flight = (from?: Point) => {
  let time = AT_NOON;
  const said: { readonly at: number; readonly footing: Footing }[] = [];
  const [ann, ben] = ["ann", "ben"].map((own) => { const company = createCompany({ page: own, tell: async (footing) => { if (own === "ann") said.push({ at: time, footing }); }, keep: () => {} }); company.setOwn(own); company.setWatchers(2); return company; }) as [ReturnType<typeof createCompany>, ReturnType<typeof createCompany>];
  const seen: { readonly x: number; readonly z: number; readonly height: number }[] = [];
  const heights: number[] = [];
  const known = (who: string, at: number, footing: Footing): KnownFooting => ({ who, page: who, at, ...footing });
  const goOn = async (seconds: number, wish?: { readonly x: number; readonly z: number; readonly runs: boolean }) => {
    for (let t = 0; t < seconds; t += DT) {
      time += DT;
      const at = ann.ownSpot();
      if (at) ann.learn([known("ben", time, { x: at.x + 6, z: at.z, vx: 0, vz: 0, heading: 0, left: 0 })]);
      ann.next({ town: winged, time, seconds: DT, wish });
      await new Promise((done) => setImmediate(done));
      const heard = said.findLast((one) => one.at < time - 0.12);
      if (heard) ben.learn([known("ann", heard.at, heard.footing)]);
      const one = ben.next({ town: winged, time, seconds: DT }).strollers.get("ann");
      if (one) seen.push({ x: one.x, z: one.z, height: one.y + one.up });
      heights.push(ann.ownHeight());
    }
  };
  const press = async (way: 1 | -1, seconds: number, wish?: { readonly x: number; readonly z: number; readonly runs: boolean }) => { ann.climb(way, time); await goOn(seconds, wish); ann.climb(0, time); };
  const put = async (at: Point) => { await goOn(DT); ann.appearAt(at, time); await goOn(0.5); };
  return { ann, said, seen, heights, goOn, press, put, start: () => put(from ?? { x: 20, z: 2 }), now: () => time };
};
const altitudeOf = (company: ReturnType<typeof createCompany>) => company.ownHeight() + terrain.heightAt(company.ownSpot()!);

test("one press takes them over the roofs, where they stay", async () => {
  const { ann, start, press, goOn } = flight();
  await start();
  await press(1, 0.1);
  await goOn(4);
  assert.ok(ann.ownHeight() > 9.5 && ann.ownHeight() < 12, `${ann.ownHeight()} m`);
  const before = ann.ownHeight();
  await goOn(2);
  assert.ok(Math.abs(ann.ownHeight() - before) < 0.2);
});
test("they rise for as long as it is held, stay where it is let go, and never pass the ceiling", async () => {
  const { ann, start, press, goOn } = flight();
  await start();
  await press(1, 3.2);
  const letGoAt = ann.ownHeight();
  await goOn(2);
  assert.ok(letGoAt > 15 && Math.abs(ann.ownHeight() - letGoAt) < 2.5, `${letGoAt} m and then ${ann.ownHeight()} m`);
  await press(1, 12);
  await goOn(1);
  assert.ok(ann.ownHeight() > CEILING - 1 && ann.ownHeight() <= CEILING + 0.01);
});
test("they sink while the other one is held, and touch the ground by themselves", async () => {
  const { ann, heights, start, press, goOn } = flight();
  await start();
  await press(1, 0.1);
  await goOn(3);
  const from = ann.ownHeight();
  await press(-1, 0.6);
  await goOn(1);
  assert.ok(ann.isUp() && ann.ownHeight() < from - 2);
  await press(-1, 4);
  assert.ok(!ann.isUp());
  const steepest = Math.max(...heights.slice(1).map((height, i) => Math.abs(height - heights[i]!)));
  assert.ok(steepest < 0.15, `${steepest} m between two pictures`);
});
test("a short press moves them a little", async () => {
  const { ann, start, press, goOn } = flight();
  await start();
  await press(1, 0.1);
  await goOn(3);
  const from = ann.ownHeight();
  await press(1, 0.05);
  await goOn(2);
  assert.ok(ann.ownHeight() > from + 0.8 && ann.ownHeight() < from + 3.5, `${ann.ownHeight() - from} m`);
});
for (const [name, at] of [["a row of houses", { x: 30, z: -7 }], ["the sea", { x: 49, z: 66 }], ["the hills", { x: 30, z: -75 }], ["the edge of the world", { x: 500, z: 500 }], ["the Wrong Woods", { x: OUTSKIRTS.woods.x, z: OUTSKIRTS.woods.z }], ["Nearly Point", { x: OUTSKIRTS.point.x, z: OUTSKIRTS.point.z }], ["the square", { x: (SQUARE.left + SQUARE.right) / 2, z: 0 }]] as const) test(`whoever wants to come down over ${name} ends up on open ground`, async () => {
  const { ann, start, press, goOn } = flight();
  await start();
  await press(1, 2);
  for (let t = 0; t < 20; t += 0.5) { const from = ann.ownSpot()!; const far = Math.hypot(at.x - from.x, at.z - from.z); if (far > 1.5) await goOn(0.5, { x: (at.x - from.x) / far, z: (at.z - from.z) / far, runs: true }); }
  ann.land(AT_NOON);
  await goOn(12);
  assert.ok(!ann.isUp(), `still ${ann.ownHeight()} m up`);
  assert.ok(terrain.isOpen(ann.ownSpot()!));
});
test("nobody flies through a house, however low they are", async () => {
  const { ann, start, press, goOn } = flight({ x: 30, z: 3 });
  await start();
  await press(1, 0.1);
  await goOn(3);
  await press(-1, 0.8);
  assert.ok(ann.isUp() && ann.ownHeight() < 7, `${ann.ownHeight()} m`);
  for (let t = 0; t < 4; t += DT) {
    await goOn(DT, { x: 0, z: -1, runs: true });
    const at = ann.ownSpot()!;
    assert.ok(altitudeOf(ann) >= clearance(at) - 0.35, `${altitudeOf(ann).toFixed(1)} m high at ${at.x.toFixed(1)}, ${at.z.toFixed(1)}`);
  }
  assert.ok(ann.ownSpot()!.z < -13, "they never got across");
});
test("whoever is sent somewhere from the air goes there and lands", async () => {
  const { ann, start, press, goOn, now } = flight({ x: 10, z: 3 });
  await start();
  await press(1, 0.1);
  await goOn(2);
  const goal = onMap(50, 3);
  const isThere = ann.approach({ to: () => ({ x: 50, z: 3 }), near: 0.3 }, now());
  await goOn(14);
  assert.equal(await Promise.race([isThere, Promise.resolve("on the way")]), true);
  assert.ok(goal && !ann.isUp() && Math.hypot(ann.ownSpot()!.x - 50, ann.ownSpot()!.z - 3) < 0.5);
});
test("everybody else sees them fly softly, where they are, and hears of it no more often than of somebody who walks", async () => {
  const route = async ({ start, goOn, press, said, seen, ann }: ReturnType<typeof flight>, flies: boolean) => {
    await start();
    const from = said.length;
    if (flies) await press(1, 0.1); else await goOn(0.1);
    await goOn(2);
    let furthest = 0;
    for (let t = 0; t < 12; t += DT) { await goOn(DT, { x: Math.sin(t * 0.6), z: Math.cos(t * 0.6), runs: false }); const [one, at] = [seen.at(-1)!, ann.ownSpot()!]; furthest = Math.max(furthest, Math.hypot(one.x - at.x, one.z - at.z)); }
    ann.land(AT_NOON);
    await goOn(6);
    return { told: said.length - from, furthest };
  };
  const [flown, walked] = [flight({ x: 30, z: 22 }), flight({ x: 30, z: 22 })];
  const [inTheAir, onFoot] = [await route(flown, true), await route(walked, false)];
  assert.ok(inTheAir.told <= onFoot.told + 3, `told ${inTheAir.told} times in the air and ${onFoot.told} on foot`);
  assert.ok(inTheAir.furthest < 3, `${inTheAir.furthest.toFixed(1)} m off`);
  const { seen, ann } = flown;
  const jumps = seen.slice(1).map((one, i) => Math.hypot(one.x - seen[i]!.x, one.z - seen[i]!.z, one.height - seen[i]!.height) / DT);
  assert.ok(Math.max(...jumps.slice(60)) < 14, `${Math.max(...jumps.slice(60)).toFixed(1)} m/s`);
  const [last, real] = [seen.at(-1)!, ann.ownSpot()!];
  assert.ok(!ann.isUp() && Math.hypot(last.x - real.x, last.z - real.z) < 0.6 && last.height < 0.1);
});
test("whoever takes their wings off in the air comes down", async () => {
  const { ann, start, press, goOn, now } = flight();
  await start();
  await press(1, 0.1);
  await goOn(2);
  for (let time = now(), t = 0; t < 8; t += DT) ann.next({ town: settled, time: time + t, seconds: DT });
  assert.ok(!ann.isUp());
});

/** A mountain with a top that somebody can stand on. */
const SUMMIT = 28;
const mountain = { heightAt: ({ x }: Point) => Math.max(0, SUMMIT - Math.abs(x) * 0.9) };
const overMountain = (at: Point) => mountain.heightAt(at);
test("they are lifted over raised ground, and land on top of it", () => {
  const one: Loft = { altitude: 10, climbs: 0, isAloft: true };
  for (let x = -45; x < 45; x += 9 * DT) {
    soar(one, 10, { x, z: 0 }, { x: 9, z: 0 }, { clearance: overMountain, ground: mountain }, DT);
    assert.ok(one.altitude >= mountain.heightAt({ x, z: 0 }) - 1e-6);
  }
  assert.ok(one.altitude < 11, "they stayed up there");
  Object.assign(one, { altitude: SUMMIT + 6, climbs: 0 });
  let isDown = false;
  for (let t = 0; t < 5 && !isDown; t += DT) isDown = soar(one, undefined, { x: 0, z: 0 }, { x: 0, z: 0 }, { clearance: overMountain, ground: mountain }, DT);
  assert.ok(isDown && !one.isAloft);
  assert.equal(one.altitude, SUMMIT);
  assert.ok(SUMMIT + 10 < CEILING, "nobody gets over the summit");
});
test("letting go does not throw them back", () => {
  for (const climbs of [-7, -3, 0, 3, 7]) assert.ok((restsAt({ altitude: 20, climbs, isAloft: true }) - 20) * climbs >= 0);
});
test("whatever is pressed, in whatever order, they are never inside anything and can always land", async () => {
  const { ann, start, goOn, now } = flight();
  await start();
  const air = airOver(3);
  const luck = chanceFor("flight", 7);
  for (let press = 0; press < 160; press++) {
    ann.climb(luck.pick([1, 1, 0, -1] as const), now());
    if (luck.pick([0, 0, 0, 0, 1])) ann.land(now());
    const turn = luck.between(0, Math.PI * 2);
    const wish = luck.pick([true, true, false]) ? { x: Math.sin(turn), z: Math.cos(turn), runs: luck.pick([true, false]) } : undefined;
    const lasts = luck.between(0.05, 1.6);
    for (let t = 0; t < lasts; t += DT) {
      await goOn(DT, wish);
      const at = ann.ownSpot()!;
      assert.ok(at.x >= air.left && at.x <= air.right && at.z >= air.back && at.z <= air.front, "they left the picture");
      assert.ok(!ann.isUp() || altitudeOf(ann) >= clearance(at) - 1.5, `${altitudeOf(ann).toFixed(1)} m high where ${clearance(at)} is needed, at ${at.x.toFixed(1)}, ${at.z.toFixed(1)}`);
      assert.ok(ann.isUp() || terrain.isOpen(at), `they stand in something at ${at.x.toFixed(1)}, ${at.z.toFixed(1)}`);
    }
  }
  ann.climb(0, now());
  ann.land(now());
  await goOn(20);
  assert.ok(!ann.isUp());
});
test("somebody flies from the foot of the mountain over its face and lands on the summit", async () => {
  const { ann, start, press, goOn, now } = flight({ x: -50.4, z: -26 });
  await start();
  await press(1, 3.5);
  while (ann.ownSpot()!.z > -54) await goOn(DT, { x: 0, z: -1, runs: false });
  ann.land(now());
  await goOn(6);
  assert.ok(!ann.isUp() && altitudeOf(ann) > 21, `${altitudeOf(ann)}`);
});
