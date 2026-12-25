import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { DAY, HOUR } from "./clock.ts";
import { inLine, readDraft, UnplayableError, type Happening } from "./happening.ts";
import { createHistory } from "./history.ts";
import { ideasFrom } from "./ideas.ts";
import { RESIDENTS } from "./residents.ts";
import { isSafe } from "./safety.ts";
import { scoreOf } from "./score.ts";
import { everybodyIn, openTown, runTown, sceneAt, whereabouts } from "./town.ts";
import { plainReading } from "./wish.ts";

const PIANO = JSON.parse(readFileSync(new URL("../build/idea.sample.json", import.meta.url), "utf8"));
const piano = (id: string, from: number): Happening => ({ ...readDraft(PIANO, ["kevin", "odile"]), id, from });

test("the town comes out the same however often it is looked at", () => {
  const ideas = [piano("a", 15 * HOUR + 7)];
  const atOnce = runTown(openTown(), 17 * HOUR, ideas);
  let bitByBit = openTown();
  for (let time = 7; time < 17 * HOUR; time += 7) bitByBit = runTown(bitByBit, time, ideas);
  assert.deepEqual(runTown(bitByBit, 17 * HOUR, ideas).log, atOnce.log);
});

test("an idea that arrives late leads to the same town as one that was always known", () => {
  const history = createHistory();
  history.know([]);
  history.at(15.5 * HOUR);
  const ideas = [piano("a", 15.4 * HOUR)];
  history.know(ideas);
  assert.deepEqual(history.at(16 * HOUR).log, runTown(openTown(), 16 * HOUR, ideas).log);
});

test("an idea happens when it was meant to, drops whatever was on, and stays with the town", () => {
  const town = runTown(openTown(), 15 * HOUR, [piano("a", 14.3 * HOUR)]);
  assert.equal(sceneAt(town, 14.3 * HOUR + 1)?.id, "a");
  assert.ok(town.relics.some(({ thing }) => thing.id === "piano"));
  assert.ok(everybodyIn(town).some(({ id }) => id === "maestro-ember"));
  assert.ok(town.log.some(({ because }) => because.includes("a")), "nobody ever mentioned it again");
});

test("nobody jumps", () => {
  const ideas = [piano("a", 14.3 * HOUR), piano("b", 14.31 * HOUR)];
  const history = createHistory();
  history.know(inLine(ideas));
  const before = new Map<string, number>();
  for (let time = 14 * HOUR; time < 15 * HOUR; time += 0.5) {
    const town = history.at(time);
    for (const resident of everybodyIn(town)) {
      const { spot: { x } } = whereabouts(town, resident, time);
      const last = before.get(resident.id);
      if (last !== undefined) assert.ok(Math.abs(x - last) < 8, `${resident.id} went from ${last} to ${x} at ${time}`);
      before.set(resident.id, x);
    }
  }
});

test("nobody is in two scenes at once, and every callback points to something that happened before it", () => {
  const { log } = runTown(openTown(), 3 * DAY, [piano("a", 14.3 * HOUR)]);
  log.forEach((scene, i) => {
    for (const earlier of scene.because) assert.ok(log.slice(0, i).some(({ id }) => id === earlier));
    for (const other of log.slice(i + 1)) if (other.from < scene.until) assert.ok(!other.script.cast.some((who) => scene.script.cast.includes(who)), `${scene.id} and ${other.id}`);
  });
});

test("ideas wait for one another", () => {
  const [first, second] = inLine([piano("b", 1001), piano("a", 1000)]);
  assert.equal(first!.id, "a");
  assert.ok(second!.from > 1020);
});

test("an answer full of slips can still be played, and one with nothing in it cannot", () => {
  const draft = readDraft({ cast: ["kevin", "nobody"], steps: [{ kind: "act", who: "Kevin", action: "teleport", mood: "furious" }, { kind: "thing", thing: "submarine" }, { kind: "thing", thing: "boat", motion: "drop-in" }] }, ["kevin"]);
  assert.deepEqual(draft.script.steps.map(({ kind }) => kind), ["act", "thing"]);
  assert.throws(() => readDraft({ cast: ["kevin"], steps: [{ kind: "say", who: "kevin", text: "Hello." }] }, ["kevin"]), UnplayableError);
  assert.throws(() => readDraft("nonsense", ["kevin"]), UnplayableError);
});

test("what is not for the street never gets a say", () => {
  for (const text of ["a bomb goes off", "b o m b", "b0mb the bakery", "call me on 9876543210", "visit cheap.com", "SEX", "ｂｏｍｂ", "бомба"]) assert.equal(isSafe(text), false, text);
  for (const text of ["a dragon opens a bakery", "it rains soup", "The Mayor’s hat gets modified", "Kevin finds a metal duck", "everybody’s nose grows 3 metres"]) assert.equal(isSafe(text), true, text);
  assert.throws(() => readDraft({ ...PIANO, steps: [...PIANO.steps, { kind: "say", who: "kevin", text: "This is shit." }] }, ["kevin", "odile"]), UnplayableError);
});

test("stored ideas are checked again, and rubbish in the store does no harm", () => {
  const good = JSON.parse(readFileSync(new URL("../build/idea.sample.json", import.meta.url), "utf8"));
  const from = 15 * HOUR;
  const ideas = ideasFrom([{ id: "a", from, answer: good }, { id: "b", from: "soon", answer: good }, { id: "c", from, answer: "<script>" }, { id: "d", from: Number.NaN, answer: null }, { id: "e", from, answer: { ...good, title: "buy at www.example.com" } }]);
  assert.deepEqual(ideas.map(({ id }) => id), ["a"]);
});
test("the score counts people, visits and who came back", () => {
  const score = scoreOf([{ who: "a", day: 0, seconds: 120 }, { who: "a", day: 1, seconds: 240 }, { who: "b", day: 0, seconds: 0 }, { who: "c", day: 2, seconds: 120 }], 3, 3);
  assert.deepEqual(score, { viewers: 3, minutesAVisit: 2, backNextDay: 0.5, ideasPer100: 100 });
});
test("without a model, an idea still happens or is owned up to", () => {
  const town = openTown(), time = 15 * HOUR, ids = RESIDENTS.map(({ id }) => id);
  for (const wish of ["a giant chicken arrives", "it rains gold on the bank", "everyone dances", "ODILE eats a cake with a ghost"]) assert.ok(readDraft(plainReading(wish, town, time), ids).script.steps.length > 3, wish);
  assert.equal(plainReading("qwerty zxcv", town, time), undefined);
});
