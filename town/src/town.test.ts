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
import { readDraft, readWritten, UnplayableError, writtenDown, type Happening } from "./happening.ts";
import { createHistory } from "./history.ts";
import { RESIDENTS, type Resident } from "./residents.ts";
import { isSafe } from "./safety.ts";
import { ARCS } from "./scenes/index.ts";
import { play } from "./scenes/play.ts";
import { lengthOf } from "./script.ts";
import { scoreOf } from "./score.ts";
import { everybodyIn, ideasWaiting, MOST_IDEAS_AT_ONCE, openTown, readTown, runTown, scenesAt, whereabouts, without, type Scene, type TownState } from "./town.ts";
import { eventsFrom, type StoredEvent } from "./stored.ts";
import { asPlayed, housesAt, weatherAt } from "./makeovers.ts";
import { ensured, plainReading } from "./wish.ts";

const PIANO = JSON.parse(readFileSync(new URL("./idea.sample.json", import.meta.url), "utf8"));
const pianoIdea = (id: string, from: number): Happening => ({ ...readDraft(PIANO, ["kevin", "odile"]), id, from });
const piano = (id: string, from: number) => ideaEvent(pianoIdea(id, from));

const BEA: Resident = { id: "bea", name: "Bea", look: { ...RESIDENTS[0]!.look, id: "bea" }, job: "beekeeper", voice: "optimist", house: { style: "cottage", wall: "#f4c62f", roof: "#8a5a36", door: "#8a5a36", trim: "#fbfaf6", sign: "BEA", yard: "none" }, home: "plot-1-3", work: "plot-1-3", want: "more bees", known: "She hums.", wakes: 7, sleeps: 23 };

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
  assert.ok(scenesAt(town, 14.3 * HOUR + 1).some(({ id }) => id === "a"));
  assert.ok(town.relics.some(({ thing }) => thing.id === "piano"));
  assert.ok(everybodyIn(town).some(({ id }) => id === "maestro-ember"));
  assert.ok(town.log.some(({ because }) => because.includes("a")), "nobody ever mentioned it again");
});

