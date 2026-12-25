import assert from "node:assert/strict";
import { test } from "node:test";
import { HOUR } from "./clock.ts";
import { DEEDS, deedCalled } from "./deeds.ts";
import { ANIMALS, DANCES, GAMES } from "./deeds/kinds.ts";
import { ERRANDS, errandsDone, errandsNow, rewarded, type Lived } from "./errands.ts";
import type { Order } from "./events.ts";
import { lifeOf, NEW_LIFE, type Bond, type Lives } from "./lives.ts";
import { placeCalled } from "./places.ts";
import { RESIDENTS, type Resident } from "./residents.ts";
import { isSafe } from "./safety.ts";
import { FINDS } from "./secrets.ts";
import { SOCK } from "./socks.ts";
import { SPRINT } from "./sprint.ts";
import { openTown, runTown } from "./town.ts";

const BEA: Resident = { ...RESIDENTS[1]!, id: "bea", name: "Bea", look: { ...RESIDENTS[1]!.look, id: "bea" }, voice: "optimist", home: "plot-1-3", work: "plot-1-3" };
const everything = { ...Object.fromEntries([...DEEDS, ...FINDS].map(({ id }) => [id, 2])), chat: 2, story: 2, [SPRINT]: 2, [SOCK]: 2 };
const FRIENDS: Readonly<Record<string, Bond>> = Object.fromEntries(["gus", "kevin", "nell"].map((who) => [`bea>${who}`, { kind: "friends", since: 1 }]));

test("errands are short orders with their own names, and point to what is there", () => {
  assert.equal(new Set(ERRANDS.map(({ id }) => id)).size, ERRANDS.length);
  assert.equal(new Set(ERRANDS.map(({ label }) => label)).size, ERRANDS.length);
  for (const { label, how, pays, deed, place, goal } of ERRANDS) {
    assert.ok(label.length <= 32 && isSafe(label) && isSafe(how), label);
    assert.ok(pays >= 3 && pays <= 40 && goal > 0, label);
    if (deed) assert.ok(deedCalled(deed), deed);
    if (place) assert.ok(placeCalled(place), place);
  }
  for (const deed of [...DANCES, ...ANIMALS, ...GAMES]) assert.ok(deedCalled(deed), deed);
});

test("nothing is done before it has been done, and one press helps with whatever offers one", () => {
  const fresh: Lived = { life: NEW_LIFE, bonds: [] };
  for (const { id, goal, count, deed } of ERRANDS) {
    assert.ok(count(fresh) < goal, id);
    if (deed && deed !== "befriend") assert.ok(count({ ...fresh, life: { ...NEW_LIFE, done: { [deed]: 1 } } }) > 0, `${deed} does nothing for ${id}`);
  }
});

test("all of them can be done, three at a time, and each is paid once", () => {
  let town: Lives = { lives: { bea: { ...NEW_LIFE, coins: 200, done: everything, owns: ["confetti-popper"] } }, bonds: FRIENDS, asked: [] };
  const paid: string[] = [];
  for (let i = 0; i < ERRANDS.length; i++) {
    const { town: next, finished } = rewarded(town, "bea");
    assert.ok(finished.length <= 3);
    paid.push(...finished.map(({ id }) => id));
    town = next;
  }
  assert.deepEqual(paid, ERRANDS.map(({ id }) => id));
  assert.equal(lifeOf(town, "bea").coins, 200 + ERRANDS.reduce((sum, { pays }) => sum + pays, 0));
  assert.equal(errandsDone({ life: lifeOf(town, "bea") }), ERRANDS.length);
  assert.deepEqual(errandsNow({ life: lifeOf(town, "bea"), bonds: [] }), []);
});

test("somebody new gets through the first five in half a minute each", () => {
  let town = runTown(openTown(), 13.5 * HOUR, [{ id: "in", at: 13.2 * HOUR, kind: "arrival", resident: BEA }]);
  const orders: readonly Order[] = [{ do: "deed", deed: "wave" }, { do: "deed", deed: "wish" }, { do: "deed", deed: "high-five", other: "gus" }, { do: "deed", deed: "secret", other: "gus" }, { do: "deed", deed: "bow" }];
  orders.forEach((order, i) => {
    if (order.do === "deed" && order.deed === "bow") { const { x, z } = placeCalled("fountain")!.spot; town = runTown(town, town.time + 12, [{ id: "go", at: town.time + 1, kind: "order", who: "bea", order: { do: "go", x, z } }]); }
    const begun = town.time;
    const next = runTown(town, begun + 60, [{ id: `e${i}`, at: begun + 1, kind: "order", who: "bea", order }]);
    const note = next.notes.find(({ id }) => id === `e${i}-${ERRANDS[i]!.id}`);
    assert.ok(note, `${ERRANDS[i]!.id} was not paid`);
    assert.ok(note.at - begun < 45, `${ERRANDS[i]!.id} took ${note.at - begun} s`);
    town = next;
  });
  assert.equal(errandsDone({ life: lifeOf(town, "bea") }), 5);
});
