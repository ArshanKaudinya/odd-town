import type { StoryNow } from "@/town/live/engine";
import { deedCalled } from "@/town/src/deeds";
import type { Doing } from "./use-deeds";
import { countdown, roughly } from "./wording";

/** What people can do about the story. Without a character they can only read along. */
export interface Vote { readonly onVote?: (choice: number) => void; readonly busy: boolean }
const people = (votes: number) => (votes === 1 ? "1 person" : `${votes} people`);

export const Signs = ({ story: { choices, mine }, vote: { onVote, busy }, isLong }: { story: StoryNow; vote: Vote; /** Also says what each of them means. */ isLong?: boolean }) => (
  <ul className={`lv-signs${isLong ? " is-long" : ""}`}>
    {choices.map(({ label, means, votes }, i) => (
      <li key={label}>
        <button type="button" className={`lv-sign${i === mine ? " is-on" : ""}`} aria-pressed={i === mine} disabled={!onVote || busy} title={means} aria-label={`${i === mine ? "You are here" : "Stand here"}: ${label}. ${means} ${people(votes)}`} onClick={() => onVote?.(i)}><b>{label}</b><i>{votes}</i></button>
        {isLong && <p className="lv-soft">{means}</p>}
      </li>
    ))}
  </ul>
);

/** What the whole town is asked to do until the next chapter, and how far along it is. */
export const TaskNow = ({ task: { label, goal, count, isDone, deeds }, busy, onDeed }: { task: NonNullable<StoryNow["task"]>; busy: boolean; onDeed?: Doing }) => {
  const deed = deedCalled(deeds[0]!);
  return (
    <div className="lv-task">
      <p><b>{label}</b><span>{isDone ? "Done" : `${Math.min(count, goal)} of ${goal}`}</span></p>
      <div className="lv-meter" aria-hidden><i style={{ width: `${Math.min(100, (100 * count) / goal)}%` }} /></div>
      {!isDone && onDeed && deed && <button type="button" className="lv-btn" disabled={busy} onClick={() => void onDeed(deed.id)}>{deed.label}</button>}
    </div>
  );
};

const newsOf = ({ phase, startsIn, nextIn, number, of }: StoryNow) => ({
  coming: `Chapter ${number} starts in ${countdown(startsIn)}`,
  playing: `Chapter ${number}, on the square now`,
  deciding: `Next chapter in ${roughly(nextIn)}`,
  told: number === of ? `The end. A new story in ${roughly(nextIn)}` : `Next chapter in ${roughly(nextIn)}`,
}[phase]);

/** The story everybody is in, and the one thing to do about it right now: go and watch, choose a sign, or lend a hand. */
export const StoryCard = ({ story, vote, isOpen, onOpen, onGo, onDeed }: { story: StoryNow; vote: Vote; isOpen: boolean; onOpen: () => void; onGo: () => void; onDeed?: Doing }) => {
  const { phase, task, mine, title, question, choices } = story;
  const isShowing = phase === "coming" || phase === "playing";
  /** The panel has all of it. */
  const isFolded = isShowing || isOpen;
  const hasToChoose = phase === "deciding" && choices.length > 0 && mine === undefined && Boolean(vote.onVote);
  return (
    <section className={`lv-card lv-story is-${phase}`} aria-label="The town’s story">
      <div className="lv-story__top">
        <button type="button" className="lv-story__title" aria-expanded={isOpen} onClick={onOpen}><b>{title}</b><span>{newsOf(story)}</span></button>
        {isShowing && <button type="button" className={`lv-btn${phase === "playing" ? " is-pop" : ""}`} onClick={onGo}>{phase === "playing" ? "Watch" : "Go there"}</button>}
        {hasToChoose && !isOpen && <button type="button" className="lv-btn is-pop lv-story__vote" onClick={onOpen}>Choose</button>}
      </div>
      {!isFolded && hasToChoose && <div className="lv-story__more"><p>{question}</p><Signs story={story} vote={vote} /></div>}
      {!isFolded && !hasToChoose && task && <div className="lv-story__more"><TaskNow task={task} busy={vote.busy} onDeed={onDeed} /></div>}
    </section>
  );
};
