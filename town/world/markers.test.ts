import assert from "node:assert/strict";
import { test } from "node:test";
import { HOUR } from "../src/clock.ts";
import { placeCalled } from "../src/places.ts";
import { openTown, runTown, scenesAt } from "../src/town.ts";
import { laidOut, placed, type Room } from "./labels.ts";
import { heightOf, markersIn } from "./markers.ts";

const AREA = { left: 12, right: 988, top: 60, bottom: 700 };
const room = (x: number, y: number, more: Partial<Room> = {}): Room => ({ width: 120, height: 36, places: [{ x, y }, { x: x + 140, y }], ...more });

test("no marker lies over another, and the first ones choose first", () => {
  const wanted = [room(500, 300), room(520, 310), room(510, 290), room(900, 600)];
  assert.deepEqual(placed(wanted, AREA), [0, 1, undefined, 0]);
});
test("a marker that would reach past the picture or under a box is not shown", () => {
  assert.deepEqual(placed([room(-300, 300), room(30, 300), room(500, 720), room(500, 80)], AREA), [undefined, 1, undefined, undefined]);
});
test("a marker keeps its place while there is room for it", () => {
  assert.deepEqual(placed([room(500, 300, { had: 1 })], AREA), [1]);
  assert.deepEqual(placed([room(500, 300), room(625, 300, { places: [{ x: 625, y: 300 }], had: 0 })], AREA), [0, 0]);
  assert.deepEqual(placed([room(500, 300), room(625, 300, { places: [{ x: 625, y: 300 }] })], AREA), [0, undefined]);
});
test("the map tells the square, the streets and a handful of happenings, and nothing else", () => {
  const time = 15 * HOUR;
  const town = runTown(openTown(), time, []);
  const markers = markersIn({ town, time, scenes: scenesAt(town, time), streets: 3 });
  assert.deepEqual(markers.filter(({ kind }) => kind === "street").length, 3);
  assert.equal(markers.filter(({ kind }) => kind === "square").length, 1);
  assert.ok(markers.filter(({ kind }) => kind === "happening").length <= 4);
  assert.equal(new Set(markers.map(({ key }) => key)).size, markers.length);
});
test("the map tells who needs a hand and where the next thing to do is", () => {
  const time = 15 * HOUR;
  const town = runTown(openTown(), time, []);
  const seen = { town, time, scenes: scenesAt(town, time), streets: 3 };
  const told = markersIn({ ...seen, askers: [{ id: "job-dark", title: "Dark", x: 90, z: 4 }], goal: { x: 8, z: 10 } }).filter(({ kind }) => kind === "asker" || kind === "goal");
  assert.deepEqual(told.map(({ key }) => key), ["goal", "job-dark"]);
  assert.ok(markersIn(seen).every(({ kind }) => kind !== "asker" && kind !== "goal"));
});
test("what is up on the mountain is pointed out up there", () => {
  const time = 15 * HOUR;
  const town = runTown(openTown(), time, []);
  const [next] = markersIn({ town, time, scenes: [], streets: 3, goal: placeCalled("bobble")!.spot }).filter(({ kind }) => kind === "goal");
  assert.ok(next!.spots[0]![1] > 22);
});
test("the street makes way for the map on the way up", () => {
  assert.equal(heightOf(20), 0);
  assert.equal(heightOf(120), 1);
  assert.ok(heightOf(54) > 0.3 && heightOf(54) < 0.7);
});

test("what somebody says is never under a card of the page", () => {
  const story = { left: 700, right: 988, top: 16, bottom: 216 };
  const said = { x: 860, y: 180, width: 220, height: 60 };
  const { x, y } = laidOut([said], { left: 12, right: 988, top: 72 }, [], [story])[0]!;
  assert.ok(x + said.width / 2 <= story.left || y - said.height >= story.bottom, `it is at ${x}, ${y}`);
});
