import assert from "node:assert/strict";
import { test } from "node:test";
import { ACTS } from "./acts.ts";
import { ANIMALS, DANCES, GAMES, movesByKind, peopleByKind } from "./kinds.ts";
import { MOVES } from "./moves.ts";
import { PEOPLE } from "./people.ts";
import { DEEDS } from "../deeds.ts";

test("everything is listed under some kind, and every kind names what exists", () => {
  for (const [kinds, all] of [[movesByKind(MOVES, ACTS.map(({ id }) => id)), MOVES], [peopleByKind(PEOPLE), PEOPLE]] as const)
    assert.deepEqual(new Set(kinds.flatMap(({ deeds }) => deeds.map(({ id }) => id))), new Set(all.map(({ id }) => id)));
  const known = new Set(DEEDS.map(({ id }) => id));
  assert.deepEqual([...DANCES, ...ANIMALS, ...GAMES].filter((id) => !known.has(id)), []);
});
