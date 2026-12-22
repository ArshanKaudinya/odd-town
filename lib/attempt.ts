"use client";
import { useCallback, useState } from "react";
import { problemOf } from "./problem";

/** Runs one request at a time and keeps what to say if it is refused. */
export const useAttempt = () => {
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  const attempt = useCallback(async (work: () => Promise<unknown>) => {
    setProblem("");
    setBusy(true);
    try {
      await work();
      return true;
    } catch (error) {
      setProblem(problemOf(error));
      return false;
    } finally {
      setBusy(false);
    }
  }, []);
  return { attempt, problem, busy };
};
