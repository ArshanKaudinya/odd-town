import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { chronicleOf } from "./chronicle.ts";
import { DAY, HOUR, MINUTE } from "./clock.ts";
import { chanceFor } from "./chance.ts";
import { problemsIn } from "./audit.ts";
import { ACTIONS } from "../../render/src/story-spec.ts";
import { SAYINGS } from "./making.ts";
import { plotX } from "./street.ts";
import { ideaEvent, inTurn, type Order, type TownEvent } from "./events.ts";
import { inLine, readDraft, UnplayableError, type Happening } from "./happening.ts";
import { createHistory } from "./history.ts";
import { ideasFrom } from "./ideas.ts";
import { RESIDENTS, type Resident } from "./residents.ts";
import { isSafe } from "./safety.ts";
import { ARCS } from "./scenes/index.ts";
import { play } from "./scenes/play.ts";
import { lengthOf } from "./script.ts";
import { scoreOf } from "./score.ts";
import { everybodyIn, openTown, runTown, scenesAt, whereabouts, type Scene, type TownState } from "./town.ts";
import { plainReading } from "./wish.ts";

const PIANO = JSON.parse(readFileSync(new URL("../build/idea.sample.json", import.meta.url), "utf8"));
const pianoIdea = (id: string, from: number): Happening => ({ ...readDraft(PIANO, ["kevin", "odile"]), id, from });
const piano = (id: string, from: number) => ideaEvent(pianoIdea(id, from));

const BEA: Resident = { id: "bea", name: "Bea", look: { ...RESIDENTS[0]!.look, id: "bea" }, job: "beekeeper", voice: "optimist", house: { wall: "yellow", roof: "brown", sign: "BEA" }, home: "plot-1-3", work: "plot-1-3", want: "more bees", known: "She hums.", wakes: 7, sleeps: 23 };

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
  assert.equal(scenesAt(town, 14.3 * HOUR + 1)[0]?.id, "a");
  assert.ok(town.relics.some(({ thing }) => thing.id === "piano"));
  assert.ok(everybodyIn(town).some(({ id }) => id === "maestro-ember"));
  assert.ok(town.log.some(({ because }) => because.includes("a")), "nobody ever mentioned it again");
});

test("nobody jumps", () => {
  const ideas = inLine([pianoIdea("a", 14.3 * HOUR), pianoIdea("b", 14.31 * HOUR)]).map(ideaEvent);
  const orders: TownEvent[] = [
    { id: "in", at: 14.05 * HOUR, kind: "arrival", resident: BEA }, { id: "o1", at: 14.1 * HOUR, kind: "order", who: "bea", order: { do: "go", x: 30 } },
    { id: "o2", at: 14.12 * HOUR, kind: "order", who: "bea", order: { do: "meet", other: "gus" } }, { id: "o3", at: 14.121 * HOUR, kind: "order", who: "bea", order: { do: "say", text: "Good morning.", mood: "happy" } },
    { id: "o4", at: 14.2 * HOUR, kind: "order", who: "bea", order: { do: "rest" } }, { id: "o5", at: 14.29 * HOUR, kind: "order", who: "bea", order: { do: "meet", other: "odile" } },
    { id: "o6", at: 14.4 * HOUR, kind: "order", who: "bea", order: { do: "act", action: "dance", mood: "delighted" } },
  ];
  const history = createHistory();
  history.know(inTurn([...ideas, ...orders]));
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
  const log = chronicleOf(3 * DAY, [piano("a", 14.3 * HOUR)]);
  log.forEach((scene, i) => {
    for (const earlier of scene.because) assert.ok(log.slice(0, i).some(({ id }) => id === earlier));
    for (const other of log.slice(i + 1)) if (other.from < scene.until) assert.ok(!other.script.cast.some((who) => scene.script.cast.includes(who)), `${scene.id} and ${other.id}`);
  });
});

