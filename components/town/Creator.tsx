"use client";
import { useAction } from "convex/react";
import { useEffect, useEffectEvent, useRef, useState, type ReactNode } from "react";
import { api } from "@/convex/_generated/api";
import { keepPass } from "@/lib/town-pass";
import { useEscape } from "@/lib/use-escape";
import type { LiveTown, Street } from "@/town/live/engine";
import { changed, type LookChange } from "@/town/src/look";
import { isKnownName } from "@/town/src/making";
import { shortName } from "@/town/src/residents";
import { FittingRoom, type Deed } from "./FittingRoom";
import { HouseTab } from "./HouseTab";
import { BodyIcon, CloseIcon, DiceIcon, HairIcon, HomeIcon, LifeIcon, PaintIcon, PersonIcon, ShirtIcon, UndoIcon } from "./icons";
import { LifeTab } from "./LifeTab";
import { BodyTab, ClothesTab, ColoursTab, FaceTab } from "./LookTabs";
import { anybody, keptDraft, makingOf, type Draft } from "./making";
import { Agreement, Passport } from "./Passport";
import { addressOf, placeOf, PlotPicker } from "./PlotPicker";
import { useRefusals } from "./use-refusals";
import { useNameProblem, WhoTab } from "./WhoTab";
import { article, plainName } from "./wording";

const STEPS = [["who", "Who", PersonIcon], ["body", "Body", BodyIcon], ["colours", "Colours", PaintIcon], ["face", "Face", HairIcon], ["clothes", "Clothes", ShirtIcon], ["house", "House", HomeIcon], ["life", "Life", LifeIcon]] as const;
type Step = (typeof STEPS)[number][0];
/** Long enough to see the stamp come down. */
const STAMP_SHOWS = 1500;

