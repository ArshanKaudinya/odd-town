"use client";
import { useConvex, useMutation } from "convex/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/convex/_generated/api";
import type { LiveTown, PartOfDay, Pressed, Snapshot, Watching } from "@/town/live/engine";
import { useQueryOr } from "./use-query-or";
import { useVisitor } from "./visitor";

/** What signs in the town are written in. They are painted once, so it has to be there first. */
const SIGN_FONT = '40px "Lilita One"';
const LOOK_EVERY = 500;
const BEAT_EVERY = 60_000;
/** Events can be written a little out of order. */
const OVERLAP = 60;
const RELOADED = "town-reloaded";
const RELOAD_AT_MOST_EVERY = 120_000;

export const loadEngine = () => import("@/town/live/engine");

/** The town in the element `stage`, kept up to date with the server. `looks` is what is going on, twice a second. */
export const useLiveTown = (onPress: (pressed: Pressed | undefined) => void) => {
  const stage = useRef<HTMLDivElement>(null);
  const convex = useConvex();
  const visitor = useVisitor();
  const latest = useQueryOr(api.town.record.latest, {}, undefined);
  const pulse = useQueryOr(api.town.viewers.pulse, {}, undefined);
  const reportWatching = useMutation(api.town.viewers.watching);
  const [town, setTown] = useState<LiveTown | null>(null);
  const [release, setRelease] = useState<string>();
  const [looks, setLooks] = useState<Snapshot | null>(null);
  const [failed, setFailed] = useState(false);
  const [watching, setWatching] = useState<Watching>({ kind: "action" });
  const [part, setPart] = useState<PartOfDay>("day");
  const caughtUpTo = useRef(0);
  const press = useRef(onPress);
  useEffect(() => { press.current = onPress; }, [onPress]);

  const catchUp = useCallback(async (into: LiveTown) => {
    for (let isAll = false; !isAll; ) {
      const answer = await convex.query(api.town.record.after, { at: caughtUpTo.current });
      into.learn(answer.events);
      isAll = answer.isAll;
      caughtUpTo.current = isAll ? Math.max(caughtUpTo.current, into.now() - OVERLAP) : answer.events.at(-1)!.at;
    }
  }, [convex]);

  useEffect(() => {
    let opened: LiveTown | undefined;
    let left = false;
    const open = async () => {
      const [engine, copy] = await Promise.all([loadEngine(), fetch("/live/town").then((answer) => { if (!answer.ok) throw new Error(`no copy of the town: ${answer.status}`); return answer.json() as Promise<{ at: number; state: string } | null>; }), document.fonts.load(SIGN_FONT)]);
      if (left || !stage.current) return;
      opened = engine.openLive({ host: stage.current, copy: copy?.state, onPress: (pressed) => press.current(pressed), onWatching: setWatching, onPartOfDay: setPart });
      caughtUpTo.current = copy?.at ?? 0;
      await catchUp(opened);
      if (left) return;
      setRelease(engine.RELEASE);
      setTown(opened);
    };
    open().catch((error) => { console.error("the town could not be opened:", error); if (!left) setFailed(true); });
    return () => { left = true; opened?.close(); };
  }, [catchUp]);

  useEffect(() => {
    if (!town || !latest) return;
    /** With none of these known, some may have been missed in between. */
    const missedSome = latest.length > 0 && !latest.some(({ id }) => town.knows(id));
    town.learn(latest);
    if (missedSome) catchUp(town).catch((error) => console.error("could not catch up with the town:", error));
  }, [town, latest, catchUp]);

  useEffect(() => {
    if (!town) return;
    const look = () => setLooks(town.snapshot());
    look();
    const timer = setInterval(look, LOOK_EVERY);
    return () => clearInterval(timer);
  }, [town]);

  useEffect(() => {
    if (!town || !visitor) return;
    const beat = () => { if (!document.hidden) reportWatching({ visitor }).then(({ now }) => town.setClock(now)).catch(() => {}); };
    beat();
    const timer = setInterval(beat, BEAT_EVERY);
    document.addEventListener("visibilitychange", beat);
    return () => { clearInterval(timer); document.removeEventListener("visibilitychange", beat); };
  }, [town, visitor, reportWatching]);

  const isOld = Boolean(release && pulse && pulse.release !== release);
  useEffect(() => {
    if (!isOld) return;
    /** The new page can take a minute to follow the new server. */
    const wait = Math.max(5000, Number(sessionStorage.getItem(RELOADED) ?? 0) + RELOAD_AT_MOST_EVERY - Date.now());
    const timer = setTimeout(() => { sessionStorage.setItem(RELOADED, String(Date.now())); location.reload(); }, wait);
    return () => clearTimeout(timer);
  }, [isOld]);

  return { stage, town, looks, failed, watching, part, viewers: pulse?.watching ?? 0, isOld };
};
