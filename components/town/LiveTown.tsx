"use client";
import { useQuery } from "convex/react";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { api } from "@/convex/_generated/api";
import { useLiveTown } from "@/lib/live-town";
import { PRODUCT } from "@/lib/product";
import { useVisitor } from "@/lib/visitor";
import type { Moment, Pressed } from "@/town/live/engine";
import { MOST_RESIDENTS } from "@/town/src/making";
import { CameraRail } from "./CameraRail";
import { CardPanel } from "./CardPanel";
import { Face } from "./Face";
import { GossipPanel } from "./GossipPanel";
import { HistoryPanel } from "./HistoryPanel";
import { IdeaBox } from "./IdeaBox";
import { BookIcon, ClockIcon, CloseIcon, HouseIcon, MapIcon, TalkIcon } from "./icons";
import { START } from "./making";
import { MapPanel } from "./MapPanel";
import { MinePanel } from "./MinePanel";
import { MovePanel } from "./MovePanel";
import { NowPanel } from "./NowPanel";
import { TellPanel } from "./TellPanel";
import { shortName } from "./wording";

type Panel = { readonly kind: "map" | "now" | "gossip" | "history" | "mine" | "move" } | { readonly kind: "card" | "tell"; readonly id: string };
const DOORS = [["map", "Map", MapIcon], ["now", "Right now", ClockIcon], ["gossip", "Gossip", TalkIcon], ["history", "History", BookIcon]] as const;
const TITLES = { map: "The whole town", now: "Right now", gossip: "Gossip", history: "Everything that happened", card: "Who is this?", mine: "My residents", move: "Move somebody in" } as const;
/** Pressing the ground puts these away. Anything half done stays. */
const FLEETING: readonly Panel["kind"][] = ["card", "now", "gossip", "history"];
/** The same width as in live.css. */
const PHONE = 760;
/** From the bottom of the picture to the boxes, and from those to the caption. */
const CAPTION_GAP = 24;
const SETTLING_IN = 4000;
const SOMEBODY = "odile";

