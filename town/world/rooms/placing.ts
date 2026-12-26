/** Finding a place for a piece of furniture. The rules say what is allowed; this looks for the next thing that is. */
import { CELL, fits, furnitureCalled, ROOM, sizeOf, type FurnitureId, type Placed } from "../../src/room.ts";
import { HALF_DEEP, HALF_WIDE } from "./craft.ts";

/** Metres from the middle of the room to the middle of a piece, on the floor or at the back wall. */
export const standsIn = (one: Placed) => { const { wide, deep } = sizeOf(one); return { x: (one.x + wide / 2) * CELL - HALF_WIDE, z: (one.z + deep / 2) * CELL - HALF_DEEP }; };
const inside = (value: number, most: number) => Math.max(0, Math.min(most, Math.round(value)));
/** The cells it takes if its middle is as near as possible to this. */
export const placedAt = <One extends Placed>(one: One, x: number, z: number): One => {
  const { wide, deep } = sizeOf(one);
  return { ...one, x: inside((x + HALF_WIDE) / CELL - wide / 2, ROOM.wide - wide), z: furnitureCalled(one.kind).hangs ? 0 : inside((z + HALF_DEEP) / CELL - deep / 2, ROOM.deep - deep) };
};
const TURNS = [0, 1, 2, 3] as const;
const waysToTurn = (kind: FurnitureId) => (furnitureCalled(kind).hangs ? [0] : TURNS);
const nearest = <One>(all: readonly One[], far: (one: One) => number) => all.length ? all.reduce((a, b) => (far(b) < far(a) ? b : a)) : undefined;
const allPlaces = <One extends Placed>(one: One): readonly One[] => Array.from({ length: ROOM.wide * ROOM.deep }, (_, i) => ({ ...one, x: i % ROOM.wide, z: Math.floor(i / ROOM.wide) }));

/** As near to the middle as there is room, and turned only if it has to be. */
export const firstPlace = (kind: FurnitureId, others: readonly Placed[]): Placed | undefined => {
  for (const turns of waysToTurn(kind)) {
    const place = nearest(allPlaces({ kind, x: 0, z: 0, turns }).filter((one) => fits(one, others)), (one) => { const { x, z } = standsIn(one); return Math.hypot(x, z * 1.2); });
    if (place) return place;
  }
  return undefined;
};
/** A step that way, or on the far side of whatever is there. */
export const pushed = <One extends Placed>(one: One, dx: number, dz: number, others: readonly Placed[]): One | undefined => {
  for (let i = 1; i < Math.max(ROOM.wide, ROOM.deep); i++) { const next = { ...one, x: one.x + dx * i, z: one.z + dz * i }; if (fits(next, others)) return next; }
  return undefined;
};
/** Turned to the right on the spot, or beside it if it is as long as it is. */
const SIDESTEPS = 3;
export const turnedOn = <One extends Placed>(one: One, others: readonly Placed[]): One | undefined => {
  const { x, z } = standsIn(one);
  for (const by of waysToTurn(one.kind).slice(1)) {
    const next = placedAt({ ...one, turns: (one.turns + by) % 4 }, x, z);
    const place = nearest(allPlaces(next).filter((place) => Math.max(Math.abs(place.x - next.x), Math.abs(place.z - next.z)) <= SIDESTEPS && fits(place, others)), (place) => Math.hypot(place.x - next.x, place.z - next.z));
    if (place) return place;
  }
  return undefined;
};
