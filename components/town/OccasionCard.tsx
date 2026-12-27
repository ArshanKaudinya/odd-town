import type { OccasionNow } from "@/town/live/engine";
import { occasionCalled } from "@/town/src/occasions";
import { coinsText, countdown } from "./wording";

/** Seconds before it begins that people are told, so that they can be there. */
const TOLD_AHEAD = 180;
export const isTold = ({ now, next: [coming] }: OccasionNow) => now !== undefined || (coming !== undefined && coming.in <= TOLD_AHEAD);
/** What is over the whole town just now, or will be in a moment. */
export const OccasionCard = ({ occasion: { now, next: [coming] }, canCatch, onChase }: { readonly occasion: OccasionNow; /** Whoever only watches has no pockets. */ readonly canCatch: boolean; /** Runs after the goose. */ readonly onChase: () => void }) => {
  if (!now) {
    if (!coming) return null;
    return <section className="lv-card lv-occasion" aria-label="Coming up"><p><b>{occasionCalled(coming.id).title}</b><span className="lv-when">in {countdown(coming.in)}</span></p></section>;
  }
  const { title, hint, pays } = occasionCalled(now.id);
  const hasAll = pays !== undefined && now.caught >= pays.most;
  return (
    <section className="lv-card lv-occasion is-on" aria-label={title}>
      <p><b>{title}</b><span className="lv-when">{countdown(now.endsIn)} left</span></p>
      <p className="lv-occasion__hint">{hasAll ? `That is all it pays: ${coinsText(pays.most * pays.each)}.` : hint}</p>
      {pays && canCatch && !hasAll && <div className="lv-occasion__caught"><div className="lv-meter" aria-hidden><i style={{ width: `${(100 * now.caught) / pays.most}%` }} /></div><span>{now.caught * pays.each} of {coinsText(pays.most * pays.each)}</span>{now.id === "goose" && <button type="button" className="lv-btn is-pop" onClick={onChase}>After it</button>}</div>}
    </section>
  );
};
