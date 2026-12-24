"use client";
import { useConvexAuth, useQuery } from "convex/react";
import { useEffect, useState } from "react";
import { api } from "@/convex/_generated/api";
import { minuteAfter, minuteOf } from "./allowance";

/** What this account can still make today. The question is asked again only when the next reel opens, because nothing else adds one. */
export const useReelsLeft = () => {
  const { isAuthenticated } = useConvexAuth();
  const [now, setNow] = useState(() => minuteOf(Date.now()));
  const reelsLeft = useQuery(api.allowance.reelsLeft, isAuthenticated ? { now } : "skip");
  const nextAt = reelsLeft?.nextAt;
  useEffect(() => {
    if (!nextAt) return;
    const opens = minuteAfter(nextAt);
    const timer = setTimeout(() => setNow(opens), opens - Date.now());
    return () => clearTimeout(timer);
  }, [nextAt]);
  return { reelsLeft, now };
};
