/** Where somebody can walk between the furniture, and how. In metres from the middle of the room, or in cells from its left corner at the back. */
import { CELL, furnitureCalled, ROOM, sizeOf, type FurnitureId, type Placed } from "../../src/room.ts";
import { HALF_DEEP, HALF_WIDE } from "./craft.ts";

export interface Cell { readonly x: number; readonly z: number }
export interface Spot { readonly x: number; readonly z: number }
/** One row of floor in front of the furniture is always free, so that everybody gets everywhere. */
export const ROWS = ROOM.deep + 1;
export const middleOf = ({ x, z }: Cell): Spot => ({ x: (x + 0.5) * CELL - HALF_WIDE, z: (z + 0.5) * CELL - HALF_DEEP });
const within = (value: number, most: number) => Math.max(0, Math.min(most - 1, value));
export const cellAt = ({ x, z }: Spot): Cell => ({ x: within(Math.floor((x + HALF_WIDE) / CELL), ROOM.wide), z: within(Math.floor((z + HALF_DEEP) / CELL), ROWS) });
/** What it hangs from is somebody else's concern. Heads go under it. */
const OVERHEAD: ReadonlySet<FurnitureId> = new Set(["disco-ball"]);
const isInTheWay = ({ kind }: Placed) => { const { hangs, lies } = furnitureCalled(kind); return !hangs && !lies && !OVERHEAD.has(kind); };

const indexOf = ({ x, z }: Cell) => z * ROOM.wide + x;
const cellOf = (index: number): Cell => ({ x: index % ROOM.wide, z: Math.floor(index / ROOM.wide) });
/** Cells with something in them, row by row from the back. */
export type Taken = readonly boolean[];
export const takenBy = (pieces: readonly Placed[]): Taken => {
  const taken = Array<boolean>(ROOM.wide * ROWS).fill(false);
  for (const one of pieces) { if (!isInTheWay(one)) continue; const { wide, deep } = sizeOf(one); for (let x = 0; x < wide; x++) for (let z = 0; z < deep; z++) taken[indexOf({ x: one.x + x, z: one.z + z })] = true; }
  return taken;
};
export const isFree = (taken: Taken, { x, z }: Cell) => x >= 0 && z >= 0 && x < ROOM.wide && z < ROWS && !taken[indexOf({ x, z })];
const best = <One>(all: readonly One[], costs: (one: One) => number): One | undefined => all.reduce<{ readonly one: One; readonly cost: number } | undefined>((least, one) => { const cost = costs(one); return least && least.cost <= cost ? least : { one, cost }; }, undefined)?.one;
const freeCells = (taken: Taken) => taken.flatMap((isTaken, i) => (isTaken ? [] : [cellOf(i)]));
const apart = (a: Cell, b: Cell) => Math.hypot(a.x - b.x, a.z - b.z);
export const nearestFree = (taken: Taken, to: Cell): Cell => best(freeCells(taken), (one) => apart(one, to))!;

/** Whatever is no wider than this disappears behind somebody's head if they stand right beside it. */
const SMALL = 2;
/** Beside what they use rather than in front of it, so that it can be seen, and near to where they are. */
export const standsAt = (taken: Taken, piece: Placed, from: Cell): Cell => {
  const { wide, deep } = sizeOf(piece);
  const [last, nearest] = [Math.max(piece.z + deep - 1, piece.z), Math.max(1, deep)];
  return best(freeCells(taken), (one) => {
    const [across, along] = [Math.max(piece.x - one.x, one.x - (piece.x + wide - 1), 0), Math.max(piece.z - one.z, one.z - last, 0)];
    const isInFront = across === 0 && one.z > last;
    const isBehind = one.z < piece.z + nearest / 2 - 1;
    return Math.abs(Math.max(across, along) - (wide <= SMALL ? 2 : 1)) * 6 + (across && along ? 1 : 0) + (isInFront ? 3 : 0) + (isBehind ? 1.5 : 0) + (across === 0 && along === 0 ? 8 : 0) + apart(one, from) * 0.25;
  })!;
};

/** Where they go next. What is in the way they take in one leap. */
export interface Step extends Spot { readonly isLeap: boolean }
/** As long as this way round is shorter, nobody leaps over anything. */
const [LEAP, INTO_THE_AIR] = [3, 14];
const AROUND = [-1, 0, 1].flatMap((x) => [-1, 0, 1].map((z) => ({ x, z }))).filter(({ x, z }) => x || z);
export const wayTo = (taken: Taken, from: Cell, to: Cell): readonly Step[] => {
  const costs = Array<number>(taken.length).fill(Infinity);
  const cameFrom = new Map<number, number>();
  const open = new Set([indexOf(from)]);
  costs[indexOf(from)] = 0;
  while (open.size) {
    const here = best([...open], (one) => costs[one]!)!;
    open.delete(here);
    if (here === indexOf(to)) break;
    const { x, z } = cellOf(here);
    for (const by of AROUND) {
      const next = { x: x + by.x, z: z + by.z };
      if (next.x < 0 || next.z < 0 || next.x >= ROOM.wide || next.z >= ROWS) continue;
      const [isBlocked, wasBlocked] = [!isFree(taken, next), Boolean(taken[here])];
      /** Nobody squeezes past a corner. */
      if (by.x && by.z && !isBlocked && !wasBlocked && !(isFree(taken, { x: next.x, z }) && isFree(taken, { x, z: next.z }))) continue;
      const cost = costs[here]! + Math.hypot(by.x, by.z) * (isBlocked ? LEAP : 1) + (isBlocked && !wasBlocked ? INTO_THE_AIR : 0);
      const index = indexOf(next);
      if (cost < costs[index]!) { costs[index] = cost; cameFrom.set(index, here); open.add(index); }
    }
  }
  const cells: Cell[] = [];
  for (let at: number | undefined = indexOf(to); at !== undefined && at !== indexOf(from); at = cameFrom.get(at)) cells.unshift(cellOf(at));
  const ways = cells.flatMap((cell, i) => (isFree(taken, cell) ? [{ ...cell, isLeap: i > 0 && !isFree(taken, cells[i - 1]!) }] : []));
  let last = from;
  /** Straight on wherever nothing is between. */
  const steps: Step[] = [];
  for (let i = 0; i < ways.length; i++) {
    let far = i;
    if (!ways[i]!.isLeap) while (far + 1 < ways.length && !ways[far + 1]!.isLeap && isClear(taken, last, ways[far + 1]!)) far++;
    steps.push({ ...middleOf(ways[far]!), isLeap: ways[i]!.isLeap });
    last = ways[far]!;
    i = far;
  }
  return steps;
};
/** Whether somebody as wide as people are gets from one to the other without a turn. */
const isClear = (taken: Taken, from: Cell, to: Cell) => {
  const long = apart(from, to);
  const [ax, az] = [(-(to.z - from.z) / long) * 0.42, ((to.x - from.x) / long) * 0.42];
  for (let k = 0; k <= long; k += 0.2) for (const side of [-1, 1]) if (!isFree(taken, { x: Math.round(from.x + ((to.x - from.x) * k) / long + ax * side), z: Math.round(from.z + ((to.z - from.z) * k) / long + az * side) })) return false;
  return true;
};
