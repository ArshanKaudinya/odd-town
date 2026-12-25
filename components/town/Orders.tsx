import { useMutation } from "convex/react";
import type { FunctionArgs } from "convex/server";
import { useState } from "react";
import { api } from "@/convex/_generated/api";
import { useAttempt } from "@/lib/attempt";
import { useVisitor } from "@/lib/visitor";
import { COLOR_NAMES } from "@/render/src/colors";
import { ACTIONS, HATS, MOODS, OUTFITS, READY_MADE } from "@/render/src/story-spec";
import type { LiveTown } from "@/town/live/engine";
import { SAYINGS } from "@/town/src/making";
import { Alert } from "../Alert";
import { DeliberateButton } from "../DeliberateButton";
import { Choice } from "./Choice";

type Order = FunctionArgs<typeof api.town.residents.tell>["order"];
type Act = Extract<Order, { do: "act" }>;
type Wear = Extract<Order, { do: "wear" }>;

/** What somebody can have their own resident do. */
export const Orders = ({ resident, town, x, onFollow }: { resident: { id: string; name: string }; town: LiveTown; x: number; onFollow: (id: string) => void }) => {
  const { id, name } = resident;
  const visitor = useVisitor();
  const tell = useMutation(api.town.residents.tell);
  const moveOut = useMutation(api.town.residents.moveOut);
  const { attempt, problem, busy } = useAttempt();
  const [act, setAct] = useState<Pick<Act, "action" | "mood">>({ action: "dance", mood: "delighted" });
  const [holds, setHolds] = useState<NonNullable<Act["holds"]> | "nothing">("nothing");
  const [saying, setSaying] = useState(SAYINGS[0]!.text);
  const neighbours = town.neighbours().filter((one) => one.id !== id);
  const [other, setOther] = useState("gus");
  const [wear, setWear] = useState<Omit<Wear, "do">>({ hat: "party", outfit: "cape", top: "red" });
  const [leaving, setLeaving] = useState(false);
  const [told, setTold] = useState("");
  const order = async (what: Order, answer: string) => { if (visitor && (await attempt(() => tell({ visitor, id, order: what })))) { setTold(answer); onFollow(id); } };
  const doing = town.portrait(id)?.doing;
  const button = (label: string, what: Order, answer: string) => <button type="button" className="ot-btn" disabled={busy || !visitor} onClick={() => order(what, answer)}>{label}</button>;
  return (
    <section>
      <h2>{name}</h2>
      <p>{name} {doing ?? "is on the way in"}. <button type="button" className="ot-link" onClick={() => onFollow(id)}>Watch {name}</button></p>
      <div className="tl-order">
        <Choice id={`${id}-say`} label="Say" value={saying} options={SAYINGS.map(({ text }) => text)} nameOf={(one) => one} onChoose={setSaying} />
        {button("Say it", { do: "say", ...SAYINGS.find(({ text }) => text === saying)! }, `${name} will say it.`)}
      </div>
      <div className="tl-order">
        <Choice id={`${id}-act`} label="Do" value={act.action} options={ACTIONS} onChoose={(action) => setAct({ ...act, action })} />
        <Choice id={`${id}-mood`} label="Mood" value={act.mood} options={MOODS} onChoose={(mood) => setAct({ ...act, mood })} />
        <Choice id={`${id}-holds`} label="Holding" value={holds} options={["nothing", ...READY_MADE] as const} onChoose={setHolds} />
        {button("Do it", { do: "act", ...act, ...(holds !== "nothing" && { holds }) }, `${name} is on it.`)}
      </div>
      <div className="tl-order">
        <Choice id={`${id}-meet`} label="Go and see" value={other} options={neighbours.map((one) => one.id)} nameOf={(one) => neighbours.find((neighbour) => neighbour.id === one)?.name ?? one} onChoose={setOther} />
        {button("Go and see them", { do: "meet", other }, `${name} is on the way. What comes of it is up to them.`)}
      </div>
      <div className="tl-order">
        <Choice id={`${id}-hat`} label="Hat" value={wear.hat} options={HATS} onChoose={(hat) => setWear({ ...wear, hat })} />
        <Choice id={`${id}-outfit`} label="Clothes" value={wear.outfit} options={OUTFITS} onChoose={(outfit) => setWear({ ...wear, outfit })} />
        <Choice id={`${id}-top`} label="Colour" value={wear.top} options={COLOR_NAMES} onChoose={(top) => setWear({ ...wear, top })} />
        {button("Change clothes", { do: "wear", ...wear }, `${name} got changed.`)}
      </div>
      <div className="tl-controls">
        {button("Come to where I am looking", { do: "go", x }, `${name} is walking over.`)}
        {button("Do as they like", { do: "rest" }, `${name} is off about their day.`)}
        {!leaving && <button type="button" className="ot-btn" onClick={() => setLeaving(true)}>Move out</button>}
      </div>
      {leaving && <div className="tl-controls" role="group" aria-label={`Move ${name} out?`}><p>{name} will be gone for good, and the house with them.</p><DeliberateButton className="ot-btn" disabled={busy || !visitor} onClick={() => visitor && void attempt(() => moveOut({ visitor, id }))}>Yes, move {name} out</DeliberateButton><button type="button" className="ot-btn" onClick={() => setLeaving(false)}>Stay</button></div>}
      {problem ? <Alert>{problem}</Alert> : <p role="status">{told}</p>}
    </section>
  );
};