test("ideas wait for one another", () => {
  const [first, second] = inLine([pianoIdea("b", 1001), pianoIdea("a", 1000)]);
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
  for (const wish of ["a giant chicken arrives", "it rains gold on the bank", "everyone dances", "ODILE eats a cake with a ghost"]) assert.ok(readDraft(plainReading(wish, town, time, 30), ids).script.steps.length > 3, wish);
  assert.equal(plainReading("qwerty zxcv", town, time, 30), undefined);
});
test("every story can be played: its people exist, its things are brought in, and its lines fit a bubble", () => {
  const ids = RESIDENTS.map(({ id }) => id);
  assert.equal(new Set(ARCS.map(({ id }) => id)).size, ARCS.length);
  for (const { id, instalments } of ARCS) for (const { title, cast, told, whispers = [], things = [], keeps = [], play: written } of instalments) {
    const where = `${id}: ${title}`;
    const steps = play(written);
    const known = (who: string) => assert.ok(cast.includes(who), `${where} has ${who}, who is not in the cast`);
    assert.ok(cast.length >= 1 && cast.length <= 4 && cast.every((who) => ids.includes(who)), where);
    assert.ok(title.length <= 32 && told.length <= 110 && !told.endsWith("."), where);
    assert.ok([title, told, ...whispers].every(isSafe), where);
    for (const step of steps) {
      if ("who" in step) known(step.who);
      if (step.kind === "say") assert.ok(isSafe(step.text) && step.text.split(/\s+/).length <= 16, `${where}: ${step.text}`);
      if (step.kind === "thing") assert.ok(things.some((one) => one.id === step.thing), `${where} uses ${step.thing}`);
    }
    assert.ok(keeps.every((name) => things.some((one) => one.id === name)), where);
    assert.ok(lengthOf(steps) < 60, `${where} is too long`);
  }
});
test("a town that starts again from a saved copy goes on as it would have, and its past can still be shown", () => {
  const ideas = [piano("a", 14 * HOUR), piano("b", 15.5 * HOUR)];
  const saved: TownState = JSON.parse(JSON.stringify(runTown(openTown(), 15 * HOUR, ideas)));
  assert.deepEqual(runTown(saved, 18 * HOUR, ideas), JSON.parse(JSON.stringify(runTown(openTown(), 18 * HOUR, ideas))));
  const history = createHistory(saved);
  history.know(ideas);
  const then = history.at(14 * HOUR + 5);
  assert.equal(scenesAt(then, 14 * HOUR + 5)[0]?.id, "a");
  const kevin = everybodyIn(then).find(({ id }) => id === "kevin")!;
  assert.ok(!whereabouts(then, kevin, 14 * HOUR + 5).spot.inside);
  assert.ok(scenesAt(history.at(15.5 * HOUR + 5), 15.5 * HOUR + 5).length);
});
test("people's own residents move in, do as they are told, and it is all written down", () => {
  const at = 14 * HOUR;
  const told: TownEvent[] = [
    { id: "in", at, kind: "arrival", resident: BEA }, { id: "say", at: at + 60, kind: "order", who: "bea", order: { do: "say", text: "Good morning.", mood: "happy" } },
    { id: "wear", at: at + 80, kind: "order", who: "bea", order: { do: "wear", hat: "crown", outfit: "cape", top: "red" } }, { id: "meet", at: at + 90, kind: "order", who: "bea", order: { do: "meet", other: "gus" } },
    { id: "not-yours", at: at + 95, kind: "order", who: "gus", order: { do: "go", x: 0 } },
  ];
  const history = createHistory();
  history.know(told);
  const bea = () => everybodyIn(history.at(at + 70)).find(({ id }) => id === "bea")!;
  assert.equal(whereabouts(history.at(at + 61), bea(), at + 61).says, "Good morning.");
  const later = history.at(at + 15 * MINUTE);
  assert.equal(everybodyIn(later).find(({ id }) => id === "bea")!.look.hat, "crown");
  assert.ok(later.notes.some((note) => note.told === "Bea moved to Kettle Lane"));
  assert.ok(later.notes.some((note) => note.told === "Bea went to see Gus"));
  assert.ok(!later.notes.some((note) => note.id === "not-yours"));
  const scene = later.log.find(({ id }) => id === "meet");
  assert.ok(!scene || scene.script.cast.includes("bea"));
});
test("a full town stays quick", () => {
  const events = [...Array(400).keys()].map((i): TownEvent => ({ id: `in${i}`, at: 13 * HOUR + i, kind: "arrival", resident: { ...BEA, id: `n${i}`, name: `N${i}`, look: { ...BEA.look, id: `n${i}` }, home: `plot-${1 + Math.floor(i / 12)}-${i % 12}`, work: `plot-${1 + Math.floor(i / 12)}-${i % 12}` } }));
  const began = performance.now();
  const town = runTown(openTown(), 15 * HOUR, events);
  assert.equal(town.settlers.length, 400);
  const took = performance.now() - began;
  assert.ok(took < 6000, `two hours took ${Math.round(took)} ms`);
  console.log(`400 residents, two hours: ${Math.round(took)} ms, ${town.log.length} scenes`);
});

