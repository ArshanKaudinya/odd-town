"use client";
import { useConvexAuth, useQuery } from "convex/react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { api } from "@/convex/_generated/api";
import { useLiveTown, useOnPress } from "@/lib/live-town";
import { PRODUCT } from "@/lib/product";
import { signInLink } from "@/lib/sign-in";
import { tabStorage } from "@/lib/storage";
import { askForPass, hasPass } from "@/lib/town-pass";
import { useEscape } from "@/lib/use-escape";
import { useVisitor } from "@/lib/visitor";
import type { Moment, Pressed } from "@/town/live/engine";
import { SQUARE } from "@/town/src/street";
import { CameraRail } from "./CameraRail";
import { CardPanel } from "./CardPanel";
import { ClothesPanel, HousePanel } from "./ChangingPanels";
import { Dock } from "./Dock";
import { GossipPanel } from "./GossipPanel";
import { HistoryPanel } from "./HistoryPanel";
import { BookIcon, ClockIcon, CloseIcon, MapIcon, TalkIcon } from "./icons";
import { keptDraft } from "./making";
import { MapPanel } from "./MapPanel";
import { NowPanel } from "./NowPanel";
import { StoryCard, type Vote } from "./StoryCard";
import { StoryPanel } from "./StoryPanel";
import { useOwnCharacter } from "./use-own-character";
import { Welcome } from "./Welcome";
import { shortName } from "./wording";

/** Most people who come by only want to look, so it is not sent along with the page. */
const loadCreator = () => import("./Creator");
const Creator = dynamic(loadCreator, { ssr: false, loading: () => <p className="lv-card lv-fetching" role="status">Getting your wardrobe out…</p> });

type Panel = { readonly kind: "map" | "now" | "gossip" | "history" | "story" | "clothes" | "house" } | { readonly kind: "card"; readonly id: string };
const DOORS = [["map", "Map", MapIcon], ["now", "Right now", ClockIcon], ["gossip", "Gossip", TalkIcon], ["history", "History", BookIcon]] as const;
const TITLES = { map: "The whole town", now: "Right now", gossip: "Gossip", history: "Everything that happened", story: "The town’s story", card: "Who is this?", clothes: "What to wear", house: "Your house" } as const;
/** Pressing the ground puts these away. Anything half done stays. */
const FLEETING: readonly Panel["kind"][] = ["card", "now", "gossip", "history", "story"];
const TALL: readonly Panel["kind"][] = ["clothes", "house"];
/** The same width as in live.css. */
const PHONE = 760;
/** From the bottom of the picture to the boxes, and from those to the caption. */
const CAPTION_GAP = 24;
/** Seconds for a look at the house before the camera turns to whoever moved in. */
const LOOKS_AT_HOUSE = 2;
/** They have read it by then, and Walk says it again. */
const HINT_SHOWS = 12_000;
const SOMEBODY = "odile";
const JUST_WATCHING = "just-watching";
const never = () => () => {};

interface Arrival { readonly id: string; readonly name: string; readonly isKept: boolean }

