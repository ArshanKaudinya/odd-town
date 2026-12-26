import assert from "node:assert/strict";
import { test } from "node:test";
import { HOUR } from "./clock.ts";
import { deedCalled, isFirstTime, PAYS_FIRST_TIME } from "./deeds.ts";
import type { Order, TownEvent } from "./events.ts";
import { lifeOf, NEW_LIFE, POCKET_MONEY } from "./lives.ts";
import { BUY, chapterOf, CHAPTERS, CHAT, FAVOUR, favourOf, FAVOURS, FIND, furthered, gainsBetween, goalFor, hasStatue, PAYS_A_SIGNATURE, PAYS_A_TASK, signedBy, stageOf, UNVEILING, WEAR } from "./petition.ts";
import { placeCalled } from "./places.ts";
import { RESIDENTS, type Resident } from "./residents.ts";
import { isSafe } from "./safety.ts";
import { play } from "./scenes/play.ts";
import { SOCK } from "./socks.ts";
import { SPRINT } from "./sprint.ts";
import { openTown, runTown, type TownState } from "./town.ts";

const BEA: Resident = { ...RESIDENTS[1]!, id: "bea", name: "Bea", look: { ...RESIDENTS[1]!.look, id: "bea" }, voice: "optimist", home: "plot-1-3", work: "plot-1-3" };
const opened = (hour: number) => runTown(openTown(), hour * HOUR + 60, [{ id: "in", at: hour * HOUR, kind: "arrival", resident: BEA }]);
const NOT_DEEDS = [CHAT, FIND, BUY, WEAR, SPRINT, SOCK];
let nth = 0;
const told = (town: TownState, order: Order, seconds: number) => runTown(town, town.time + seconds, [{ id: `o${nth++}`, at: town.time + 1, kind: "order", who: "bea", order } satisfies TownEvent]);
/** What somebody would do about a goal that has no deed of its own. */
const ORDERS: Readonly<Record<string, Order>> = { race: { do: "sprint", seconds: 40 }, shop: { do: "buy", ware: "confetti-popper" }, clothes: { do: "wear", change: { on: [{ kind: "scarf", color: "#ff0000" }] } } as Order };
const pursued = (town: TownState): TownState => {
  const goal = goalFor(lifeOf(town, "bea"))!;
  const order = goal.deed ? { do: "deed", deed: goal.deed, ...(goal.with && { other: goal.with }) } as const : goal.opens === "secret" ? { do: "deed", deed: goal.key.startsWith("nell") ? "meet-snail" : "detective" } as const : ORDERS[goal.opens!]!;
  return told(town, order, 90);
};

test("all twelve want something, each in a chapter of three, and what they want is there", () => {
  assert.deepEqual(FAVOURS.map(({ who }) => who).toSorted(), RESIDENTS.map(({ id }) => id).toSorted());
  assert.equal(CHAPTERS.length, 4);
  for (const { who, title, asks, thanks, tasks } of FAVOURS) {
    for (const { label, how, feats, with: other, place, opens } of tasks) {
      assert.ok(label.length <= 32 && isSafe(label) && isSafe(how) && how.length <= 90, label);
      for (const feat of feats) assert.ok(NOT_DEEDS.includes(feat) || deedCalled(feat), feat);
      if (other) assert.equal(deedCalled(feats[0])?.needs, "somebody", label);
      if (place) assert.ok(placeCalled(place), place);
      if (!opens) assert.equal(deedCalled(feats[0])?.place, place, label);
    }
    for (const lines of [asks("bea"), thanks("bea")]) for (const step of play(lines)) {
      if ("who" in step) assert.ok([who, "bea"].includes(step.who), `${title}: ${step.who}`);
      if (step.kind === "say") assert.ok(isSafe(step.text), step.text);
    }
  }
});

