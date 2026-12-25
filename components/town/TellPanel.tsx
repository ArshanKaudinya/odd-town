import { useMutation } from "convex/react";
import type { FunctionArgs } from "convex/server";
import { useState } from "react";
import { api } from "@/convex/_generated/api";
import { useAttempt } from "@/lib/attempt";
import { useVisitor } from "@/lib/visitor";
import { ACTIONS, HATS, MOODS, OUTFITS } from "@/render/src/story-spec";
import type { Card, LiveTown } from "@/town/live/engine";
import { HOLDS, SAYINGS } from "@/town/src/making";
import { Chips, Inks, Parts, Tabs } from "./Pickers";
import { Who } from "./Who";
import { doingClass, doingLine, shortName } from "./wording";

type Order = FunctionArgs<typeof api.town.residents.tell>["order"];
type Act = Extract<Order, { do: "act" }>;
type Wear = Extract<Order, { do: "wear" }>;
const TABS = { say: "Say", act: "Do", meet: "Visit", wear: "Wear" } as const;
const SAID = [...new Set(SAYINGS.map(({ mood }) => mood))];
const NOTHING = "nothing";
const HANDFUL = [NOTHING, ...HOLDS] as const;
const DEED_NAMES: Partial<Record<Act["action"], string>> = { present: "show off", refuse: "say no", "walk-in": "make an entrance", sit: "sit down", sleep: "nap", stand: "stand there" };
const deedName = (action: Act["action"]) => DEED_NAMES[action] ?? action.replaceAll("-", " ");
const asIs = (one: string) => one;

/** What somebody can have their own resident do. */
export const TellPanel = ({ town, resident: { id, name }, onTold }: { town: LiveTown; resident: Card; onTold: (id: string) => void }) => {
  const visitor = useVisitor();
  const tell = useMutation(api.town.residents.tell);
  const { attempt, problem, busy } = useAttempt();
  const [tab, setTab] = useState<keyof typeof TABS>("say");
  const [mood, setMood] = useState(SAID[0]!);
  const [act, setAct] = useState<{ readonly action: Act["action"]; readonly mood: Act["mood"]; readonly holds: (typeof HANDFUL)[number] }>({ action: "dance", mood: "proud", holds: "cake" });
  const [blank, setBlank] = useState<keyof typeof act>("action");
  const who = town.portrait(id);
  const order = async (what: Order) => { if (visitor && !busy && (await attempt(() => tell({ visitor, id, order: what })))) onTold(id); };
  const wear = (change: Partial<Omit<Wear, "do">>) => who && void order({ do: "wear", ...who.wearing, ...change });
  const gap = (which: keyof typeof act, text: string) => <button type="button" className={`lv-blank${blank === which ? " is-on" : ""}`} aria-pressed={blank === which} onClick={() => setBlank(which)}>{text}</button>;
  return (
    <>
      <div className="lv-body">
        <p className={doingClass(who)}>{doingLine(who)}</p>
        <Tabs tabs={TABS} value={tab} onChoose={setTab} />
        {tab === "say" && <><Chips options={SAID} value={mood} onChoose={setMood} /><div>{SAYINGS.filter((one) => one.mood === mood).map((one) => <button key={one.text} type="button" className="lv-line" disabled={busy} onClick={() => void order({ do: "say", ...one })}>{one.text}</button>)}</div></>}
        {tab === "act" && <>
          <p className="lv-say">{shortName(name)} will {gap("action", deedName(act.action))}, looking {gap("mood", act.mood)}, holding {gap("holds", act.holds)}</p>
          {blank === "action" && <Chips options={ACTIONS} value={act.action} nameOf={deedName} onChoose={(action) => setAct({ ...act, action })} />}
          {blank === "mood" && <Chips options={MOODS} value={act.mood} nameOf={asIs} onChoose={(looks) => setAct({ ...act, mood: looks })} />}
          {blank === "holds" && <Chips options={HANDFUL} value={act.holds} nameOf={asIs} onChoose={(holds) => setAct({ ...act, holds })} />}
        </>}
        {tab === "meet" && <><p className="lv-soft">You choose who. What comes of it is up to the two of them.</p><div className="lv-two">{town.neighbours().filter((one) => one.id !== id).map((one) => <Who key={one.id} town={town} who={one} disabled={busy} onPress={(other) => void order({ do: "meet", other })} />)}</div></>}
        {tab === "wear" && <>
          <section className="lv-stack"><h3>Hat</h3><Parts kind="hat" options={HATS} value={who?.wearing.hat} onChoose={(hat) => wear({ hat })} /></section>
          <section className="lv-stack"><h3>Outfit</h3><Parts kind="outfit" options={OUTFITS} value={who?.wearing.outfit} onChoose={(outfit) => wear({ outfit })} /></section>
          <section className="lv-stack"><h3>Colour</h3><Inks value={who?.wearing.top} onChoose={(top) => wear({ top })} /></section>
        </>}
      </div>
      <div className="lv-base">
        {problem && <p className="lv-note is-kind" role="alert">{problem}</p>}
        {tab === "act" && <button type="button" className="lv-btn is-pop is-wide" disabled={busy} onClick={() => void order({ do: "act", action: act.action, mood: act.mood, ...(act.holds !== NOTHING && { holds: act.holds }) })}>Do it</button>}
        <div className="lv-two"><button type="button" className="lv-btn is-long" disabled={busy} onClick={() => void order({ do: "go", x: town.lookingAt() })}>Come to where I am looking</button><button type="button" className="lv-btn" disabled={busy} onClick={() => void order({ do: "rest" })}>Do as they like</button></div>
      </div>
    </>
  );
};
