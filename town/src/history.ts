/** The town at any moment, past or present. Keeps a copy every so often, so that looking back is quick and a late idea only undoes what came after it. */
import { DAY, HOUR } from "./clock.ts";
import type { Happening } from "./happening.ts";
import { lookBack, openTown, runTown, type TownState } from "./town.ts";

const EVERY = HOUR / 2;
/** Nobody can look back further than this from the page. */
const KEPT_FOR = DAY;
/** An idea reaches back this far, because people set out for it before it starts. */
const REACH = 10;

export const createHistory = (opening: TownState = openTown()) => {
  let ideas: readonly Happening[] = [];
  let kept: TownState[] = [opening];
  let latest = opening;
  const at = (time: number): TownState => {
    if (time < opening.time) return lookBack(opening, time);
    if (time >= latest.time) return (latest = runTown(keptUntil(time), time, ideas));
    return runTown(keptUntil(time), time, ideas);
  };
  const keptUntil = (time: number): TownState => {
    if (latest.time <= time && time - latest.time < EVERY && latest.time > kept.at(-1)!.time) return latest;
    for (let last = kept.at(-1)!; last.time + EVERY <= time; last = kept.at(-1)!) kept.push(runTown(last, last.time + EVERY, ideas));
    if (kept.length > KEPT_FOR / EVERY + 1) kept = [opening, ...kept.slice(-KEPT_FOR / EVERY)];
    return kept.findLast((one) => one.time <= time) ?? opening;
  };
  return {
    at,
    /** Tells the town about every idea there is. */
    know: (all: readonly Happening[]) => {
      const changed = all.find((idea, i) => ideas[i]?.id !== idea.id || ideas[i]?.from !== idea.from);
      const since = Math.min(changed?.from ?? Infinity, all.length < ideas.length ? ideas[all.length]!.from : Infinity) - REACH;
      ideas = all;
      if (since === Infinity) return;
      kept = kept.filter((one) => one === opening || one.time < since);
      if (latest.time >= since) latest = kept.at(-1)!;
    },
  };
};