test("nobody jumps", () => {
  const ideas = [piano("a", 14.3 * HOUR), piano("b", 14.31 * HOUR)];
  const orders: TownEvent[] = [
    { id: "in", at: 14.05 * HOUR, kind: "arrival", resident: BEA }, { id: "o1", at: 14.1 * HOUR, kind: "order", who: "bea", order: { do: "go", x: 30, z: 3 } },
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

test("ideas with the same people wait for one another, and others are played side by side", () => {
  const at = 14.3 * HOUR;
  const dance = (id: string, who: string, x: number, from = at): TownEvent => ideaEvent({ ...readDraft({ cast: [who], steps: [{ kind: "act", who, action: "dance", mood: "happy" }, { kind: "say", who, text: "Look at me go." }] }, [who]), id, from, x });
  const same = runTown(openTown(), at + 20, [dance("a", "kevin", 20), dance("b", "kevin", 20, at + 1)]).log;
  assert.ok(same.find(({ id }) => id === "b")!.from >= same.find(({ id }) => id === "a")!.until);
  const crowd = ["kevin", "odile", "gus", "nell", "dot", "mayor", "ivo", "agnes"].map((who, i) => dance(`i${i}`, who, 30, at + i * 0.1));
  const town = runTown(openTown(), at + 3, inTurn(crowd));
  const ideas = town.log.filter(({ form }) => form === "idea").map(({ from, until, x }) => ({ from, until, x }));
  assert.equal(ideas.length, 8);
  for (let time = at; time < at + 120; time += 0.5) {
    const now = ideas.filter(({ from, until }) => from <= time && time < until);
    assert.ok(now.length <= MOST_IDEAS_AT_ONCE);
    now.forEach((one, i) => now.slice(i + 1).forEach((other) => assert.ok(Math.abs(one.x - other.x) >= 13, "two scenes stand in each other's way")));
  }
  assert.ok(ideas.filter(({ from, until }) => from <= at + 2 && at + 2 < until).length >= 3);
});

test("an answer full of slips can still be played, and one with nothing in it cannot", () => {
  const draft = readDraft({ cast: ["kevin", "nobody"], steps: [{ kind: "act", who: "Kevin", action: "teleport", mood: "furious" }, { kind: "thing", thing: "submarine" }, { kind: "thing", thing: "boat", motion: "drop-in" }] }, ["kevin"]);
  assert.deepEqual(draft.script.steps.map(({ kind }) => kind), ["act", "thing"]);
  assert.throws(() => readDraft({ cast: ["kevin"], steps: [{ kind: "say", who: "kevin", text: "Hello." }] }, ["kevin"]), UnplayableError);
  assert.throws(() => readDraft("nonsense", ["kevin"]), UnplayableError);
});

test("what is not for the street never gets a say", () => {
  for (const text of ["a bomb goes off", "b o m b", "b0mb the bakery", "call me on 9876543210", "visit cheap.com", "SEX", "ｂｏｍｂ", "бомба", "\u202ekcuf", "f\ufe0fuck", "🅵🆄🅲🅺", "ꜰᴜᴄᴋ", "ƒuck", "fück"]) assert.equal(isSafe(text), false, text);
  for (const text of ["a dragon opens a bakery", "it rains soup", "The Mayor’s hat gets modified", "Kevin finds a metal duck", "everybody’s nose grows 3 metres", "Zoë naïvely sings “La la” – twice…"]) assert.equal(isSafe(text), true, text);
  assert.throws(() => readDraft({ ...PIANO, steps: [...PIANO.steps, { kind: "say", who: "kevin", text: "This is shit." }] }, ["kevin", "odile"]), UnplayableError);
});

test("stored ideas are checked again, and rubbish in the store does no harm", () => {
  const good = JSON.parse(readFileSync(new URL("./idea.sample.json", import.meta.url), "utf8"));
  const at = 15 * HOUR;
  const idea = (id: string, draft: string, when = at, x = 30) => ({ id, at: when, done: { kind: "idea" as const, draft, x } });
  const ideas = eventsFrom([idea("a", JSON.stringify(good)), idea("b", JSON.stringify(good), Number.NaN), idea("c", "<script>"), idea("d", "null"), idea("e", JSON.stringify({ ...good, title: "buy at www.example.com" }))]);
  assert.deepEqual(ideas.map(({ id }) => id), ["a"]);
});
test("solids that are absurdly far apart, and somebody called Constructor, hold nobody up", () => {
  const far = readDraft({ cast: ["gus"], things: [{ id: "far", base: "custom", pieces: [{ shape: "box", x: 1e16 }, { shape: "ball", x: -1e16 }] }], newcomers: [{ id: "constructor", species: "robot" }], steps: [{ kind: "thing", thing: "far" }, { kind: "arrive", who: "constructor" }], settles: ["constructor"] }, ["gus"]);
  const town = runTown(openTown(), 15 * HOUR, [ideaEvent({ ...far, id: "x", from: 14 * HOUR, x: 30 })]);
  assert.ok(town.newcomers.some(({ id }) => id === "constructor"));
  for (let time = 15 * HOUR; time < 22 * HOUR; time += 300) for (const one of everybodyIn(town)) assert.ok(whereabouts(town, one, time).pastime);
});
test("a thing of the scene can be worn, however that is put", () => {
  const things = [{ id: "doughnut", base: "custom", pieces: [{ shape: "cylinder", color: "pink" }] }];
  for (const change of [{ hat: "doughnut" }, { pin: [{ at: "head", thing: "doughnut" }] }, { pin: [{ at: "head", thing: { id: "doughnut" } }] }]) {
    const [step] = readDraft({ cast: ["agnes"], things, steps: [{ kind: "wear", who: "agnes", change }] }, ["agnes"]).script.steps;
    assert.ok(step?.kind === "wear");
    assert.deepEqual(step.change.pin?.map(({ at, thing }) => [at, thing.id, thing.base, thing.pieces.length]), [["head", "doughnut", "custom", 1]]);
  }
});
test("a draft means the same people for good, whoever lives in town when it is read", () => {
  const answer = { cast: ["gus"], newcomers: [{ id: "the-bear", species: "bear" }], steps: [{ kind: "arrive", who: "the-bear" }, { kind: "say", who: "the-bear", text: "Good evening." }, { kind: "act", who: "gus", action: "wave" }] };
  const text = writtenDown(answer, ["gus", "nell"]);
  assert.deepEqual(JSON.parse(text).known, ["gus"]);
  assert.deepEqual(readWritten(text, ["gus", "nell", "the-bear"]), readDraft(answer, ["gus", "nell"]));
});
test("it makes no difference how often somebody looks", () => {
  const at = 13.5 * HOUR;
  const people = [...Array(14).keys()].map((i): TownEvent => ({ id: `in${i}`, at: at + i, kind: "arrival", resident: { ...BEA, id: `n${i}`, name: `N${i}`, look: { ...BEA.look, id: `n${i}` }, home: `plot-${1 + Math.floor(i / 12)}-${i % 12}` } }));
  const orders = [...Array(120).keys()].map((i): TownEvent => ({ id: `o${i}`, at: at + 60 + i * 17, kind: "order", who: `n${i % 14}`, order: i % 3 ? { do: "go", x: (i * 37) % 180, z: 1 } : { do: "meet", other: i % 2 ? "gus" : `n${(i + 5) % 14}` } }));
  const ideas = [...Array(12).keys()].map((i) => piano(`p${i}`, at + 100 + i * 130));
  const events = inTurn([...people, ...orders, ...ideas]);
  const until = at + 45 * MINUTE;
  let looked = openTown();
  for (let time = at; time < until; time += 1) looked = runTown(looked, time, events);
  assert.deepEqual(runTown(looked, until, events), runTown(openTown(), until, events));
});
test("a queue of people who want to meet somebody does not take that person over, or fill the town's memory", () => {
  const at = 14 * HOUR;
  const people = ["bea", "ann", "cat"].map((id, i): TownEvent => ({ id: `in-${id}`, at: at + i, kind: "arrival", resident: { ...BEA, id, name: id, look: { ...BEA.look, id }, home: `plot-1-${i}` } }));
  const pestering = [...Array(1200).keys()].map((i): TownEvent => ({ id: `m${i}`, at: at + 90 + i * 1.5, kind: "order", who: i % 2 ? "ann" : "cat", order: { do: "meet", other: "bea" } }));
  const walk: TownEvent = { id: "walk", at: at + 1500, kind: "order", who: "bea", order: { do: "go", x: 40, z: 2 } };
  const town = runTown(openTown(), at + 1700, inTurn([...people, ...pestering, walk]));
  const left = town.notes.find(({ id }) => id === "walk")!.at - walk.at;
  assert.ok(left < 75, `had to wait ${Math.round(left)} s`);
  assert.ok(town.visits.length < 80, `${town.visits.length} visits are kept`);
});
test("what is taken down leaves nothing behind, also when others changed the same person since", () => {
  const at = 14 * HOUR;
  const idea = (id: string, from: number, steps: unknown[], by?: string) => ideaEvent({ ...readDraft({ cast: ["gus", "bea"], steps }, ["gus", "bea"]), id, from, x: 30, ...(by && { by }) });
  const town = runTown(openTown(), at + 900, inTurn([
    { id: "in", at, kind: "arrival", resident: BEA }, idea("bad", at + 100, [{ kind: "become", who: "gus", name: "Zorpo" }, { kind: "become", who: "bea", job: "zorpo" }, { kind: "paint", place: "bea", change: { sign: "ZORPO" } }], "bea"), idea("hat", at + 300, [{ kind: "wear", who: "gus", change: { hat: "fez" } }]),
  ]));
  assert.match(JSON.stringify(town), /zorpo/i);
  assert.doesNotMatch(JSON.stringify(without(town, "bad")), /zorpo/i);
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
  const saved: TownState = readTown(JSON.stringify(runTown(openTown(), 15 * HOUR, ideas)));
  assert.deepEqual(JSON.parse(JSON.stringify(runTown(saved, 18 * HOUR, ideas))), JSON.parse(JSON.stringify(runTown(openTown(), 18 * HOUR, ideas))));
  const history = createHistory(saved);
  history.know(ideas);
  const then = history.at(14 * HOUR + 5);
  assert.ok(scenesAt(then, 14 * HOUR + 5).some(({ id }) => id === "a"));
  const kevin = everybodyIn(then).find(({ id }) => id === "kevin")!;
  assert.ok(!whereabouts(then, kevin, 14 * HOUR + 5).spot.inside);
  assert.ok(scenesAt(history.at(15.5 * HOUR + 5), 15.5 * HOUR + 5).length);
});
test("people's own residents move in, do as they are told, and it is all written down", () => {
  const at = 14 * HOUR;
  const told: TownEvent[] = [
    { id: "in", at, kind: "arrival", resident: BEA }, { id: "say", at: at + 60, kind: "order", who: "bea", order: { do: "say", text: "Good morning.", mood: "happy" } },
    { id: "wear", at: at + 80, kind: "order", who: "bea", order: { do: "wear", change: { hat: "crown", on: [{ kind: "cape", color: "#cf3f34" }], paint: { top: "#cf3f34" } } } }, { id: "meet", at: at + 90, kind: "order", who: "bea", order: { do: "meet", other: "gus" } },
    { id: "not-yours", at: at + 95, kind: "order", who: "gus", order: { do: "go", x: 0, z: 0 } },
  ];
  const history = createHistory();
  history.know(told);
  const bea = () => everybodyIn(history.at(at + 70)).find(({ id }) => id === "bea")!;
  assert.equal(whereabouts(history.at(at + 61), bea(), at + 61).says, "Good morning.");
  const later = history.at(at + 15 * MINUTE);
  assert.equal(everybodyIn(later).find(({ id }) => id === "bea")!.look.hat, "crown");
  assert.deepEqual(everybodyIn(later).find(({ id }) => id === "bea")!.look.garments.at(-1), { kind: "cape", color: "#cf3f34" });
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

const KEVIN_TIE = (town: TownState) => everybodyIn(town).find(({ id }) => id === "kevin")!.look.garments.find(({ kind }) => kind === "tie")?.color;
test("make Kevin's tie yellow, and it is yellow, and stays yellow", () => {
  const ids = RESIDENTS.map(({ id }) => id);
  const at = 14.3 * HOUR;
  /** What a model really answered once: a scene about a tie that forgets to change it. */
  const forgetful = { title: "The tie", told: "Kevin talked about his tie", cast: ["kevin", "odile"], steps: [{ kind: "say", who: "kevin", mood: "proud", text: "Behold my tie." }, { kind: "act", who: "odile", action: "clap", mood: "happy" }] };
  for (const answer of [ensured(forgetful, "Make Kevin's tie yellow", openTown()), plainReading("make kevins tie yellow", openTown(), at, 30)]) {
    const event = ideaEvent({ ...readDraft(answer, ids), id: "tie", from: at, x: 30 });
    const before = runTown(openTown(), at + 1, [event]);
    assert.equal(KEVIN_TIE(before), "#cf3f34");
    const scene = before.log.find(({ id }) => id === "tie")!;
    assert.equal(asPlayed(scene.script, everybodyIn(before).find(({ id }) => id === "kevin")!).person.look.garments[0]!.color, "#f4c62f");
    assert.equal(KEVIN_TIE(runTown(openTown(), 2 * DAY, [event])), "#f4c62f");
  }
});
test("what is plainly asked for is found, and nothing is made up", () => {
  const stepOf = (wish: string) => { const steps = (ensured({ cast: ["gus"], steps: [] }, wish, runTown(openTown(), 14 * HOUR + 60, [{ id: "in", at: 14 * HOUR, kind: "arrival", resident: BEA }]), "bea") as { steps: Record<string, unknown>[] }).steps; return steps; };
  const cases: [string, Record<string, unknown>[]][] = [
    ["Make Kevin's tie yellow", [{ kind: "wear", who: "kevin", change: { on: [{ kind: "tie", color: "#f4c62f" }] } }]],
    ["paint the bank pink", [{ kind: "paint", place: "bank", change: { wall: "#f3a0b6" } }]],
    ["Give Gus a purple top hat", [{ kind: "wear", who: "gus", change: { "hat": "top-hat", paint: { hat: "#6f4a9e" } } }]],
    ["turn Gus into a frog", [{ kind: "wear", who: "gus", change: { species: "frog" } }]],
    ["turn Nell blue", [{ kind: "wear", who: "nell", change: { paint: { skin: "#3b7fc9" } } }]],
    ["take off Kevin's tie", [{ kind: "wear", who: "kevin", change: { off: ["tie"] } }]],
    ["make my scarf green", [{ kind: "wear", who: "bea", change: { on: [{ kind: "scarf", color: "#4f9d4a" }] } }]],
    ["Paint the roof of Agnes's house red", [{ kind: "paint", place: "agnes", change: { roof: "#cf3f34" } }]],
    ["Turn my house into a castle with a red roof", [{ kind: "paint", place: "bea", change: { roof: "#cf3f34", style: "castle" } }]],
    ["a blue boat runs into Nell", []], ["everybody dances", []], ["Odile bakes a golden cake for the mayor", []], ["Kevin and Dot play chess", []],
  ];
  for (const [wish, steps] of cases) assert.deepEqual(stepOf(wish), steps, wish);
});
test("a house is painted for everybody, and weather lingers", () => {
  const at = 14.3 * HOUR;
  const draft = readDraft({ cast: ["gus"], things: [{ id: "bun", base: "cake" }], steps: [{ kind: "paint", place: "the bank", change: { wall: "hot pink", style: "castle" } }, { kind: "weather", weather: "things", of: "bun" }, { kind: "say", who: "gus", text: "Fine." }] }, ["gus"]);
  const event = ideaEvent({ ...draft, id: "p", from: at, x: 30 });
  const later = runTown(openTown(), at + 60, [event]);
  assert.deepEqual([housesAt(later, later.time).get("bank")!.wall, housesAt(later, later.time).get("bank")!.style], ["#ff4f9e", "castle"]);
  assert.equal(weatherAt(later, later.time)?.of?.id, "bun");
  assert.equal(weatherAt(runTown(openTown(), at + 600, [event]), at + 600), undefined);
});
test("somebody else's idea changes a person's own character for that scene only, and never its name or kind", () => {
  const at = 14.3 * HOUR;
  const draft = readDraft({ cast: ["bea"], steps: [{ kind: "wear", who: "bea", change: { hat: "crown", species: "frog" } }, { kind: "become", who: "bea", name: "Stinky", job: "queen" }] }, ["bea"]);
  const bea = (by?: string) => everybodyIn(runTown(openTown(), at + 60, [{ id: "in", at: at - 600, kind: "arrival", resident: BEA }, ideaEvent({ ...draft, id: "x", from: at, x: 90, ...(by && { by }) })])).find(({ id }) => id === "bea")!;
  assert.deepEqual([bea().look.hat, bea().look.species, bea().name, bea().job], ["chef", "bear", "Bea", "beekeeper"]);
  assert.deepEqual([bea("bea").look.hat, bea("bea").look.species, bea("bea").name, bea("bea").job], ["crown", "bear", "Bea", "queen"]);
});
test("the town follows one story from chapter to chapter, and people choose with their feet", () => {
  const at = 14 * HOUR;
  const chapter = (id: string, number: number, closes: number): StoredEvent => ({ id, at: at + number * 600, done: { kind: "chapter", chapter: { saga: "moon", sagaTitle: "The moon moves in", number, of: 5, heading: `Part ${number}`, question: "Now what?", closes, choices: [{ label: "Hide it", means: "They hide the moon." }, { label: "Feed it", means: "They feed the moon." }],
    draft: JSON.stringify({ title: `Moon ${number}`, told: `the moon did thing ${number}`, cast: ["mayor"], newcomers: [{ id: "moon-man", species: "alien" }], steps: [{ kind: "arrive", who: "moon-man" }, { kind: "act", who: "mayor", action: "wave", mood: "proud" }] }) } } });
  const vote = (id: string, when: number, choice: number): StoredEvent => ({ id, at: when, done: { kind: "order", who: "bea", order: { do: "vote", choice } as { do: string } } });
  const events = eventsFrom([{ id: "in", at: at + 10, done: { kind: "arrival", resident: BEA } }, chapter("c1", 1, at + 900), vote("early", at + 601, 0), vote("v1", at + 700, 0), vote("v2", at + 720, 1), vote("late", at + 950, 0), chapter("c2", 2, at + 1500)]);
  const deciding = runTown(openTown(), at + 740, events);
  assert.deepEqual(deciding.story?.votes, { bea: 1 });
  const bea = everybodyIn(deciding).find(({ id }) => id === "bea")!;
  assert.ok(whereabouts(deciding, bea, at + 740).spot.x < -20, "nobody stands at the sign");
  const next = runTown(openTown(), at + 1300, events);
  assert.deepEqual(next.story?.before, [{ id: "c1", number: 1, heading: "Part 1", told: "the moon did thing 1", chosen: "Feed it", votes: 1 }]);
  assert.ok(next.log.find(({ id }) => id === "c2")!.because.includes("c1"));
  const audience = everybodyIn(next).filter((one) => { const { spot } = whereabouts(next, one, next.story!.from + 2); return spot.x < -8 && !spot.inside; });
  assert.ok(audience.length > 6, `only ${audience.length} came to the square`);
});
test("a town from before there were looks can be read, and so can what was done to it", () => {
  const { makeovers: _, repaintings: __, sagas: ___, ...old } = runTown(openTown(), 14 * HOUR, []);
  const look = { id: "old", species: "cat", madeOf: "", skin: "orange", top: "blue", legs: "navy", hair: "none", hairColor: "brown", hat: "top-hat", face: "none", outfit: "tie", accent: "red", height: 1 };
  const resident = { ...BEA, id: "old", name: "Old Tom", look, house: { wall: "yellow", roof: "brown", sign: "TEA" }, home: "plot-1-0" };
  const town = readTown(JSON.stringify({ ...old, settlers: [resident], newcomers: [{ ...resident, id: "guest", look: { ...look, id: "guest" }, house: undefined }] }));
  const events = eventsFrom([{ id: "w", at: 14 * HOUR + 5, done: { kind: "order", who: "old", order: { do: "wear", hat: "crown", outfit: "cape", top: "red" } as { do: string } } }, { id: "g", at: 14 * HOUR + 9, done: { kind: "order", who: "old", order: { do: "go", x: 20 } as { do: string } } }], ["old"]);
  const tom = everybodyIn(runTown(town, 15 * HOUR, events)).find(({ id }) => id === "old")!;
  assert.deepEqual([tom.look.paint.skin, tom.look.hat, tom.look.paint.top, tom.house!.wall], ["#e88132", "crown", "#cf3f34", "#f4c62f"]);
});

test("three days with visitors doing as they please leave a history in which nothing is impossible", () => {
  const chance = chanceFor("visitors");
  const WISHES = ["a dragon brings a piano", "everybody dances in the rain", "a giant robot", "two tiny sharks and a cake", "gus floats away", "a ghost with a lamp", "it is night and there is a rocket"];
  const history = new Map<string, Scene>();
  const people: string[] = [];
  let town = openTown();
  let made = 0;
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
      if (draft && ideasWaiting(town, time) < 8) events.push(ideaEvent({ ...readDraft(draft, everybodyIn(town).map((one) => one.id)), id, from: time + 5, x }));
    } else if (people.length) {
      const who = chance.pick(people);
      const order = chance.pick<Order>([{ do: "go", x: chance.between(-40, 190), z: chance.between(-2, 6) }, { do: "act", action: chance.pick(ACTIONS), mood: "happy" }, { do: "say", ...chance.pick(SAYINGS) }, { do: "meet", other: chance.pick(["gus", "odile", ...people]) }, { do: "rest" }]);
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

test("somebody called Constructor can win a fight, and is as real as anybody", () => {
  const draft = readDraft({ title: "A robot moves in", told: "a robot moved in", cast: ["bea"], newcomers: [{ id: "constructor", species: "robot" }], settles: ["constructor"], steps: [{ kind: "arrive", who: "constructor" }, { kind: "act", who: "constructor", action: "wave", mood: "happy" }] }, ["bea"]);
  const at = 13.2 * HOUR;
  const events: TownEvent[] = [{ id: "in", at, kind: "arrival", resident: BEA }, ideaEvent({ ...draft, id: "idea", from: at + 20, x: 30, by: "bea" })];
  for (let i = 0; i < 8; i++) events.push({ id: `f${i}`, at: at + 120 + i * 60, kind: "order", who: "bea", order: { do: "deed", deed: "fight", other: "constructor", always: false } });
  const town = runTown(openTown(), at + 900, events);
  assert.ok(town.newcomers.some(({ id }) => id === "constructor"));
  assert.ok(town.log.some(({ deed }) => deed === "fight"));
  assert.equal(JSON.stringify(runTown(readTown(JSON.stringify(runTown(openTown(), at + 300, events.filter((one) => one.at <= at + 300)))), at + 900, events.filter((one) => one.at > at + 300)).lives), JSON.stringify(town.lives));
});
test("somebody who changes their mind about the second thing still walks to the first one", () => {
  const at = 13.2 * HOUR;
  const order = (id: string, after: number, deed: string, other?: string): TownEvent => ({ id, at: at + after, kind: "order", who: "bea", order: { do: "deed", deed, always: false, ...(other && { other }) } });
  const others = ["gus", "odile", "dot", "nell", "agnes", "tobias"];
  for (const other of others) {
    const events: TownEvent[] = [{ id: "in", at, kind: "arrival", resident: BEA }, order(`a-${other}`, 30, "fight", other), order(`b-${other}`, 31, "disco"), order(`c-${other}`, 32, "moonwalk")];
    let town = runTown(openTown(), at + 30, events);
    let before = whereabouts(town, BEA, at + 30);
    for (let time = at + 30.1; time < at + 80; time += 0.1) {
      town = runTown(town, time, events);
      const now = whereabouts(town, BEA, time);
      assert.ok(now.walking?.flying || before.walking?.flying || Math.hypot(now.spot.x - before.spot.x, now.spot.z - before.spot.z) < 3, `${other}: from ${before.spot.x} to ${now.spot.x} after ${time - at}`);
      before = now;
    }
  }
});
