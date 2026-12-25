"use client";
import Link from "next/link";
import { useEffect, useEffectEvent, useId, useRef, useState } from "react";
import type { Answer, Now, Part, Press, Topic } from "@/lib/town-guide";
import type { Neighbour } from "@/lib/town-words";
import { deedCalled } from "@/town/src/deeds";
import type { PlaceId } from "@/town/src/places";
import { DeedPicture } from "./deed-pictures";
import { CloseIcon, CoinIcon } from "./icons";
import "./GuideSearch.css";

/** Most people never open it, so it is not sent along with the page. */
const loadGuide = () => import("@/lib/town-guide");
type Guide = Awaited<ReturnType<typeof loadGuide>>;

const TYPING = "input, textarea, select, [contenteditable], dialog, [inert]";
/** The pages of the site around the town. */
const PAGES = [["/things-to-do", "All of it on one page"], ["/settings", "Your account"], ["/contact", "Write to us"]] as const;

/** What is looked at instead of what was typed. */
type Page = { readonly topic: Topic } | { readonly article: string };
interface Listed { readonly title: string; readonly answers: readonly Answer[]; /** This one lies open from the start. */ readonly first?: string }
const isTouch = () => matchMedia("(hover: none)").matches;

interface Props {
  /** Missing for whoever only watches. */ readonly onDeed?: (id: string, other?: string) => void;
  readonly onPlace: (id: PlaceId) => void; readonly onOpen: (part: Part) => void;
  /** The ids of what is in one's book of finds. */ readonly found: ReadonlySet<string>;
  /** Everybody who can be asked about by name. */ readonly people?: () => readonly Neighbour[]; /** To ask what fits the moment. */ readonly now?: Now;
}
/** The written help of the town, behind a button that grows into a field to search it with. */
export const GuideSearch = ({ onDeed, onPlace, onOpen, found, people, now }: Props) => {
  const box = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const [isOpen, setOpen] = useState(false);
  const [guide, setGuide] = useState<Guide>();
  const [hasFailed, setFailed] = useState(false);
  const [text, setText] = useState("");
  const [trail, setTrail] = useState<readonly Page[]>([]);
  /** Nothing yet means the first one, if it fits. */
  const [unfolded, setUnfolded] = useState<string | null>();
  const list = useId();
  const hasCharacter = Boolean(onDeed);

  const fetchGuide = () => { if (guide) return; setFailed(false); loadGuide().then(setGuide, (error) => { console.error("could not fetch the help:", error); setFailed(true); }); };
  const open = () => { fetchGuide(); setOpen(true); };
  const close = () => { setOpen(false); setText(""); setTrail([]); setUnfolded(undefined); };
  const type = (typed: string) => { setText(typed); setTrail([]); setUnfolded(undefined); };
  const turnTo = (page: Page) => { setTrail([...trail, page]); setUnfolded(undefined); field.current?.focus({ preventScroll: true }); };
  const goBack = () => { setTrail(trail.slice(0, -1)); setUnfolded(undefined); field.current?.focus({ preventScroll: true }); };
  const press = (one: Press) => {
    if (one.kind === "read") return turnTo({ article: one.id });
    close();
    if (one.kind === "deed") onDeed?.(one.id, one.other?.id);
    if (one.kind === "place") onPlace(one.id);
    if (one.kind === "open") onOpen(one.part);
  };

  const page = trail.at(-1);
  const listed = ((): Listed | undefined => {
    if (!guide) return undefined;
    if (page && "topic" in page) return { title: guide.TOPICS[page.topic], answers: guide.ARTICLES.filter(({ topic }) => topic === page.topic) };
    if (page) return { title: "", answers: [guide.articleCalled(page.article)!], first: page.article };
    if (!text.trim()) return { title: "People ask", answers: guide.questionsFor(now, { hasCharacter, isTouch: isTouch() }) };
    const { answers, isGuess } = guide.searchGuide(text, { found, people: people?.() });
    return isGuess ? { title: "Closest I have", answers } : { title: "", answers, first: answers[0]!.id };
  })();
  const shown = unfolded === undefined ? listed?.first : unfolded;

  /** The town listens to the same keys, so none of them leaves the box. */
  const pressedInside = useEffectEvent((event: KeyboardEvent) => {
    event.stopPropagation();
    if (event.key === "Escape") { event.preventDefault(); close(); return; }
    if (event.metaKey || event.ctrlKey || event.altKey || event.isComposing) return;
    const questions = [...box.current!.querySelectorAll<HTMLElement>("[data-question]")];
    const stops = [field.current!, ...questions];
    const at = stops.indexOf(document.activeElement as HTMLElement);
    if (event.key === "ArrowDown" || event.key === "ArrowUp") { event.preventDefault(); stops[Math.min(stops.length - 1, Math.max(0, at + (event.key === "ArrowDown" ? 1 : -1)))]!.focus(); }
    else if (event.key === "Enter" && at === 0) { const [first] = questions; if (first) { event.preventDefault(); setUnfolded(first.dataset.question); first.focus(); } }
    else if (at > 0 && /^[\p{L}\p{N}]$/u.test(event.key)) field.current!.focus();
  });
  const pressedOutside = useEffectEvent((event: Event) => { if (!box.current?.contains(event.target as Node)) close(); });
  useEffect(() => {
    const inside = box.current;
    if (!isOpen || !inside) return;
    const [seen, back] = [visualViewport, opener];
    /** The keyboard of a phone covers the lower half of the page without telling it. */
    const fit = () => { if (seen) inside.style.setProperty("--room", `${seen.height}px`); };
    fit();
    field.current?.focus({ preventScroll: true });
    const keys = (event: KeyboardEvent) => pressedInside(event);
    const elsewhere = (event: Event) => pressedOutside(event);
    seen?.addEventListener("resize", fit);
    inside.addEventListener("keydown", keys);
    document.addEventListener("pointerdown", elsewhere, true);
    document.addEventListener("focusin", elsewhere);
    return () => {
      seen?.removeEventListener("resize", fit);
      inside.removeEventListener("keydown", keys);
      document.removeEventListener("pointerdown", elsewhere, true);
      document.removeEventListener("focusin", elsewhere);
      if (!document.activeElement || document.activeElement === document.body) back.current?.focus({ preventScroll: true });
    };
  }, [isOpen]);
  const pressedAnywhere = useEffectEvent((event: KeyboardEvent) => {
    if (isOpen || event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey || (event.target instanceof Element && event.target.closest(TYPING)) || box.current?.closest("[inert]")) return;
    event.preventDefault();
    open();
  });
  useEffect(() => { const keys = (event: KeyboardEvent) => pressedAnywhere(event); document.addEventListener("keydown", keys); return () => document.removeEventListener("keydown", keys); }, []);

  const buttonFor = (one: Press, i: number) => {
    const price = guide!.priceOf(one);
    const deed = one.kind === "deed" ? deedCalled(one.id) : undefined;
    return (
      <button key={`${one.kind} ${one.kind === "open" ? one.part : one.id}`} type="button" className={one.kind === "read" ? "lv-link" : `lv-btn${i === 0 ? " is-pop" : ""}`} onClick={() => press(one)}>
        {deed && <DeedPicture deed={deed} />}{guide!.labelOf(one, hasCharacter)}{price !== undefined && <i className="lv-price"><CoinIcon />{price}</i>}
      </button>
    );
  };
  const answerFor = ({ id, question, answer, presses }: Answer) => {
    const isShown = id === shown;
    const usable = presses.filter((one) => guide!.isFor(one, hasCharacter));
    return (
      <li key={id} className={isShown ? "is-open" : ""}>
        <h3><button type="button" className="lv-help__ask" data-question={id} aria-expanded={isShown} aria-controls={`${list}-${id}`} onClick={() => setUnfolded(isShown ? null : id)}>{question}</button></h3>
        <div id={`${list}-${id}`} hidden={!isShown}><p>{answer}</p>{usable.length > 0 && <div className="lv-help__do">{usable.map(buttonFor)}</div>}</div>
      </li>
    );
  };

  return (
    <div ref={box} className="lv-help">
      <button ref={opener} type="button" className="lv-help__open" aria-label="Search the help" aria-expanded={isOpen} aria-keyshortcuts="/" title="Search the help" onPointerEnter={fetchGuide} onFocus={fetchGuide} onClick={open}><LensIcon /><span>Search the help</span><kbd>/</kbd></button>
      {isOpen && (
        <section className="lv-card lv-help__box" role="search" aria-label="Help">
          <div className="lv-help__field"><LensIcon /><input ref={field} className="lv-in" type="search" enterKeyHint="search" autoComplete="off" autoCapitalize="none" spellCheck={false} placeholder="How do I get married?" aria-label="Search the help" aria-controls={list} value={text} onChange={(event) => type(event.target.value)} /><button type="button" className="lv-ico" aria-label="Close the help" onClick={close}><CloseIcon /></button></div>
          <p className="lv-hide" role="status">{listed && text.trim() && !page ? `${listed.title && `${listed.title}: `}${listed.answers.length} ${listed.answers.length === 1 ? "answer" : "answers"}` : ""}</p>
          <div className="lv-help__body" key={page ? JSON.stringify(page) : "typed"}>
            {trail.length > 0 && <button type="button" className="lv-link lv-help__back" onClick={goBack}>Back</button>}
            {hasFailed && <p className="lv-note" role="alert">The help could not be fetched. <button type="button" className="lv-link" onClick={fetchGuide}>Try again</button></p>}
            {!guide && !hasFailed && <p className="lv-soft">Looking for the right page…</p>}
            {listed && <>
              {listed.title && <h2>{listed.title}</h2>}
              <ul id={list}>{listed.answers.map(answerFor)}</ul>
            </>}
            {guide && !page && !text.trim() && <>
              <h2>Or by topic</h2>
              <div className="lv-chips">{(Object.keys(guide.TOPICS) as Topic[]).map((topic) => <button key={topic} type="button" className="lv-chip" onClick={() => turnTo({ topic })}>{guide.TOPICS[topic]}</button>)}</div>
              <nav className="lv-help__pages" aria-label="More pages">{PAGES.map(([href, label]) => <Link key={href} className="lv-link" href={href}>{label}</Link>)}</nav>
            </>}
          </div>
        </section>
      )}
    </div>
  );
};
const LensIcon = () => <svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden><circle cx="9.500" cy="9.500" r="6" /><path d="m14 14 5 5" /></svg>;
