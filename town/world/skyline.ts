/** How high somebody has to fly to get over whatever is at a place: roofs, treetops, hills, the lighthouse and the mountain. */
import { NIGHTCAP } from "../src/mountain.ts";
import type { PlaceId } from "../src/places.ts";
import { placeCalled } from "../src/places.ts";
import { wildsOf } from "./island.ts";
import { CLOCK_TOWER } from "./square.ts";
import type { Point, Terrain } from "./terrain.ts";

/** Metres above the streets. Where somebody can stand it is the ground itself, and everywhere else it is higher than that. */
export type Clearance = (at: Point) => number;
/** Metres. The tallest house there can be, whatever is put up in the street, and the trees outside the town. */
const [ROOFTOPS, FURNITURE, TREETOPS] = [9.3, 3.4, 6.5];
/** Over the water, which lies lower than the streets, and over the wet sand or whatever else lies flat but is not stood on. */
const [WAVES, PUDDLES] = [-0.9, 0.6];
/** Metres from open ground up to which something stands in the street and not in the wilds. */
const BESIDE_THE_WAY = 2.6;
/** What is taller than that, and metres to each side of its middle. */
const PLACES = [["lighthouse", 14.8, 6], ["wrong-tree", 5, 2.6]] as const satisfies readonly (readonly [PlaceId, number, number])[];
const LANDMARKS = [...PLACES.map(([id, height, reach]) => ({ ...placeCalled(id)!.at, height, reach })), { ...CLOCK_TOWER, reach: 3 }, { x: NIGHTCAP.x, z: NIGHTCAP.z, height: NIGHTCAP.top, reach: NIGHTCAP.radius + 0.6 }];

export const createSkyline = (streets: number, ground: Pick<Terrain, "settle" | "heightAt" | "isUnderSky" | "isOffLand">): Clearance => {
  const wilds = wildsOf(streets);
  return (at) => {
    const floor = ground.heightAt(at);
    const stands = ground.settle(at);
    const away = Math.hypot(stands.x - at.x, stands.z - at.z);
    if (away < 0.02) return floor;
    const landmark = LANDMARKS.find(({ x, z, reach }) => Math.hypot(at.x - x, at.z - z) < reach);
    if (landmark) return landmark.height;
    if (!ground.isUnderSky(at)) return ROOFTOPS;
    if (ground.isOffLand(at)) return Math.max(WAVES, floor + PUDDLES);
    return away < BESIDE_THE_WAY ? floor + FURNITURE : Math.max(floor, wilds(at.x, at.z)) + TREETOPS;
  };
};
