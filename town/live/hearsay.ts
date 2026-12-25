/** Who is out and where, put together from what is heard at once about the part of town in the picture, and now and then about all of it. */
import { expectedAt, HEARD_WITHIN, type KnownFooting } from "../src/footing.ts";

/** Metres. Whoever was this close to the edge may just have walked out of it. */
const EDGE = 10;

export const createHearsay = () => {
  let known = new Map<string, KnownFooting>();
  let close = new Set<string>();
  const newer = (row: KnownFooting) => { const before = known.get(row.who); return before && before.at > row.at ? before : row; };
  return {
    /** Everybody within reach of `x`, as the town has them at `time`. */
    near: (rows: readonly KnownFooting[], x: number, time: number) => {
      close = new Set(rows.map(({ who }) => who));
      for (const row of rows) known.set(row.who, newer(row));
      for (const [who, row] of known) if (!close.has(who) && Math.abs(expectedAt(row, time - row.at).x - x) < HEARD_WITHIN - EDGE) known.delete(who);
    },
    /** Everybody there is. */
    all: (rows: readonly KnownFooting[]) => {
      const kept = [...known].filter(([who]) => close.has(who));
      known = new Map([...kept, ...rows.map((row) => [row.who, newer(row)] as const)]);
    },
    /** Nothing is heard at once any more. */
    lookAway: () => { close = new Set(); },
    /** Who are close by, as far as is known. */
    howMany: () => close.size,
    rows: (): readonly KnownFooting[] => [...known.values()],
  };
};
