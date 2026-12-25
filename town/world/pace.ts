/** Finds the finest picture a device can draw in time. Pictures can also be late for other reasons, such as a battery that is being saved, so a coarser one that does not come quicker is taken back. */

/** Seconds from one picture to the next. */
const [SLOW, SMOOTH] = [1 / 50, 1 / 56];
/** It takes this many pictures to tell how quick they are. The first few after a change are always late. */
const [LOOKED_AT, SETTLES] = [50, 6];
/** How much of the time a coarser picture may still take to be worth it. */
const WORTH_IT = 0.92;
/** Counted in findings: how long until something finer is tried, at first and at most, and until something coarser is tried again that did not help. */
const [TRIES_FINER_AFTER, MOST_PATIENCE, GIVES_UP_FOR] = [10, 160, 80];

/** `levels` go from the finest to the coarsest. The answer takes the seconds since the last picture, and gives the level for the next one. */
export const createPace = (levels: number, finest: number) => {
  let level = finest;
  let gaps: number[] = [];
  let toSettle = SETTLES;
  let tried: { readonly from: number; readonly gap: number } | undefined;
  let [patience, untilFiner, untilCoarser] = [TRIES_FINER_AFTER, TRIES_FINER_AFTER, 0];
  const go = (to: number) => { level = to; toSettle = SETTLES; };
  const attempt = (to: number, gap: number) => { tried = { from: level, gap }; go(to); };
  const judge = (gap: number, { from, gap: before }: { readonly from: number; readonly gap: number }) => {
    tried = undefined;
    const isFiner = level < from;
    const isGood = isFiner ? gap < SLOW : gap < before * WORTH_IT;
    if (isGood) { untilFiner = patience; return; }
    if (isFiner) untilFiner = patience = Math.min(MOST_PATIENCE, patience * 2); else untilCoarser = GIVES_UP_FOR;
    go(from);
  };
  return (seconds: number): number => {
    if (toSettle > 0) { toSettle--; return level; }
    gaps.push(seconds);
    if (gaps.length < LOOKED_AT) return level;
    /** The one in the middle, because something new that is being built makes a few of them late. */
    const gap = gaps.sort((a, b) => a - b)[LOOKED_AT >> 1]!;
    gaps = [];
    untilFiner--; untilCoarser--;
    if (tried) judge(gap, tried);
    else if (gap > SLOW && level < levels - 1 && untilCoarser <= 0) attempt(level + 1, gap);
    else if (gap < SMOOTH && level > finest && untilFiner <= 0) attempt(level - 1, gap);
    return level;
  };
};
