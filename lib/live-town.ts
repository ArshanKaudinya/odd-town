"use client";
import { useConvex, useMutation } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type RefObject } from "react";
import { api } from "@/convex/_generated/api";
import type { LiveTown, Opening, PartOfDay, Pressed, Snapshot, Watching } from "@/town/live/engine";
import type { Means } from "@/town/live/company";
import { createHearsay } from "@/town/live/hearsay";
import { CROWD } from "@/town/src/footing";
import { claimsGraphics } from "@/town/world/graphics";
import { tabStorage } from "./storage";
import { useQueryOr } from "./use-query-or";
import { useVisitor } from "./visitor";

/** What signs in the town are written in. They are painted once, so it has to be there first. */
const SIGN_FONT = '40px "Lilita One"';
/** The engine, the copy of the town, the lettering, the town itself, and what has happened since the copy. */
const STEPS_TO_OPEN = 5;
const LOOK_EVERY = 500;
const BEAT_EVERY = 60_000;
/** News of everybody, wherever they are. What goes on in the picture is heard at once. */
const ASK_AFTER_ALL_EVERY = 15_000;
/** Metres. Pages listen to one of a few parts of town, so that those who are near each other share one answer, and change only once the picture is so far from the middle of theirs. */
const [PARTS_EVERY, LISTENS_ON_AFTER] = [24, 16];
/** Events can be written a little out of order. */
const OVERLAP = 60;
/** Tells this page from another one that walks the same character. */
const PAGE = Math.random().toString(36).slice(2);
const RELOADED = "town-reloaded";
/** Makes the site look for a copy from after something was taken down, instead of handing out the one it kept. */
const TAKEN_DOWN = "town-taken-down";
const RELOAD_AT_MOST_EVERY = 120_000;
/** What a town that has just been opened shows. */
const AT_FIRST: Watching = { kind: "action" };

const NOBODYS: Means = { page: PAGE, tell: async () => {}, keep: () => {} };

