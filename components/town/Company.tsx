import { useRef, useState } from "react";
import type { LiveTown, Present } from "@/town/live/engine";
import { shortName } from "@/town/src/residents";
import { useEscape } from "@/lib/use-escape";
import { Face } from "./Face";
import { WalkIcon } from "./icons";
import { invitationFrom } from "./use-invitation";

const INVITED_FOR = 2500;
const FAR_AWAY = 12;

interface Props { readonly town: LiveTown; readonly here: readonly Present[]; /** With pages that only watch. */ readonly viewers: number; /** They are heard of only now and then. */ readonly isSparing: boolean; /** Without a character of one's own, one can only look. */ readonly onGo: (id: string) => void; readonly own?: string }
/** Everybody whose person is in town just now, and the way to them. */
export const Company = ({ town, here, viewers, isSparing, onGo, own }: Props) => {
  const [isOpen, setOpen] = useState(false);
  const [invited, setInvited] = useState<"copied" | "failed">();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEscape(isOpen, () => setOpen(false));
  const invite = async () => {
    const answer = await navigator.clipboard.writeText(invitationFrom(own)).then(() => "copied" as const, () => "failed" as const);
    setInvited(answer);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setInvited(undefined), INVITED_FOR);
  };
  const people = here.length + Number(own !== undefined);
  const onlookers = Math.max(0, viewers - people);
  return (
    <div className="lv-company">
      <button type="button" className="lv-company__open" aria-expanded={isOpen} onClick={() => setOpen(!isOpen)}><i className={here.length ? "is-on" : ""} />{people || viewers} here</button>
      {isOpen && <div className="lv-card lv-company__list" role="group" aria-label="Who is here">
        <h2>{here.length ? "Here right now" : "Nobody else is here yet"}</h2>
        {here.length > 0 && <ul>{here.map(({ id, name, told, away }) => (
          <li key={id}><Face town={town} id={id} /><span><b>{shortName(name)}</b><small>{away > FAR_AWAY && Number.isFinite(away) ? `${Math.round(away)} m away` : told}</small></span><button type="button" className="lv-btn" onClick={() => { setOpen(false); onGo(id); }}>{own ? <><WalkIcon />Join</> : "Watch"}</button></li>
        ))}</ul>}
        {isSparing && here.length > 0 && <p>It has been a busy month, so you see each other a little late.</p>}
        {onlookers > 0 && <p>{onlookers} more {onlookers === 1 ? "is" : "are"} just watching.</p>}
        <button type="button" className="lv-btn is-pop" onClick={() => void invite()}>{invited === "copied" ? "Link copied" : invited === "failed" ? "Copy it from the address bar" : "Copy a link for a friend"}</button>
        {own && <p>Whoever opens it starts right beside you.</p>}
      </div>}
    </div>
  );
};
