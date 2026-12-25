/** The town at any moment, past or present. Keeps a copy every so often, so that looking back is quick and a late idea only undoes what came after it. */
import { DAY, HOUR } from "./clock.ts";
import type { TownEvent } from "./events.ts";
import { lookBack, openTown, runTown, type TownState } from "./town.ts";

const EVERY = HOUR / 2;
/** Nobody can look back further than this from the page. */
const KEPT_FOR = DAY;
/** Seconds of the future that are worked out in one go. */
const FORESEES_AT_ONCE = 5;

export const createHistory = (opening: TownState = openTown()) => {
  let events: readonly TownEvent[] = [];
  let kept: TownState[] = [opening];
  let latest = opening;
  /** The moment in the past that was looked at last, because somebody who looks back sees one moment after the other. */
  let seen = opening;
  /** The future as far as it has been worked out, and the last one that was finished. */
  let [forecast, foreseen]: [TownState | undefined, TownState | undefined] = [undefined, undefined];
  const at = (time: number): TownState => {
    if (time < opening.time) return lookBack(opening, time);
    if (time >= latest.time) return (latest = runTown(keptUntil(time), time, events));
    const from = keptUntil(time);
    return (seen = runTown(seen.time <= time && seen.time > from.time ? seen : from, time, events));
  };
  const keptUntil = (time: number): TownState => {
    if (latest.time <= time && time - latest.time < EVERY && latest.time > kept.at(-1)!.time) return latest;
    for (let last = kept.at(-1)!; last.time + EVERY <= time; last = kept.at(-1)!) kept.push(runTown(last, last.time + EVERY, events));
    if (kept.length > KEPT_FOR / EVERY + 1) kept = [opening, ...kept.slice(-KEPT_FOR / EVERY)];
    return kept.findLast((one) => one.time <= time) ?? opening;
  };
  return {
    at,
    /** How it goes on from `now` until `time` if nobody does anything else. Only the first one is worked out at once. After that each call does a little, and what was foreseen before is good enough until it is done. */
    ahead: (now: number, time: number): TownState => {
      if (!forecast || forecast.time < now) forecast = at(now);
      if (forecast.time < time) forecast = runTown(forecast, foreseen ? Math.min(time, forecast.time + FORESEES_AT_ONCE) : time, events);
      if (forecast.time >= time) foreseen = forecast;
      return foreseen ?? forecast;
    },
    /** Tells the town about everything that was done to it, in the order in which it happened. */
    know: (all: readonly TownEvent[]) => {
      const changed = all.find((event, i) => events[i]?.id !== event.id || events[i]?.at !== event.at);
      const since = Math.min(changed?.at ?? Infinity, all.length < events.length ? events[all.length]!.at : Infinity);
      events = all;
      if (since === Infinity) return;
      kept = kept.filter((one) => one === opening || one.time < since);
      if (latest.time >= since) latest = kept.at(-1)!;
      if (seen.time >= since) seen = opening;
      if (forecast && forecast.time >= since) forecast = undefined;
    },
  };
};
