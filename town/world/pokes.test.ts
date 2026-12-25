import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { RESIDENTS } from "../src/residents.ts";
import { isSafe } from "../src/safety.ts";
import { createPokes, pokeOf, type Poked } from "./pokes.ts";

const AT = [12, 0, -3] as const;
const poked = (more: Partial<Poked>): Poked => ({ kind: "house", id: "gus", name: "Gus", at: AT, nth: 1, hour: 12, ...more });
const lamp = { kind: "prop", id: "lamp-0-2", name: "", root: new THREE.Group() } as const;
const TREE = { kind: "tree", id: "tree-0-1", name: "", root: new THREE.Group() } as const;

test("whatever is poked gives something to see and to hear, every time", () => {
  const things = [...RESIDENTS.map(({ id }) => ({ kind: "house", id }) as const), { kind: "tree", id: "tree-0-1" }, ...["lamp-0-2", "flowers-1", "cart-pies", "barrel-0", "bicycle-3", "clock-tower", "bench-4"].map((id) => ({ kind: "prop", id }) as const)] as const;
  for (const thing of things) for (const hour of [3, 9, 14, 19, 23.5]) for (let nth = 1; nth <= 24; nth++) {
    const poke = pokeOf(poked({ ...thing, hour, nth }))!;
    assert.ok(poke.effects.length + poke.flights.length > 0 && poke.sound, `${thing.id} gives nothing the ${nth}th time`);
    if (poke.says) assert.ok(isSafe(poke.says.text) && poke.says.text.length <= 60, poke.says.text);
  }
});
test("people, places and those who pass by are not for poking", () => {
  for (const kind of ["person", "place", "plot", "critter"] as const) assert.equal(pokeOf(poked({ kind })), undefined);
});
test("behind a door they answer by day, never twice the same in a row, and snore at night", () => {
  for (const { id } of RESIDENTS) {
    const said = Array.from({ length: 12 }, (_, i) => pokeOf(poked({ id, nth: i + 1, hour: 15 }))!.says!.text);
    said.slice(1).forEach((text, i) => assert.notEqual(text, said[i]));
  }
  assert.equal(pokeOf(poked({ hour: 3 }))!.sound, "snore");
  assert.equal(pokeOf(poked({ hour: 3 }))!.effects[0]!.burst, "zzz");
});
test("a tree drops its leaves, and now and then a bird or an acorn", () => {
  const given = Array.from({ length: 12 }, (_, i) => pokeOf(poked({ kind: "tree", id: "tree-0-1", nth: i + 1 }))!.flights.map(({ what }) => what));
  assert.ok(given.every((all) => all.includes("leaves")));
  for (const rare of ["bird", "acorn"] as const) { const times = given.filter((all) => all.includes(rare)).length; assert.ok(times > 0 && times < 6, `${times} times a ${rare}`); }
});
test("what a poke gives goes on for a while and is then gone", () => {
  const pokes = createPokes();
  assert.equal(pokes.current(0).effects.length, 0);
  pokes.poke(TREE, 12, 100);
  assert.equal(pokes.current(100.5).flights[0]!.since, 0.5);
  assert.deepEqual(pokes.current(110), { effects: [], flights: [], bubbles: [] });
});
test("whoever is asked again stops talking first, and a hundred pokes are no more than a few", () => {
  const pokes = createPokes();
  const house = { kind: "house", id: "gus", name: "Gus", root: new THREE.Group() } as const;
  pokes.poke(house, 12, 0); pokes.poke(house, 12, 0.2);
  assert.equal(pokes.current(0.3).bubbles.length, 1);
  for (let i = 0; i < 100; i++) pokes.poke(lamp, 12, 1);
  const { effects } = pokes.current(1.1);
  assert.ok(effects.length <= 16);
  assert.equal(new Set(effects.map(({ key }) => key)).size, effects.length);
});
test("nothing flies about for those who asked for less movement", () => {
  const pokes = createPokes({ still: true });
  pokes.poke(TREE, 12, 0);
  assert.equal(pokes.current(0.1).flights.length, 0);
});
