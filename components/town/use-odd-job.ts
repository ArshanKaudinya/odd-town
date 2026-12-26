import { useEffect, useState } from "react";
import { browserStorage } from "@/lib/storage";
import type { LifeNow, LiveTown } from "@/town/live/engine";
import { isDone, jobCalled, type JobId } from "@/town/src/odd-jobs";

const HELPING = "odd-job";
const kept = () => jobCalled(browserStorage.read(HELPING) ?? "")?.id;

/** The one odd job whose next step is shown, also after the page was closed. */
export const useOddJob = (town: LiveTown | null, life: LifeNow | undefined) => {
  const [chosen, setChosen] = useState<JobId | undefined>(kept);
  const job = chosen && jobCalled(chosen);
  const helping = job && life && !isDone(life, job) ? job.id : undefined;
  useEffect(() => { town?.followJob(helping); }, [town, helping]);
  const choose = (id: JobId | undefined) => { setChosen(id); if (id) browserStorage.write(HELPING, id); else browserStorage.remove(HELPING); };
  return { helping, help: (id: JobId) => choose(id), stop: () => choose(undefined) };
};
export type Helping = ReturnType<typeof useOddJob>;
