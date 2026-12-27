"use client";
import { useConvexAuth, useQuery } from "convex/react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { api } from "@/convex/_generated/api";
import { useLiveTown, useOnPress } from "@/lib/live-town";
import type { Part } from "@/lib/town-guide";
import { asideOn, nextThing, startsJob, nextJob, TIPS, type Situation, type TipId } from "@/lib/town-guidance";
import { nearestSecret, wouldFind } from "@/lib/town-secrets";
import { dealingsWith, deedsAt, onOnesOwn, type Offer } from "@/lib/town-offers";
import { PRODUCT } from "@/lib/product";
import { signInLink } from "@/lib/sign-in";
import { tabStorage } from "@/lib/storage";
import { askForPass, hasPass } from "@/lib/town-pass";
import { useEscape } from "@/lib/use-escape";
import { useVisitor } from "@/lib/visitor";
import type { LiveTown as LiveTownIs, Moment, Pressed } from "@/town/live/engine";
import { placeCalled, type PlaceId } from "@/town/src/places";
import { RESIDENTS, shortName } from "@/town/src/residents";
import { foundBy } from "@/town/src/secrets";
import { jobAt, isDone, type JobId } from "@/town/src/odd-jobs";
import { belongingCalled, powersOf, type BelongingId } from "@/town/src/shop";
import { SOCKS_A_DAY } from "@/town/src/socks";
import { OUTSKIRTS, SQUARE } from "@/town/src/street";
import { BookOfDeeds } from "./BookOfDeeds";
import { CameraRail, SoundButton } from "./CameraRail";
import { CardPanel } from "./CardPanel";
import { Company } from "./Company";
import { Chatting } from "./Chatting";
import { ClothesPanel, HousePanel } from "./ChangingPanels";
import { DeedsPanel } from "./DeedsPanel";
import { DeedPicture } from "./deed-pictures";
import { Dock } from "./Dock";
import { DoorPanel } from "./DoorPanel";
import { Greetings } from "./Greetings";
import { GuideSearch } from "./GuideSearch";
import { FindsPanel } from "./FindsPanel";
import { GossipPanel } from "./GossipPanel";
import { HistoryPanel } from "./HistoryPanel";
import { CloseIcon, DeedsIcon, DoorIcon, HomeIcon, MapIcon, PersonIcon, ShirtIcon, TalkIcon, WalkIcon } from "./icons";
import { MapPanel } from "./MapPanel";
import { NextCard, type Act } from "./NextCard";
import { NowPanel } from "./NowPanel";
import { isTold, OccasionCard } from "./OccasionCard";
import { Opening } from "./Opening";
import { Ring, type Choice } from "./Ring";
import { Tabs } from "./Pickers";
import { OneHouse } from "./OneHouse";
import { addressOf } from "./PlotPicker";
import { QuestionCard } from "./QuestionCard";
import { Stick } from "./Stick";
import { Photo } from "./Photo";
import { RaceBoard } from "./RaceBoard";
import { StoryCard } from "./StoryCard";
import { ShopPanel } from "./ShopPanel";
import { StoryPanel } from "./StoryPanel";
import { TownPanel, type TownTab } from "./TownPanel";
import { tryOut } from "./trying";
import { useDeeds, type Doing } from "./use-deeds";
import { useHunt } from "./use-hunt";
import { useMissed } from "./use-missed";
import type { Arrival } from "./use-moving-in";
import { useNews } from "./use-news";
import { jobHere, useOddJob, usePace } from "./use-odd-job";
import { useOwnCharacter } from "./use-own-character";
import { useInvitation } from "./use-invitation";
import { usePhoto } from "./use-photo";
import { useQuick } from "./use-quick";
import { useRace } from "./use-race";
import { useRewards } from "./use-rewards";
import { useSound } from "./use-sound";
import { useTips } from "./use-tips";
import { useVisit } from "./use-visit";
import { useVote } from "./use-vote";
import { Welcome } from "./Welcome";
import { bondText, capital, coinsText, doingLine, ended, shortCard } from "./wording";

/** Most people who come by only want to look, so it is not sent along with the page. */
const RoomView = dynamic(() => import("./RoomView").then(({ RoomView: view }) => view), { ssr: false, loading: () => <p className="lv-card lv-fetching" role="status">Opening the door…</p> });
const loadCreator = () => import("./Creator");
const Creator = dynamic(loadCreator, { ssr: false, loading: () => <p className="lv-card lv-fetching" role="status">Getting your wardrobe out…</p> });

const YOU_TABS = { about: "About", book: "What you can do" } as const;
type Panel =
  | { readonly kind: "town"; readonly tab: TownTab } | { readonly kind: "you"; readonly tab: keyof typeof YOU_TABS } | { readonly kind: "deeds"; readonly other?: string }
  | { readonly kind: "story" | "clothes" | "house" | "finds" | "shop" | "door" } | { readonly kind: "card" | "talk"; readonly id: string };