export const LiveTown = () => {
  const root = useRef<HTMLDivElement>(null);
  const foot = useRef<HTMLElement>(null);
  const [panel, setPanel] = useState<Panel>();
  const [making, setMaking] = useState(START);
  const [plot, setPlot] = useState<string>();
  const choosePlot = (id: string) => { setPlot(id); setPanel({ kind: "move" }); };
  const press = (pressed: Pressed | undefined) => {
    if (pressed?.kind === "person") setPanel({ kind: "card", id: pressed.id });
    else if (pressed) choosePlot(pressed.id);
    else setPanel((open) => (open && FLEETING.includes(open.kind) ? undefined : open));
  };
  const { stage, town, looks, failed, watching, part, viewers, isOld } = useLiveTown(press);
  const visitor = useVisitor();
  const mine = useQuery(api.town.residents.mine, visitor ? { visitor } : "skip") ?? [];
  const hasRoom = mine.length < MOST_RESIDENTS;
  const isPhone = () => (root.current?.clientWidth ?? Infinity) <= PHONE;
  const close = () => setPanel(undefined);
  const closeOnPhone = () => { if (isPhone()) close(); };
  const build = (id: string) => { choosePlot(id); town?.visitPlot(id); };
  const follow = (who: string) => { town?.goLive(); town?.watch({ kind: "person", who }); closeOnPhone(); };
  const replay = (moment: Moment) => { town?.replay(moment); close(); };
  const openDoor = (kind: (typeof DOORS)[number][0]) => { if (panel?.kind === kind) return close(); setPanel({ kind }); if (kind === "map") town?.watch({ kind: "map" }); };
  const settled = ({ id, home }: { readonly id: string; readonly home: string }) => {
    setPlot(undefined);
    setMaking(START);
    close();
    town?.visitPlot(home);
    setTimeout(() => { if (town?.portrait(id)) town.watch({ kind: "person", who: id }); }, SETTLING_IN);
  };

  const card = panel && "id" in panel ? panel.id : undefined;
  useEffect(() => { town?.pick(card ? { kind: "person", id: card } : panel?.kind === "move" && plot ? { kind: "plot", id: plot } : undefined); }, [town, card, panel?.kind, plot]);
  const isOpen = Boolean(panel);
  useEffect(() => {
    if (!town || !root.current || !stage.current) return;
    /** The camera keeps what matters out from under the boxes. */
    const cover = () => {
      const { clientWidth: width, clientHeight: height } = root.current!;
      const isNarrow = width <= PHONE;
      town.cover(isNarrow ? { right: isOpen ? 0 : 58, bottom: isOpen ? height * 0.6 : 180, top: 84 } : { right: isOpen ? 436 : 0, bottom: 60, top: 60 });
      if (isNarrow && isOpen) stage.current?.style.removeProperty("--cap-y"); else stage.current?.style.setProperty("--cap-y", `${(foot.current?.offsetHeight ?? 90) + CAPTION_GAP}px`);
    };
    const sizes = new ResizeObserver(cover);
    sizes.observe(root.current);
    if (foot.current) sizes.observe(foot.current);
    return () => sizes.disconnect();
  }, [town, stage, isOpen]);
  useEffect(() => {
    if (!isOpen) return;
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape") setPanel(undefined); };
    addEventListener("keydown", escape);
    return () => removeEventListener("keydown", escape);
  }, [isOpen]);

  const told = panel?.kind === "tell" ? mine.find(({ id }) => id === panel.id) : undefined;
  const bodyOf = (open: Panel): ReactNode => {
    if (!town || !looks) return null;
    const person = (id: string) => setPanel({ kind: "card", id });
    switch (open.kind) {
      case "map": return <MapPanel streets={looks.streets} at={watching.kind === "map" ? undefined : looks.stretch} plot={plot} onStreet={(stretch) => { town.visitStreet(stretch); closeOnPhone(); }} onPlot={build} />;
      case "now": return <NowPanel looks={looks} onAttend={({ id }) => { town.attend(id); closeOnPhone(); }} />;
      case "gossip": return <GossipPanel town={town} looks={looks} onPerson={person} />;
      case "history": return <HistoryPanel town={town} today={looks.day} mine={mine} onReplay={replay} />;
      case "card": return <CardPanel key={open.id} town={town} id={open.id} isFollowed={watching.kind === "person" && watching.who === open.id} onFollow={() => follow(open.id)} onPerson={person} onReplay={replay} />;
      case "mine": return <MinePanel town={town} mine={mine} onPerson={person} onTell={(id) => setPanel({ kind: "tell", id })} onFollow={follow} onMove={() => setPanel({ kind: "move" })} />;
      case "tell": return told && <TellPanel key={open.id} town={town} resident={told} onTold={follow} />;
      case "move": return <MovePanel town={town} streets={looks.streets} hasRoom={hasRoom} making={making} plot={plot} onChange={setMaking} onPlot={setPlot} onMap={() => openDoor("map")} onMine={() => setPanel({ kind: "mine" })} onMade={settled} />;
    }
  };
  const title = panel && (panel.kind === "tell" ? `Tell ${told ? shortName(told.name) : "them"} what to do` : TITLES[panel.kind]);

  return (
    <main ref={root} className={`lv${part === "night" ? " is-night" : ""}${isOpen ? " is-panel" : ""}${looks?.past ? " is-then" : ""}`}>
      <h1 className="lv-hide">The live town</h1>
      <div ref={stage} className="lv-stage" />
      <p className="lv-hide" aria-live="polite">{looks?.said}</p>
      <header className={`lv-top${mine.length ? " has-mine" : ""}`}>
        <div className="lv-card lv-id">
          <Link href="/">{PRODUCT.name}</Link>
          {looks && <><span className="lv-when">Day {looks.day}, {looks.clock}</span><span className={`lv-count is-live${viewers > 1 ? "" : " is-alone"}`}>{viewers > 1 ? `${viewers} watching` : "Only you watching"}</span><span className="lv-count is-live">{looks.population} live here</span></>}
        </div>
        {town && looks && <nav className="lv-mine" aria-label="My residents">
          {mine.map(({ id, name }) => <button key={id} type="button" className={`lv-facebtn${watching.kind === "person" && watching.who === id ? " is-on" : ""}`} aria-label={`${name}, yours`} onClick={() => setPanel({ kind: "mine" })}><Face town={town} id={id} /></button>)}
          {hasRoom && <button type="button" className="lv-btn is-tall" aria-label="Move somebody in" onClick={() => setPanel({ kind: "move" })}><HouseIcon /><span className="lv-word">Move in</span></button>}
        </nav>}
      </header>
      {looks?.past && <div className="lv-card lv-then"><div><b>{looks.past.title}</b><span>Not live. This was {looks.past.clock}</span></div><button type="button" className="lv-btn is-pop" onClick={() => town?.goLive()}>Back to live</button></div>}
      {!looks && !failed && <div className="lv-card lv-mid" role="status"><span className="lv-dots" aria-hidden><i /><i /><i /></span><b>Opening the town</b><p>A few seconds. They have started without you.</p></div>}
      {failed && <div className="lv-card lv-mid" role="alert"><b>The town would not open</b><p>It is still going on without you. Check your connection, then try again.</p><button type="button" className="lv-btn is-pop" onClick={() => location.reload()}>Try again</button></div>}
      {isOld && <div className="lv-card lv-toast" role="status"><span>A newer town is about to load. You will not lose anything.</span><button type="button" className="lv-btn" onClick={() => location.reload()}>Load it now</button></div>}
      {town && looks && <>
        <CameraRail town={town} watching={watching} person={card ?? mine[0]?.id ?? SOMEBODY} onFullScreen={() => void (document.fullscreenElement ? document.exitFullscreen() : root.current?.requestFullscreen?.())?.catch(() => {})} />
        <footer ref={foot} className="lv-foot">
          <nav className="lv-card lv-doors" aria-label="The town">{DOORS.map(([kind, name, Icon]) => <button key={kind} type="button" className={`lv-door${panel?.kind === kind ? " is-on" : ""}`} aria-pressed={panel?.kind === kind} onClick={() => openDoor(kind)}><Icon />{name}</button>)}</nav>
          <IdeaBox town={town} time={looks.time} street={looks.streets[looks.stretch]?.name ?? "Main Street"} />
        </footer>
        {panel && <aside key={panel.kind} className={`lv-card lv-panel${panel.kind === "move" || panel.kind === "tell" ? " is-tall" : ""}`} aria-label={title}>
          <div className="lv-head"><h2>{title}</h2><button type="button" className="lv-ico" aria-label="Close" onClick={close}><CloseIcon /></button></div>
          {bodyOf(panel)}
        </aside>}
      </>}
    </main>
  );
};
