import { useId, useState, type CSSProperties, type ReactNode } from "react";
import { hexFrom, nameOfHex, type Hex } from "@/town/src/paint";
import { capital, plainName } from "./wording";

const chosen = (name: string, isOn: boolean) => (isOn ? `${name} is-on` : name);
const painted = (color: Hex) => ({ "--c": color }) as CSSProperties;

export const Tabs = <T extends string>({ tabs, value, onChoose }: { tabs: Readonly<Record<T, string>>; value: T; onChoose: (tab: T) => void }) => (
  <div className="lv-tabs">{(Object.keys(tabs) as T[]).map((tab) => <button key={tab} type="button" className={chosen("", tab === value)} aria-pressed={tab === value} onClick={() => onChoose(tab)}>{tabs[tab]}</button>)}</div>
);
export const Chips = <T extends string>({ options, value, nameOf = plainName, onChoose }: { options: readonly T[]; value?: T; nameOf?: (one: T) => string; onChoose: (one: T) => void }) => (
  <div className="lv-chips">{options.map((one) => <button key={one} type="button" className={chosen("lv-chip", one === value)} aria-pressed={one === value} onClick={() => onChoose(one)}>{nameOf(one)}</button>)}</div>
);

/** One group of choices, with what is chosen beside its name. */
export const Group = ({ title, chosen: choice, children }: { title: string; chosen?: string; children: ReactNode }) => <section className="lv-stack"><h3>{title}{choice && <span className="lv-soft"> {choice}</span>}</h3>{children}</section>;

/** Choices that are easier to show than to name. */
export const Options = <T extends string>({ options, isOn, onPress, picture, isBig }: { options: readonly T[]; isOn: (one: T) => boolean; onPress: (one: T) => void; picture: (one: T) => ReactNode; isBig?: boolean }) => (
  <div className={`lv-parts${isBig ? " is-big" : ""}`}>{options.map((one) => <button key={one} type="button" className={chosen("lv-part", isOn(one))} aria-pressed={isOn(one)} onClick={() => onPress(one)}>{picture(one)}<span>{plainName(one)}</span></button>)}</div>
);

const PALETTE: readonly Hex[] = [
  "#cf3f34", "#e88132", "#f4c62f", "#a5cc48", "#4f9d4a", "#2f8f8a", "#3b7fc9", "#6f4a9e",
  "#f3a0b6", "#f6bf94", "#f8e04c", "#9fe0bd", "#5ad1d8", "#9fd0ea", "#b7a2dc", "#ea6f92",
  "#8e2f2f", "#a94f28", "#dba726", "#7d8038", "#2f6146", "#22336b", "#432a68", "#7d3c78",
  "#fbfaf6", "#f2e3c2", "#d3a56e", "#8a5a36", "#523425", "#c9ccd2", "#8b909b", "#26242e",
];
/** Any colour there is: a good one from the palette, one from the browser's own picker, or one that is typed. `first` goes in front of the palette. */
export const Paints = ({ value, first = [], isStrip, onChoose }: { value: Hex; first?: readonly Hex[]; /** In one row that can be pushed along. */ isStrip?: boolean; onChoose: (color: Hex) => void }) => {
  const [typed, setTyped] = useState<string>();
  const field = useId();
  const type = (text: string) => { setTyped(text); const color = hexFrom(text); if (color) onChoose(color); };
  const free = <label className="lv-any" style={painted(value)}><input type="color" value={value} aria-label="Any other colour" onChange={(event) => { setTyped(undefined); onChoose(event.target.value as Hex); }} /><i /></label>;
  const swatches = [...first, ...PALETTE].map((one) => <button key={one} type="button" className={chosen("lv-inkb", one === value)} aria-label={`${capital(nameOfHex(one))}, ${one}`} aria-pressed={one === value} style={painted(one)} onClick={() => { setTyped(undefined); onChoose(one); }}><i /></button>);
  if (isStrip) return <div className="lv-strip">{free}{swatches}</div>;
  return (
    <div className="lv-stack">
      <div className="lv-inks">{swatches}</div>
      <div className="lv-free">{free}<label htmlFor={field}>Any colour</label><input id={field} className="lv-in" spellCheck={false} autoComplete="off" value={typed ?? value} aria-invalid={typed !== undefined && !hexFrom(typed)} aria-describedby={`${field}-hint`} onChange={(event) => type(event.target.value)} onBlur={() => setTyped(undefined)} /><span id={`${field}-hint`} className="lv-soft">Pick one, or type it: mustard, #dba726</span></div>
    </div>
  );
};

/** From one end to the other, with a word for where it is. */
export const Slider = ({ name, value, range: [least, most], word, onChange }: { name: string; value: number; range: readonly [number, number]; word: string; onChange: (value: number) => void }) => (
  <label className="lv-slide"><span><b>{name}</b><span className="lv-soft">{word}</span></span><input type="range" min={least} max={most} step={0.05} value={value} aria-valuetext={word} style={{ "--at": (value - least) / (most - least) } as CSSProperties} onChange={(event) => onChange(Number(event.target.value))} /></label>
);

const SHOWN_IDEAS = 6;
/** Something to type, with things to press for whoever has no idea. */
export const Typed = <T extends string>({ label, value, most, ideas, nameOf = capital, placeholder, onChange }: { label: string; value: string; most: number; ideas: readonly T[]; nameOf?: (one: string) => string; placeholder?: string; onChange: (value: string) => void }) => {
  const [from, setFrom] = useState(0);
  const field = useId();
  const shown = Array.from({ length: SHOWN_IDEAS }, (_, i) => ideas[(from + i) % ideas.length]!);
  return (
    <section className="lv-stack">
      <h3><label htmlFor={field}>{label}</label></h3>
      <input id={field} className="lv-in" maxLength={most} autoComplete="off" placeholder={placeholder} value={value} onChange={(event) => onChange(event.target.value)} />
      <div className="lv-chips">{shown.map((one) => <button key={one} type="button" className={chosen("lv-chip", one === value)} aria-pressed={one === value} onClick={() => onChange(one)}>{nameOf(one)}</button>)}<button type="button" className="lv-link" onClick={() => setFrom((from + SHOWN_IDEAS) % ideas.length)}>Others</button></div>
    </section>
  );
};