/** What was pressed in the picture, with what there is to do about it around it. */
type Around = { readonly kind: "person" | "house"; readonly id: string } | { readonly kind: "place"; readonly id: PlaceId };
const TITLES = { town: "The town", you: "You", deeds: "Things to do", story: "The town’s story", card: "Who is this?", clothes: "What to wear", house: "Your house", finds: "Your finds", shop: "The shop", door: "The small door", talk: "Talking" } as const;
/** This is at the bottom instead of one's own character, so that whoever they talk to stays in the picture. */
const isAtFoot = (panel: Panel | undefined) => panel?.kind === "talk";
/** Pressing the ground puts everything else away. */
const UNFINISHED: readonly Panel["kind"][] = ["clothes", "house"];
const TALL: readonly Panel["kind"][] = ["clothes", "house", "deeds", "you", "finds", "shop", "door"];
/** The same width as in live.css. */
const PHONE = 760;
/** From the bottom of the picture to the boxes, and from those to the caption. */
const [CAPTION_GAP, PANEL_GAP] = [24, 12];
/** Seconds for a look at the house before the camera turns to whoever moved in. */
const LOOKS_AT_HOUSE = 2;
const ROOM_SOUNDS = { step: "foot-wood", found: "found", tap: "press" } as const;
/** What it goes by in the picture. It is caught by hand, and not a find. */
const GOOSE = "goose";
/** They have read it by then. */
const HINT_SHOWS = 12_000;
/** In pixels: so much of what stands at the bottom may lie over the ground before somebody. */
const FEET_ROOM = 24;
const HOW_TO_WALK = TIPS.find(({ id }) => id === "walk")!;
const SOMEBODY = "odile";
/** Metres within which somebody is near enough to be pressed. */
const WITHIN_CALL = 12;
const JUST_WATCHING = "just-watching";
/** Whatever lies over the picture, so that no words are written under it. */
const CARDS = ".lv-top > :not(.lv-side), .lv-side > *, .lv-cam, .lv-stick, .lv-greetings, .lv-foot > section";
/** Where a card will be once it has stopped moving, counted from the corner of `within`. */
const restingPlace = (card: HTMLElement, within: HTMLElement) => {
  let [left, top] = [0, 0];
  for (let at: Element | null = card; at instanceof HTMLElement && at !== within; at = at.offsetParent) { left += at.offsetLeft; top += at.offsetTop; }
  return { left, top, right: left + card.offsetWidth, bottom: top + card.offsetHeight };
};
const never = () => () => {};

