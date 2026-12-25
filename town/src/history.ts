/** The town at any moment, past or present. Keeps a copy every so often, so that looking back is quick and a late idea only undoes what came after it. */
import { DAY, HOUR } from "./clock.ts";
import type { TownEvent } from "./events.ts";
import { lookBack, openTown, runTown, type TownState } from "./town.ts";

const EVERY = HOUR / 2;
/** Nobody can look back further than this from the page. */
const KEPT_FOR = DAY;

export const createHistory = (opening: TownState = openTown()) => {
  let events: readonly TownEvent[] = [];
  let kept: TownState[] = [opening];
  let latest = opening;
  const at = (time: number): TownState => {
    if (time < opening.time) return lookBack(opening, time);
    if (time >= latest.time) return (latest = runTown(keptUntil(time), time, events));
    return runTown(keptUntil(time), time, events);
  };
  const keptUntil = (time: number): TownState => {
    if (latest.time <= time && time - latest.time < EVERY && latest.time > kept.at(-1)!.time) return latest;
    for (let last = kept.at(-1)!; last.time + EVERY <= time; last = kept.at(-1)!) kept.push(runTown(last, last.time + EVERY, events));
    if (kept.length > KEPT_FOR / EVERY + 1) kept = [opening, ...kept.slice(-KEPT_FOR / EVERY)];
    return kept.findLast((one) => one.time <= time) ?? opening;
  };
  return {
    at,
    /** How it goes on from `now` until `time` if nobody does anything else. */
    ahead: (now: number, time: number) => runTown(at(now), time, events),
    /** Tells the town about everything that was done to it, in the order in which it happened. */
    know: (all: readonly TownEvent[]) => {
      const changed = all.find((event, i) => events[i]?.id !== event.id || events[i]?.at !== event.at);
      const since = Math.min(changed?.at ?? Infinity, all.length < events.length ? events[all.length]!.at : Infinity);
      events = all;
      if (since === Infinity) return;
      kept = kept.filter((one) => one === opening || one.time < since);
      if (latest.time >= since) latest = kept.at(-1)!;
    },
  };
};
