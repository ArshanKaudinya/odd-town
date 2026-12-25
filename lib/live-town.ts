"use client";
import { useConvex, useMutation } from "convex/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/convex/_generated/api";
import type { LiveTown, Snapshot } from "@/town/live/engine";
import { useQueryOr } from "./use-query-or";
import { useVisitor } from "./visitor";

/** Made by `npm run town`, because the drawing engine needs its own picture size built in. */
const ENGINE = "/town/engine.js";
const FONT = "/town/font.ttf";
const LOOK_EVERY = 500;
const BEAT_EVERY = 60_000;
/** Events can be written a little out of order. */
const OVERLAP = 60;
const RELOADED = "town-reloaded";
const RELOAD_AT_MOST_EVERY = 120_000;

type Engine = typeof import("@/town/live/engine");
const loadEngine = async (): Promise<Engine> => {
  const font = new FontFace("Lilita One", `url(${FONT})`);
  const [engine] = await Promise.all([import(/* webpackIgnore: true */ /* turbopackIgnore: true */ ENGINE) as Promise<Engine>, font.load().then((loaded) => document.fonts.add(loaded)).catch(() => {})]);
  return engine;
};

/** The town in a canvas, kept up to date with the server. `looks` is what is going on, twice a second. */
export const useLiveTown = (onPick: (who: string | undefined) => void) => {
  const canvas = useRef<HTMLCanvasElement>(null);
  const convex = useConvex();
  const visitor = useVisitor();
  const latest = useQueryOr(api.town.record.latest, {}, undefined);
  const pulse = useQueryOr(api.town.viewers.pulse, {}, undefined);
  const watching = useMutation(api.town.viewers.watching);
  const [town, setTown] = useState<LiveTown | null>(null);
  const [release, setRelease] = useState<string>();
  const [looks, setLooks] = useState<Snapshot | null>(null);
  const [failed, setFailed] = useState(false);
  const caughtUpTo = useRef(0);
  const pick = useRef(onPick);
  useEffect(() => { pick.current = onPick; }, [onPick]);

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
      const [engine, copy] = await Promise.all([loadEngine(), fetch("/live/town").then((answer) => { if (!answer.ok) throw new Error(`no copy of the town: ${answer.status}`); return answer.json() as Promise<{ at: number; state: string } | null>; })]);
      if (left || !canvas.current) return;
      opened = engine.openLive({ canvas: canvas.current, copy: copy?.state, onPick: (who) => pick.current(who) });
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
    const beat = () => { if (!document.hidden) watching({ visitor }).then(({ now }) => town.setClock(now)).catch(() => {}); };
    beat();
    const timer = setInterval(beat, BEAT_EVERY);
    document.addEventListener("visibilitychange", beat);
    return () => { clearInterval(timer); document.removeEventListener("visibilitychange", beat); };
  }, [town, visitor, watching]);

  const isOld = Boolean(release && pulse && pulse.release !== release);
  useEffect(() => {
    if (!isOld) return;
    /** The new page can take a minute to follow the new server. */
    const wait = Math.max(5000, Number(sessionStorage.getItem(RELOADED) ?? 0) + RELOAD_AT_MOST_EVERY - Date.now());
    const timer = setTimeout(() => { sessionStorage.setItem(RELOADED, String(Date.now())); location.reload(); }, wait);
    return () => clearTimeout(timer);
  }, [isOld]);

  return { canvas, town, looks, failed, watching: pulse?.watching ?? 0, isOld };
};
