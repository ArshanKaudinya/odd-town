import { useMutation } from "convex/react";
import { useState } from "react";
import { api } from "@/convex/_generated/api";
import { useAttempt } from "@/lib/attempt";
import { useVisitor } from "@/lib/visitor";
import type { Card, LiveTown } from "@/town/live/engine";
import { MOST_RESIDENTS } from "@/town/src/making";
import { DeliberateButton } from "../DeliberateButton";
import { Who } from "./Who";
import { capital, doingClass, doingLine, shortName } from "./wording";

const ROOM_FOR = ["", "Room for one more", "Room for two more", "Nobody here is yours yet"];

export const MinePanel = ({ town, mine, onPerson, onTell, onFollow, onMove }: { town: LiveTown; mine: readonly Card[]; onPerson: (id: string) => void; onTell: (id: string) => void; onFollow: (id: string) => void; onMove: () => void }) => {
  const visitor = useVisitor();
  const moveOut = useMutation(api.town.residents.moveOut);
  const { attempt, problem, busy } = useAttempt();
  const [leaving, setLeaving] = useState<string>();
  return (
    <div className="lv-body is-close">
      {mine.map((one) => {
        const { id, name } = one;
        const who = town.portrait(id);
        const short = shortName(name);
        return (
          <article key={id} className="lv-one">
            <Who town={town} who={one} note={who && `${capital(who.job)}, ${who.home}`} disabled={!who} onPress={onPerson} />
            <p className={doingClass(who)}>{doingLine(who)}</p>
            {leaving === id
              ? <div className="lv-stack"><p><b>Move {short} out?</b> The house comes down and somebody else can have the plot. This cannot be undone.</p>{problem && <p className="lv-note" role="alert">{problem}</p>}<div className="lv-two"><button type="button" className="lv-btn" onClick={() => setLeaving(undefined)}>Stay</button><DeliberateButton className="lv-btn is-pop" disabled={busy || !visitor} onClick={() => visitor && void attempt(() => moveOut({ visitor, id }))}>Move out</DeliberateButton></div></div>
              : <><div className="lv-two"><button type="button" className="lv-btn is-pop" disabled={!who || who.activity === "busy"} onClick={() => onTell(id)}>Tell {short}</button><button type="button" className="lv-btn" disabled={!who} onClick={() => onFollow(id)}>Follow</button></div><button type="button" className="lv-link is-start" onClick={() => setLeaving(id)}>Move out</button></>}
          </article>
        );
      })}
      {mine.length < MOST_RESIDENTS && <article className="lv-one is-empty"><h3>{ROOM_FOR[MOST_RESIDENTS - mine.length]}</h3><button type="button" className="lv-btn" onClick={onMove}>Move somebody in</button></article>}
    </div>
  );
};
