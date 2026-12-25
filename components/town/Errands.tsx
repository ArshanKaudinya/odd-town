import { useState } from "react";
import type { ErrandNow } from "@/town/src/errands";
import { CoinIcon } from "./icons";

interface Props { readonly errands: readonly ErrandNow[]; readonly busy: boolean; readonly onHelp: (errand: ErrandNow) => void }
/** One of them is open, with what helps it along. */
export const ErrandList = ({ errands, busy, onHelp }: Props) => {
  const [open, setOpen] = useState<string>();
  const opened = errands.some(({ id }) => id === open) ? open : errands[0]?.id;
  return (
    <ul className="lv-errands">{errands.map((one) => (
      <li key={one.id} className={one.id === opened ? "is-open" : ""}>
        <button type="button" className="lv-errand" aria-expanded={one.id === opened} onClick={() => setOpen(one.id)}><b>{one.label}</b>{one.goal > 1 && <span>{one.so} of {one.goal}</span>}<i className="lv-price"><CoinIcon />{one.pays}</i></button>
        {one.id === opened && <div className="lv-errand__how"><p>{one.how}</p>{(one.deed ?? one.place ?? one.opens) && <button type="button" className="lv-btn is-pop" disabled={busy} onClick={() => onHelp(one)}>{one.deed ? "Do it" : "Take me"}</button>}</div>}
      </li>
    ))}</ul>
  );
};
/** The one small thing to do next, and its reward. The others are in the book of finds. */
export const NextErrand = ({ errands: [next], busy, onHelp }: Props) => next && (
  <section className="lv-card lv-next" aria-label="Something to do next">
    <p title={next.how}><b>{next.label}</b>{next.goal > 1 && <span>{next.so} of {next.goal}</span>}</p>
    <i className="lv-price"><CoinIcon />{next.pays}</i>
    <button type="button" className="lv-btn is-pop" disabled={busy} onClick={() => onHelp(next)}>{next.deed ? "Do it" : next.place ?? next.opens ? "Take me" : "How?"}</button>
  </section>
);
