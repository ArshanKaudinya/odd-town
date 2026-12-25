import assert from "node:assert/strict";
import { test } from "node:test";
import { HOUR } from "../src/clock.ts";
import { createHistory } from "../src/history.ts";
import { LENGTH, plotX, STRIDE } from "../src/street.ts";
import { openTown, runTown, scenesAt } from "../src/town.ts";
import { onMap, onRoad, streetZ } from "./map.ts";
import { placesIn, stage } from "./staging.ts";

test("a spot on any street leads back to the same spot on the road", () => {
  for (const stretch of [0, 1, 2, 5]) for (const along of [3, LENGTH / 2, LENGTH - 3]) {
    const road = stretch * STRIDE + along;
    const { x, z } = onMap(road);
    assert.ok(Math.abs(onRoad(x, z, 8) - road) < 1e-6, `${road} came back as ${onRoad(x, z, 8)}`);
  }
});
test("the plots of a street all lie on that street", () => {
  for (const stretch of [1, 2, 3]) for (let number = 0; number < 12; number++) {
    const { x, z, isOnCorner } = onMap(plotX({ stretch, number }));
    assert.equal(isOnCorner, false);
    assert.equal(z, streetZ(stretch));
    assert.ok(x > -3 && x < LENGTH + 3);
  }
});
test("people who are only passing do not stand inside anybody", () => {
  let [checked, played] = [0, 0];
  for (let time = 15 * HOUR; time < 18 * HOUR; time += 197) {
    const town = runTown(openTown(), time, []);
    const scenes = scenesAt(town, time);
    const acting = new Set(scenes.flatMap(({ script }) => script.cast));
    played += scenes.length;
    const { people } = stage(town, time, placesIn(town, time, scenes), scenes, () => true);
    for (const one of people) for (const other of people) {
      if (one.key >= other.key || (acting.has(one.id) && acting.has(other.id))) continue;
      checked++;
      assert.ok(Math.hypot(one.pose.x - other.pose.x, one.pose.z - other.pose.z) > 0.25, `${one.id} and ${other.id} at ${time}`);
    }
  }
  assert.ok(checked > 100 && played > 20);
});
test("looking ahead tells what then happens, and changes nothing now", () => {
  const history = createHistory();
  const now = 16 * HOUR;
  const before = history.at(now);
  const foreseen = history.ahead(now, now + 600).log.filter(({ from }) => from > now).map(({ id }) => id);
  assert.deepEqual(history.at(now), before);
  assert.ok(foreseen.length > 3);
  const later = new Set(history.at(now + 600).log.map(({ id }) => id));
  assert.ok(foreseen.every((id) => later.has(id)));
});