interface Props {
  /** Stands still behind this. */ readonly town: LiveTown | null;
  readonly visitor: string | null; readonly isSignedIn: boolean; readonly time: number; /** Unknown until the town is open. */ readonly streets?: readonly Street[]; readonly plot?: string;
  readonly onPlot: (plot: string) => void; readonly onClose: () => void; readonly onMade: (made: { readonly id: string; readonly home: string; readonly name: string; /** Whether this device will know them next time. */ readonly isKept: boolean }) => void;
}
/** Where somebody makes the one character they will be. What they have so far is always kept. */
export const Creator = ({ town, visitor, isSignedIn, time, streets = [], plot, onPlot, onClose, onMade }: Props) => {
  const create = useAction(api.town.characters.create);
  const refusals = useRefusals(time);
  const [draft, setDraft] = useState<Draft>(() => keptDraft.read() ?? anybody());
  const [before, setBefore] = useState<Draft>();
  const [step, setStep] = useState<Step>("who");
  const [isLeaving, setLeaving] = useState(false);
  /** Where they have moved in. */
  const [home, setHome] = useState<string>();
  const isStamped = home !== undefined;
  const [deed, setDeed] = useState<Deed>();
  const heading = useRef<HTMLHeadingElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const problem = useNameProblem(draft.name);
  const isBusy = refusals.busy || isStamped;
  useEffect(() => keptDraft.write(draft), [draft]);
  useEffect(() => { town?.setCovered(true); return () => town?.setCovered(false); }, [town]);
  useEffect(() => { heading.current?.focus(); }, [isLeaving]);
  useEffect(() => { body.current?.scrollTo(0, 0); }, [step, isLeaving]);
  useEscape(!isBusy, () => { if (isLeaving) setLeaving(false); else onClose(); });

  const { name, look, house, job } = draft;
  const change = (by: Partial<Draft>) => setDraft((now) => ({ ...now, ...by }));
  const restyle = (by: LookChange) => setDraft((now) => ({ ...now, look: changed(now.look, by) }));
  /** A name somebody typed is theirs, and stays. */
  const surprise = () => { setBefore(draft); setDraft({ ...anybody(), ...(!isKnownName(name.trim()) && { name }) }); setDeed({ action: "cheer", at: performance.now() }); };
  const goBack = () => { if (before) setDraft(before); setBefore(undefined); };
  const at = STEPS.findIndex(([one]) => one === step);
  const next = STEPS[at + 1];
  const address = addressOf(streets, plot);
  /** Every word in a passport has to be there before it is printed. */
  const missing: { readonly step: Step; readonly what: string } | undefined = problem ? { step: "who", what: problem } : !draft.job.trim() ? { step: "life", what: "They need a job. Any job." } : !draft.want.trim() ? { step: "life", what: "Everybody wants something. What do they want?" } : undefined;
  const [isWarned, setWarned] = useState(false);
  const finish = () => { if (missing) { setWarned(true); setStep(missing.step); } else { setWarned(false); setLeaving(true); setDeed({ action: "wave", at: performance.now() }); } };

  const settle = useEffectEvent(onMade);
  const [made, setMade] = useState<Parameters<Props["onMade"]>[0]>();
  useEffect(() => { if (!made) return; const timer = setTimeout(() => settle(made), STAMP_SHOWS); return () => clearTimeout(timer); }, [made]);
  const accept = async () => {
    if (!visitor || isBusy) return;
    const tidy = { ...draft, name: name.trim(), job: job.trim(), want: draft.want.trim(), house: { ...house, sign: house.sign.trim() } };
    const settled = await refusals.attempt(() => create({ visitor, making: makingOf(tidy), home: address?.id }));
    if (!settled) return;
    setHome(settled.done.home);
    setDeed({ action: "cheer", at: performance.now() });
    keptDraft.forget();
    const isKept = isSignedIn || (await keepPass(visitor).catch((error) => { console.error("could not keep the town pass:", error); return false; }));
    setMade({ ...settled.done, name: tidy.name, isKept });
  };

  const tabs: Readonly<Record<Step, () => ReactNode>> = {
    who: () => <WhoTab draft={draft} problem={problem} onName={(next) => change({ name: next })} onLook={restyle} />,
    body: () => <BodyTab look={look} onChange={restyle} />,
    colours: () => <ColoursTab look={look} onChange={restyle} />,
    face: () => <FaceTab look={look} onChange={restyle} />,
    clothes: () => <ClothesTab look={look} onChange={restyle} />,
    house: () => <HouseTab house={house} onChange={(by) => setDraft((now) => ({ ...now, house: { ...now.house, ...by } }))}>{streets.length > 0 && <PlotPicker streets={streets} plot={address?.id} onPlot={onPlot} />}</HouseTab>,
    life: () => <LifeTab draft={draft} onChange={change} />,
  };
  return (
    <div className={`lv-make${isLeaving ? " is-leaving" : ""}`} role="dialog" aria-modal="true" aria-label="Make your character">
      <div className="lv-booth">
        <FittingRoom look={look} house={house} deed={deed} isAboutHouse={step === "house" && !isLeaving} />
        <p className="lv-caption"><b>{name.trim() || "Somebody"}</b><span>{article(plainName(look.species).toLowerCase())}{job.trim() && `, ${job.trim()}`}</span></p>
        {!isLeaving && <div className="lv-booth__acts">{before && <button type="button" className="lv-btn" onClick={goBack}><UndoIcon />Bring the last one back</button>}<button type="button" className="lv-btn" onClick={surprise}><DiceIcon />Surprise me</button></div>}
        <button type="button" className="lv-btn is-round" aria-label="Back to the town" disabled={isBusy} onClick={onClose}><CloseIcon /></button>
      </div>
      <div className="lv-making">
        {!isLeaving && <>
          <h2 ref={heading} tabIndex={-1} className="lv-big">Who will you be?</h2>
          <nav className="lv-steps" aria-label="What to change">{STEPS.map(([one, label, Icon]) => <button key={one} type="button" className={`lv-door${one === step ? " is-on" : ""}`} aria-pressed={one === step} onClick={() => setStep(one)}><Icon />{label}</button>)}</nav>
          <div ref={body} className="lv-body">{tabs[step]()}</div>
          <div className="lv-base">
            {isWarned && missing && <p className="lv-note is-kind" role="alert">{missing.what}</p>}
            <div className="lv-duo"><button type="button" className="lv-btn is-tall" disabled={!next} onClick={() => next && setStep(next[0])}>{next ? `Next: ${next[1].toLowerCase()}` : "That was all of it"}</button><button type="button" className="lv-btn is-pop is-tall" onClick={finish}>That’s me</button></div>
          </div>
        </>}
        {isLeaving && <>
          <div ref={body} className="lv-body"><Passport draft={draft} place={(home === undefined ? address?.place : placeOf(streets, home)) ?? "The first free plot"} isSignedIn={isSignedIn} isStamped={isStamped} title={heading} /></div>
          <div className="lv-base"><Agreement name={shortName(name.trim())} isSignedIn={isSignedIn} isBusy={isBusy} problem={refusals.problem} onAccept={() => void accept()} onBack={() => setLeaving(false)} /></div>
        </>}
      </div>
    </div>
  );
};
export default Creator;
