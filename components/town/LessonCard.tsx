import { TickIcon } from "./icons";
import type { Lessons } from "./use-lessons";

export const LessonCard = ({ lesson: { id, title, text, touch, nth, learned }, onSkip }: { lesson: NonNullable<Lessons["lesson"]>; onSkip: () => void }) => (
  <section className="lv-card lv-lesson" aria-label="How the town works">
    <ol aria-hidden>{learned.map((isLearned, i) => <li key={i} className={isLearned ? "is-done" : i === nth ? "is-now" : ""}>{isLearned ? <TickIcon /> : i + 1}</li>)}</ol>
    <div key={id} className="lv-lesson__text" role="status"><b>{title}</b>{touch ? <><span className="lv-keys">{text}</span><span className="lv-touch">{touch}</span></> : <span>{text}</span>}</div>
    <button type="button" className="lv-link" onClick={onSkip}>Skip</button>
  </section>
);
