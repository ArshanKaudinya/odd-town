/** How a thing falls apart into cubes. Each cube's whole flight follows from its number, so any frame can be drawn on its own. */
import { clamp, noise } from "../../geometry.ts";
import type { Paint, Volume } from "./volume.ts";

/** One loose cube: its middle and width in metres, before anything has moved. */
export interface Crumb { readonly x: number; readonly y: number; readonly z: number; readonly width: number; readonly paint: Paint }
/** Turned about y, then about x. `size` is a share of its width. */
export interface Tumble { readonly x: number; readonly y: number; readonly z: number; readonly turn: number; readonly tip: number; readonly size: number }

/** Few enough to stay readable on a phone. */
const MOST = 340;
/** Gathers the outside of a sculpture into loose cubes, coarser until there are few enough. */
export const crumbsOf = (volume: Volume, cube: number): readonly Crumb[] => {
  const { from, to } = volume;
  for (let step = 1; ; step++) {
    const crumbs: Crumb[] = [];
    const filled = (x: number, y: number, z: number) => volume.at(x, y, z) > 0;
    const start = from.map((value) => Math.floor(value / step) * step);
    for (let z = start[2]!; z < to[2]; z += step) for (let y = start[1]!; y < to[1]; y += step) for (let x = start[0]!; x < to[0]; x += step) {
      const counts = new Map<number, number>();
      let bare = false;
      for (let k = z; k < z + step; k++) for (let j = y; j < y + step; j++) for (let i = x; i < x + step; i++) {
        const paint = volume.at(i, j, k);
        if (!paint) continue;
        const open = !filled(i - 1, j, k) || !filled(i + 1, j, k) || !filled(i, j + 1, k) || !filled(i, j, k - 1) || !filled(i, j, k + 1);
        bare ||= open;
        counts.set(paint, (counts.get(paint) ?? 0) + (open ? 4 : 1));
      }
      if (!bare) continue;
      const [paint] = [...counts].reduce((best, entry) => (entry[1] > best[1] ? entry : best));
      crumbs.push({ x: (x + step / 2) * cube, y: (y + step / 2) * cube, z: (z + step / 2) * cube, width: step * cube, paint: volume.paints[paint - 1]! });
    }
    if (crumbs.length <= MOST) return crumbs;
  }
};

/** A little slower than life, so that the eye can follow. */
const GRAVITY = 6.4;
const BOUNCE = 0.36;
const BOUNCES = 2;
const QUARTER = Math.PI / 2;

/** Where one cube is, `seconds` after the thing as big as `extent` metres broke. Every cube ends up flat on the floor or on the heap. */
export const tumbleOf = ({ x, y, z, width }: Crumb, index: number, extent: number, seconds: number): Tumble => {
  const [chance, second, third, fourth] = [0, 1, 2, 3].map((salt) => noise(index * 1.37 + salt * 17.1)) as [number, number, number, number];
  const size = 0.72 + 0.28 * chance;
  const half = (width * size) / 2;
  const force = Math.sqrt(extent);
  const out = Math.hypot(x, z) || 1;
  /** The crack runs up from the floor. */
  const since = Math.max(0, seconds - (y / extent) * 0.07);
  const sideways = force * (0.16 + 0.62 * second ** 2);
  const [awayX, awayZ] = [(x / out) * sideways + (third - 0.5) * 0.5 * force, (z / out) * sideways * 0.8 + (fourth - 0.35) * 0.5 * force];
  let rising = force * (0.5 + 1.5 * chance * (0.4 + 0.6 * clamp(y / extent)));
  /** Near the middle, cubes come to lie on others. */
  const heaped = Math.hypot(awayX, awayZ) < 0.3 * force && third > 0.45 ? 1 + Math.floor(fourth * 2) : 0;
  const floor = Math.min(y, half + heaped * width * 0.8);
  const flights: { readonly start: number; readonly height: number; readonly rising: number; readonly lasting: number; readonly pace: number }[] = [];
  let [start, height, pace] = [0, y, 1];
  for (let hop = 0; hop <= BOUNCES; hop++) {
    const lasting = (rising + Math.sqrt(rising ** 2 + 2 * GRAVITY * Math.max(0, height - floor))) / GRAVITY;
    flights.push({ start, height, rising, lasting, pace });
    rising = (GRAVITY * lasting - rising) * BOUNCE;
    start += lasting;
    height = floor;
    pace *= 0.45;
  }
  const flight = flights.findLast((one) => since >= one.start)!;
  const flown = Math.min(since - flight.start, flight.lasting);
  const travelled = flights.reduce((sum, one) => sum + one.pace * clamp(since - one.start, 0, one.lasting), 0);
  const landed = clamp(since / start);
  return {
    x: x + awayX * travelled, z: z + awayZ * travelled, y: Math.max(floor, flight.height + flight.rising * flown - (GRAVITY / 2) * flown ** 2),
    turn: (chance - 0.5) * 5 * landed, tip: Math.round((second - 0.5) * 9) * QUARTER * landed, size: since > 0 ? 1 + (size - 1) * clamp(since / 0.1) : 1,
  };
};
