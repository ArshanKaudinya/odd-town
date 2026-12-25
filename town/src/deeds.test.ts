import assert from "node:assert/strict";
import { test } from "node:test";
import { DAY, HOUR } from "./clock.ts";
import { ACHIEVEMENTS, DEEDS } from "./deeds.ts";
import { ideaEvent, inTurn, type Order, type TownEvent } from "./events.ts";
import { readDraft } from "./happening.ts";
import { intentIn } from "./intent.ts";
import { afterwards, bondBetween, lifeOf } from "./lives.ts";
import { PLACE_IDS, PLACES } from "./places.ts";
import { RESIDENTS, type Resident } from "./residents.ts";
import { isSafe } from "./safety.ts";
import { play } from "./scenes/play.ts";
import { everybodyIn, openTown, runTown, scenesAt, whereabouts, type TownState } from "./town.ts";

const person = (id: string, name: string, home: string): Resident => ({ id, name, look: { ...RESIDENTS[1]!.look, id }, job: "beekeeper", voice: "optimist", house: { style: "cottage", wall: "#f4c62f", roof: "#8a5a36", door: "#8a5a36", trim: "#fbfaf6", yard: "flowers", sign: "" }, home, work: home, want: "a quiet afternoon", known: "They keep bees.", wakes: 7, sleeps: 23 });
const [BEA, SID] = [person("bea", "Bea", "plot-1-3"), person("sid", "Sid", "plot-1-6")];
const NOON = 13.2 * HOUR;
const begun = runTown(openTown(), NOON + 90, [{ id: "in", at: NOON, kind: "arrival", resident: BEA }, { id: "in2", at: NOON + 1, kind: "arrival", resident: SID }]);
const order = (id: string, at: number, who: string, what: Order): TownEvent => ({ id, at, kind: "order", who, order: what });
const after = (town: TownState, seconds: number, ...events: readonly TownEvent[]) => runTown(town, town.time + seconds, inTurn(events));
const deed = (name: string, other?: string, always = false): Order => ({ do: "deed", deed: name, ...(other && { other }), always });
const rich = { ...begun, lives: { bea: { ...lifeOf(begun, "bea"), coins: 50 } } };

test("every deed is played within a minute by the one who was told to, wherever they are", () => {
  for (const { id, needs } of DEEDS) {
    const town = after(rich, 100, order(`do-${id}`, rich.time + 1, "bea", deed(id, needs === "somebody" ? "gus" : undefined)));
    const scene = town.log.find((one) => one.id === `do-${id}`);
    assert.ok(scene, `${id} never happened`);
    assert.ok(scene.from < rich.time + 60, `${id} took ${scene.from - rich.time} s to begin`);
    assert.ok(scene.script.cast.includes("bea"));
    assert.equal(lifeOf(town, "bea").done[id], id === "marry" || id === "part" ? undefined : 1);
  }
});

test("everything a deed says is fit for the street, and everything it uses is there", () => {
  for (const one of DEEDS) for (let i = 0; i < 12; i++) {
    const town = after(rich, 100, order(`${one.id}${i}`, rich.time + 1, "bea", deed(one.id, one.needs === "somebody" ? "kevin" : undefined)));
    const { title, told, whispers, script } = town.log.find(({ id }) => id === `${one.id}${i}`)!;
    const lines = script.steps.flatMap((step) => (step.kind === "say" ? [step.text] : []));
    for (const text of [title, told, ...whispers, ...lines, one.label, one.about]) assert.ok(isSafe(text), text);
    for (const step of script.steps) if ("thing" in step && step.thing) assert.ok(script.things.some(({ id }) => id === step.thing), `${one.id} has no ${step.thing}`);
  }
});

test("nobody jumps between deeds, and doing something else drops what they were at alone", () => {
  const events = ["twist", "withdraw", "backflip", "fight", "fish", "ice", "bounce"].map((id, i) => order(`e${i}`, rich.time + 2 + i * 7, "bea", deed(id)));
  let before = whereabouts(rich, BEA, rich.time).spot;
  for (let time = rich.time + 0.5; time < rich.time + 200; time += 0.5) {
    const town = runTown(rich, time, events);
    const { spot } = whereabouts(town, everybodyIn(town).find(({ id }) => id === "bea")!, time);
    assert.ok(Math.hypot(spot.x - before.x, spot.z - before.z) < 14, `from ${before.x} ${before.z} to ${spot.x} ${spot.z} at ${time - rich.time}`);
    assert.ok(scenesAt(town, time).filter(({ script }) => script.cast.includes("bea")).length <= 1);
    before = spot;
  }
});

