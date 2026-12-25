import type { CSSProperties } from "react";
import { COLOR_NAMES, COLORS, type Color } from "@/render/src/colors";
import { plainName } from "./wording";

const chosen = (name: string, isOn: boolean) => (isOn ? `${name} is-on` : name);

export const Tabs = <T extends string>({ tabs, value, onChoose }: { tabs: Readonly<Record<T, string>>; value: T; onChoose: (tab: T) => void }) => (
  <div className="lv-tabs">{(Object.keys(tabs) as T[]).map((tab) => <button key={tab} type="button" className={chosen("", tab === value)} aria-pressed={tab === value} onClick={() => onChoose(tab)}>{tabs[tab]}</button>)}</div>
);
export const Chips = <T extends string>({ options, value, nameOf = plainName, onChoose }: { options: readonly T[]; value?: T; nameOf?: (one: T) => string; onChoose: (one: T) => void }) => (
  <div className="lv-chips">{options.map((one) => <button key={one} type="button" className={chosen("lv-chip", one === value)} aria-pressed={one === value} onClick={() => onChoose(one)}>{nameOf(one)}</button>)}</div>
);
export const Inks = ({ value, onChoose }: { value?: Color; onChoose: (color: Color) => void }) => (
  <div className="lv-inks">{COLOR_NAMES.map((one) => <button key={one} type="button" className={chosen("lv-inkb", one === value)} aria-label={plainName(one)} aria-pressed={one === value} style={{ "--c": COLORS[one] } as CSSProperties} onClick={() => onChoose(one)}><i /></button>)}</div>
);
/** Where each list begins on the picture of all parts, which is ten wide and seven high. */
const [WIDE, HIGH] = [10, 7];
const PARTS_FROM = { species: 0, hat: 17, hair: 32, face: 41, outfit: 48 } as const;
export const Parts = <T extends string>({ kind, options, value, onChoose }: { kind: keyof typeof PARTS_FROM; options: readonly T[]; value?: T; onChoose: (one: T) => void }) => (
  <div className="lv-parts">
    {options.map((one, i) => {
      const cell = PARTS_FROM[kind] + i;
      return <button key={one} type="button" className={chosen("lv-part", one === value)} aria-label={plainName(one)} aria-pressed={one === value} onClick={() => onChoose(one)}><i style={{ backgroundPosition: `${((cell % WIDE) / (WIDE - 1)) * 100}% ${(Math.floor(cell / WIDE) / (HIGH - 1)) * 100}%` }} /></button>;
    })}
  </div>
);