test("somebody new is sent to the first neighbour, then on to each task, and is paid for all of it", () => {
  const asked = furthered({ lives: { bea: NEW_LIFE } } as unknown as TownState, "bea", { names: [FAVOUR], with: "dot" }).town;
  assert.equal(goalFor(NEW_LIFE)!.with, "dot");
  assert.equal(goalFor(lifeOf(asked, "bea"))!.deed, "lemonade");
  const bought = furthered(asked, "bea", { names: ["lemonade"] }).town;
  const spoken = furthered(bought, "bea", { names: ["speech"] }).town;
  assert.equal(goalFor(lifeOf(spoken, "bea"))!.label, "Go back to Dot");
  const signed = furthered(spoken, "bea", { names: [FAVOUR], with: "dot" }).town;
  assert.deepEqual(signedBy(lifeOf(signed, "bea")), ["dot"]);
  assert.equal(lifeOf(signed, "bea").coins, POCKET_MONEY + 2 * PAYS_A_TASK + PAYS_A_SIGNATURE);
  assert.deepEqual(gainsBetween(lifeOf(spoken, "bea"), lifeOf(signed, "bea")).map(({ favour, isSigned }) => [favour.who, isSigned]), [["dot", true]]);
});

test("the three of a chapter can be asked in any order, and nobody else signs before they have", () => {
  const asked = furthered({ lives: { bea: NEW_LIFE } } as unknown as TownState, "bea", { names: [FAVOUR], with: "kevin" }).town;
  assert.equal(goalFor(lifeOf(asked, "bea"))!.for, "kevin");
  assert.deepEqual(furthered(asked, "bea", { names: [FAVOUR], with: "mayor" }).gains, []);
  assert.equal(stageOf(lifeOf(asked, "bea"), favourOf("mayor")!).kind, "later");
});

test("a task counts only once it is wanted, and only with whoever it is meant for", () => {
  const life = { lives: { bea: { ...NEW_LIFE, done: { "favour:dot": 1, "favour:kevin": 3 } } } } as unknown as TownState;
  assert.deepEqual(furthered(life, "bea", { names: ["speech"] }).gains, []);
  assert.deepEqual(furthered(life, "bea", { names: ["disco-together"], with: "gus" }).gains, []);
  assert.equal(furthered(life, "bea", { names: ["disco-together"], with: "kevin" }).gains.length, 1);
});

for (const hour of [13.2, 26]) test(`the whole petition can be played from a start at ${hour % 24} o'clock, and ends with a statue`, () => {
  let town = opened(hour);
  const steps = FAVOURS.reduce((sum, { tasks }) => sum + tasks.length + 2, 0) + 1;
  for (let i = 0; i < steps; i++) {
    const before = goalFor(lifeOf(town, "bea"));
    assert.ok(before, `over after ${i} of ${steps}`);
    /** Whoever is in the middle of something else is asked again. */
    for (let tries = 0; tries < 4 && goalFor(lifeOf(town, "bea"))?.key === before.key; tries++) town = pursued(town);
    assert.notEqual(goalFor(lifeOf(town, "bea"))?.key, before.key, `stuck at ${before.key}: ${before.label}, ${town.log.at(-1)?.told}`);
  }
  const life = lifeOf(town, "bea");
  assert.equal(chapterOf(life), CHAPTERS.length);
  assert.ok(hasStatue(life));
  assert.equal(goalFor(life), undefined);
  assert.equal(town.statue?.who, "bea");
  assert.equal(town.notes.filter(({ told: note }) => note.endsWith("signed for a statue of Bea")).length > 0, true);
  assert.equal(runTown(town, town.time + 10, [{ id: "out", at: town.time + 1, kind: "departure", who: "bea" }]).statue, undefined);
});

test("doing something for the first time pays a little, and only then", () => {
  const once = told(opened(13.2), { do: "deed", deed: "twist" }, 40);
  assert.equal(lifeOf(once, "bea").coins, POCKET_MONEY + PAYS_FIRST_TIME);
  assert.equal(lifeOf(told(once, { do: "deed", deed: "twist" }, 40), "bea").coins, POCKET_MONEY + PAYS_FIRST_TIME);
  assert.ok(!isFirstTime(NEW_LIFE, "hold-egg") && !isFirstTime(NEW_LIFE, UNVEILING));
});