test("a letter that is always held stays in the hand, also while doing something else and the day after", () => {
  const town = after(begun, 30, order("a", begun.time + 1, "bea", deed("hold-letter")));
  assert.equal(lifeOf(town, "bea").holds?.id, "letter");
  const later = runTown(town, town.time + DAY, []);
  assert.deepEqual(whereabouts(later, BEA, later.time).pastime.holds, lifeOf(later, "bea").holds);
  assert.equal(lifeOf(after(later, 30, order("b", later.time + 1, "bea", deed("put-down"))), "bea").holds, undefined);
});

test("whoever is told to dance always goes on dancing until told to stop", () => {
  const town = after(begun, 200, order("a", begun.time + 1, "bea", deed("twist", undefined, true)));
  assert.equal(whereabouts(town, BEA, town.time).pastime.move, "twist");
  const stopped = after(town, 200, order("b", town.time + 1, "bea", deed("stop")));
  assert.equal(whereabouts(stopped, BEA, stopped.time).pastime.move, undefined);
});

test("money comes out of the bank once an hour and goes into ices", () => {
  const paid = after(begun, 60, order("a", begun.time + 1, "bea", deed("withdraw")));
  const { coins } = lifeOf(paid, "bea");
  assert.ok(coins >= 18);
  const again = after(paid, 60, order("b", paid.time + 1, "bea", deed("withdraw")));
  assert.equal(lifeOf(again, "bea").coins, coins);
  const fed = after(again, 60, order("c", again.time + 1, "bea", deed("ice")));
  assert.equal(lifeOf(fed, "bea").coins, coins - 3);
  const poor = { ...begun, lives: { bea: { ...lifeOf(begun, "bea"), coins: 0 } } };
  assert.equal(lifeOf(after(poor, 60, order("d", poor.time + 1, "bea", deed("ice"))), "bea").holds, undefined);
});

test("somebody else's character is only engaged once their person says yes, and can then be married on the square", () => {
  const asked = after(begun, 60, order("a", begun.time + 1, "bea", deed("propose", "sid")));
  assert.equal(bondBetween(asked, "bea", "sid"), undefined);
  assert.deepEqual(asked.asked.map(({ who, to }) => [who, to]), [["bea", "sid"]]);
  const no = after(asked, 60, order("n", asked.time + 1, "sid", { do: "answer", other: "bea", yes: false }));
  assert.equal(bondBetween(no, "bea", "sid"), undefined);
  assert.equal(no.asked.length, 0);
  const yes = after(asked, 60, order("y", asked.time + 1, "sid", { do: "answer", other: "bea", yes: true }));
  assert.equal(bondBetween(yes, "bea", "sid")?.kind, "engaged");
  const married = after(yes, 160, order("m", yes.time + 1, "sid", deed("marry")));
  assert.equal(bondBetween(married, "bea", "sid")?.kind, "married");
  const gone = after(married, 10, { id: "out", at: married.time + 1, kind: "departure", who: "sid" });
  assert.equal(bondBetween(gone, "bea", "sid"), undefined);
});

test("nobody can be pestered by the same person for long", () => {
  const events = Array.from({ length: 6 }, (_, i) => order(`p${i}`, begun.time + 1 + i * 40, "bea", deed("pie", "sid")));
  assert.ok(after(begun, 300, ...events).log.some(({ title }) => title === "Enough for now"));
});

test("what somebody says is answered in the same scene", () => {
  const town = after(begun, 60, order("t", begun.time + 1, "bea", { do: "talk", other: "gus", text: "Lovely pavement.", mood: "happy", reply: "It used to be longer.", feels: "sad", warmth: 1 }));
  assert.deepEqual(town.log.find(({ id }) => id === "t")!.script.steps.map((step) => step.kind === "say" && step.who), ["bea", "gus"]);
  assert.equal(town.feelings["gus>bea"], 1);
});