export const LiveTown = () => {
  const root = useRef<HTMLDivElement>(null);
  const head = useRef<HTMLElement>(null);
  const foot = useRef<HTMLElement>(null);
  const board = useRef<HTMLElement>(null);
  const hasMetOwn = useRef(false);
  const newcomer = useRef<{ readonly id: string; readonly from: number }>(undefined);
  const [panel, setPanel] = useState<Panel>();
  const [around, setAround] = useState<Around>();
  /** Goes up with every ring, so that there is something else to do with the same person each time. */
  const [meetings, setMeetings] = useState(0);
  const [isMaking, setMaking] = useState(false);
  const [hasEntered, setHasEntered] = useState(false);
  /** Whoever only watches can change their mind. */
  const [watchesNow, setWatchesNow] = useState<boolean>();
  const watchedBefore = useSyncExternalStore(never, () => tabStorage.read(JUST_WATCHING) !== null, () => false);
  const [plot, setPlot] = useState<string>();
  const [arrival, setArrival] = useState<Arrival>();
  /** Somebody without a character pressed what goes into a book. */
  const [missedOut, setMissedOut] = useState(false);
  /** The town only knows once they have said so on the street. */
  const [answered, setAnswered] = useState<string>();
  const visitor = useVisitor();
  const { isAuthenticated } = useConvexAuth();
  const mine = useQuery(api.town.characters.mine, visitor ? { visitor } : "skip");
  const other = useQuery(api.town.characters.other, visitor ? { visitor } : "skip");
  const [decidesLater, setDecidesLater] = useState(false);
  const { stage, town, looks, failed, progress, watching, part, viewers, isSparing, isOld, knowsWhoIsWhere, onPressRef } = useLiveTown(mine?.id);
  const sound = useSound(town);
  const character = useOwnCharacter(visitor, looks?.time ?? 0);
  useEffect(() => { if (hasPass()) askForPass().catch((error) => console.error("could not renew the town pass:", error)); }, []);
  /** Fetched while people read the welcome, so that it is there when they press. */
  const mayMake = mine === null && other === null;
  useEffect(() => { if (town && mayMake) loadCreator().catch((error) => console.error("could not fetch the wardrobe yet:", error)); }, [town, mayMake]);

  const openPart = (part: Part) => {
    switch (part) {
      case "things": return setPanel({ kind: "deeds" });
      case "lessons": close(); tips.again(); return job.wakeUp();
      case "map": case "gossip": case "history": return openTown(part);
      case "shop": return openShop();
      case "inside": return mine && enter(mine.id);
      default: return setPanel({ kind: part });
    }
  };
  const job = useOddJob(town, looks?.ownLife);
  const { visiting, goIn, leave } = useVisit(town);
  const tips = useTips(mine && hasEntered ? looks?.ownLife : undefined, looks?.practice);
  const isPhone = () => (root.current?.clientWidth ?? Infinity) <= PHONE;
  const close = () => setPanel(undefined);
  const closeOnPhone = () => { if (isPhone() && !isAtFoot(panel)) close(); };
  /** Whoever has a character whose account is signed out gets no second one. */
  const make = () => { close(); if (other && mine === null) location.assign(signInLink("/")); else setWatchesNow(false); };
  const buildOn = (id: string) => { setPlot(id); make(); };
  const justWatch = () => { tabStorage.write(JUST_WATCHING, "yes"); setWatchesNow(true); };
  const follow = (who: string) => { town?.goLive(); town?.watch({ kind: "person", who }); closeOnPhone(); };
  const replay = (moment: Moment) => { town?.replay(moment); close(); };
  const openTown = (tab: TownTab) => { setPanel({ kind: "town", tab }); if (tab === "map") town?.watch({ kind: "map" }); };
  const toggle = (open: Panel) => setPanel(panel?.kind === open.kind ? undefined : open);
  const openShop = () => { tips.wentToShop(); setPanel({ kind: "shop" }); };
  const showThem = () => { close(); if (mine) follow(mine.id); };
  const story = looks?.story;
  const goToSquare = () => { if (story?.phase === "playing" && story.scene) town?.attend(story.scene.id); else { town?.goLive(); town?.visit(SQUARE.x); } closeOnPhone(); };
  /** Whether they are neither behind a door nor asleep, so that something can be done with them. */
  const isOut = (id: string) => { const near = looks?.around.find((one) => one.id === id); return near ? Number.isFinite(near.away) : town?.isOut(id) ?? false; };
  if (panel?.kind === "talk" && !isOut(panel.id)) close();
  const talkTo = (id: string) => { tips.picked(); setAround(undefined); setPanel({ kind: "talk", id }); town?.goLive(); town?.watch({ kind: "person", who: id }); };
  const deeds = useDeeds({ town, time: looks?.time ?? 0, own: mine ?? undefined, nearest: looks?.around[0]?.id, character, onDone: () => { setAround(undefined); if (mine && !isAtFoot(panel)) follow(mine.id); } });
  const hunt = useHunt({ looks, onDeed: deeds.doDeed, onGo: (place) => { setAround(undefined); town?.walkTo(placeCalled(place)!.spot); if (mine) follow(mine.id); } });
  /** Whatever somebody asks for themselves comes before the rest of a secret. */
  const doDeed: Doing = (deed, how) => { if (how?.other) tips.picked(); hunt.stop(); return deeds.doDeed(deed, how); };
  const quick = useQuick(looks, isOut);
  const seek: typeof hunt.seek = (secret) => { closeOnPhone(); hunt.seek(secret); };
  const enter = (whose: string) => { close(); setOff(() => void goIn(whose)); };
  const openDoor = () => setPanel({ kind: "door" });
  const stepThrough = (to: { readonly x: number; readonly z: number }) => { hunt.stop(); close(); setAround(undefined); if (!mine) return; follow(mine.id); void town?.passThrough(to); };
  const { taken, isPosing, take: takePhoto, close: closePhoto } = usePhoto(town);
  const { race, isLost, look: lookAtRace, start: startRace, stop: stopRace } = useRace(town, character.tell);
  const goRacing = () => { hunt.stop(); close(); setAround(undefined); if (mine) follow(mine.id); startRace({ own: looks?.ownLife?.sprint?.seconds, record: town?.records()[0]?.seconds }); };
  const { by: invitedBy, beside, forget: forgetFriend } = useInvitation(town, hasEntered && mine && knowsWhoIsWhere && looks && Number.isFinite(looks.spot.x) ? mine.id : undefined);
  const vote = useVote(story, { deeds, busy: character.busy, canVote: Boolean(mine) });
  const { news, dismiss: dismissNews } = useNews(town, looks?.ownLife, race !== undefined);
  const reward = news?.kind === "job" ? news.job : undefined;
  useRewards(town, looks?.ownLife, reward);
  const { missed, forget: forgetMissed } = useMissed(town, looks?.time, mine?.id);
  const settled = (who: Arrival) => {
    setMaking(false);
    setPlot(undefined);
    setArrival(who);
    town?.visitPlot(who.home);
    newcomer.current = { id: who.id, from: (looks?.time ?? 0) + LOOKS_AT_HOUSE };
  };
  const showPerson = (id: string) => { if (id === mine?.id) return setPanel({ kind: "you", tab: "about" }); tips.picked(); setPanel({ kind: "card", id }); };
  const standBy = (what: Around) => { tips.picked(); setAround(what); setMeetings(meetings + 1); };
  const setOff = (send: (town: LiveTownIs) => void) => { hunt.stop(); setAround(undefined); if (!town || !mine) return; send(town); town.watch({ kind: "person", who: mine.id }); };
  /** The trail begins at their feet, so they have to be in the picture. */
  const help = (id: JobId) => { if (id === job.helping) return goOn(); setOff(() => job.help(id)); };
  const goOn = () => setOff((here) => here.goOnWithJob());
  const helpFrom = (id: JobId) => { closeOnPhone(); help(id); };
  const walkTo = (to: { readonly x: number; readonly z: number }) => setOff((here) => here.walkTo(to));
  const join = (id: string) => { tips.picked(); closeOnPhone(); if (mine) setOff((here) => void here.getToSomebody(id)); else follow(id); };
  const goTo = (id: PlaceId) => { const { spot } = placeCalled(id)!; closeOnPhone(); if (mine) walkTo(spot); else town?.lookAtSpot(spot); standBy({ kind: "place", id }); };
  useOnPress(onPressRef, (pressed: Pressed | undefined) => {
    if (panel && !UNFINISHED.includes(panel.kind) && (isPhone() || isAtFoot(panel))) close();
    switch (pressed?.kind) {
      case "critter": tips.picked(); if (!mine) return setMissedOut(true); return pressed.id === GOOSE ? setOff((here) => here.chaseGoose()) : void doDeed(pressed.id);
      case "person": case "house": return pressed.id === around?.id ? setAround(undefined) : standBy({ kind: pressed.kind, id: pressed.id });
      case "place": if (pressed.id === around?.id) return setAround(undefined); if (mine) walkTo(placeCalled(pressed.id)!.spot); return standBy({ kind: "place", id: pressed.id });
      case "plot": if (mine === null) buildOn(pressed.id); return;
      case "race": setAround(undefined); return mine ? lookAtRace() : setMissedOut(true);
      case "sign": return mine ? vote.onVote?.(pressed.choice) : setPanel({ kind: "story" });
      case "ground": if (around) return setAround(undefined); setArrival(undefined); return walkTo(pressed);
      default: setAround(undefined);
    }
  });

  const picked = panel && "id" in panel ? panel.id : undefined;
  const pickedKind = around?.kind ?? "person";
  const pickedId = around?.id ?? picked;
  useEffect(() => { town?.pick(pickedId ? { kind: pickedKind, id: pickedId } : undefined); }, [town, pickedKind, pickedId]);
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
  /** Whoever just moved in with a browser that will not know them again. */
  const forgotten = arrival?.isKept ? undefined : arrival;
  const isWelcome = mine === null && other !== undefined && !arrival && !failed && !(watchesNow ?? watchedBefore);
  const isIn = Boolean(town && looks) && !isWelcome;
  useEffect(() => {
    const [all, box] = [root.current, stage.current?.parentElement];
    if (!town || !all || !box) return;
    /** The camera keeps what matters out from under the boxes. */
    const cover = () => {
      const { clientWidth: width, clientHeight: height } = all;
      const isNarrow = width <= PHONE;
      const [above, under] = [(head.current?.offsetHeight ?? 60) + CAPTION_GAP, (foot.current?.offsetHeight ?? 90) + CAPTION_GAP];
      /** On a phone on its side, a ring has the whole height to itself. */
      const isBare = head.current?.offsetHeight === 0;
      const [besides, below] = [board.current ? width - board.current.offsetLeft : 0, board.current && isNarrow ? height - board.current.offsetTop + PANEL_GAP : under];
      town.cover(isNarrow ? { right: 0, bottom: below, top: above } : { right: besides, bottom: isBare ? 0 : Math.max(60, under - FEET_ROOM), top: isBare ? 0 : 60 }, [...all.querySelectorAll<HTMLElement>(CARDS)].filter(({ offsetWidth }) => offsetWidth > 0).map((card) => restingPlace(card, all)));
      box.style.setProperty("--cap-y", `${below}px`);
    };
    const sizes = new ResizeObserver(cover);
    for (const one of [all, head.current, foot.current, board.current]) if (one) sizes.observe(one);
    const comings = new MutationObserver(cover);
    if (head.current) comings.observe(head.current, { childList: true, subtree: true });
    return () => { sizes.disconnect(); comings.disconnect(); };
  }, [town, stage, panel?.kind, isIn]);
  useEscape(!taken && Boolean(panel ?? around ?? race), () => { if (around) setAround(undefined); else if (panel) close(); else stopRace(); });

  const own = mine ?? undefined;
  const questions = (!looks?.past && looks?.questions.filter(({ id }) => id !== answered)) || [];
  const question = questions[0];
  const offered = looks && own ? jobHere(looks) : undefined;
  const situation: Situation = { isAsked: question !== undefined || isOld, isHunting: hunt.hunting !== undefined, hasReward: reward !== undefined, isFollowing: job.helping !== undefined, isOffered: offered !== undefined, hasLeft: job.hasLeft, isResting: job.isResting, tip: tips.tip?.id };
  const isGuided = Boolean(own && hasEntered && looks?.ownLife && !looks.past && !race);
  const next = isGuided ? nextThing(situation) : undefined;
  const due = isGuided && startsJob(situation) ? nextJob(looks!.ownLife!, looks!.spot) : undefined;
  if (due) job.help(due);
  const pace = usePace(isGuided ? looks : null, panel !== undefined || around !== undefined || visiting !== undefined || deeds.underWay !== undefined || next !== "step");
  /** At their very first odd job, with nothing else on the page. */
  const isNew = Boolean(isGuided && !tips.knowsAround && !job.isResting && (next === "step" || next === "reward" || next === "tip"));
  const aside = asideOn({ isElsewhere: !isIn || Boolean(looks?.past), isNew, isStoryOn: story?.phase === "playing", isOccasionTold: looks !== null && isTold(looks.occasion) });
  /** Until they know how to get about, there is nothing else to press. */
  const isTakingFirstSteps = Boolean(own && !tips.canWalk && !looks?.past);
  const signedAs = (name: string) => ({ name: shortName(name), when: looks ? `Day ${looks.day}, ${looks.clock}` : "", where: PRODUCT.name });
  const twoOfThem = own && other && isAuthenticated && !decidesLater ? ([own, other] as const) : undefined;
  /** Those who can be asked about by name. */
  const neighbours = () => [...RESIDENTS.flatMap(({ id }) => town?.portrait(id) ?? []), ...(looks?.around ?? []).filter(({ id }) => !RESIDENTS.some((one) => one.id === id))].map(shortCard);
  const ownLook = own && town?.lookOf(own.id);
  const ownHouse = own && town?.houseOf(own.id);
  const canFly = powersOf(looks?.ownLife?.owns, ownLook?.garments).flight !== undefined;
  /** The machine at the bank pays once an hour. */
  const earn = () => { const secret = looks?.seeking && nearestSecret(looks.seeking); if (secret) seek(secret); else void doDeed("withdraw"); };
  const actionsFor = (id: string): ReactNode => {
    if (!town) return null;
    const name = shortName(town.portrait(id)?.name ?? "them");
    const isFollowed = watching.kind === "person" && watching.who === id;
    const followThem = <button type="button" className="lv-btn is-tall" onClick={() => follow(id)}>{isFollowed ? "Following" : "Follow"} {name}</button>;
    if (!own) return followThem;
    if (id === own.id) return <><button type="button" className="lv-btn is-pop is-tall is-wide" onClick={() => enter(own.id)}><DoorIcon />Go into your house</button><div className="lv-duo"><button type="button" className="lv-btn is-tall" disabled={!ownLook} onClick={() => setPanel({ kind: "clothes" })}>Change clothes</button><button type="button" className="lv-btn is-tall" disabled={!ownHouse} onClick={() => setPanel({ kind: "house" })}>Change the house</button></div></>;
    return <div className="lv-duo">{followThem}<button type="button" className="lv-btn is-pop is-tall" disabled={!isOut(id)} onClick={() => talkTo(id)}>Talk to {name}</button></div>;
  };
  const townTab = (tab: TownTab): ReactNode => {
    if (!town || !looks) return null;
    switch (tab) {
      case "now": return <NowPanel looks={looks} onAttend={({ id }) => { town.attend(id); closeOnPhone(); }} />;
      case "map": return <MapPanel streets={looks.streets} plot={own?.home ?? plot} onHome={own && (() => { town.visitPlot(own.home); closeOnPhone(); })} onSquare={goToSquare} onStreet={(stretch) => { town.visitStreet(stretch); closeOnPhone(); }} onLand={(land) => { town.visitLand(land); closeOnPhone(); }} onWalk={own && ((land) => { closeOnPhone(); setOff((here) => here.walkTo(OUTSKIRTS[land])); })} onPlot={mine === null ? buildOn : undefined} />;
      case "gossip": return <GossipPanel town={town} looks={looks} onPerson={showPerson} />;
      case "history": return <HistoryPanel town={town} today={looks.day} own={own} onReplay={replay} />;
    }
  };
  const bodyOf = (open: Panel): ReactNode => {
    if (!town || !looks) return null;
    switch (open.kind) {
      case "town": return <TownPanel looks={looks} viewers={viewers} tab={open.tab} onTab={openTown}>{townTab(open.tab)}</TownPanel>;
      case "story": return story && <StoryPanel story={story} sagas={looks.sagas} vote={vote} onDeed={own && doDeed} onGo={goToSquare} />;
      case "card": return <CardPanel key={open.id} town={town} id={open.id} isOwn={false} actions={actionsFor(open.id)} onPerson={showPerson} onReplay={replay} />;
      case "you": return own && looks.ownLife && <><div className="lv-railed"><Tabs tabs={YOU_TABS} value={open.tab} onChoose={(tab) => setPanel({ kind: "you", tab })} /></div>{open.tab === "about" ? <CardPanel town={town} id={own.id} isOwn actions={actionsFor(own.id)} onPerson={showPerson} onReplay={replay} /> : <BookOfDeeds life={looks.ownLife} busy={character.busy} onDeed={doDeed} />}</>;
      case "deeds": return <DeedsPanel key={open.other} town={town} looks={looks} other={open.other} busy={character.busy} onDeed={doDeed} onBook={() => setPanel({ kind: "you", tab: "book" })} />;
      case "clothes": return ownLook && ownHouse && <ClothesPanel look={ownLook} house={ownHouse} owns={looks.ownLife?.owns} character={character} onDone={showThem} />;
      case "house": return ownLook && ownHouse && own && <HousePanel look={ownLook} house={ownHouse} character={character} onDone={() => { close(); town.goLive(); town.visitPlot(own.home); }} />;
      case "finds": return looks.seeking && looks.ownLife && ownLook && <FindsPanel look={ownLook} job={job} onHelp={helpFrom} life={looks.ownLife} busy={character.busy} seeking={looks.seeking} time={looks.time} hunting={hunt.hunting} onSeek={seek} onShow={(id) => { town.visitPassing(id); closeOnPhone(); }} />;
      case "shop": return looks.ownLife && ownLook && <ShopPanel town={town} life={looks.ownLife} look={ownLook} character={character} onTry={showThem} onEarn={earn} onDoor={openDoor} onHelp={helpFrom} />;
      case "door": return own && <DoorPanel onHome={() => stepThrough(town.doorstepOf(own.id))} onPlace={(id) => stepThrough(placeCalled(id)!.spot)} />;
      case "talk": return null;
    }
  };
  const title = panel && TITLES[panel.kind];
  const choiceOf = (one: Offer): Choice => (one.kind === "talk" ? { key: one.id, label: "Talk", picture: <TalkIcon />, isMain: true, onPress: () => talkTo(one.other) } : { key: one.id, label: one.deed.needs === "somebody" && one.deed.place ? one.label : one.deed.label, picture: <DeedPicture deed={one.deed} />, price: one.deed.price, onPress: () => void doDeed(one.deed.id, { other: one.other }), isSecret: Boolean(looks?.seeking && wouldFind(looks.seeking, one.deed.id, one.other)) });
  /** What the ring says and offers. Whoever only watches can look, and is asked in. */
  const ringFor = (what: Around): { readonly name: string; readonly note: string; readonly choices: readonly Choice[] } | undefined => {
    if (!town || !looks) return undefined;
    const life = looks.ownLife && { ...looks.ownLife, bonds: looks.ownLife.bonds.map(shortCard) };
    const comeIn: Choice = { key: "make", label: "Join in", picture: <PersonIcon />, isMain: true, onPress: () => { setAround(undefined); make(); } };
    const about = (id: string): Choice => ({ key: "about", label: "About", picture: <PersonIcon />, onPress: () => { setAround(undefined); showPerson(id); } });
    if (what.kind === "place") {
      const { name, note } = placeCalled(what.id)!;
      const asked = life && jobAt(what.id);
      const needsHelp = asked && !isDone(life, asked);
      return { name: capital(name), note: needsHelp ? `“${asked.asks}”` : note, choices: life ? [...(needsHelp ? [{ key: "help", label: asked.id === job.helping ? "Go on" : "Help", picture: <TalkIcon />, isMain: true, onPress: () => help(asked.id) }] : []), ...deedsAt(what.id, { life, around: looks.around.map(shortCard) }).map(choiceOf)] : [comeIn] };
    }
    const who = town.portrait(what.id);
    const name = shortName(who?.name ?? "Somebody");
    const isOwn = what.id === own?.id;
    const [clothes, house]: readonly [Choice, Choice] = [{ key: "clothes", label: "Clothes", picture: <ShirtIcon />, onPress: () => { setAround(undefined); setPanel({ kind: "clothes" }); } }, { key: "house", label: "Paint it", picture: <HomeIcon />, onPress: () => { setAround(undefined); setPanel({ kind: "house" }); } }];
    if (what.kind === "house") return { name: isOwn ? "Your house" : `${name}’s house`, note: who?.job ?? "", choices: [...(own && who ? [{ key: "in", label: "Go in", picture: <DoorIcon />, isMain: true, onPress: () => enter(who.id) }, { key: "door", label: "To the door", picture: <WalkIcon />, onPress: () => setOff((here) => here.walkToDoor(who.id)) }] : []), ...(isOwn ? [house] : [{ ...about(what.id), label: "Who lives here" }])] };
    if (isOwn) return { name, note: doingLine(who), choices: [{ key: "all", label: "Everything", picture: <DeedsIcon />, isMain: true, onPress: () => { setAround(undefined); setPanel({ kind: "deeds" }); } }, ...(life ? onOnesOwn({ life, turn: meetings }).map(choiceOf) : []), clothes, about(what.id)] };
    const bond = life?.bonds.find(({ id }) => id === what.id);
    return { name, note: bond ? bondText(bond.kind, bond.since) : doingLine(who), choices: life ? [choiceOf({ kind: "talk", id: "talk", other: what.id, label: "Talk" }), ...dealingsWith({ life, turn: meetings, them: { id: what.id, name } }).map(choiceOf), { key: "more", label: "More", picture: <DeedsIcon />, onPress: () => { setAround(undefined); setPanel({ kind: "deeds", other: what.id }); } }, about(what.id)] : [comeIn, about(what.id)] };
  };
  const ring = around && ringFor(around);

  /** Whatever they were given can be tried from where they read about it. */
  const actFor = (id: BelongingId): Act | undefined => {
    const { wears } = belongingCalled(id);
    const tryIt = wears ? () => void character.tell({ do: "wear", change: { on: [...(wears.on ?? [])] } }) : town && tryOut(town, id, openDoor);
    return tryIt ? { label: wears ? "Put it on" : "Try it", onPress: () => { dismissNews(); tryIt(); } } : undefined;
  };
  const nearest = looks?.around.find(({ away }) => away < WITHIN_CALL);
  const followOwn = () => { if (mine) follow(mine.id); };
  const tipActs: Readonly<Partial<Record<TipId, Act>>> = {
    press: nearest ? { label: `Press ${shortName(nearest.name)}`, onPress: () => { followOwn(); standBy({ kind: "person", id: nearest.id }); } } : looks?.at && { label: `Press ${placeCalled(looks.at)!.name}`, onPress: () => { followOwn(); standBy({ kind: "place", id: looks.at! }); } },
    secret: { label: "Find one", onPress: earn }, shop: { label: "Open the shop", onPress: openShop }, race: { label: "Go to the line", onPress: goRacing }, secrets: { label: "Open your finds", onPress: () => setPanel({ kind: "finds" }) },
    ...(own && { house: { label: "Go in", onPress: () => enter(own.id) } }),
  };
  const toast = isOld ? <><span>A newer town is about to load. You will not lose anything.</span><button type="button" className="lv-btn" onClick={() => location.reload()}>Load it now</button></>
    : forgotten && !isNew ? <><span><b>{shortName(forgotten.name)} lives here now.</b> This browser keeps no cookies, so it will forget you. <a href={signInLink("/")}>Sign in</a> to keep them.</span><button type="button" className="lv-ico" aria-label="Close" onClick={() => setArrival(undefined)}><CloseIcon /></button></>
    : news?.kind === "find" ? <><span><b>You found it: {news.find.title}.</b> {news.pays > 0 && `${coinsText(news.pays)} for you. `}{news.pays < 0 && `It cost you ${coinsText(-news.pays)}. `}That is {news.count} in your book.</span><button type="button" className="lv-btn" onClick={() => { dismissNews(); setPanel({ kind: "finds" }); }}>Open the book</button><button type="button" className="lv-ico" aria-label="Close" onClick={dismissNews}><CloseIcon /></button></>
    : news?.kind === "sock" ? <><span><b>{news.count === SOCKS_A_DAY ? "That was the last golden sock." : `Golden sock ${news.count} of ${SOCKS_A_DAY}.`}</b> {coinsText(news.pays)} for you.{news.count === SOCKS_A_DAY && " There are five new ones at midnight."}</span><button type="button" className="lv-btn" onClick={() => { dismissNews(); setPanel({ kind: "finds" }); }}>{news.count === SOCKS_A_DAY ? "Your finds" : "The others"}</button><button type="button" className="lv-ico" aria-label="Close" onClick={dismissNews}><CloseIcon /></button></>
    : beside ? <><span>{beside.isOut ? <><b>{shortName(town?.portrait(beside.id)?.name ?? "Your friend")} is right beside you.</b> Say hello, or press them and see what happens.</> : <><b>{shortName(town?.portrait(beside.id)?.name ?? "Your friend")} lives here.</b> They are behind that door just now, or asleep.</>}</span><button type="button" className="lv-ico" aria-label="Close" onClick={forgetFriend}><CloseIcon /></button></>
    : missedOut ? <><span><b>Somebody would remember that.</b> Move in, and it goes into your book.</span><button type="button" className="lv-btn is-pop" onClick={() => { setMissedOut(false); make(); }}>Move in</button><button type="button" className="lv-ico" aria-label="Close" onClick={() => setMissedOut(false)}><CloseIcon /></button></>
    : missed && !isNew ? <><span><b>While you were away.</b> {ended(missed)}</span><button type="button" className="lv-btn" onClick={() => { forgetMissed(); openTown("history"); }}>What else</button><button type="button" className="lv-ico" aria-label="Close" onClick={forgetMissed}><CloseIcon /></button></>
    : undefined;

  return (
    <main ref={root} onClickCapture={({ target, detail }) => { const button = (target as Element).closest("button"); if (!button) return; town?.sound.play("press"); /** Or else the space bar would press it again instead of jumping. */ if (detail > 0) button.blur(); }} className={`lv${part === "night" ? " is-night" : ""}${isBeside ? " is-panel" : ""}${panel?.kind === "town" && panel.tab === "map" ? " is-map" : ""}${looks?.past ? " is-then" : ""}${isTakingFirstSteps ? " is-learning-walk" : ""}`}>
      <h1 className="lv-hide">{`${PRODUCT.name}: ${PRODUCT.promise}`}</h1>
      <div className="lv-town" inert={isMaking || visiting !== undefined || !hasEntered}>
        <div ref={stage} className="lv-stage" />
        <p className="lv-hide" aria-live="polite">{looks?.said}</p>
        <header ref={head} className="lv-top">
          <div className="lv-card lv-id">
            <Link href="/">{PRODUCT.name}</Link>
            {looks && <span className="lv-when"><span>Day {looks.day}, </span>{looks.clock}</span>}
            {isIn && <button type="button" className="lv-ico" aria-label="The town: news, map, gossip and history" aria-expanded={panel?.kind === "town"} onClick={() => (panel?.kind === "town" ? close() : openTown("now"))}><MapIcon /></button>}
            {isIn && town && looks && <Company town={town} here={looks.here} viewers={viewers} isSparing={isSparing} own={own?.id} onGo={join} />}
            {isIn && <GuideSearch onDeed={own && ((id, other) => void doDeed(id, { other }))} onPlace={goTo} onOpen={openPart} found={new Set(looks?.ownLife && foundBy(looks.ownLife).map(({ id }) => id))} people={neighbours} now={looks ?? undefined} />}
          </div>
          <div className="lv-side">
            <NextCard next={next} look={ownLook} following={looks?.following} pace={pace} walking={tips.canWalk ? undefined : HOW_TO_WALK} onGo={goOn} onLeave={job.stop} reward={reward} onUse={reward && actFor(reward.gives)} onThanks={dismissNews}
              offered={offered} onHelp={() => offered && help(offered.id)} tip={tips.tip} tipAct={tips.tip && tipActs[tips.tip.id]} onSkip={tips.skip} hunting={hunt.hunting} onStop={hunt.stop} />
            {looks && aside === "occasion" && <OccasionCard occasion={looks.occasion} canCatch={own !== undefined} onChase={() => setOff((here) => here.chaseGoose())} />}
            {story && aside === "story" && <StoryCard story={story} vote={vote} isOpen={panel?.kind === "story"} onOpen={() => toggle({ kind: "story" })} onGo={goToSquare} onDeed={own && doDeed} />}
          </div>
          {looks?.past && <div className="lv-card lv-then"><div><b>{looks.past.title}</b><span>Not live. This was {looks.past.clock}</span></div><button type="button" className="lv-btn is-pop" onClick={() => town?.goLive()}>Back to live</button></div>}
          {question && town && looks && !isOld && <QuestionCard key={question.id} town={town} question={question} more={questions.length - 1} busy={character.busy} onAnswer={(yes) => void deeds.answer(question.from.id, yes).then((isTaken) => { if (isTaken) setAnswered(question.id); })} />}
          {toast && !looks?.past && (isOld || !question) && <div className={`lv-card lv-toast${news && !isOld && (!forgotten || isNew) ? " is-news" : ""}`} role="status">{toast}</div>}
        </header>
        {isWelcome && !isMaking && town && <div className="lv-card lv-cam is-alone" role="group" aria-label="Sound"><SoundButton sound={sound} /></div>}
        {isWelcome && !isMaking && <Welcome town={town} visitor={visitor} time={looks?.time ?? 0} plot={plot && looks ? addressOf(looks.streets, plot)?.id : undefined} livesHere={other?.name} friend={invitedBy ? town?.portrait(invitedBy)?.name : undefined} isSignedIn={isAuthenticated} onMade={settled} onMake={() => setMaking(true)} onWatch={justWatch} />}
        {isIn && town && looks && <>
          <CameraRail town={town} watching={watching} sound={sound} isPosing={isPosing} onPhoto={own ? () => takePhoto(signedAs(own.name)) : undefined} own={own?.id} somebody={picked ?? SOMEBODY} onFullScreen={() => void (document.fullscreenElement ? document.exitFullscreen() : root.current?.requestFullscreen?.())?.catch(() => {})} />
          {ring && around && <Ring key={`${around.kind} ${around.id}`} town={town} around={around} name={ring.name} note={ring.note} problem={character.problem} busy={character.busy} choices={ring.choices} />}
          {own && !looks.past && <Stick town={town} />}
          {own && race && <RaceBoard town={town} race={race} isLost={isLost} own={own.id} onRun={goRacing} onStop={stopRace} />}
          {twoOfThem && visitor && <OneHouse town={town} time={looks.time} visitor={visitor} both={twoOfThem} onLater={() => setDecidesLater(true)} />}
          <footer ref={foot} className="lv-foot">
            {own && !twoOfThem && (panel?.kind === "talk"
              ? <Chatting key={panel.id} town={town} id={panel.id} deeds={deeds} busy={character.busy} problem={character.problem} onClose={close} />
              : <><div className="lv-aside"><Greetings town={town} owns={looks.ownLife?.owns} canFly={canFly} isUp={looks.isUp} isLearning={isTakingFirstSteps} onDoor={openDoor} /></div>
                {!isTakingFirstSteps && <Dock town={town} looks={looks} own={own} underWay={deeds.underWay} hunt={hunt} quick={quick} busy={character.busy} problem={isBeside || around ? undefined : character.problem} found={looks.ownLife ? foundBy(looks.ownLife).length : 0} onDeed={doDeed} onTalk={talkTo} onDeeds={() => toggle({ kind: "deeds" })} onShop={() => (panel?.kind === "shop" ? close() : openShop())} onFinds={() => toggle({ kind: "finds" })} onYou={() => toggle({ kind: "you", tab: "about" })} />}</>)}
            {mine === null && <div className="lv-card lv-onlooker"><p><b>You are only watching.</b> Things happen to those who live here.</p><button type="button" className="lv-btn is-pop" onClick={make}>{other ? `Sign in as ${shortName(other.name)}` : "Make your character"}</button></div>}
          </footer>
          {panel && isBeside && <aside key={panel.kind} ref={board} className={`lv-card lv-panel${TALL.includes(panel.kind) ? " is-tall" : ""}`} aria-label={title}>
            <div className="lv-head"><h2>{title}</h2><button type="button" className="lv-ico" aria-label="Close" onClick={close}><CloseIcon /></button></div>
            {character.problem && !UNFINISHED.includes(panel.kind) && <p className="lv-note is-kind lv-refused" role="alert">{character.problem}</p>}
            {bodyOf(panel)}
          </aside>}
        </>}
      </div>
      {isMaking && <Creator town={town} visitor={visitor} isSignedIn={isAuthenticated} time={looks?.time ?? 0} streets={looks?.streets} plot={plot} onPlot={setPlot} onClose={() => setMaking(false)} onMade={settled} />}
      {visiting !== undefined && town && own && ownLook && looks?.ownLife && <RoomView key={visiting} house={{ name: visiting === own.id ? "Your house" : `${shortName(town.portrait(visiting)?.name ?? "Somebody")}’s house`, isOwn: visiting === own.id, room: town.roomOf(visiting) }} look={ownLook} life={looks.ownLife}
        onAcquire={(furniture) => void character.tell({ do: "acquire", furniture }).then((isTheirs) => { if (isTheirs) town.sound.play("paid"); })} onFurnish={(room) => void character.tell({ do: "furnish", room: { ...room, pieces: [...room.pieces] } })} onLeave={leave} onSound={(what) => town.sound.play(ROOM_SOUNDS[what])} />}
      {taken && own && looks && <Photo photo={taken} onAgain={() => takePhoto(signedAs(own.name))} onClose={closePhoto} />}
      <Opening isReady={Boolean(looks)} hasFailed={failed} progress={progress} onEnter={() => setHasEntered(true)} />
    </main>
  );
};
