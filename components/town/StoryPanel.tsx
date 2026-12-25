import type { Snapshot, StoryNow } from "@/town/live/engine";
import { Signs, type Vote } from "./StoryCard";
import { countdown } from "./wording";

const votesFor = (votes: number | undefined) => (votes ? `, ${votes} ${votes === 1 ? "vote" : "votes"}` : "");
const NOW: Readonly<Record<StoryNow["phase"], (story: StoryNow) => string>> = {
  coming: ({ startsIn }) => `Starts on the square in ${countdown(startsIn)}.`,
  playing: () => "It is being played on the square right now.",
  deciding: ({ closesIn }) => `The signs come down in ${countdown(closesIn)}.`,
  told: ({ chosen, number, of }) => (chosen ? `The town chose: ${chosen}.` : number === of ? "The end. Another story will turn up. They always do." : ""),
};

/** The whole story so far, one chapter under the other, and the ones before it. */
export const StoryPanel = ({ story, sagas, vote, onGo }: { story: StoryNow; sagas: Snapshot["sagas"]; vote: Vote; onGo: () => void }) => (
  <>
    <div className="lv-body">
      <div className="lv-stack"><p className="lv-want">{story.title}</p><p className="lv-soft">One story for the whole town. Everybody who stands at a sign has a say in it.</p></div>
      <ol className="lv-chapters">
        {story.before.map(({ number, heading, told, chosen, votes }) => <li key={number}><b>{heading}</b><p>{told}</p>{chosen && <p className="lv-soft">The town chose: {chosen}{votesFor(votes)}</p>}</li>)}
        <li className="is-now">
          <b>{story.heading}</b>
          {story.told && <p>{story.told}</p>}
          <p className="lv-soft">{NOW[story.phase](story)}</p>
          {story.phase === "deciding" && <div className="lv-stack"><p><b>{story.question}</b></p><Signs isLong story={story} vote={vote} /></div>}
        </li>
      </ol>
      {story.number < story.of && <p className="lv-soft">{story.of - story.number} more to come.</p>}
      {sagas.length > 0 && <section className="lv-stack"><h3>Stories that are over</h3><ul className="lv-list">{sagas.toReversed().map(({ title, ended }) => <li key={title}><b>{title}</b><p className="lv-soft">{ended}</p></li>)}</ul></section>}
    </div>
    <div className="lv-base"><button type="button" className="lv-btn is-pop is-wide" onClick={onGo}>{story.phase === "playing" ? "Watch it on the square" : "Go to the square"}</button></div>
  </>
);
