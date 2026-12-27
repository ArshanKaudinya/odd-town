"use client";
import NextImage from "next/image";
import { useEffect, useEffectEvent, useState } from "react";
import type { Failure } from "@/lib/live-town";
import { PRODUCT } from "@/lib/product";
import "./Opening.css";

interface Poster { readonly id: string; readonly who: string; readonly boast: readonly [string, string]; readonly truth: string }
const POSTERS: readonly Poster[] = [
  { id: "plum", who: "Mayor Plum", boast: ["Won by", "one vote"], truth: "It was his own." },
  { id: "stoop", who: "Officer Stoop", boast: ["Nine years", "on the case"], truth: "Somebody took her sandwich." },
  { id: "ivo", who: "Ivo, retired pirate", boast: ["Terror of", "the sea"], truth: "He has it quite badly." },
  { id: "dot", who: "Dot, lemonade seller", boast: ["Never lost", "a deal"], truth: "She is eight." },
  { id: "kevin", who: "Kevin, accountant", boast: ["Not", "a robot"], truth: "Nobody has had the heart to tell him." },
  { id: "odile", who: "Odile, baker", boast: ["Every loaf", "has a name"], truth: "Say goodbye to Gerald." },
];
const posterAt = (turn: number) => POSTERS[turn % POSTERS.length]!;
const picturesOf = ({ id }: Poster) => [`/posters/${id}-back.avif`, `/posters/${id}-hero.avif`] as const;
const fetched = (address: string) => { const picture = new Image(); picture.fetchPriority = "low"; picture.src = address; return picture.decode(); };

const EXCUSES: Readonly<Record<Failure, { readonly title: string; readonly advice: string }>> = {
  "no-graphics": { title: "This browser can’t draw the town", advice: "The town is in 3D, and 3D graphics are switched off or missing here. Switch on graphics acceleration in the browser’s settings, or come by with another browser or your phone." },
  "out-of-reach": { title: "The town would not open", advice: "It is still going on without you. Check your connection, then try again." },
};

/** Milliseconds. The last two are the same as in opening.css. */
const [BEAT, SHOWS_AT_LEAST, LETS_IN_AFTER, REVEALS_FOR] = [2400, 1200, 4000, 1250];
/** Keys that belong to the browser, or that move the focus. */
const NOT_A_PRESS: ReadonlySet<string> = new Set(["Tab", "Shift", "Control", "Alt", "Meta", "Escape"]);

const PosterSheet = ({ poster, turn }: { readonly poster: Poster; readonly turn: number }) => {
  const [back, hero] = picturesOf(poster);
  const { id, who, boast: [first, second], truth } = poster;
  return (
    <div className={`op-poster is-${id}${turn ? "" : " is-first"}${turn % 2 ? " is-from-left" : ""}`}>
      <div className="op-sheet">
        <NextImage className="op-back" src={back} width={1600} height={1000} alt="" unoptimized loading="eager" decoding="sync" fetchPriority="high" />
        <NextImage className="op-hero" src={hero} width={900} height={1125} alt="" unoptimized loading="eager" decoding="sync" fetchPriority="high" />
        <p className="op-words"><span className="op-who">{who}</span><span className="op-boast"><span>{first}</span><span>{second}</span></span><span className="op-truth">{truth}</span></p>
      </div>
    </div>
  );
};

interface Props {
  /** The town can be shown. */ readonly isReady: boolean; readonly failure: Failure | undefined;
  /** How much of the work of opening the town is done, from 0 to 1. */ readonly progress: number;
  /** Called while the press that let somebody in still counts as one, so sound may start. */ readonly onEnter: () => void;
}
/** What is on the screen until the town is: posters of the people who live there. */
export const Opening = ({ isReady, failure, progress, onEnter }: Props) => {
  const [turn, setTurn] = useState(0);
  const [hasShown, setHasShown] = useState(false);
  const [isKeen, setKeen] = useState(false);
  const [step, setStep] = useState<"waiting" | "revealing" | "gone">("waiting");
  const isOpen = isReady && hasShown;
  const enter = () => { if (step !== "waiting") return; setStep("revealing"); onEnter(); };
  const press = () => { if (failure) return; if (isOpen) enter(); else setKeen(true); };
  const letIn = useEffectEvent(enter);
  const pressKey = useEffectEvent(({ key, metaKey, ctrlKey, altKey }: KeyboardEvent) => { if (!metaKey && !ctrlKey && !altKey && !NOT_A_PRESS.has(key)) press(); });

  useEffect(() => { const timer = setTimeout(() => setHasShown(true), SHOWS_AT_LEAST); return () => clearTimeout(timer); }, []);
  useEffect(() => {
    if (step !== "waiting") return;
    let left = false;
    const beat = new Promise((done) => setTimeout(done, BEAT));
    Promise.all([beat, ...picturesOf(posterAt(turn + 1)).map(fetched)]).then(() => { if (!left) setTurn(turn + 1); }).catch((error) => console.error("the next poster did not come:", error));
    return () => { left = true; };
  }, [turn, step]);
  useEffect(() => { if (!isOpen) return; const timer = setTimeout(letIn, isKeen ? 0 : LETS_IN_AFTER); return () => clearTimeout(timer); }, [isOpen, isKeen]);
  useEffect(() => { if (step !== "revealing") return; const timer = setTimeout(() => setStep("gone"), REVEALS_FOR); return () => clearTimeout(timer); }, [step]);
  useEffect(() => {
    if (step !== "waiting") return;
    const listen = (event: KeyboardEvent) => pressKey(event);
    addEventListener("keydown", listen);
    return () => removeEventListener("keydown", listen);
  }, [step]);

  if (step === "gone") return null;
  return (
    <section className={`op${step === "revealing" ? " is-revealing" : ""}`} aria-label="On the way in" onClick={press}>
      <div className="op-posters" aria-hidden>{[turn - 1, turn].filter((one) => one >= 0).map((one) => <PosterSheet key={one} poster={posterAt(one)} turn={one} />)}</div>
      <p className="op-mark" aria-hidden>{PRODUCT.name}</p>
      {failure ? <div className="op-failed" role="alert"><b>{EXCUSES[failure].title}</b><p>{EXCUSES[failure].advice}</p><button type="button" className="lv-btn is-pop" onClick={() => location.reload()}>Try again</button></div>
        : <div className="op-foot">
          <p className={isOpen ? "lv-hide" : "op-state"} role="status">{isOpen ? "The town is open." : isKeen ? "Straight in, once it opens" : "Opening the town"}</p>
          {isOpen && <button type="button" className="op-enter">Press to step in</button>}
        </div>}
      <div className="op-bar" role="progressbar" aria-label="Opening the town" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)}><i style={{ transform: `scaleX(${progress})` }} /></div>
      {step === "revealing" && <div className="op-shutter" aria-hidden><div><b>{PRODUCT.name}</b></div><div><b>{PRODUCT.name}</b></div></div>}
    </section>
  );
};
