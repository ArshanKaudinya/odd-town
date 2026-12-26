import assert from "node:assert/strict";
import { test } from "node:test";
import { RESIDENTS } from "./residents.ts";
import { FIRST_ROOM, fits, MOST_PIECES, readRoom } from "./room.ts";
import { roomOfResident } from "./rooms-of-residents.ts";

test("everybody who was here from the start has a room of their own, and all of it fits", () => {
  for (const { id } of RESIDENTS) {
    const room = roomOfResident(id);
    assert.notEqual(room, FIRST_ROOM, id);
    assert.ok(room.pieces.length <= MOST_PIECES, id);
    for (const one of room.pieces) assert.ok(fits(one, room.pieces.filter((other) => other !== one)), `${id}: ${one.kind} at ${one.x}, ${one.z}`);
    assert.deepEqual(readRoom(JSON.parse(JSON.stringify(room))), room, id);
  }
});
test("whoever is not known has what everybody finds at first", () => assert.equal(roomOfResident("constructor"), FIRST_ROOM));
