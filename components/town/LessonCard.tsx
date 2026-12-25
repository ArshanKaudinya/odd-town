import { TickIcon } from "./icons";
import type { Lessons } from "./use-lessons";

export const LessonCard = ({ lesson: { id, title, text, touch, nth, of }, onSkip }: { lesson: NonNullable<Lessons["lesson"]>; onSkip: () => void }) => (
  <section className="lv-card lv-lesson" aria-label="How the town works">
    <ol aria-hidden>{Array.from({ length: of }, (_, i) => <li key={i} className={i < nth ? "is-done" : i === nth ? "is-now" : ""}>{i < nth ? <TickIcon /> : i + 1}</li>)}</ol>
    <div key={id} className="lv-lesson__text" role="status"><b>{title}</b>{touch ? <><span className="lv-keys">{text}</span><span className="lv-touch">{touch}</span></> : <span>{text}</span>}</div>
    <button type="button" className="lv-link" onClick={onSkip}>Skip</button>
  </section>
);
