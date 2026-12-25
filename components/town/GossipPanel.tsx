import { useState } from "react";
import type { LiveTown, Pair, Snapshot } from "@/town/live/engine";
import { Face } from "./Face";
import { Tabs } from "./Pickers";
import { Bolt } from "./icons";

const TABS = { rumours: "Going round", feelings: "Feuds and friends" } as const;

const Tie = ({ town, tie: { pair, why }, isFeud, onPerson }: { town: LiveTown; tie: Pair; isFeud: boolean; onPerson: (id: string) => void }) => {
  const [left, right] = isFeud ? [0, 64] : [14, 48];
  const [a, b] = pair;
  return (
    <div className="lv-pair">
      <div className="lv-tie">
        <button type="button" aria-label={a.name} style={{ left }} onClick={() => onPerson(a.id)}><Face town={town} id={a.id} /></button>
        {isFeud && <Bolt />}
        <button type="button" aria-label={b.name} style={{ left: right }} onClick={() => onPerson(b.id)}><Face town={town} id={b.id} /></button>
      </div>
      <div><b>{a.name} and {b.name}</b><p className="lv-soft">{why}</p></div>
    </div>
  );
};

export const GossipPanel = ({ town, looks: { gossip, friends, feuds }, onPerson }: { town: LiveTown; looks: Snapshot; onPerson: (id: string) => void }) => {
  const [tab, setTab] = useState<keyof typeof TABS>("rumours");
  const [open, setOpen] = useState<string>();
  const ties = (title: string, pairs: readonly Pair[], isFeud: boolean) => (
    <section className="lv-stack"><h3>{title}</h3>{pairs.length === 0 && <p className="lv-soft">Nobody, so far.</p>}{pairs.map((tie) => <Tie key={tie.pair.map(({ id }) => id).join()} town={town} tie={tie} isFeud={isFeud} onPerson={onPerson} />)}</section>
  );
  return (
    <div className="lv-body">
      <Tabs tabs={TABS} value={tab} onChoose={setTab} />
      {tab === "rumours" && gossip.length === 0 && <p className="lv-want">Nobody is saying anything. Suspicious.</p>}
      {tab === "rumours" && <ul className="lv-list">{gossip.map(({ truth, now, isTwisted, heardBy, ears }) => (
        <li key={truth.id} className="lv-hear">
          <q>{now}</q>
          <div className="lv-ears"><div>{ears.map((id) => <Face key={id} town={town} id={id} />)}<span className="lv-soft">{heardBy} {heardBy === 1 ? "has" : "have"} heard</span></div>{!isTwisted && <span className="lv-soft">Still true, for now</span>}{isTwisted && <button type="button" className="lv-link" aria-expanded={open === truth.id} onClick={() => setOpen(open === truth.id ? undefined : truth.id)}>{open === truth.id ? "Hide it" : "What really happened"}</button>}</div>
          {isTwisted && open === truth.id && <p className="lv-truth">{truth.told}</p>}
        </li>
      ))}</ul>}
      {tab === "feelings" && <>{ties("Cannot be apart", friends, false)}{ties("Cannot stand each other", feuds, true)}</>}
    </div>
  );
};
