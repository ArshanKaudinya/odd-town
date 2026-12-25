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
import type { PlaceId } from "@/town/src/places";
import { SQUARE } from "@/town/src/street";
import { shortName } from "@/town/src/residents";
import { BookOfDeeds } from "./BookOfDeeds";
import { CameraRail, SoundButton } from "./CameraRail";
import { CardPanel } from "./CardPanel";
import { ClothesPanel, HousePanel } from "./ChangingPanels";
import { DeedsPanel } from "./DeedsPanel";
import { Dock } from "./Dock";
import { GossipPanel } from "./GossipPanel";
import { HistoryPanel } from "./HistoryPanel";
import { CloseIcon, MapIcon } from "./icons";
import { keptDraft } from "./making";
import { MapPanel } from "./MapPanel";
import { Meeting } from "./Meeting";
import { NowPanel } from "./NowPanel";
import { Opening } from "./Opening";
import { Tabs } from "./Pickers";
import { PlaceCard } from "./PlaceCard";
import { QuestionCard } from "./QuestionCard";
import { StoryCard, type Vote } from "./StoryCard";
import { StoryPanel } from "./StoryPanel";
import { TownPanel, type TownTab } from "./TownPanel";
import { useDeeds } from "./use-deeds";
import { useMissed } from "./use-missed";
import { useOwnCharacter } from "./use-own-character";
import { useSound } from "./use-sound";
import { useWish } from "./use-wish";
import { Welcome } from "./Welcome";
import { ended } from "./wording";

/** Most people who come by only want to look, so it is not sent along with the page. */
const loadCreator = () => import("./Creator");
const Creator = dynamic(loadCreator, { ssr: false, loading: () => <p className="lv-card lv-fetching" role="status">Getting your wardrobe out…</p> });

const YOU_TABS = { about: "About", book: "What you can do" } as const;
type Panel =
  | { readonly kind: "town"; readonly tab: TownTab } | { readonly kind: "you"; readonly tab: keyof typeof YOU_TABS } | { readonly kind: "deeds"; readonly other?: string }
  | { readonly kind: "story" | "clothes" | "house" } | { readonly kind: "card" | "meeting" | "talk"; readonly id: string } | { readonly kind: "place"; readonly id: PlaceId };
const TITLES = { town: "The town", you: "You", deeds: "Things to do", story: "The town’s story", card: "Who is this?", clothes: "What to wear", house: "Your house" } as const;
/** These are at the bottom instead of one's own character, so that what they are about stays in the picture. */
const isAtFoot = (panel: Panel | undefined) => panel?.kind === "meeting" || panel?.kind === "talk" || panel?.kind === "place";
/** Pressing the ground puts everything else away. */
const UNFINISHED: readonly Panel["kind"][] = ["clothes", "house"];
const TALL: readonly Panel["kind"][] = ["clothes", "house", "deeds", "you"];
/** The same width as in live.css. */
const PHONE = 760;
/** From the bottom of the picture to the boxes, and from those to the caption. */
const [CAPTION_GAP, PANEL_GAP] = [24, 12];
/** Seconds for a look at the house before the camera turns to whoever moved in. */
const LOOKS_AT_HOUSE = 2;
/** They have read it by then. */
const HINT_SHOWS = 12_000;
const SOMEBODY = "odile";
const JUST_WATCHING = "just-watching";
const never = () => () => {};

interface Arrival { readonly id: string; readonly name: string; readonly isKept: boolean }

