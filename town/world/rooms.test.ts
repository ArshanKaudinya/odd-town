import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { fits, FURNITURE_IDS, furnitureCalled, MOST_PIECES, ROOM, type FurnitureId, type Placed } from "../src/room.ts";
import { RESIDENTS } from "../src/residents.ts";
import { roomOfResident } from "../src/rooms-of-residents.ts";
import type { Moment } from "./rooms/craft.ts";
import { MODELS } from "./rooms/models.ts";
import { firstPlace, placedAt, pushed, standsIn, turnedOn } from "./rooms/placing.ts";
import { createShowroom } from "./rooms/showroom.ts";
import { cellAt, isFree, middleOf, ROWS, standsAt, takenBy, wayTo } from "./rooms/ways.ts";
import type { Piece as Part } from "./workshop.ts";

const DOOR = { x: 0, z: ROWS - 1 };
const crowded = () => {
  const pieces: Placed[] = [];
  for (const kind of [...FURNITURE_IDS, ...FURNITURE_IDS]) { const one = pieces.length < MOST_PIECES ? firstPlace(kind, pieces) : undefined; if (one) pieces.push(one); }
  return pieces;
};
const built = (kind: FurnitureId) => {
  const [showroom, root, room] = [createShowroom(), new THREE.Group(), new THREE.Group()];
  const parts: Part[] = [];
  room.add(root);
  const update = MODELS[kind].build({ home: root, room, tip: () => {}, part: (lay, at = [0, 0, 0], on = root) => { const part = showroom.part(`${kind} ${parts.length}`, lay, at, on); parts.push(part); return part; } }) ?? undefined;
  return { showroom, room, parts, update };
};
const moment = (of: Partial<Moment>): Moment => ({ since: 1e6, time: 0, isOn: false, times: 1, taken: 0, person: [1, 0, 0.5], top: 1.7, hour: 12, ...of });

test("the first place for a piece is one it fits, until there is none", () => {
  const pieces: Placed[] = [];
  for (let next = firstPlace("bath", pieces); next; next = firstPlace("bath", pieces)) { assert.ok(fits(next, pieces)); pieces.push(next); }
  assert.ok(pieces.length > 3);
  assert.ok(!Array.from({ length: ROOM.wide * ROOM.deep }, (_, i) => ({ kind: "bath" as const, x: i % ROOM.wide, z: Math.floor(i / ROOM.wide), turns: 0 })).some((one) => fits(one, pieces)));
});

test("a piece goes back to the same cells when it is let go where it stands", () => {
  for (const kind of FURNITURE_IDS) for (const turns of furnitureCalled(kind).hangs ? [0] : [0, 1, 2, 3]) {
    const one: Placed = { kind, x: 3, z: furnitureCalled(kind).hangs ? 0 : 4, turns };
    const { x, z } = standsIn(one);
    assert.deepEqual(placedAt(one, x, z), one, `${kind}, turned ${turns} times`);
  }
});

test("an arrow key takes a piece past whatever is in the way, and not out of the room", () => {
  const [stool, table]: Placed[] = [{ kind: "stool", x: 0, z: 5, turns: 0 }, { kind: "table", x: 1, z: 5, turns: 0 }];
  const past = pushed(stool!, 1, 0, [table!]);
  assert.ok(past && past.x > table!.x && fits(past, [table!]));
  assert.equal(pushed(stool!, -1, 0, [table!]), undefined);
});

test("a long piece in a corner turns, beside where it was if need be", () => {
  const sofa: Placed = { kind: "sofa", x: 0, z: 0, turns: 0 };
  const turned = turnedOn(sofa, []);
  assert.ok(turned && turned.turns === 1 && fits(turned, []));
  assert.equal(turnedOn({ kind: "portrait", x: 2, z: 0, turns: 0 }, []), undefined);
});

test("everybody gets from the door to every piece of every house, and stands on free floor there", () => {
  for (const pieces of [crowded(), ...RESIDENTS.map(({ id }) => roomOfResident(id).pieces)]) {
    const taken = takenBy(pieces);
    for (const one of pieces) {
      const to = standsAt(taken, one, DOOR);
      assert.ok(isFree(taken, to), one.kind);
      const last = wayTo(taken, DOOR, to).at(-1);
      if (to.x !== DOOR.x || to.z !== DOOR.z) assert.deepEqual(last && cellAt(last), to, `${one.kind}: they do not get there`);
    }
  }
});

test("nobody leaps over anything they can walk round", () => {
  const taken = takenBy([{ kind: "table", x: 5, z: 4, turns: 0 }]);
  const way = wayTo(taken, { x: 4, z: 4 }, { x: 9, z: 4 });
  assert.ok(way.length > 0 && way.every(({ isLeap }) => !isLeap));
  assert.deepEqual(cellAt(middleOf({ x: 9, z: 4 })), { x: 9, z: 4 });
});

for (const id of FURNITURE_IDS) test(`${furnitureCalled(id).label} can be built, used and taken away`, () => {
  const { showroom, room, parts, update } = built(id);
  const { lasts, peak, isSwitch } = MODELS[id].use;
  assert.ok(parts.length > 0 && lasts > 0);
  assert.ok(peak > 0 && (isSwitch || peak < lasts), "nothing would be seen of it where nothing may move");
  for (let since = 0; since < lasts + 1; since += 0.05) {
    update?.(moment({ since, time: since, isOn: Boolean(isSwitch), taken: Math.min(1, since) }));
    room.updateMatrixWorld(true);
    for (const part of parts) assert.ok(part.matrixWorld.elements.every(Number.isFinite), `${since} seconds in, a part of it is nowhere`);
  }
  showroom.settle();
  showroom.remove(parts);
  showroom.close();
});

/** As the graphics card is told, which three.js keeps to itself. */
interface Drawing { readonly _geometryInfo: readonly { readonly count: number }[]; readonly _instanceInfo: readonly { readonly visible: boolean; readonly active: boolean; readonly geometryIndex: number }[] }
test("a house full of the thirty heaviest things stays light", () => {
  const trianglesOf = (kind: FurnitureId) => {
    const { showroom, room, parts, update } = built(kind);
    update?.(moment({}));
    room.updateMatrixWorld(true);
    showroom.settle();
    const corners = (showroom.root.children as unknown as readonly Drawing[]).flatMap(({ _geometryInfo: shapes, _instanceInfo: all }) => all.map(({ visible, active, geometryIndex }) => (visible && active ? shapes[geometryIndex]!.count : 0)));
    showroom.remove(parts);
    showroom.close();
    return corners.reduce((sum, one) => sum + one, 0) / 3;
  };
  const heaviest = FURNITURE_IDS.map(trianglesOf).sort((a, b) => b - a).slice(0, MOST_PIECES).reduce((sum, one) => sum + one, 0);
  assert.ok(heaviest > 1000 && heaviest < 50_000, `${Math.round(heaviest)} triangles, before their shadows`);
});