/** Why the town did not open. */
export type Failure = "no-graphics" | "out-of-reach";
type Close = FunctionReturnType<typeof api.town.walkers.near>;
type OnPress = (pressed: Pressed | undefined) => void;
const onHiding = (tell: () => void) => { document.addEventListener("visibilitychange", tell); return () => document.removeEventListener("visibilitychange", tell); };
const useIsHidden = () => useSyncExternalStore(onHiding, () => document.hidden, () => false);
/** The town in the element `stage`, kept up to date with the server. `looks` is what is going on, twice a second. `own` is the visitor's character. */
export const useLiveTown = (own: string | undefined) => {
  const stage = useRef<HTMLDivElement>(null);
  const convex = useConvex();
  const visitor = useVisitor();
  const pulse = useQueryOr(api.town.viewers.pulse, {}, undefined);
  const isSparing = pulse?.isSparing ?? false;
  const isHidden = useIsHidden();
  const latest = useQueryOr(api.town.record.latest, isHidden ? "skip" : {}, undefined);
  /** The middle of what this page listens to. */
  const [across, setAcross] = useState<number>();
  const listensTo = across === undefined || isHidden || isSparing ? undefined : across;
  const [isCrowded, setCrowded] = useState(false);
  const close = useQueryOr(api.town.walkers.near, listensTo === undefined || isCrowded ? "skip" : { x: listensTo }, undefined);
  const hearsay = useRef(createHearsay());
  /** What this page has asked or been told since it last reported. */
  const calls = useRef(0);
  const reportWatching = useMutation(api.town.viewers.watching);
  const [town, setTown] = useState<LiveTown | null>(null);
  const [release, setRelease] = useState<string>();
  /** How often something had been taken down before the copy that this page opened with. */
  const [takenDown, setTakenDown] = useState<number>();
  const [looks, setLooks] = useState<Snapshot | null>(null);
  /** It has heard at least once where everybody is who is walked about. */
  const [knowsWhoIsWhere, setKnowsWhoIsWhere] = useState(false);
  const [failure, setFailure] = useState<Failure>();
  const [stepsDone, setStepsDone] = useState(0);
  const [watching, setWatching] = useState<Watching>(AT_FIRST);
  const [part, setPart] = useState<PartOfDay>("day");
  const caughtUpTo = useRef(0);
  const onPressRef = useRef<OnPress>(() => {});
  const deliverRef = useRef<Opening["deliver"]>(async () => {});
  const tell = useMutation(api.town.characters.tell);
  /** If the town does not hear of something, it is there again a moment later. */
  useEffect(() => { deliverRef.current = async (order) => { if (visitor) await tell({ visitor, order }); }; }, [visitor, tell]);
  const walk = useMutation(api.town.walkers.walk);
  const leave = useMutation(api.town.walkers.leave);
  const walksRef = useRef<Means>(NOBODYS);
  useEffect(() => {
    if (!visitor || !own) return;
    /** A hint for the town, which nobody has to hear of if it fails. */
    walksRef.current = { page: PAGE, tell: (footing) => { calls.current++; return walk({ visitor, page: PAGE, ...footing }); }, keep: (road) => { tell({ visitor, order: { do: "go", ...road }, from: road }).catch(() => {}); } };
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
      /** Before anything else is, because every small picture on the page needs graphics too. */
      const canvas = document.createElement("canvas");
      if (!claimsGraphics(canvas)) { setFailure("no-graphics"); return; }
      const [engine, copy] = await Promise.all([import("@/town/live/engine").then(step), fetch(`/town/copy?${tabStorage.read(TAKEN_DOWN) ?? ""}`).then((answer) => { if (!answer.ok) throw new Error(`no copy of the town: ${answer.status}`); return answer.json() as Promise<{ at: number; state: string; takenDown: number } | null>; }).then(step), document.fonts.load(SIGN_FONT).then(step)]);
      if (left || !stage.current) return;
      opened = engine.openLive({ host: stage.current, canvas, copy: copy?.state, onPress: (pressed) => onPressRef.current(pressed), walks: { page: PAGE, tell: (footing) => walksRef.current.tell(footing), keep: (road) => walksRef.current.keep(road) }, onWatching: setWatching, onPartOfDay: setPart, deliver: (found) => deliverRef.current(found) });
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
    open().catch((error) => { console.error("the town could not be opened:", error); if (!left) setFailure("out-of-reach"); });
    return () => { left = true; opened?.close(); setStepsDone(0); };
  }, [catchUp]);

  useEffect(() => { town?.setOwn(own); }, [town, own]);
  useEffect(() => { if (isHidden) town?.handIn(); }, [town, isHidden]);
  useEffect(() => { calls.current++; }, [latest]);
  useEffect(() => { calls.current++; }, [pulse]);
  const hear = useCallback((into: LiveTown, rows: Close, x: number) => {
    calls.current++;
    hearsay.current.near(rows, x, into.now());
    into.meet(hearsay.current.rows());
  }, []);
  useEffect(() => { if (town && listensTo !== undefined && close) hear(town, close, listensTo); }, [town, close, listensTo, hear]);
  useEffect(() => {
    if (!town || listensTo === undefined || !isCrowded) return;
    let left = false;
    const timer = setInterval(() => { convex.query(api.town.walkers.near, { x: listensTo }).then((rows) => { if (!left) hear(town, rows, listensTo); }).catch(() => {}); }, CROWD.heardEvery * 1000);
    return () => { left = true; clearInterval(timer); };
  }, [town, listensTo, isCrowded, convex, hear]);
  useEffect(() => {
    if (!town || isHidden) return;
    const [known, ask] = [hearsay.current, () => { calls.current++; convex.query(api.town.walkers.all, {}).then((rows) => { known.all(rows); town.meet(known.rows()); setKnowsWhoIsWhere(true); }).catch(() => {}); }];
    ask();
    const timer = setInterval(ask, ASK_AFTER_ALL_EVERY);
    return () => { clearInterval(timer); known.lookAway(); };
  }, [town, isHidden, convex]);
  useEffect(() => { if (isSparing) hearsay.current.lookAway(); town?.setSparing(isSparing); }, [town, isSparing]);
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
    const look = () => {
      setLooks(town.snapshot());
      setCrowded((before) => hearsay.current.howMany() >= CROWD.from - (before ? 1 : 0));
      const middle = town.lookingAcross();
      setAcross((before) => (before === undefined || Math.abs(before - middle) > LISTENS_ON_AFTER ? Math.round(middle / PARTS_EVERY) * PARTS_EVERY : before));
    };
    look();
    const timer = setInterval(look, LOOK_EVERY);
    return () => clearInterval(timer);
  }, [town]);

  useEffect(() => {
    if (!town || !visitor) return;
    const report = () => { const counted = calls.current + 1; calls.current = 0; reportWatching({ visitor, calls: counted }).then(({ now }) => town.setClock(now)).catch(() => {}); };
    report();
    const timer = setInterval(() => { if (!document.hidden) report(); }, BEAT_EVERY);
    /** Also when it is closed, or what it has asked for since would never be counted. */
    document.addEventListener("visibilitychange", report);
    return () => { clearInterval(timer); document.removeEventListener("visibilitychange", report); };
  }, [town, visitor, reportWatching]);

  const isOld = Boolean(release && pulse && (pulse.release !== release || (takenDown !== undefined && pulse.takenDown !== takenDown)));
  const takenDownNow = pulse?.takenDown;
  useEffect(() => { if (takenDownNow) tabStorage.write(TAKEN_DOWN, String(takenDownNow)); }, [takenDownNow]);
  useEffect(() => {
    if (!isOld) return;
    /** The new page can take a minute to follow the new server. */
    const wait = Math.max(5000, Number(sessionStorage.getItem(RELOADED) ?? 0) + RELOAD_AT_MOST_EVERY - Date.now());
    const timer = setTimeout(() => { sessionStorage.setItem(RELOADED, String(Date.now())); location.reload(); }, wait);
    return () => clearTimeout(timer);
  }, [isOld]);

  return { stage, town, looks, failure, progress: stepsDone / STEPS_TO_OPEN, watching, part, viewers, isSparing, isOld, knowsWhoIsWhere, onPressRef };
};
/** Answers what people press in the picture. Apart from the town itself, because the answer depends on what is going on in it. */
export const useOnPress = (onPressRef: RefObject<OnPress>, onPress: OnPress) => { useEffect(() => { onPressRef.current = onPress; }, [onPressRef, onPress]); };
