import { useAction, useQuery } from "convex/react";
import { useState, type FormEvent } from "react";
import { api } from "@/convex/_generated/api";
import type { Snapshot, StoryNow } from "@/town/live/engine";
import { LONGEST_SUGGESTION } from "@/town/src/story";
import { Signs, TaskNow, type Vote } from "./StoryCard";
import type { Doing } from "./use-deeds";
import { useRefusals } from "./use-refusals";
import { capital, countdown, roughly } from "./wording";

const votesFor = (votes: number | undefined) => (votes ? `, ${votes} ${votes === 1 ? "vote" : "votes"}` : "");
const NOW: Readonly<Record<StoryNow["phase"], (story: StoryNow) => string>> = {
  coming: ({ startsIn }) => `Starts on the square in ${countdown(startsIn)}.`,
  playing: () => "On the square right now.",
  deciding: ({ closesIn }) => `The signs come down in ${roughly(closesIn)}.`,
  told: ({ chosen, number, of }) => (chosen ? `The town chose: ${chosen}.` : number === of ? "The end. Another story will turn up. They always do." : ""),
};

/** What somebody would like to happen next. Whatever they type later takes its place. */
const Suggest = ({ visitor, time }: { visitor: string; time: number }) => {
  const suggest = useAction(api.town.story.suggest);
  const waiting = useQuery(api.town.story.suggestions, { visitor });
  const { attempt, busy, isWaiting, problem } = useRefusals(time);
  const [text, setText] = useState("");
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (text.trim() && (await attempt(() => suggest({ visitor, text: text.trim() })))) setText("");
  };
  const others = (waiting?.count ?? 0) - (waiting?.mine ? 1 : 0);
  return (
    <form className="lv-stack" onSubmit={(event) => void submit(event)}>
      <h3><label htmlFor="next">What should happen next?</label></h3>
      <div className="lv-tell"><input id="next" className="lv-in" placeholder="The statue learns to swim" maxLength={LONGEST_SUGGESTION} autoComplete="off" value={text} onChange={(event) => setText(event.target.value)} /><button type="submit" className="lv-btn is-pop" disabled={busy || isWaiting || !text.trim()}>Suggest it</button></div>
      <p className={problem ? "lv-note is-kind" : "lv-soft"} role="status">{problem ?? (waiting?.mine ? `Yours is in the box: “${waiting.mine}”` : "The best ones end up in the next chapter.")}{!problem && others > 0 && ` ${others} ${others === 1 ? "other is" : "others are"} waiting.`}</p>
    </form>
  );
};

interface Props { readonly story: StoryNow; readonly sagas: Snapshot["sagas"]; readonly time: number; /** Set for whoever lives here. */ readonly visitor?: string; readonly vote: Vote; readonly onDeed?: Doing; readonly onGo: () => void }
/** The whole story so far, what there is to do about it, and the ones before it. */
export const StoryPanel = ({ story, sagas, time, visitor, vote, onDeed, onGo }: Props) => (
  <>
    <div className="lv-body">
      <div className="lv-stack"><p className="lv-want">{story.title}</p><p className="lv-soft">One story for the whole town, with a new chapter every hour. Next one in {roughly(story.nextIn)}.</p></div>
      {story.phase === "deciding" && story.choices.length > 0 && <section className="lv-stack"><h3>{story.question}</h3><Signs isLong story={story} vote={vote} /></section>}
      {story.task && <section className="lv-stack"><h3>Meanwhile, everybody</h3><TaskNow task={story.task} busy={vote.busy} onDeed={onDeed} /></section>}
      {visitor && story.number < story.of && <Suggest visitor={visitor} time={time} />}
      <section className="lv-stack"><h3>So far</h3><ol className="lv-chapters">
        {story.before.map(({ number, heading, told, chosen, votes }) => <li key={number}><b>{heading}</b><p>{capital(told)}</p>{chosen && <p className="lv-soft">The town chose: {chosen}{votesFor(votes)}</p>}</li>)}
        <li className="is-now"><b>{story.heading}</b>{story.told && <p>{capital(story.told)}</p>}<p className="lv-soft">{NOW[story.phase](story)}</p></li>
      </ol></section>
      {story.number < story.of && <p className="lv-soft">{story.of - story.number} more to come.</p>}
      {sagas.length > 0 && <section className="lv-stack"><h3>Stories that are over</h3><ul className="lv-list">{sagas.toReversed().map(({ title, ended }) => <li key={title}><b>{title}</b><p className="lv-soft">{ended}</p></li>)}</ul></section>}
    </div>
    <div className="lv-base"><button type="button" className="lv-btn is-wide" onClick={onGo}>{story.phase === "playing" ? "Watch it on the square" : "Go to the square"}</button></div>
  </>
);
