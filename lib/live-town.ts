"use client";
import { useConvex, useMutation } from "convex/react";
import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { api } from "@/convex/_generated/api";
import type { LiveTown, PartOfDay, Pressed, Snapshot, Watching } from "@/town/live/engine";
import type { Means } from "@/town/live/company";
import { useQueryOr } from "./use-query-or";
import { useVisitor } from "./visitor";

/** What signs in the town are written in. They are painted once, so it has to be there first. */
const SIGN_FONT = '40px "Lilita One"';
/** The engine, the copy of the town, the lettering, the town itself, and what has happened since the copy. */
const STEPS_TO_OPEN = 5;
const LOOK_EVERY = 500;
const BEAT_EVERY = 60_000;
/** Events can be written a little out of order. */
const OVERLAP = 60;
/** Tells this page from another one that walks the same character. */
const PAGE = Math.random().toString(36).slice(2);
const RELOADED = "town-reloaded";
const RELOAD_AT_MOST_EVERY = 120_000;
/** What a town that has just been opened shows. */
const AT_FIRST: Watching = { kind: "action" };

const NOBODYS: Means = { page: PAGE, tell: async () => {}, keep: () => {} };

type OnPress = (pressed: Pressed | undefined) => void;
/** The town in the element `stage`, kept up to date with the server. `looks` is what is going on, twice a second. `own` is the visitor's character. */
export const useLiveTown = (own: string | undefined) => {
  const stage = useRef<HTMLDivElement>(null);
  const convex = useConvex();
  const visitor = useVisitor();
  const latest = useQueryOr(api.town.record.latest, {}, undefined);
  const pulse = useQueryOr(api.town.viewers.pulse, {}, undefined);
  const walkers = useQueryOr(api.town.walkers.all, {}, undefined);
  const reportWatching = useMutation(api.town.viewers.watching);
  const [town, setTown] = useState<LiveTown | null>(null);
  const [release, setRelease] = useState<string>();
  /** How often something had been taken down before the copy that this page opened with. */
  const [takenDown, setTakenDown] = useState<number>();
  const [looks, setLooks] = useState<Snapshot | null>(null);
  const [failed, setFailed] = useState(false);
  const [stepsDone, setStepsDone] = useState(0);
  const [watching, setWatching] = useState<Watching>(AT_FIRST);
  const [part, setPart] = useState<PartOfDay>("day");
  const caughtUpTo = useRef(0);
  const onPressRef = useRef<OnPress>(() => {});
  const tell = useMutation(api.town.characters.tell);
  const walk = useMutation(api.town.walkers.walk);
  const leave = useMutation(api.town.walkers.leave);
  const walksRef = useRef<Means>(NOBODYS);
  useEffect(() => {
    if (!visitor || !own) return;
    /** A hint for the town, which nobody has to hear of if it fails. */
    walksRef.current = { page: PAGE, tell: (footing) => walk({ visitor, page: PAGE, ...footing }), keep: (road) => { tell({ visitor, order: { do: "go", ...road }, from: road }).catch(() => {}); } };
    const go = () => { leave({ visitor, page: PAGE }).catch(() => {}); };
    window.addEventListener("pagehide", go);
    return () => { window.removeEventListener("pagehide", go); walksRef.current = NOBODYS; };
  }, [visitor, own, tell, walk, leave]);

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
    const step = <Done,>(done: Done) => { if (!left) setStepsDone((steps) => steps + 1); return done; };
    const open = async () => {
      const [engine, copy] = await Promise.all([import("@/town/live/engine").then(step), fetch("/live/town").then((answer) => { if (!answer.ok) throw new Error(`no copy of the town: ${answer.status}`); return answer.json() as Promise<{ at: number; state: string; takenDown: number } | null>; }).then(step), document.fonts.load(SIGN_FONT).then(step)]);
      if (left || !stage.current) return;
      opened = engine.openLive({ host: stage.current, copy: copy?.state, onPress: (pressed) => onPressRef.current(pressed), walks: { page: PAGE, tell: (footing) => walksRef.current.tell(footing), keep: (road) => walksRef.current.keep(road) }, onWatching: setWatching, onPartOfDay: setPart });
      step(opened);
      caughtUpTo.current = copy?.at ?? 0;
      await Promise.all([catchUp(opened), opened.whenShown]);
      if (left) return;
      step(opened);
      setRelease(engine.RELEASE);
      setTakenDown(copy?.takenDown);
      setTown(opened);
      setWatching(AT_FIRST);
    };
    open().catch((error) => { console.error("the town could not be opened:", error); if (!left) setFailed(true); });
    return () => { left = true; opened?.close(); setStepsDone(0); };
  }, [catchUp]);

  useEffect(() => { town?.setOwn(own); }, [town, own]);
  useEffect(() => { if (town && walkers) town.meet(walkers); }, [town, walkers]);
  const viewers = pulse?.watching ?? 0;
  useEffect(() => { town?.setWatchers(viewers); }, [town, viewers]);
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

  const isOld = Boolean(release && pulse && (pulse.release !== release || (takenDown !== undefined && pulse.takenDown !== takenDown)));
  useEffect(() => {
    if (!isOld) return;
    /** The new page can take a minute to follow the new server. */
    const wait = Math.max(5000, Number(sessionStorage.getItem(RELOADED) ?? 0) + RELOAD_AT_MOST_EVERY - Date.now());
    const timer = setTimeout(() => { sessionStorage.setItem(RELOADED, String(Date.now())); location.reload(); }, wait);
    return () => clearTimeout(timer);
  }, [isOld]);

  return { stage, town, looks, failed, progress: stepsDone / STEPS_TO_OPEN, watching, part, viewers, isOld, onPressRef };
};
/** Answers what people press in the picture. Apart from the town itself, because the answer depends on what is going on in it. */
export const useOnPress = (onPressRef: RefObject<OnPress>, onPress: OnPress) => { useEffect(() => { onPressRef.current = onPress; }, [onPressRef, onPress]); };
