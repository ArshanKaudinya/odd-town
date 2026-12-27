import { useEffect, useState } from "react";
import { browserStorage } from "@/lib/storage";
import { approached, hadEnough, hintFor, type Approach } from "@/lib/town-guidance";
import type { LifeNow, LiveTown, Snapshot } from "@/town/live/engine";
import { isDone, jobAt, jobCalled, type JobId } from "@/town/src/odd-jobs";
import { LESSONS_OVER } from "./use-tips";

const [HELPING, RESTING] = ["odd-job", "odd-jobs-rest"];
/** Milliseconds for which somebody who has left an odd job reads how to find another. */
const LEFT_FOR = 7000;
const isKeptResting = () => browserStorage.read(RESTING) !== null || hadEnough(Number(browserStorage.read(LESSONS_OVER) ?? 0), browserStorage.read(HELPING));

/** The one odd job whose next step is shown, also after the page was closed. Whoever leaves one is offered no other until they ask for it. */
export const useOddJob = (town: LiveTown | null, life: LifeNow | undefined) => {
  const [chosen, setChosen] = useState<JobId | undefined>(() => jobCalled(browserStorage.read(HELPING) ?? "")?.id);
  const [isResting, setResting] = useState(isKeptResting);
  const [hasLeft, setHasLeft] = useState(false);
  const job = chosen && jobCalled(chosen);
  const helping = job && life && !isDone(life, job) ? job.id : undefined;
  useEffect(() => { town?.followJob(helping); }, [town, helping]);
  useEffect(() => { if (chosen) browserStorage.write(HELPING, chosen); else browserStorage.remove(HELPING); }, [chosen]);
  useEffect(() => { if (isResting) browserStorage.write(RESTING, "yes"); else browserStorage.remove(RESTING); }, [isResting]);
  useEffect(() => { if (!hasLeft) return; const timer = setTimeout(() => setHasLeft(false), LEFT_FOR); return () => clearTimeout(timer); }, [hasLeft]);
  const rest = (rests: boolean) => { setResting(rests); setHasLeft(rests); };
  return { helping, /** The one they have just finished, until another begins. */ finished: helping ? undefined : job?.id, isResting, hasLeft, help: (id: JobId) => { setChosen(id); rest(false); }, stop: () => { setChosen(undefined); rest(true); }, wakeUp: () => rest(false) };
};
export type Helping = ReturnType<typeof useOddJob>;

/** What whoever they stand at would like to have done. */
export const jobHere = ({ at, ownLife }: Pick<Snapshot, "at" | "ownLife">) => (at && ownLife ? jobAt(at, ownLife) : undefined);

export interface Pace { readonly hint: ReturnType<typeof hintFor>; /** Metres to the next thing to do. */ readonly away: number }
/** How they get on with the step they are at, so that whoever is stuck hears more. */
export const usePace = (looks: Snapshot | null, isBusy: boolean): Pace | undefined => {
  const [before, setBefore] = useState<Approach>();
  const { following, spot, time } = looks ?? {};
  if (!following || !spot || !Number.isFinite(spot.x) || time === undefined) { if (before) setBefore(undefined); return undefined; }
  const { job, step, told, found, goal } = following;
  const away = goal ? Math.hypot(goal.x - spot.x, goal.z - spot.z) : 0;
  const now = approached(before, { step: `${job.id} ${step} ${told} ${found}`, away, time, /** Whoever stands still or thinks about an answer is not lost. */ isBusy: isBusy || !goal });
  if (now !== before) setBefore(now);
  return { away, hint: hintFor(now, time, found === 0 && told === job.legs[0]!.beats[0]!.told) };
};