export const LiveTown = () => {
  const root = useRef<HTMLDivElement>(null);
  const head = useRef<HTMLElement>(null);
  const foot = useRef<HTMLElement>(null);
  const newcomer = useRef<{ readonly id: string; readonly from: number }>(undefined);
  const [panel, setPanel] = useState<Panel>();
  const [isMaking, setMaking] = useState(false);
  const [watchesNow, setWatchesNow] = useState(false);
  const watchedBefore = useSyncExternalStore(never, () => tabStorage.read(JUST_WATCHING) !== null, () => false);
  const [plot, setPlot] = useState<string>();
  const [arrival, setArrival] = useState<Arrival>();
  const [missedChapter, setMissedChapter] = useState<string>();
  const visitor = useVisitor();
  const { isAuthenticated } = useConvexAuth();
  const mine = useQuery(api.town.characters.mine, visitor ? { visitor } : "skip");
  const { stage, town, looks, failed, watching, part, viewers, isOld, onPressRef } = useLiveTown(mine?.id);
  const character = useOwnCharacter(visitor, looks?.time ?? 0);
  useEffect(() => { if (hasPass()) askForPass().catch((error) => console.error("could not renew the town pass:", error)); }, []);
  /** Fetched while people read the welcome, so that it is there when they press. */
  const mayMake = mine === null;
  useEffect(() => { if (town && mayMake) loadCreator().catch((error) => console.error("could not fetch the wardrobe yet:", error)); }, [town, mayMake]);

  const isPhone = () => (root.current?.clientWidth ?? Infinity) <= PHONE;
  const close = () => setPanel(undefined);
  const closeOnPhone = () => { if (isPhone()) close(); };
  const make = () => { close(); setMaking(true); };
  const buildOn = (id: string) => { setPlot(id); make(); };
  const justWatch = () => { tabStorage.write(JUST_WATCHING, "yes"); setWatchesNow(true); };
  const follow = (who: string) => { town?.goLive(); town?.watch({ kind: "person", who }); closeOnPhone(); };
  const replay = (moment: Moment) => { town?.replay(moment); close(); };
  const openDoor = (kind: (typeof DOORS)[number][0]) => { if (panel?.kind === kind) return close(); setPanel({ kind }); if (kind === "map") town?.watch({ kind: "map" }); };
  const toggle = (kind: "clothes" | "house" | "story") => setPanel(panel?.kind === kind ? undefined : { kind });
  const showThem = () => { close(); if (mine) follow(mine.id); };
  const story = looks?.story;
  const goToSquare = () => { if (story?.phase === "playing" && story.scene) town?.attend(story.scene.id); else { town?.goLive(); town?.visit(SQUARE.x); } closeOnPhone(); };
  const vote: Vote = { busy: character.busy, ...(mine && { onVote: (choice) => { if (choice !== story?.mine) void character.tell({ do: "vote", choice }).then((stands) => { if (stands) follow(mine.id); }); } }) };
  const meet = async (other: string) => { if (mine && (await character.tell({ do: "meet", other }))) follow(mine.id); };
  const settled = ({ home, ...who }: Arrival & { readonly home: string }) => {
    setMaking(false);
    setPlot(undefined);
    setArrival(who);
    town?.visitPlot(home);
    newcomer.current = { id: who.id, from: (looks?.time ?? 0) + LOOKS_AT_HOUSE };
  };
  useOnPress(onPressRef, (pressed: Pressed | undefined) => {
    if (pressed?.kind === "person" || pressed?.kind === "house") return setPanel({ kind: "card", id: pressed.id });
    if (pressed?.kind === "plot") { if (mine === null) buildOn(pressed.id); return; }
    if (pressed?.kind === "sign") return mine ? vote.onVote?.(pressed.choice) : setPanel({ kind: "story" });
    if (panel && FLEETING.includes(panel.kind)) return close();
    if (pressed?.kind === "ground" && mine && !panel) { setArrival(undefined); void character.tell({ do: "go", x: pressed.x, z: pressed.z }); }
  });

  const card = panel?.kind === "card" ? panel.id : undefined;
  useEffect(() => { town?.pick(card ? { kind: "person", id: card } : undefined); }, [town, card]);
  useEffect(() => {
    const who = newcomer.current;
    /** It can take a moment until this page has heard of them. */
    if (!town || !looks || !who || looks.time < who.from || !town.portrait(who.id)) return;
    newcomer.current = undefined;
    town.watch({ kind: "person", who: who.id });
  }, [town, looks]);
  useEffect(() => { if (!arrival?.isKept) return; const timer = setTimeout(() => setArrival(undefined), HINT_SHOWS); return () => clearTimeout(timer); }, [arrival]);
  const isOpen = Boolean(panel);
  const isWelcome = mine === null && !arrival && !failed && !watchesNow && !watchedBefore;
  const isIn = Boolean(town && looks) && !isWelcome;
  useEffect(() => {
    const [all, box] = [root.current, stage.current?.parentElement];
    if (!town || !all || !box) return;
    /** The camera keeps what matters out from under the boxes. */
    const cover = () => {
      const { clientWidth: width, clientHeight: height } = all;
      const isNarrow = width <= PHONE;
      const [above, below] = [(head.current?.offsetHeight ?? 60) + CAPTION_GAP, (foot.current?.offsetHeight ?? 90) + CAPTION_GAP];
      town.cover(isNarrow ? { right: 0, bottom: isOpen ? height * 0.6 : below, top: above } : { right: isOpen ? 436 : 0, bottom: 60, top: 60 });
      if (isNarrow && isOpen) box.style.removeProperty("--cap-y"); else box.style.setProperty("--cap-y", `${below}px`);
    };
    const sizes = new ResizeObserver(cover);
    for (const one of [all, head.current, foot.current]) if (one) sizes.observe(one);
    return () => sizes.disconnect();
  }, [town, stage, isOpen, isIn]);
  useEscape(isOpen, close);

  const own = mine ?? undefined;
  const ownLook = own && town?.lookOf(own.id);
  const ownHouse = own && town?.houseOf(own.id);
  const actionsFor = (id: string): ReactNode => {
    if (!town) return null;
    const name = shortName(town.portrait(id)?.name ?? "them");
    const isFollowed = watching.kind === "person" && watching.who === id;
    const followThem = <button type="button" className="lv-btn is-tall" onClick={() => follow(id)}>{isFollowed ? "Following" : "Follow"} {name}</button>;
    if (!own) return followThem;
    if (id === own.id) return <div className="lv-duo"><button type="button" className="lv-btn is-tall" disabled={!ownLook} onClick={() => setPanel({ kind: "clothes" })}>Change clothes</button><button type="button" className="lv-btn is-tall" disabled={!ownHouse} onClick={() => setPanel({ kind: "house" })}>Change the house</button></div>;
    return <>{character.problem && <p className="lv-note is-kind" role="alert">{character.problem}</p>}<div className="lv-duo">{followThem}<button type="button" className="lv-btn is-pop is-tall" disabled={character.busy || !town.portrait(id)} onClick={() => void meet(id)}>Go and see {name}</button></div></>;
  };
  const bodyOf = (open: Panel): ReactNode => {
    if (!town || !looks) return null;
    const person = (id: string) => setPanel({ kind: "card", id });
    switch (open.kind) {
      case "map": return <MapPanel streets={looks.streets} at={watching.kind === "map" ? undefined : looks.stretch} plot={own?.home ?? plot} onStreet={(stretch) => { town.visitStreet(stretch); closeOnPhone(); }} onPlot={mine === null ? buildOn : undefined} />;
      case "now": return <NowPanel looks={looks} onAttend={({ id }) => { town.attend(id); closeOnPhone(); }} />;
      case "gossip": return <GossipPanel town={town} looks={looks} onPerson={person} />;
      case "history": return <HistoryPanel town={town} today={looks.day} own={own} onReplay={replay} />;
      case "story": return story && <StoryPanel story={story} sagas={looks.sagas} vote={vote} onGo={goToSquare} />;
      case "card": return <CardPanel key={open.id} town={town} id={open.id} isOwn={open.id === own?.id} actions={actionsFor(open.id)} onPerson={person} onReplay={replay} />;
      case "clothes": return ownLook && ownHouse && <ClothesPanel look={ownLook} house={ownHouse} character={character} onDone={showThem} />;
      case "house": return ownLook && ownHouse && own && <HousePanel look={ownLook} house={ownHouse} character={character} onDone={() => { close(); town.goLive(); town.visitPlot(own.home); }} />;
    }
  };
  const title = panel && (card && card === own?.id ? "You" : TITLES[panel.kind]);

  const chapter = story && `${story.title} ${story.number}`;
  const isInvited = story?.phase === "playing" && chapter !== missedChapter && !looks?.past && !isWelcome;
  const toast = isOld ? <><span>A newer town is about to load. You will not lose anything.</span><button type="button" className="lv-btn" onClick={() => location.reload()}>Load it now</button></>
    : arrival ? <><span><b>{shortName(arrival.name)} lives here now.</b> {arrival.isKept ? "Press the ground, and off they walk." : <>This browser keeps no cookies, so it will forget you. <a href={signInLink("/live")}>Sign in</a> to keep them.</>}</span><button type="button" className="lv-ico" aria-label="Close" onClick={() => setArrival(undefined)}><CloseIcon /></button></>
    : isInvited ? <><span><b>Chapter {story.number} starts on the square.</b> {story.heading}</span><button type="button" className="lv-btn is-pop" onClick={() => { setMissedChapter(chapter); goToSquare(); }}>Take me there</button><button type="button" className="lv-ico" aria-label="Not now" onClick={() => setMissedChapter(chapter)}><CloseIcon /></button></>
    : undefined;

  return (
    <main ref={root} className={`lv${part === "night" ? " is-night" : ""}${isOpen ? " is-panel" : ""}${looks?.past ? " is-then" : ""}`}>
      <h1 className="lv-hide">The live town</h1>
      <div className="lv-town" inert={isMaking}>
        <div ref={stage} className="lv-stage" />
        <p className="lv-hide" aria-live="polite">{looks?.said}</p>
        <header ref={head} className="lv-top">
          <div className="lv-card lv-id">
            <Link href="/">{PRODUCT.name}</Link>
            {looks && <><span className="lv-when">Day {looks.day}, {looks.clock}</span><span className={`lv-count is-live${viewers > 1 ? "" : " is-alone"}`}>{viewers > 1 ? `${viewers} watching` : "Only you watching"}</span><span className="lv-count is-live">{looks.population} live here</span></>}
          </div>
          {story && !isWelcome && <StoryCard story={story} vote={vote} isOpen={panel?.kind === "story"} onOpen={() => toggle("story")} onGo={goToSquare} />}
          {looks?.past && <div className="lv-card lv-then"><div><b>{looks.past.title}</b><span>Not live. This was {looks.past.clock}</span></div><button type="button" className="lv-btn is-pop" onClick={() => town?.goLive()}>Back to live</button></div>}
          {toast && !looks?.past && <div className={`lv-card lv-toast${!isOld && !arrival ? " is-invite" : ""}`} role="status">{toast}</div>}
        </header>
        {!looks && !failed && <div className="lv-card lv-mid" role="status"><span className="lv-dots" aria-hidden><i /><i /><i /></span><b>Opening the town</b><p>A few seconds. They have started without you.</p></div>}
        {failed && <div className="lv-card lv-mid" role="alert"><b>The town would not open</b><p>It is still going on without you. Check your connection, then try again.</p><button type="button" className="lv-btn is-pop" onClick={() => location.reload()}>Try again</button></div>}
        {isWelcome && !isMaking && <Welcome town={town} unfinished={keptDraft.read()?.name} isSignedIn={isAuthenticated} onMake={make} onWatch={justWatch} />}
        {isIn && town && looks && <>
          <CameraRail town={town} watching={watching} person={card ?? own?.id ?? SOMEBODY} onFullScreen={() => void (document.fullscreenElement ? document.exitFullscreen() : root.current?.requestFullscreen?.())?.catch(() => {})} />
          <footer ref={foot} className="lv-foot">
            <nav className="lv-card lv-doors" aria-label="The town">{DOORS.map(([kind, name, Icon]) => <button key={kind} type="button" className={`lv-door${panel?.kind === kind ? " is-on" : ""}`} aria-pressed={panel?.kind === kind} onClick={() => openDoor(kind)}><Icon />{name}</button>)}</nav>
            {own && <Dock town={town} looks={looks} visitor={visitor} own={own} character={character} isFollowed={watching.kind === "person" && watching.who === own.id} open={panel?.kind === "clothes" || panel?.kind === "house" ? panel.kind : undefined} onCard={() => setPanel({ kind: "card", id: own.id })} onFollow={() => follow(own.id)} onClothes={() => toggle("clothes")} onHouse={() => toggle("house")} />}
            {mine === null && <div className="lv-card lv-onlooker"><p><b>You are only watching.</b> Things happen to those who live here.</p><button type="button" className="lv-btn is-pop" onClick={make}>Make your character</button></div>}
          </footer>
          {panel && <aside key={panel.kind} className={`lv-card lv-panel${TALL.includes(panel.kind) ? " is-tall" : ""}`} aria-label={title}>
            <div className="lv-head"><h2>{title}</h2><button type="button" className="lv-ico" aria-label="Close" onClick={close}><CloseIcon /></button></div>
            {bodyOf(panel)}
          </aside>}
        </>}
      </div>
      {isMaking && <Creator town={town} visitor={visitor} isSignedIn={isAuthenticated} time={looks?.time ?? 0} streets={looks?.streets} plot={plot} onPlot={setPlot} onClose={() => setMaking(false)} onMade={settled} />}
    </main>
  );
};
