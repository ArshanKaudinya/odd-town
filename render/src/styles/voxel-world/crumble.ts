/** How a thing falls apart into cubes. Each cube's whole flight follows from its number, so any frame can be drawn on its own. */
import { clamp, noise } from "../../geometry.ts";
import type { Paint, Volume } from "./volume.ts";

/** One loose cube: its middle and width in metres. */
export interface Crumb { readonly x: number; readonly y: number; readonly z: number; readonly width: number; readonly paint: Paint }
/** Turned about y, then about x. `size` is a share of its width; `settled` goes from 0 to 1 while it falls. */
export interface Tumble { readonly x: number; readonly y: number; readonly z: number; readonly turn: number; readonly tip: number; readonly size: number; readonly settled: number }

/** Few enough to stay readable on a phone. */
const MOST = 340;
/** Gathers the outside of a sculpture into loose cubes, coarser until there are few enough. */
export const crumbsOf = (volume: Volume, cube: number): readonly Crumb[] => {
  const { from, to } = volume;
  const bare: (readonly [x: number, y: number, z: number, paint: number])[] = [];
  for (let z = from[2]; z < to[2]; z++) for (let y = from[1]; y < to[1]; y++) for (let x = from[0]; x < to[0]; x++) {
    const paint = volume.at(x, y, z);
    if (paint && !(volume.at(x - 1, y, z) && volume.at(x + 1, y, z) && volume.at(x, y + 1, z) && volume.at(x, y, z - 1) && volume.at(x, y, z + 1))) bare.push([x, y, z, paint]);
  }
  /** Cubes `step` times as wide cover a surface with about the square of that fewer. */
  for (let step = Math.max(1, Math.floor(Math.sqrt(bare.length / MOST) * 0.8)); ; step++) {
    const gathered = new Map<string, { readonly at: readonly number[]; readonly paints: Map<number, number> }>();
    for (const [x, y, z, paint] of bare) {
      const at = [x, y, z].map((value) => Math.floor(value / step));
      const key = at.join();
      let lump = gathered.get(key);
      if (!lump) gathered.set(key, (lump = { at, paints: new Map() }));
      lump.paints.set(paint, (lump.paints.get(paint) ?? 0) + 1);
    }
    if (gathered.size > MOST) continue;
    return [...gathered.values()].map(({ at, paints }) => {
      const [x, y, z] = at.map((value) => (value + 0.5) * step * cube) as [number, number, number];
      const [paint] = [...paints].reduce((best, entry) => (entry[1] > best[1] ? entry : best));
      return { x, y, z, width: step * cube, paint: volume.paints[paint - 1]! };
    });
  }
};

/** A flat top above the floor that cubes may come to rest on, such as a table's. */
export interface Ledge { readonly left: number; readonly right: number; readonly back: number; readonly front: number; readonly top: number }
/** Where something broke: the middle of its foot, how big it was, and what it stood on if not the floor. */
export interface Break { readonly x: number; readonly y: number; readonly z: number; readonly extent: number; readonly ledge?: Ledge }

/** A little slower than life, so that the eye can follow. */
const GRAVITY = 6.4;
const BOUNCE = 0.36;
const BOUNCES = 2;
const QUARTER = Math.PI / 2;

/** Where the cube that began at `start` in the scene is, `seconds` after the break. Every cube ends up flat on the ledge, on the floor or on the heap. */
export const tumbleOf = (start: Crumb, index: number, { x: middleX, y: foot, z: middleZ, extent, ledge }: Break, seconds: number): Tumble => {
  const [chance, second, third, fourth] = [0, 1, 2, 3].map((salt) => noise(index * 1.37 + salt * 17.1)) as [number, number, number, number];
  const size = 0.72 + 0.28 * chance;
  const force = Math.sqrt(extent);
  const [fromX, fromZ] = [start.x - middleX, start.z - middleZ];
  const out = Math.hypot(fromX, fromZ) || 1;
  const height = clamp((start.y - foot) / extent);
  /** The crack runs up from the foot. */
  const since = Math.max(0, seconds - height * 0.07);
  const sideways = force * (0.16 + 0.62 * second ** 2);
  const [awayX, awayZ] = [(fromX / out) * sideways + (third - 0.5) * 0.5 * force, (fromZ / out) * sideways * 0.8 + (fourth - 0.35) * 0.5 * force];
  /** Near the middle, cubes come to lie on others. */
  const heaped = Math.hypot(awayX, awayZ) < 0.3 * force && third > 0.45 ? 1 + Math.floor(fourth * 2) : 0;
  const lying = (start.width * size) / 2 + heaped * start.width * 0.8;

  let [x, y, z, rising, pace, begun] = [start.x, start.y, start.z, force * (0.5 + 1.5 * chance * (0.4 + 0.6 * height)), 1, 0];
  let now = { x, y, z };
  for (let hop = 0; hop <= BOUNCES; hop++) {
    const highest = y + rising ** 2 / (2 * GRAVITY);
    /** What starts below where it could lie, inside a heap, stays below. */
    const landing = (surface: number) => { const level = Math.min(surface + lying, highest); return { level, lasting: (rising + Math.sqrt(2 * GRAVITY * (highest - level))) / GRAVITY }; };
    const after = (lasting: number) => ({ x: x + awayX * pace * lasting, z: z + awayZ * pace * lasting });
    const onLedge = ledge && y >= ledge.top - 0.01 ? landing(ledge.top) : undefined;
    const spot = onLedge && after(onLedge.lasting);
    const { level, lasting } = onLedge && spot && spot.x > ledge!.left && spot.x < ledge!.right && spot.z > ledge!.back && spot.z < ledge!.front ? onLedge : landing(0);
    const flown = clamp(since - begun, 0, lasting);
    if (since >= begun) now = { ...after(flown), y: flown < lasting ? y + rising * flown - (GRAVITY / 2) * flown ** 2 : level };
    ({ x, z } = after(lasting));
    y = level;
    rising = Math.max(0, GRAVITY * lasting - rising) * BOUNCE;
    begun += lasting;
    pace *= 0.45;
  }
  const settled = clamp(since / begun);
  return { ...now, turn: (chance - 0.5) * 5 * settled, tip: Math.round((second - 0.5) * 9) * QUARTER * settled, size: since > 0 ? 1 + (size - 1) * clamp(since / 0.1) : 1, settled };
};
