"use client";
import { useState, type ReactNode } from "react";
import { useEscape } from "@/lib/use-escape";
import { useMenu } from "@/lib/use-menu";
import { DeliberateButton } from "../DeliberateButton";

export interface Action {
  readonly name: string;
  readonly onChoose: () => void;
  /** Asks first, in the same place, when there is no way back. */
  readonly sure?: { readonly warning: string; readonly yes: string; readonly no: string };
}
interface Props {
  /** What always stays in sight. */
  readonly children?: ReactNode;
  readonly shown?: readonly Action[];
  readonly more: readonly Action[];
  readonly disabled: boolean;
}

/** The quieter things to do with a reel. The rarely needed ones share a menu, because a phone has room for only a few. */
export const Actions = ({ children, shown = [], more, disabled }: Props) => {
  const { open, setOpen, menu, button } = useMenu();
  const [asking, setAsking] = useState("");
  const [declined, setDeclined] = useState("");
  const asked = [...shown, ...more].find(({ name }) => name === asking);
  const sure = asked?.sure;
  const choose = ({ name, sure, onChoose }: Action) => {
    setOpen(false);
    if (sure) setAsking(name);
    else onChoose();
  };
  const decline = () => {
    setDeclined(asking);
    setAsking("");
  };
  useEscape(Boolean(sure) && !disabled, decline);
  const [links, listed] = more.length > 1 ? [shown, more] : [[...shown, ...more], []];

  if (sure) return (
    <div className="ot-sure" role="group" aria-labelledby="sure">
      <span id="sure">{sure.warning}</span>
      <DeliberateButton className="ot-link" disabled={disabled} onClick={asked.onChoose}>{sure.yes}</DeliberateButton>
      <DeliberateButton className="ot-link" autoFocus aria-describedby="sure" disabled={disabled} onClick={decline}>{sure.no}</DeliberateButton>
    </div>
  );
  return (
    <>
      {children}
      {links.map((action) => <button key={action.name} type="button" className="ot-link" autoFocus={action.name === declined} disabled={disabled} onClick={() => choose(action)}>{action.name}</button>)}
      {listed.length > 0 && (
        <div className="ot-moreacts" ref={menu}>
          <button type="button" ref={button} className="ot-link" autoFocus={listed.some(({ name }) => name === declined)} aria-expanded={open} aria-controls="more-actions" disabled={disabled} onClick={() => setOpen(!open)}>More</button>
          <ul id="more-actions" className="ot-menu is-up" hidden={!open}>
            {listed.map((action) => <li key={action.name}><button type="button" onClick={() => choose(action)}>{action.name}</button></li>)}
          </ul>
        </div>
      )}
    </>
  );
};
