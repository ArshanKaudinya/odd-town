import { useState } from "react";
import { problemOf, waitOf } from "@/lib/problem";
import { waitText } from "./wording";

/** Runs one request to the town at a time. What to say when it is refused counts down by itself, because `time` is the town's and passes twice a second. */
export const useRefusals = (time: number) => {
  const [refusal, setRefusal] = useState<{ readonly problem: string; readonly againAt?: number }>();
  const [busy, setBusy] = useState(false);
  const seconds = refusal?.againAt === undefined ? 0 : Math.max(0, Math.ceil(refusal.againAt - time));
  const attempt = async <T,>(work: () => Promise<T>): Promise<{ readonly done: T } | undefined> => {
    setRefusal(undefined);
    setBusy(true);
    try { return { done: await work() }; }
    catch (error) { const waitMs = waitOf(error); setRefusal({ problem: problemOf(error), ...(waitMs !== undefined && { againAt: time + waitMs / 1000 }) }); return undefined; }
    finally { setBusy(false); }
  };
  return { attempt, busy, isWaiting: seconds > 0, problem: refusal?.againAt === undefined ? refusal?.problem : seconds > 0 ? `${refusal.problem} Try again ${waitText(seconds)}.` : undefined };
};