test("three days with visitors doing as they please leave a history in which nothing is impossible", () => {
  const chance = chanceFor("visitors");
  const WISHES = ["a dragon brings a piano", "everybody dances in the rain", "a giant robot", "two tiny sharks and a cake", "gus floats away", "a ghost with a lamp", "it is night and there is a rocket"];
  const history = new Map<string, Scene>();
  const people: string[] = [];
  let town = openTown();
  let made = 0;
  let ideas: Happening[] = [];
  for (let time = 13 * HOUR; time < 3 * DAY; time += chance.roll() < 0.4 ? chance.between(1, 15) : chance.between(60, 1500)) {
    const events: TownEvent[] = [];
    const id = `e${made++}`;
    const roll = chance.roll();
    if (people.length < 30 && (roll < 0.15 || people.length < 2)) {
      const home = `plot-${1 + Math.floor(people.length / 12)}-${people.length % 12}`;
      const who = `p${people.length}`;
      people.push(who);
      events.push({ id, at: time, kind: "arrival", resident: { ...BEA, id: who, name: `Bea ${who}`, look: { ...BEA.look, id: who }, home, work: home, wakes: chance.pick([5, 7, 11]), sleeps: chance.pick([21, 23, 27]) } });
    } else if (roll < 0.35) {
      town = runTown(town, time - 0.01, []);
      const x = chance.pick([20, 40, plotX({ stretch: 1, number: 4 })]);
      const draft = plainReading(chance.pick(WISHES), town, time, x);
      if (draft) { const lined = inLine([...ideas.slice(-20), { ...readDraft(draft, everybodyIn(town).map((one) => one.id)), id, from: time + 5, x }]); ideas = lined; const idea = lined.find((one) => one.id === id)!; if (idea.from < time + 60) events.push(ideaEvent(idea)); }
    } else if (people.length) {
      const who = chance.pick(people);
      const order = chance.pick<Order>([{ do: "go", x: chance.between(0, 190) }, { do: "act", action: chance.pick(ACTIONS), mood: "happy" }, { do: "say", ...chance.pick(SAYINGS) }, { do: "meet", other: chance.pick(["gus", "odile", ...people]) }, { do: "rest" }]);
      events.push({ id, at: time, kind: "order", who, order });
      if (chance.roll() < 0.5) events.push({ id: `${id}b`, at: time + 1, kind: "order", who, order: { do: "meet", other: chance.pick(["gus", "nell", ...people]) } });
    }
    town = runTown(town, Math.max(time, ...events.map(({ at }) => at)) + 1, events);
    time = town.time;
    for (const scene of town.log) if (scene.until <= town.time) history.set(scene.id, scene);
  }
  assert.ok(history.size > 2000, `only ${history.size} scenes`);
  assert.deepEqual(problemsIn([...history.values()]).slice(0, 8), []);
  console.log(`audited ${history.size} scenes, ${made} visits by strangers, ${people.length} residents of theirs`);
});
