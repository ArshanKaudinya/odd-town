import assert from "node:assert/strict";
import { test } from "node:test";
import { HOUR } from "../src/clock.ts";
import type { TownEvent } from "../src/events.ts";
import type { KnownFooting } from "../src/footing.ts";
import { RESIDENTS } from "../src/residents.ts";
import { openTown, runTown } from "../src/town.ts";
import { createGliding } from "../world/gliding.ts";
import { onMap } from "../world/map.ts";
import { stage } from "../world/staging.ts";
import { BESIDE, createCompany } from "./company.ts";
import { turnedTo } from "./walker.ts";

const DT = 1 / 60;
const AT_NOON = 12 * HOUR;
const ASKED = AT_NOON + 0.5;
const [X, Z] = [30, 2];
const HEADINGS = [0, 45, 90, 135, 180, -45, -90, -135].map((degrees) => (degrees * Math.PI) / 180);
const degrees = (radians: number) => Math.round((radians * 180) / Math.PI);
const somebody = (id: string, home: string) => ({ ...RESIDENTS[1]!, id, name: id, home, work: home, wakes: 0, sleeps: 24, look: { ...RESIDENTS[1]!.look, id } });
const town = runTown(openTown(), AT_NOON, [["ann", "plot-1-0"], ["ben", "plot-1-1"]].map(([id, home], i): TownEvent => ({ id: `in-${id}`, at: AT_NOON - 700 + i, kind: "arrival", resident: somebody(id!, home!) })));

/** How far Ann turns altogether, and how fast at most, from when she is told to do something until a second into it. Ben stands right in front of her. */
const setsOff = (deed: string, heading: number, withBen: boolean) => {
  const here = onMap(X, Z);
  const standing = (who: string, x: number, z: number, faces: number): KnownFooting => ({ who, page: "before", at: AT_NOON, x, z, vx: 0, vz: 0, heading: faces, left: 0 });
  const ben = standing("ben", here.x + BESIDE * Math.sin(heading), here.z + BESIDE * Math.cos(heading), heading + Math.PI);
  const company = createCompany({ page: "ann", tell: async () => {}, keep: () => {} });
  company.setOwn("ann");
  company.learn([standing("ann", here.x, here.z, heading), ...(withBen ? [ben] : [])]);
  const begun = runTown(town, AT_NOON + 1, [{ id: "asked", at: ASKED, kind: "order", who: "ann", order: { do: "deed", deed, ...(withBen && { other: "ben" }) }, stood: [{ who: "ann", x: X, z: Z, left: ASKED }, ...(withBen ? [{ who: "ben", x: ben.x, z: ben.z, left: 0 }] : [])] }]);
  const scene = begun.log.find(({ by }) => by === "ann")!;
  const glide = createGliding();
  let [turned, fastest] = [0, 0];
  let before: number | undefined;
  for (let time = AT_NOON + 0.1; time < scene.from + 1; time += DT) {
    const { town: now, places, scenes, strollers } = company.next({ town: time < ASKED ? town : begun, time, seconds: DT });
    const people = glide(stage(now, time, places, scenes, () => true, strollers).people, DT, new Set());
    for (const { script: { cast } } of scenes) for (const id of cast) { const body = people.find((one) => one.id === id); if (body) company.carried(id, body.pose, body.pose.yaw); }
    const { yaw } = people.find(({ id }) => id === "ann")!.pose;
    const by = Math.abs(turnedTo(before ?? yaw, yaw));
    [turned, fastest, before] = [turned + by, Math.max(fastest, by / DT), yaw];
  }
  return { turned, fastest };
};

test("two who stand face to face do not turn away from each other first", () => {
  for (const deed of ["hug", "high-five", "handshake"]) for (const heading of HEADINGS) {
    const { turned } = setsOff(deed, heading, true);
    assert.ok(turned < Math.PI / 3, `${deed} at ${degrees(heading)}°: turned ${degrees(turned)}°`);
  }
});
test("whoever does something alone turns to the front once, by the shorter way", () => {
  for (const heading of HEADINGS) {
    const { turned, fastest } = setsOff("bow", heading, false);
    assert.ok(turned < Math.abs(heading) + 0.1, `at ${degrees(heading)}°: turned ${degrees(turned)}°`);
    assert.ok(fastest < 8, `at ${degrees(heading)}°: ${degrees(fastest)}° a second`);
  }
});
