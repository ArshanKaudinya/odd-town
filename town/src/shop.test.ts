import assert from "node:assert/strict";
import { test } from "node:test";
import { inTurn, type Order, type TownEvent } from "./events.ts";
import { FASTEST_EVER, FASTEST, gestureWith } from "./footing.ts";
import { lifeOf, POCKET_MONEY } from "./lives.ts";
import { RESIDENTS, type Resident } from "./residents.ts";
import { FASTEST_OF_ALL, TO_BE_OWNED, isOnThem, isWare, powersOf, WARE_IDS, wareCalled } from "./shop.ts";
import { everybodyIn, openTown, runTown, type TownState } from "./town.ts";

const WHO = "bea";
const BEA: Resident = { ...RESIDENTS[1]!, id: WHO, name: "Bea", look: { ...RESIDENTS[1]!.look, id: WHO, garments: [] }, home: "plot-1-3" };
const begun = runTown(openTown(), 100, [{ id: "in", at: 50, kind: "arrival", resident: BEA }]);
const told = (id: string, at: number, order: Order): TownEvent => ({ kind: "order", id, at, who: WHO, order });
const rich = (coins: number): TownState => ({ ...begun, lives: { ...begun.lives, [WHO]: { ...lifeOf(begun, WHO), coins } } });
const lookOf = (town: TownState) => everybodyIn(town).find(({ id }) => id === WHO)!.look;
const bought = (town: TownState, ...wares: readonly (typeof WARE_IDS)[number][]) => runTown(town, town.time + 10, inTurn(wares.map((ware, i) => told(`b${i}`, town.time + 1 + i, { do: "buy", ware }))));

test("whoever buys wings pays for them, wears them and can fly", () => {
  const town = bought(rich(100), "wings");
  const { coins, owns } = lifeOf(town, WHO);
  assert.equal(coins, 100 - wareCalled("wings").price);
  assert.deepEqual(owns, ["wings"]);
  assert.ok(isOnThem(wareCalled("wings"), lookOf(town).garments));
  assert.ok(powersOf(owns, lookOf(town).garments).flight);
  assert.equal(powersOf(owns, []).flight, undefined, "they fly without wearing their wings");
});
test("nobody buys anything twice, or for more than they have", () => {
  const twice = bought(rich(100), "water-pistol", "water-pistol");
  assert.equal(lifeOf(twice, WHO).coins, 100 - wareCalled("water-pistol").price);
  const poor = bought(rich(wareCalled("jetpack").price - 1), "jetpack");
  assert.equal(lifeOf(poor, WHO).owns, undefined);
  assert.equal(lifeOf(poor, WHO).coins, wareCalled("jetpack").price - 1);
});
test("somebody can buy something straight away, and everything in the end", () => {
  assert.ok(WARE_IDS.some((id) => wareCalled(id).price <= POCKET_MONEY));
  assert.deepEqual(lifeOf(bought(rich(2000), ...WARE_IDS), WHO).owns, WARE_IDS);
});
test("everything for sale does something", () => {
  for (const id of WARE_IDS) {
    const { toy, gives, wears, pet } = wareCalled(id);
    assert.ok(toy ? gestureWith(id) : pet ?? (gives && wears), id);
  }
  assert.equal(TO_BE_OWNED.get("wings"), "wings");
  assert.equal(FASTEST_EVER, FASTEST * FASTEST_OF_ALL);
});
test("what was stored about a purchase is read again, and nothing that is not for sale", () => {
  assert.ok(isWare("skates") && !isWare("a-tank") && !isWare("toString"));
});
