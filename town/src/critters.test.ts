import assert from "node:assert/strict";
import { test } from "node:test";
import { chanceFor } from "./chance.ts";
import { DAY, HOUR, MINUTE } from "./clock.ts";
import { CRITTERS, type Critter, type Sighting } from "./critters.ts";
import { PLACES } from "./places.ts";
import { RESIDENTS } from "./residents.ts";
import { isSafe } from "./safety.ts";
import { play } from "./scenes/play.ts";
import { isOnSquare, LENGTH, SIGNPOSTS, SQUARE } from "./street.ts";
import { openTown } from "./town.ts";

const STEP = 0.5;
/** Every half second of a whole day that somebody is about, visit by visit. */
const visitsOf = ({ at }: Critter): readonly (readonly Sighting[])[] => {
  const visits: Sighting[][] = [];
  let before: Sighting | undefined;
  for (let time = 0; time < DAY; time += STEP) {
    const spot = at(time);
    if (spot) { if (!before || spot.since < before.since) visits.push([]); visits.at(-1)!.push(spot); }
    before = spot;
  }
  return visits;
};
const VISITS = CRITTERS.map((one) => ({ ...one, visits: visitsOf(one) }));
/** What nobody can miss: neither out at sea nor gone in a moment. */
const EASILY_SEEN = CRITTERS.filter(({ id }) => id !== "meet-whale" && id !== "meet-star");

test("somebody is about most of the time while people are up, and never long in coming", () => {
  for (let hour = 7; hour < 24; hour++) {
    let [seen, alone, longest] = [0, 0, 0];
    for (let time = hour * HOUR; time < (hour + 1) * HOUR; time++) {
      if (EASILY_SEEN.some(({ at }) => at(time))) { seen++; alone = 0; } else longest = Math.max(longest, ++alone);
    }
    assert.ok(seen > 0.7 * HOUR, `at ${hour} somebody is about for only ${Math.round(seen / MINUTE)} minutes`);
    assert.ok(longest <= 90, `at ${hour} nobody comes for ${longest} s`);
  }
});

test("everybody turns up every day, and says for how long", () => {
  for (const { id, visits } of VISITS) {
    assert.ok(visits.length > 0, `${id} never comes`);
    for (const spots of visits) for (const { since, left } of spots) assert.ok(since >= 0 && left > 0, `${id} is about for ${since} s with ${left} s left`);
  }
});

test("nobody jumps from one spot to another, except the mole, who digs", () => {
  for (const { id, visits } of VISITS) if (id !== "meet-mole") for (const spots of visits) spots.slice(1).forEach((spot, i) => {
    const far = Math.hypot(spot.x - spots[i]!.x, spot.y - spots[i]!.y, spot.z - spots[i]!.z);
    assert.ok(far < 8 * STEP, `${id} went ${far.toFixed(1)} m in half a second`);
  });
});

test("whoever is on the ground keeps to it, clear of houses, signposts and places", () => {
  for (const { id, visits } of VISITS) if (id !== "meet-whale") for (const spots of visits) for (const { x, y, z } of spots) {
    assert.ok(x >= SQUARE.left && x <= LENGTH + 16, `${id} is off the street at ${x}`);
    if (y > 1) continue;
    assert.ok(z > (isOnSquare(x) ? SQUARE.back : -1.6) && z < (isOnSquare(x) ? SQUARE.front : 5.9), `${id} is off the road at ${x.toFixed(1)}, ${z.toFixed(1)}`);
    for (const { at, lawn, id: place } of PLACES) assert.ok(lawn ? Math.abs(x - at.x) > lawn.wide || Math.abs(z - at.z) > lawn.deep : Math.hypot(x - at.x, z - at.z) > 0.9, `${id} walks through ${place} at ${x.toFixed(1)}, ${z.toFixed(1)}`);
    for (const post of SIGNPOSTS) assert.ok(Math.hypot(x - post.x, z - post.z) > 0.7, `${id} walks into a signpost`);
  }
});

test("all that is said of them and to them is short and fit for the street", () => {
  const town = openTown();
  for (const { id, title, hint, name, note, enact } of CRITTERS) {
    for (const text of [title, hint, name, note]) assert.ok(isSafe(text), text);
    assert.ok(name.length <= 28 && note.length <= 60 && hint.length <= 120, `too much is said about ${id}`);
    for (const me of RESIDENTS) for (let i = 0; i < 6; i++) {
      const done = enact({ me, town, chance: chanceFor(id, me.id, i) });
      const lines = play(done.play).flatMap((step) => (step.kind === "say" ? [step.text] : []));
      assert.ok(lines.length > 0, `nothing is said to ${id}`);
      for (const line of lines) assert.ok(isSafe(line) && line.length <= 90 && line.split(" ").length <= 14, line);
      for (const text of [done.title, done.told, ...(done.whispers ?? [])]) assert.ok(isSafe(text), text);
    }
  }
});

test("each of them has an id of its own", () => {
  assert.equal(new Set(CRITTERS.map(({ id }) => id)).size, CRITTERS.length);
  for (const { id } of CRITTERS) assert.match(id, /^meet-[a-z]+$/);
});
