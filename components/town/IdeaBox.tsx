import { useMutation, useQuery } from "convex/react";
import { useEffect, useEffectEvent, useState, type FormEvent } from "react";
import { api } from "@/convex/_generated/api";
import { problemOf, waitOf } from "@/lib/problem";
import { useVisitor } from "@/lib/visitor";
import type { LiveTown } from "@/town/live/engine";
import { LONGEST_WISH } from "@/town/src/making";
import { stretchAt, stretchName } from "@/town/src/street";

const SHORTEST_WISH = 3;
/** How many letters are left is only worth knowing near the end. */
const NEARLY_FULL = LONGEST_WISH - 60;
const Dots = () => <span className="lv-dots" aria-hidden><i /><i /><i /></span>;
const waitText = (seconds: number) => (seconds > 90 ? `in ${Math.ceil(seconds / 60)} minutes` : seconds === 1 ? "in 1 second" : `in ${seconds} seconds`);

/** What somebody wants to happen, from asking to watching it again. `time` is the town's, and passes twice a second. */
export const IdeaBox = ({ town, time, street }: { town: LiveTown; time: number; street: string }) => {
  const visitor = useVisitor();
  const send = useMutation(api.town.wishes.send);
  const wish = useQuery(api.town.wishes.mine, visitor ? { visitor } : "skip");
  const [text, setText] = useState("");
  const [sent, setSent] = useState<string>();
  const [isSending, setSending] = useState(false);
  const [refusal, setRefusal] = useState<{ readonly problem: string; readonly againAt?: number }>();
  const mine = wish && wish.id === sent ? wish : undefined;
  const scene = mine?.eventId ? town.sceneOf(mine.eventId) : undefined;
  /** Something else may have to finish first, which only the town itself knows. */
  const wait = Math.ceil((scene?.from ?? mine?.startsAt ?? time + 1) - time);
  const isReady = mine?.stage === "ready";
  const step = isSending || (sent && !mine) || mine?.stage === "writing" ? "writing" : !isReady ? "ask" : wait > 0 ? "soon" : !scene || time < scene.until ? "now" : "over";
  const seconds = refusal?.againAt === undefined ? 0 : Math.max(0, Math.ceil(refusal.againAt - time));
  const problem = mine?.problem ?? (refusal?.againAt === undefined ? refusal?.problem : seconds > 0 ? `${refusal.problem} You can send another ${waitText(seconds)}.` : undefined);

  const visit = () => { if (!mine) return; if (step === "now" && mine.eventId) town.attend(mine.eventId); else town.visit(mine.x); };
  const visitOnce = useEffectEvent(visit);
  useEffect(() => { if (step === "soon" || step === "now") visitOnce(); }, [step]);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!visitor || text.trim().length < SHORTEST_WISH || isSending || seconds > 0) return;
    setSending(true);
    setRefusal(undefined);
    try { setSent(await send({ visitor, text, x: town.lookingAt() })); }
    catch (error) { const waitMs = waitOf(error); setSent(undefined); setRefusal({ problem: problemOf(error), ...(waitMs !== undefined && { againAt: town.now() + waitMs / 1000 }) }); }
    finally { setSending(false); }
  };
  const another = () => { setSent(undefined); setText(""); };

  if (step === "ask") return (
    <section className="lv-card lv-idea">
      {problem && <p className={`lv-note${mine?.stage === "failed" || refusal?.againAt !== undefined ? " is-kind" : ""}`} role="alert">{problem}</p>}
      <form onSubmit={submit}>
        <label htmlFor="wish"><span>What should happen on {street}?</span><span>{text.length > NEARLY_FULL && `${LONGEST_WISH - text.length} left`}</span></label>
        <input id="wish" className="lv-in" maxLength={LONGEST_WISH} autoComplete="off" placeholder="A dragon steals the piano" value={text} onChange={(event) => setText(event.target.value)} />
        <button type="submit" className="lv-btn is-pop" disabled={!visitor || seconds > 0}><span>Make it<span className="lv-long"> happen</span></span></button>
      </form>
    </section>
  );
  return (
    <section className="lv-card lv-idea" aria-live="polite">
      {step === "writing" && <div className="lv-state"><span className="lv-num is-soft"><Dots /></span><div><b>They are learning their lines</b><p>“{text}” This can take up to a minute.</p></div></div>}
      {step === "soon" && <div className="lv-state"><span className="lv-num" aria-hidden>{wait}</span><div><b>{scene?.title ?? "It is ready"}</b><p>{mine?.plain ? "The town did its best with the words it knows." : `Starts on ${stretchName(stretchAt(mine!.x))} in a moment.`}</p></div><button type="button" className="lv-btn" onClick={visit}>Take me there</button></div>}
      {step === "now" && <div className="lv-state"><span className="lv-num is-now">Now</span><div><b>{scene?.title ?? "It has begun"}</b><p>Your idea is happening on {stretchName(stretchAt(mine!.x))}.</p></div><button type="button" className="lv-btn" onClick={visit}>Take me there</button></div>}
      {step === "over" && <div className="lv-state is-over"><button type="button" className="lv-btn" onClick={() => scene && town.replay(scene)}>Watch it again</button><div><b>That was yours</b><p>People will bring it up for days.</p></div><button type="button" className="lv-btn is-pop" onClick={another}>Another</button></div>}
    </section>
  );
};
