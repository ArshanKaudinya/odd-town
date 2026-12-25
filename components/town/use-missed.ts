import { useEffect, useState } from "react";
import { browserStorage } from "@/lib/storage";
import type { LiveTown } from "@/town/live/engine";

const SEEN = "town-seen-at";
/** Seconds. Whoever was gone for less than this has not missed much. */
const AWAY = 20 * 60;
const NOTED_EVERY = 30_000;

/** What matters most of it: something that happened to them, or else to the town's story. */
const missedBy = (town: LiveTown, since: number, own: string) => (town.since(since, own).find(({ kind }) => kind !== "note") ?? town.since(since).find(({ kind }) => kind === "chapter"))?.told;

/** One line about what somebody missed while this browser was elsewhere. */
export const useMissed = (town: LiveTown | null, time: number | undefined, own: string | undefined) => {
  const [seenAt] = useState(() => (typeof window === "undefined" ? 0 : Number(browserStorage.read(SEEN) ?? 0)));
  const [missed, setMissed] = useState<string | null>();
  if (missed === undefined && town && time !== undefined && own) setMissed((seenAt && time - seenAt > AWAY && missedBy(town, seenAt, own)) || null);
  useEffect(() => {
    if (!town) return;
    const write = () => { if (!document.hidden) browserStorage.write(SEEN, String(Math.round(town.now()))); };
    write();
    const timer = setInterval(write, NOTED_EVERY);
    return () => clearInterval(timer);
  }, [town]);
  return { missed: missed ?? undefined, forget: () => setMissed(null) };
};
