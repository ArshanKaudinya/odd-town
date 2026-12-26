import assert from "node:assert/strict";
import { test } from "node:test";
import { lifeOf } from "./lives.ts";
import { acquired, FIRST_ROOM, fits, furnished, FURNITURE, FURNITURE_IDS, furnitureCalled, hasFurniture, isInRoom, readRoom, ROOM, roomOf, sizeOf, type Placed } from "./room.ts";
import { openTown, type TownState } from "./town.ts";

const WHO = "bea";
const rich = (coins: number): TownState => { const town = openTown(); return { ...town, lives: { [WHO]: { ...lifeOf(town, WHO), coins } } }; };

test("the first room is made of what everybody has, and all of it fits", () => {
  for (const one of FIRST_ROOM.pieces) { assert.ok(fits(one, FIRST_ROOM.pieces.filter((other) => other !== one)), one.kind); assert.ok(hasFurniture(lifeOf(openTown(), WHO), one.kind), one.kind); }
});
test("every piece fits into an empty room, whichever way it is turned", () => {
  for (const kind of FURNITURE_IDS) for (const turns of furnitureCalled(kind).hangs ? [0] : [0, 1, 2, 3]) assert.ok(fits({ kind, x: 0, z: 0, turns }, []), `${kind} ${turns}`);
  assert.deepEqual(sizeOf({ kind: "bed", turns: 1 }), { wide: FURNITURE.bed.deep, deep: FURNITURE.bed.wide });
});
test("things do not stand in each other or out of the room, but they do stand on rugs", () => {
  const bed: Placed = { kind: "bed", x: 4, z: 4, turns: 0 };
  assert.ok(!fits({ kind: "stool", x: 5, z: 5, turns: 0 }, [bed]));
  assert.ok(fits({ kind: "round-rug", x: 3, z: 3, turns: 0 }, [bed]));
  assert.ok(!isInRoom({ ...bed, x: ROOM.wide - 1 }) && !isInRoom({ ...bed, x: 0.5 }) && !isInRoom({ kind: "crooked-picture", x: 0, z: 3, turns: 0 }));
});
test("furniture costs its price once, and nobody puts up what is not theirs", () => {
  const { price } = FURNITURE.sofa;
  const town = acquired(rich(price + 1), WHO, "sofa")!;
  assert.equal(lifeOf(town, WHO).coins, 1);
  assert.equal(acquired(town, WHO, "sofa"), undefined);
  assert.equal(acquired(rich(price - 1), WHO, "sofa"), undefined);
  assert.equal(acquired(rich(500), WHO, "moon-lamp"), undefined, "thanks for a job was sold");
  const room = furnished(town, WHO, { ...FIRST_ROOM, pieces: [{ kind: "sofa", x: 0, z: 0, turns: 0 }, { kind: "throne", x: 6, z: 0, turns: 0 }] });
  assert.deepEqual(roomOf(lifeOf(room, WHO)).pieces.map(({ kind }) => kind), ["sofa"]);
});
test("a room is read again as it was stored, and nonsense becomes the first room", () => {
  assert.deepEqual(readRoom(JSON.parse(JSON.stringify(FIRST_ROOM))), FIRST_ROOM);
  const odd = readRoom({ paper: { kind: "lava", color: 7 }, pieces: [{ kind: "tank", x: 1, z: 1, turns: 0 }, { kind: "bed", x: 99, z: 0, turns: 0 }, ...Array.from({ length: 50 }, () => ({ kind: "stool", x: 1, z: 1, turns: 0 }))] });
  assert.deepEqual([odd.paper, odd.floor], [FIRST_ROOM.paper, FIRST_ROOM.floor]);
  assert.deepEqual(odd.pieces, [{ kind: "stool", x: 1, z: 1, turns: 0 }], "things were stacked");
});