export const LiveTown = () => {
  const root = useRef<HTMLDivElement>(null);
  const head = useRef<HTMLElement>(null);
  const foot = useRef<HTMLElement>(null);
  const board = useRef<HTMLElement>(null);
  const hasMetOwn = useRef(false);
  const newcomer = useRef<{ readonly id: string; readonly from: number }>(undefined);
  const [panel, setPanel] = useState<Panel>();
  const [isMaking, setMaking] = useState(false);
  const [hasEntered, setHasEntered] = useState(false);
  const [watchesNow, setWatchesNow] = useState(false);
  const watchedBefore = useSyncExternalStore(never, () => tabStorage.read(JUST_WATCHING) !== null, () => false);
  const [plot, setPlot] = useState<string>();
  const [arrival, setArrival] = useState<Arrival>();
  /** The town only knows once they have said so on the street. */
  const [answered, setAnswered] = useState<string>();
  const visitor = useVisitor();
  const { isAuthenticated } = useConvexAuth();
  const mine = useQuery(api.town.characters.mine, visitor ? { visitor } : "skip");
  const { stage, town, looks, failed, progress, watching, part, viewers, isOld, onPressRef } = useLiveTown(mine?.id);
  const sound = useSound(town);
  const character = useOwnCharacter(visitor, looks?.time ?? 0);
  useEffect(() => { if (hasPass()) askForPass().catch((error) => console.error("could not renew the town pass:", error)); }, []);
  /** Fetched while people read the welcome, so that it is there when they press. */
  const mayMake = mine === null;
  useEffect(() => { if (town && mayMake) loadCreator().catch((error) => console.error("could not fetch the wardrobe yet:", error)); }, [town, mayMake]);

  const isPhone = () => (root.current?.clientWidth ?? Infinity) <= PHONE;
  const close = () => setPanel(undefined);
  const closeOnPhone = () => { if (isPhone() && !isAtFoot(panel)) close(); };
  const make = () => { close(); setMaking(true); };
  const buildOn = (id: string) => { setPlot(id); make(); };
  const justWatch = () => { tabStorage.write(JUST_WATCHING, "yes"); setWatchesNow(true); };
  const follow = (who: string) => { town?.goLive(); town?.watch({ kind: "person", who }); closeOnPhone(); };
  const replay = (moment: Moment) => { town?.replay(moment); close(); };
  const openTown = (tab: TownTab) => { setPanel({ kind: "town", tab }); if (tab === "map") town?.watch({ kind: "map" }); };
  const toggle = (open: Panel) => setPanel(panel?.kind === open.kind ? undefined : open);
  const showThem = () => { close(); if (mine) follow(mine.id); };
  const story = looks?.story;
  const goToSquare = () => { if (story?.phase === "playing" && story.scene) town?.attend(story.scene.id); else { town?.goLive(); town?.visit(SQUARE.x); } closeOnPhone(); };
  const vote: Vote = { busy: character.busy, ...(mine && { onVote: (choice) => { if (choice !== story?.mine) void character.tell({ do: "vote", choice }).then((stands) => { if (stands) follow(mine.id); }); } }) };
  const talkTo = (id: string) => { setPanel({ kind: "talk", id }); town?.goLive(); town?.watch({ kind: "person", who: id }); };
  const wish = useWish(town, looks?.time ?? 0, visitor);
  const deeds = useDeeds({ town, own: mine ?? undefined, nearest: looks?.around[0]?.id, character, wish, onDone: () => { if (mine) follow(mine.id); }, onTalk: talkTo });
  const { missed, forget: forgetMissed } = useMissed(town, looks?.time, mine?.id);
  const settled = ({ home, ...who }: Arrival & { readonly home: string }) => {
    setMaking(false);
    setPlot(undefined);
    setArrival(who);
    town?.visitPlot(home);
    newcomer.current = { id: who.id, from: (looks?.time ?? 0) + LOOKS_AT_HOUSE };
  };
  const showPerson = (id: string) => setPanel(id === mine?.id ? { kind: "you", tab: "about" } : { kind: "card", id });
  useOnPress(onPressRef, (pressed: Pressed | undefined) => {
    if (pressed?.kind === "person" && mine && pressed.id !== mine.id) return setPanel({ kind: "meeting", id: pressed.id });
    if (pressed?.kind === "person" || pressed?.kind === "house") return showPerson(pressed.id);
    if (pressed?.kind === "place") return setPanel({ kind: "place", id: pressed.id });
    if (pressed?.kind === "plot") { if (mine === null) buildOn(pressed.id); return; }
    if (pressed?.kind === "sign") return mine ? vote.onVote?.(pressed.choice) : setPanel({ kind: "story" });
    if (panel && !UNFINISHED.includes(panel.kind)) return close();
    if (pressed?.kind === "ground" && mine && !panel) { setArrival(undefined); void character.tell({ do: "go", x: pressed.x, z: pressed.z }); }
  });

  const picked = panel && "id" in panel && panel.kind !== "place" ? panel.id : undefined;
  useEffect(() => { town?.pick(picked ? { kind: "person", id: picked } : undefined); }, [town, picked]);
  useEffect(() => {
    const who = newcomer.current;
    /** It can take a moment until this page has heard of them. */
    if (!town || !looks || !who || looks.time < who.from || !town.portrait(who.id)) return;
    newcomer.current = undefined;
    town.watch({ kind: "person", who: who.id });
  }, [town, looks]);
  /** One's own character comes first, unless something else is being looked at by then. */
  useEffect(() => {
    if (!town || !looks || !mine || hasMetOwn.current || !town.portrait(mine.id)) return;
    hasMetOwn.current = true;
    if (watching.kind === "action" && !newcomer.current) town.watch({ kind: "person", who: mine.id });
  }, [town, looks, mine, watching]);
  useEffect(() => { if (!arrival?.isKept) return; const timer = setTimeout(() => setArrival(undefined), HINT_SHOWS); return () => clearTimeout(timer); }, [arrival]);
  const isBeside = Boolean(panel) && !isAtFoot(panel);
  const isWelcome = mine === null && !arrival && !failed && !watchesNow && !watchedBefore;
  const isIn = Boolean(town && looks) && !isWelcome;
  useEffect(() => {
    const [all, box] = [root.current, stage.current?.parentElement];
    if (!town || !all || !box) return;
    /** The camera keeps what matters out from under the boxes. */
    const cover = () => {
      const { clientWidth: width, clientHeight: height } = all;
      const isNarrow = width <= PHONE;
      const [above, under] = [(head.current?.offsetHeight ?? 60) + CAPTION_GAP, (foot.current?.offsetHeight ?? 90) + CAPTION_GAP];
      const [besides, below] = [board.current ? width - board.current.offsetLeft : 0, board.current && isNarrow ? height - board.current.offsetTop + PANEL_GAP : under];
      town.cover(isNarrow ? { right: 0, bottom: below, top: above } : { right: besides, bottom: 60, top: 60 });
      box.style.setProperty("--cap-y", `${below}px`);
    };
    const sizes = new ResizeObserver(cover);
    for (const one of [all, head.current, foot.current, board.current]) if (one) sizes.observe(one);
    return () => sizes.disconnect();
  }, [town, stage, panel?.kind, isIn]);
  useEscape(Boolean(panel), close);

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
    return <div className="lv-duo">{followThem}<button type="button" className="lv-btn is-pop is-tall" disabled={!town.portrait(id)} onClick={() => talkTo(id)}>Talk to {name}</button></div>;
  };
  const townTab = (tab: TownTab): ReactNode => {
    if (!town || !looks) return null;
    switch (tab) {
      case "now": return <NowPanel looks={looks} onAttend={({ id }) => { town.attend(id); closeOnPhone(); }} />;
      case "map": return <MapPanel streets={looks.streets} plot={own?.home ?? plot} onHome={own && (() => { town.visitPlot(own.home); closeOnPhone(); })} onSquare={goToSquare} onStreet={(stretch) => { town.visitStreet(stretch); closeOnPhone(); }} onPlot={mine === null ? buildOn : undefined} />;
      case "gossip": return <GossipPanel town={town} looks={looks} onPerson={showPerson} />;
      case "history": return <HistoryPanel town={town} today={looks.day} own={own} onReplay={replay} />;
    }
  };
  const bodyOf = (open: Panel): ReactNode => {
    if (!town || !looks) return null;
    switch (open.kind) {
      case "town": return <TownPanel looks={looks} viewers={viewers} tab={open.tab} onTab={openTown}>{townTab(open.tab)}</TownPanel>;
      case "story": return story && <StoryPanel story={story} sagas={looks.sagas} time={looks.time} visitor={(own && visitor) ?? undefined} vote={vote} onDeed={own && deeds.doDeed} onGo={goToSquare} />;
      case "card": return <CardPanel key={open.id} town={town} id={open.id} isOwn={false} actions={actionsFor(open.id)} onPerson={showPerson} onReplay={replay} />;
      case "you": return own && looks.ownLife && <><div className="lv-railed"><Tabs tabs={YOU_TABS} value={open.tab} onChoose={(tab) => setPanel({ kind: "you", tab })} /></div>{open.tab === "about" ? <CardPanel town={town} id={own.id} isOwn actions={actionsFor(own.id)} onPerson={showPerson} onReplay={replay} /> : <BookOfDeeds life={looks.ownLife} busy={character.busy} onDeed={deeds.doDeed} />}</>;
      case "deeds": return <DeedsPanel key={open.other} town={town} looks={looks} other={open.other} busy={character.busy} onDeed={deeds.doDeed} onBook={() => setPanel({ kind: "you", tab: "book" })} />;
      case "clothes": return ownLook && ownHouse && <ClothesPanel look={ownLook} house={ownHouse} character={character} onDone={showThem} />;
      case "house": return ownLook && ownHouse && own && <HousePanel look={ownLook} house={ownHouse} character={character} onDone={() => { close(); town.goLive(); town.visitPlot(own.home); }} />;
      case "meeting": case "talk": case "place": return null;
    }
  };
  const titleOf = ({ kind }: Panel) => (kind === "meeting" || kind === "talk" || kind === "place" ? undefined : TITLES[kind]);
  const title = panel && titleOf(panel);
  const questions = (!looks?.past && looks?.questions.filter(({ id }) => id !== answered)) || [];
  const question = questions[0];

  const toast = isOld ? <><span>A newer town is about to load. You will not lose anything.</span><button type="button" className="lv-btn" onClick={() => location.reload()}>Load it now</button></>
    : arrival ? <><span><b>{shortName(arrival.name)} lives here now.</b> {arrival.isKept ? "Press the ground, and off they walk." : <>This browser keeps no cookies, so it will forget you. <a href={signInLink("/live")}>Sign in</a> to keep them.</>}</span><button type="button" className="lv-ico" aria-label="Close" onClick={() => setArrival(undefined)}><CloseIcon /></button></>
    : missed ? <><span><b>While you were away.</b> {ended(missed)}</span><button type="button" className="lv-btn" onClick={() => { forgetMissed(); openTown("history"); }}>What else</button><button type="button" className="lv-ico" aria-label="Close" onClick={forgetMissed}><CloseIcon /></button></>
    : undefined;

  return (
    <main ref={root} className={`lv${part === "night" ? " is-night" : ""}${isBeside ? " is-panel" : ""}${panel?.kind === "town" && panel.tab === "map" ? " is-map" : ""}${looks?.past ? " is-then" : ""}`}>
      <h1 className="lv-hide">The live town</h1>
      <div className="lv-town" inert={isMaking || !hasEntered}>
        <div ref={stage} className="lv-stage" />
        <p className="lv-hide" aria-live="polite">{looks?.said}</p>
        <header ref={head} className="lv-top">
          <div className="lv-card lv-id">
            <Link href="/">{PRODUCT.name}</Link>
            {looks && <span className="lv-when">Day {looks.day}, {looks.clock}</span>}
            {isIn && <button type="button" className="lv-ico" aria-label="The town: news, map, gossip and history" aria-expanded={panel?.kind === "town"} onClick={() => (panel?.kind === "town" ? close() : openTown("now"))}><MapIcon /></button>}
          </div>
          {story && !isWelcome && <StoryCard story={story} vote={vote} isOpen={panel?.kind === "story"} onOpen={() => toggle({ kind: "story" })} onGo={goToSquare} onDeed={own && deeds.doDeed} />}
          {looks?.past && <div className="lv-card lv-then"><div><b>{looks.past.title}</b><span>Not live. This was {looks.past.clock}</span></div><button type="button" className="lv-btn is-pop" onClick={() => town?.goLive()}>Back to live</button></div>}
          {question && town && looks && !isOld && <QuestionCard key={question.id} town={town} question={question} more={questions.length - 1} busy={character.busy} onAnswer={(yes) => void deeds.answer(question.from.id, yes).then((isTaken) => { if (isTaken) setAnswered(question.id); })} />}
          {toast && !looks?.past && (isOld || !question) && <div className="lv-card lv-toast" role="status">{toast}</div>}
        </header>
        {isWelcome && !isMaking && town && <div className="lv-card lv-cam is-alone" role="group" aria-label="Sound"><SoundButton sound={sound} /></div>}
        {isWelcome && !isMaking && <Welcome town={town} unfinished={keptDraft.read()?.name} isSignedIn={isAuthenticated} onMake={make} onWatch={justWatch} />}
        {isIn && town && looks && <>
          <CameraRail town={town} watching={watching} sound={sound} own={own?.id} somebody={picked ?? SOMEBODY} onFullScreen={() => void (document.fullscreenElement ? document.exitFullscreen() : root.current?.requestFullscreen?.())?.catch(() => {})} />
          <footer ref={foot} className="lv-foot">
            {panel?.kind === "place" && mine !== undefined && <PlaceCard key={panel.id} town={town} looks={looks} id={panel.id} busy={character.busy} problem={character.problem} onDeed={deeds.doDeed} onMake={mine ? undefined : make} onClose={close} />}
            {own && panel?.kind !== "place" && (panel?.kind === "meeting" || panel?.kind === "talk"
              ? <Meeting key={panel.id} town={town} looks={looks} id={panel.id} deeds={deeds} busy={character.busy} problem={character.problem} isTalking={panel.kind === "talk"} onTalk={() => setPanel({ kind: "talk", id: panel.id })} onMore={() => setPanel({ kind: "deeds", other: panel.id })} onAbout={() => setPanel({ kind: "card", id: panel.id })} onClose={close} />
              : <Dock town={town} looks={looks} own={own} wish={wish} asked={deeds.asked} busy={character.busy} problem={isBeside ? undefined : character.problem} onDeed={deeds.doDeed} onTyped={deeds.typed} onTalk={talkTo} onDeeds={() => toggle({ kind: "deeds" })} onYou={() => toggle({ kind: "you", tab: "about" })} />)}
            {mine === null && panel?.kind !== "place" && <div className="lv-card lv-onlooker"><p><b>You are only watching.</b> Things happen to those who live here.</p><button type="button" className="lv-btn is-pop" onClick={make}>Make your character</button></div>}
          </footer>
          {panel && isBeside && <aside key={panel.kind} ref={board} className={`lv-card lv-panel${TALL.includes(panel.kind) ? " is-tall" : ""}`} aria-label={title}>
            <div className="lv-head"><h2>{title}</h2><button type="button" className="lv-ico" aria-label="Close" onClick={close}><CloseIcon /></button></div>
            {character.problem && !UNFINISHED.includes(panel.kind) && <p className="lv-note is-kind lv-refused" role="alert">{character.problem}</p>}
            {bodyOf(panel)}
          </aside>}
        </>}
      </div>
      {isMaking && <Creator town={town} visitor={visitor} isSignedIn={isAuthenticated} time={looks?.time ?? 0} streets={looks?.streets} plot={plot} onPlot={setPlot} onClose={() => setMaking(false)} onMade={settled} />}
      <Opening isReady={Boolean(looks)} hasFailed={failed} progress={progress} onEnter={() => setHasEntered(true)} />
    </main>
  );
};
