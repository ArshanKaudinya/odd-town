import type { LiveTown, Question } from "@/town/live/engine";
import { deedCalled } from "@/town/src/deeds";
import { shortName } from "@/town/src/residents";
import { Face } from "./Face";

const ASKED: Readonly<Record<string, { readonly asks: string; readonly yes: string; readonly no: string }>> = {
  propose: { asks: "asks you to marry them", yes: "Yes, marry them", no: "No, but kindly" },
  befriend: { asks: "wants to be your friend", yes: "Friends, then", no: "Not yet" },
};
/** Somebody waits for an answer. It is over the sky, so that the picture goes on below it. */
export const QuestionCard = ({ town, question: { deed, from }, more, busy, onAnswer }: { town: LiveTown; question: Question; /** How many wait behind this one. */ more: number; busy: boolean; onAnswer: (yes: boolean) => void }) => {
  const { asks, yes, no } = ASKED[deed] ?? { asks: `asks: ${deedCalled(deed)?.label ?? "will you"}?`, yes: "Yes", no: "No" };
  return (
    <section className="lv-card lv-question" role="alert">
      <Face town={town} id={from.id} />
      <p><b>{shortName(from.name)} {asks}</b>{more > 0 && <span>{more} more {more === 1 ? "is" : "are"} waiting for you</span>}</p>
      <div className="lv-duo"><button type="button" className="lv-btn" disabled={busy} onClick={() => onAnswer(false)}>{no}</button><button type="button" className="lv-btn is-yes" disabled={busy} onClick={() => onAnswer(true)}>{yes}</button></div>
    </section>
  );
};