test("plain words are understood without a model, and only when they are plain", () => {
  const everybody = everybodyIn(begun);
  const read = (text: string) => { const found = intentIn(text, everybody, "bea"); return found && [found.deed.id, found.other, found.always]; };
  for (const [text, id, other, always = false] of [
    ["dance", "twist"], ["Dance!", "twist"], ["make my character dance", "twist"], ["dancing", "twist"], ["dance with Kevin", "waltz", "kevin"], ["fight Kevin", "fight", "kevin"], ["throw hands with Gus", "fight", "gus"], ["fight", "fight"],
    ["always hold a letter", "hold-letter", undefined, true], ["hold a letter", "hold-letter"], ["go to the bank and get some money", "withdraw"], ["go to the bank", "withdraw"], ["take out some money", "withdraw"], ["propose to Nell", "propose", "nell"], ["Bea proposes to Nell", "propose", "nell"],
    ["do a backflip", "backflip"], ["hug Officer Stoop", "hug", "stoop"], ["buy an ice cream", "ice"], ["go fishing", "fish"], ["say sorry to Odile", "sorry", "odile"], ["always moonwalk", "moonwalk", undefined, true], ["marry Sid", "marry", "sid"], ["sit down", "rest"], ["walk to the fountain", "wish"], ["run to the bank", "withdraw"], ["ride on Gus", "piggyback", "gus"], ["punch Bertrand", "fight", "bertrand"], ["wave", "wave"], ["take a nap", "sleep"],
  ] as const) assert.deepEqual(read(text), [id, other, always], text);
  for (const text of ["Kevin dances", "dance on the bakery roof dressed as a banana", "a dragon opens a bakery", "it rains soup", "fight Kevin and Gus", "make Kevin's tie yellow", "Gus proposes to Nell", "nothing"]) assert.equal(read(text), undefined, text);
});

test("every place can be used, is on ground that can be walked on, and no two are in each other's way", () => {
  assert.deepEqual(PLACES.map(({ id }) => id), [...PLACE_IDS]);
  for (const { id } of PLACES) assert.ok(DEEDS.some(({ place }) => place === id), `nothing to do at ${id}`);
  PLACES.forEach((one, i) => PLACES.slice(i + 1).forEach((other) => assert.ok(Math.hypot(one.spot.x - other.spot.x, one.spot.z - other.spot.z) > 2.4, `${one.id} and ${other.id}`)));
});

test("deeds have their own names, and there are plenty", () => {
  assert.equal(new Set(DEEDS.map(({ id }) => id)).size, DEEDS.length);
  assert.ok(ACHIEVEMENTS.length > 50);
  assert.ok(play("= gus punch odile\n$ gus letter\n/ gus letter odile\n& gus letter odile\n# gus odile").length === 5);
});

const CRAB = { id: "crab-walk", seconds: 0.8, frames: [{ at: 0, crouch: 0.6, side: -9, leftArm: [1, 9] }, { at: 1, crouch: 0.6, side: 0.2 }] };
const crabby = { title: "Sideways", told: "Bea took up walking sideways", cast: ["bea"], moves: [CRAB], where: "pond", steps: [{ kind: "perform", who: "bea", move: "crab-walk", times: 40 }, { kind: "hold", who: "bea", thing: "ice-cream" }, { kind: "give", who: "bea", thing: "submarine", to: "gus" }, { kind: "brawl", who: "bea", with: "gus" }], leaves: [{ kind: "habit", who: "bea", told: "is walking sideways", move: "crab-walk" }, { kind: "holds", who: "bea", thing: "ice-cream" }, { kind: "coins", who: "bea", by: 9999 }, { kind: "habit", who: "sid", told: "is barking", move: "sing" }] };
test("a scene can bring movements of its own, happen at a place and change a life for good", () => {
  const draft = readDraft(crabby, ["bea", "sid", "gus"]);
  assert.deepEqual(draft.script.steps.map(({ kind }) => kind), ["perform", "hold", "brawl"]);
  const [step] = draft.script.steps;
  assert.ok(step?.kind === "perform" && typeof step.move === "object" && step.times === 8 && step.move.frames[0]!.side === -1.2);
  const from = begun.time + 6;
  const town = after(begun, 60, ideaEvent({ ...readDraft({ ...crabby, cast: ["bea", "sid"] }, ["bea", "sid"]), id: "i", from, by: "bea" }));
  assert.equal(town.log.find(({ id }) => id === "i")?.place, "pond");
  assert.equal(whereabouts(town, BEA, town.time).pastime.told, "is walking sideways");
  assert.equal(lifeOf(town, "bea").holds?.id, "ice-cream");
  assert.equal(lifeOf(town, "bea").coins, 30);
  assert.equal(lifeOf(town, "sid").habit, undefined, "somebody else's character was given a habit");
});

