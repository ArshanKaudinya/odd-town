import { useState } from "react";
import type { LiveTown } from "@/town/live/engine";
import { CHATS } from "@/town/src/chats";
import { shortName } from "@/town/src/residents";
import { Face } from "./Face";
import { CloseIcon } from "./icons";
import type { Deeds } from "./use-deeds";
import { doingLine } from "./wording";

/** So many are there from the start, where all of them would take up more than a row. */
const AT_HAND = 6;
/** What to say to somebody. Both can be heard in the picture. */
export const Chatting = ({ town, id, deeds, busy, problem, onClose }: { town: LiveTown; id: string; deeds: Deeds; busy: boolean; problem?: string; onClose: () => void }) => {
  const [isOpen, setOpen] = useState(false);
  const who = town.portrait(id);
  return (
    <section className="lv-card lv-meet" aria-label={`Talk to ${who?.name ?? "somebody"}`}>
      <header><Face town={town} id={id} /><div><h2>{shortName(who?.name ?? "Somebody")}</h2><p>{doingLine(who)}</p></div><button type="button" className="lv-ico" aria-label="Close" onClick={onClose}><CloseIcon /></button></header>
      {problem && <p className="lv-note is-kind" role="alert">{problem}</p>}
      <div className={`lv-says${isOpen ? " is-open" : ""}`}>{CHATS.map((chat, i) => <button key={chat.id} type="button" className={`lv-chip${i < AT_HAND ? "" : " is-spare"}`} disabled={busy || !who} onClick={() => void deeds.say(id, chat.id)}>{chat.label}</button>)}<button type="button" className="lv-chip is-more" aria-expanded={isOpen} onClick={() => setOpen(!isOpen)}>{isOpen ? "Less" : "More"}</button></div>
    </section>
  );
};
