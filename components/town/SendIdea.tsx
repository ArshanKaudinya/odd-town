import { useMutation, useQuery } from "convex/react";
import { useState, type FormEvent } from "react";
import { api } from "@/convex/_generated/api";
import { useAttempt } from "@/lib/attempt";
import { useVisitor } from "@/lib/visitor";
import type { LiveTown } from "@/town/live/engine";
import { LONGEST_WISH } from "@/town/src/making";
import { Alert } from "../Alert";

const FINISHED_AFTER = 60;

export const SendIdea = ({ town, x, time, place, onVisit }: { town: LiveTown; x: number; time: number; place: string; onVisit: (x: number) => void }) => {
  const visitor = useVisitor();
  const send = useMutation(api.town.wishes.send);
  const wish = useQuery(api.town.wishes.mine, visitor ? { visitor } : "skip");
  const [text, setText] = useState("");
  const [sent, setSent] = useState<string>();
  const { attempt, problem, busy } = useAttempt();
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!visitor || !text.trim()) return;
    if (await attempt(async () => setSent(await send({ visitor, text, x })))) setText("");
  };
  const mine = wish && wish.id === sent ? wish : undefined;
  /** Something else may have to finish first, which only the town itself knows. */
  const startsAt = (mine?.eventId && town.sceneOf(mine.eventId)?.from) ?? mine?.startsAt;
  const wait = startsAt === undefined ? 0 : Math.ceil(startsAt - time);
  return (
    <section>
      <h2>Make something happen</h2>
      <form className="ot-form" onSubmit={submit}>
        <label htmlFor="wish">What should happen on {place}?</label>
        <textarea id="wish" className="ot-field" rows={2} maxLength={LONGEST_WISH} value={text} placeholder="A dragon opens a bakery" onChange={(event) => setText(event.target.value)} />
        {problem && <Alert>{problem}</Alert>}
        <button type="submit" className="ot-btn ot-btn--pop" disabled={busy || !visitor || !text.trim() || mine?.stage === "writing"}>Make it happen</button>
      </form>
      <p role="status">
        {mine?.stage === "writing" && "The town is getting it ready. This takes up to a minute."}
        {mine?.problem}
        {mine?.stage === "ready" && (wait > 0 ? `Ready. It starts in ${wait} seconds.` : wait > -FINISHED_AFTER ? "It is happening now." : "That was yours. The town will remember it.")}
        {mine?.stage === "ready" && mine.plain && " The town went by the words it knows, so it may not be exactly what you meant."}
        {mine?.stage === "ready" && wait > -FINISHED_AFTER && <> <button type="button" className="ot-link" onClick={() => onVisit(mine.x)}>Go there</button></>}
      </p>
    </section>
  );
};
