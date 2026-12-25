import type { StoryNow } from "@/town/live/engine";
import { countdown } from "./wording";

/** What people can do about the story. Without a character they can only read along. */
export interface Vote { readonly onVote?: (choice: number) => void; readonly busy: boolean }
const people = (votes: number) => (votes === 1 ? "1 person" : `${votes} people`);

export const Signs = ({ story: { choices, mine }, vote: { onVote, busy }, isLong }: { story: StoryNow; vote: Vote; /** Also says what each of them means. */ isLong?: boolean }) => (
  <ul className={`lv-signs${isLong ? " is-long" : ""}`}>
    {choices.map(({ label, means, votes }, i) => (
      <li key={label}>
        <button type="button" className={`lv-sign${i === mine ? " is-on" : ""}`} aria-pressed={i === mine} disabled={!onVote || busy} title={means} aria-label={`${i === mine ? "You are here" : "Stand here"}: ${label}. ${means} ${people(votes)}`} onClick={() => onVote?.(i)}><b>{label}</b><span>{i === mine ? "You are here" : onVote ? "Stand here" : ""}</span><i>{votes}</i></button>
        {isLong && <p className="lv-soft">{means}</p>}
      </li>
    ))}
  </ul>
);

const newsOf = ({ phase, startsIn, heading, told, chosen }: StoryNow) => ({
  coming: `Starts on the square in ${countdown(startsIn)}`,
  playing: "On the square now",
  deciding: told,
  told: chosen ? `The town chose: ${chosen}. The next chapter is being written.` : heading && told,
}[phase]);

/** The story everybody is in, where it stands, and the signs while the town makes up its mind. */
export const StoryCard = ({ story, vote, isOpen, onOpen, onGo }: { story: StoryNow; vote: Vote; isOpen: boolean; onOpen: () => void; onGo: () => void }) => {
  const isDeciding = story.phase === "deciding";
  return (
    <section className={`lv-card lv-story is-${story.phase}`} aria-label="The town’s story">
      <div className="lv-story__top">
        <button type="button" className="lv-story__title" aria-expanded={isOpen} onClick={onOpen}><b>{story.title}</b><span>Chapter {story.number} of {story.of}: {story.heading}</span></button>
        <button type="button" className={`lv-btn${story.phase === "playing" ? " is-pop" : ""}`} onClick={onGo}>{story.phase === "playing" ? "Watch" : "Go there"}</button>
      </div>
      <p className="lv-story__news">{newsOf(story)}</p>
      {isDeciding && <><p className="lv-story__ask"><b>{story.question}</b><time>{countdown(story.closesIn)}</time></p><Signs story={story} vote={vote} /></>}
    </section>
  );
};
