"use client";
import { useRef, useState } from "react";
import { useCalmMotion } from "@/lib/calm-motion";
import { STYLE_CARDS } from "@/lib/styles";
import { STYLES, type Style } from "../render/src/style-names.ts";
import { ReelFrame } from "./ReelFrame";
import { StyleLoop } from "./StyleExample";

const Arrow = ({ label, path, disabled, onClick }: { label: string; path: string; disabled: boolean; onClick: () => void }) => (
  <button type="button" className="ot-icon" aria-label={label} disabled={disabled} onClick={onClick}>
    <svg width="22" height="22" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={path} /></svg>
  </button>
);

export const StyleCarousel = ({ chosen, onChoose }: { chosen?: Style; onChoose: (style: Style) => void }) => {
  const row = useRef<HTMLDivElement>(null);
  const [reached, setReached] = useState<"start" | "middle" | "end">("start");
  const calm = useCalmMotion();
  const [asked, setAsked] = useState<boolean | null>(null);
  const playing = asked ?? !calm;
  const noteScroll = () => {
    const { scrollLeft, clientWidth, scrollWidth } = row.current!;
    setReached(scrollLeft < 2 ? "start" : scrollLeft + clientWidth > scrollWidth - 2 ? "end" : "middle");
  };
  const move = (cards: number) => {
    const [first, second] = row.current!.children as unknown as HTMLElement[];
    row.current!.scrollBy({ left: cards * (second!.offsetLeft - first!.offsetLeft) });
  };
  return (
    <fieldset className="ot-pick">
      <legend className="ot-hide">Pick a style</legend>
      <div className="ot-styles" ref={row} onScroll={noteScroll}>
        {STYLES.map((style) => (
          <label key={style} className="ot-style">
            <input type="radio" name="style" checked={style === chosen} onChange={() => onChoose(style)} />
            <span className="ot-style__pic"><ReelFrame><StyleLoop style={style} playing={playing} /></ReelFrame></span>
            <span className="ot-style__name"><i className="ot-dot" aria-hidden /><b>{STYLE_CARDS[style].name}</b><span>{STYLE_CARDS[style].look}</span></span>
          </label>
        ))}
      </div>
      <div className="ot-arrows">
        <button type="button" className="ot-link" onClick={() => setAsked(!playing)}>{playing ? "Pause the examples" : "Play the examples"}</button>
        <Arrow label="Earlier styles" path="M10 3.5L5.5 8l4.5 4.5" disabled={reached === "start"} onClick={() => move(-1)} />
        <Arrow label="More styles" path="M6 3.5L10.5 8 6 12.5" disabled={reached === "end"} onClick={() => move(1)} />
      </div>
    </fieldset>
  );
};
