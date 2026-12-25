import { useMutation, useQuery } from "convex/react";
import { useEffect, useEffectEvent, useState, type FormEvent } from "react";
import { api } from "@/convex/_generated/api";
import type { LiveTown, Snapshot } from "@/town/live/engine";
import { LONGEST_WISH } from "@/town/src/making";
import { useRefusals } from "./use-refusals";
import { shortName } from "./wording";

const SHORTEST_WISH = 3;
/** How many letters are left is only worth knowing near the end. */
const NEARLY_FULL = LONGEST_WISH - 60;
/** Between them they show how far this goes. */
const EXAMPLES = ["Make Kevin’s tie yellow", "It rains doughnuts", "Paint the bank pink", "I ride a giant snail through town", "Turn Gus into a frog"];
const Dots = () => <span className="lv-dots" aria-hidden><i /><i /><i /></span>;

/** The picture goes to where it will happen this long before. Until then, there is more to see elsewhere. */
const THERE_BEFORE = 7;
/** What somebody wants to happen, from asking to watching it again. */
export const IdeaBox = ({ town, looks: { time, ideasNow, mostIdeas }, visitor, name }: { town: LiveTown; looks: Snapshot; visitor: string | null; name: string }) => {
  const send = useMutation(api.town.wishes.send);
  const wish = useQuery(api.town.wishes.mine, visitor ? { visitor } : "skip");
  const [text, setText] = useState("");
  const [sent, setSent] = useState<string>();
  const [isAsking, setAsking] = useState(false);
  const refusals = useRefusals(time);
  const mine = wish && wish.id === sent ? wish : undefined;
  const scene = mine?.eventId ? town.sceneOf(mine.eventId) : undefined;
  /** Something else may have to finish first, which only the town itself knows. */
  const wait = Math.ceil((scene?.from ?? mine?.startsAt ?? time + 1) - time);
  const isReady = mine?.stage === "ready";
  const step = refusals.busy || (sent && !mine) || mine?.stage === "writing" ? "writing" : !isReady ? "ask" : wait > 0 ? "soon" : !scene || time < scene.until ? "now" : "over";
  const problem = mine?.problem ?? refusals.problem;

  const visit = () => { if (!mine) return; if (step === "now" && mine.eventId) town.attend(mine.eventId); else town.visit(scene?.x ?? mine.x); };
  const visitOnce = useEffectEvent(visit);
  const place = step === "now" ? "scene" : step === "soon" && wait <= THERE_BEFORE ? "spot" : undefined;
  useEffect(() => { if (place) visitOnce(); }, [place]);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!visitor || text.trim().length < SHORTEST_WISH || refusals.busy || refusals.isWaiting) return;
    setSent(undefined);
    setSent((await refusals.attempt(() => send({ visitor, text, x: town.lookingAt() })))?.done);
  };
  const another = () => { setSent(undefined); setText(""); };
  const going = ideasNow >= mostIdeas ? `${ideasNow} going on, so it may wait` : ideasNow > 0 ? `${ideasNow} of ${mostIdeas} going on` : "";

  if (step === "ask") return (
    <div className="lv-idea">
      {problem && <p className={`lv-note${refusals.problem === problem && !refusals.isWaiting ? "" : " is-kind"}`} role="alert">{problem}</p>}
      {isAsking && !text && <div className="lv-strip" aria-label="Examples">{EXAMPLES.map((one) => <button key={one} type="button" className="lv-chip" onPointerDown={(event) => event.preventDefault()} onClick={() => setText(one)}>{one}</button>)}</div>}
      <form onSubmit={submit} onFocus={() => setAsking(true)} onBlur={({ currentTarget, relatedTarget }) => setAsking(Boolean(relatedTarget && currentTarget.parentElement?.contains(relatedTarget)))}>
        <label htmlFor="wish"><span>What should {shortName(name)} do?</span><span>{text.length > NEARLY_FULL ? `${LONGEST_WISH - text.length} left` : going}</span></label>
        <input id="wish" className="lv-in" maxLength={LONGEST_WISH} autoComplete="off" placeholder="Anything at all" value={text} onChange={(event) => setText(event.target.value)} />
        <button type="submit" className="lv-btn is-pop" disabled={!visitor || refusals.isWaiting}><span>Make it<span className="lv-long"> happen</span></span></button>
      </form>
    </div>
  );
  return (
    <div className="lv-idea" aria-live="polite">
      {step === "writing" && <div className="lv-state"><span className="lv-num is-soft"><Dots /></span><div><b>They are learning their lines</b><p>“{text}” This can take up to a minute.</p></div></div>}
      {step === "soon" && <div className="lv-state"><span className="lv-num" aria-hidden>{wait}</span><div><b>{scene?.title ?? "It is ready"}</b><p>{mine?.plain ? "The town did its best with the words it knows." : scene ? `Waiting for its turn at ${scene.place}.` : "Waiting for its turn."}</p></div><button type="button" className="lv-btn" onClick={visit}>Take me there</button></div>}
      {step === "now" && <div className="lv-state"><span className="lv-num is-now">Now</span><div><b>{scene?.title ?? "It has begun"}</b><p>{scene ? `Your idea is happening at ${scene.place}.` : "Your idea is happening."}</p></div><button type="button" className="lv-btn" onClick={visit}>Take me there</button></div>}
      {step === "over" && <div className="lv-state is-over"><button type="button" className="lv-btn" onClick={() => scene && town.replay(scene)}>Watch it again</button><div><b>That was yours</b><p>People will bring it up for days.</p></div><button type="button" className="lv-btn is-pop" onClick={another}>Another</button></div>}
    </div>
  );
};