test("a name in full wins from a part of a longer one", () => {
  const everybody = [{ id: "me", name: "Bea" }, { id: "kevin", name: "Kevin" }, { id: "k2", name: "Kevin Stone" }];
  assert.equal(intentIn("fight Kevin", everybody, "me")?.other, "kevin");
  assert.equal(intentIn("fight Kevin Stone", everybody, "me")?.other, "k2");
});

test("three things in a row leave everybody a place in each of them", () => {
  const town = after(begun, 4.5, order("a", begun.time + 1, "bea", deed("pie", "sid")), order("b", begun.time + 2.5, "bea", deed("twist")), order("c", begun.time + 4, "sid", deed("wave")));
  for (const scene of town.log.filter(({ until }) => until > town.time)) for (const who of scene.script.cast) assert.ok(town.visits.some((visit) => visit.who === who && visit.until === scene.until), `${who} has no place in ${scene.title}`);
});
test("a promise is to one person, friendship does not end it, and parting does", () => {
  const promised = afterwards(rich, [{ kind: "bond", a: "bea", b: "sid", bond: "engaged" }], { id: "x", time: 1 });
  const crowded = afterwards(promised, [{ kind: "bond", a: "bea", b: "gus", bond: "married" }, { kind: "bond", a: "sid", b: "bea", bond: "friends" }], { id: "y", time: 2 });
  assert.equal(bondBetween(crowded, "bea", "gus"), undefined);
  assert.equal(bondBetween(crowded, "bea", "sid")?.kind, "engaged");
  const parted = after(crowded, 90, order("p", crowded.time + 1, "bea", deed("part", "sid")));
  assert.equal(bondBetween(parted, "bea", "sid"), undefined);
});
test("knocking too early does not start the hour again, and a gift leaves full hands alone", () => {
  const events = [0, 50, 100].map((minutes, i) => order(`w${i}`, begun.time + 1 + minutes * 60, "bea", deed("withdraw")));
  assert.equal(lifeOf(after(begun, 6100, ...events), "bea").done.withdraw, 2);
  const crowned = { ...rich, lives: { ...rich.lives, sid: { ...lifeOf(begun, "sid"), holds: { id: "crown", base: "gift" } as never } } };
  assert.equal(lifeOf(after(crowned, 90, order("g", crowned.time + 1, "bea", deed("give", "sid"))), "sid").holds?.id, "crown");
});
test("one person cannot keep somebody else's character from what its own person wants", () => {
  const nagging = Array.from({ length: 200 }, (_, i) => order(`n${i}`, begun.time + 1 + i * 3, "bea", deed(i % 2 ? "fight" : "hug", "sid")));
  const own = Array.from({ length: 10 }, (_, i) => order(`s${i}`, begun.time + 20 + i * 55, "sid", deed("twist")));
  const town = after(begun, 640, ...nagging, ...own);
  assert.ok((lifeOf(town, "sid").done.twist ?? 0) >= 9, `only ${lifeOf(town, "sid").done.twist} of ten`);
});
test("nobody who left is remembered by name", () => {
  const met = after(rich, 400, ...[0, 1, 2, 3].map((i) => order(`c${i}`, rich.time + 1 + i * 70, "bea", deed("chess", "sid"))));
  const gone = runTown(met, met.time + 5, [{ id: "bye", at: met.time + 1, kind: "departure", who: "sid" }]);
  assert.ok(!JSON.stringify([gone.lives, gone.bonds, gone.feelings]).includes("Sid") && !JSON.stringify(gone.feelings).includes("sid"));
});
