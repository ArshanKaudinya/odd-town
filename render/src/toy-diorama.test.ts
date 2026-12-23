import assert from "node:assert/strict";
import { test } from "node:test";
import { buildPlace } from "./design/place.ts";
import { COLOR_NAMES } from "./colors.ts";
import { SKIES, type Place, type Sky } from "./story-spec.ts";
import { flipped, headTurn } from "./styles/toy-diorama/flip.ts";
import { hourOf, type Hour } from "./styles/toy-diorama/hour.ts";

const built = (place: Partial<Place>) => buildPlace({ id: "here", indoors: false, sky: "day", ground: "grass", wall: "cream", backdrop: "none", things: [], ...place }, () => { throw new Error("no things here"); });

test("every sky lights the set as itself", () => {
  const hours: Record<Sky, Hour> = { day: "day", sunset: "sunset", night: "night", storm: "storm", space: "space", underwater: "underwater" };
  for (const sky of SKIES) assert.equal(hourOf(built({ sky })), hours[sky]);
});

test("a room is a room, whatever the colour of its walls", () => {
  for (const wall of COLOR_NAMES) {
    assert.equal(hourOf(built({ indoors: true, wall })), "indoors");
    assert.equal(hourOf(built({ indoors: true, wall, sky: "night" })), "evening indoors");
  }
});

const TURNS = Array.from({ length: 721 }, (_, i) => ((i - 360) * Math.PI) / 180);

test("a flat person is never seen as a splinter, at whatever turn they come to rest", () => {
  for (const turn of TURNS) assert.ok(Math.abs(Math.cos(flipped(turn).angle)) > 0.5, `edge-on at ${turn}`);
});

test("whoever faces the lens keeps their face in sight when they look to the side", () => {
  for (const body of TURNS.filter((turn) => Math.cos(turn) > 0.2)) {
    for (const onNeck of TURNS.filter((turn) => Math.abs(turn) <= Math.PI / 2)) assert.equal(flipped(headTurn(body, onNeck)).back, false);
  }
});

test("a flat person shows its back exactly when it is turned past the side", () => {
  for (const turn of TURNS) {
    const { angle, back } = flipped(turn);
    assert.equal(back, Math.cos(angle) < 0);
    if (Math.cos(turn) > 0.2) assert.equal(back, false);
    if (Math.cos(turn) < -0.4) assert.equal(back, true);
  }
});

test("both sides turn alike, and nobody jumps when they stand still or turn right round", () => {
  for (const turn of TURNS.filter((angle) => Math.abs(Math.sin(angle)) > 0.01)) assert.ok(Math.abs(flipped(turn).angle + flipped(-turn).angle) < 1e-9);
  assert.equal(flipped(0).angle, 0);
  assert.ok(Math.abs(Math.cos(flipped(Math.PI).angle) + 1) < 1e-9);
});
