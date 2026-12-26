import { useEffect, useEffectEvent } from "react";
import type { GoalNow, LiveTown } from "@/town/live/engine";
import { FAVOUR, favourOf, FAVOURS, UNVEILING } from "@/town/src/petition";
import { Face } from "./Face";
import { CoinIcon, WalkIcon } from "./icons";
import { isTyping } from "./typing";
import type { Petition } from "./use-petition";

const OPENS: Readonly<Record<NonNullable<GoalNow["opens"]>, string>> = { race: "Race", shop: "To the shop", secret: "Find one", clothes: "Get changed" };
const verbFor = ({ deed, opens, isThere, pays }: GoalNow) => {
  if (!isThere) return "Take me";
  if (opens) return OPENS[opens];
  if (deed === UNVEILING) return "Unveil it";
  return deed === FAVOUR ? (pays ? "Get it signed" : "Ask") : "Do it";
};
/** One mark for each of the twelve. */
export const Tally = ({ signed }: { signed: readonly string[] }) => <span className="lv-tally" aria-hidden>{FAVOURS.map(({ who }) => <i key={who} className={signed.includes(who) ? "is-on" : ""} />)}</span>;

interface Props { readonly town: LiveTown; readonly petition: Petition; readonly signed: readonly string[]; /** They are in the middle of something. */ readonly isActing: boolean; readonly onAll: () => void }
/** The one thing to do next, and how far along the whole of it is. */
export const GoalCard = ({ town, petition: { goal, isOnTheWay, pursue }, signed, isActing, onAll }: Props) => {
  const press = useEffectEvent((event: KeyboardEvent) => {
    if (event.key !== "Enter" || event.repeat || isTyping(event) || (event.target as Element).closest("button, a")) return;
    event.preventDefault();
    pursue();
  });
  useEffect(() => { document.addEventListener("keydown", press); return () => document.removeEventListener("keydown", press); }, []);
  if (!goal) return null;
  return (
    <section className="lv-card lv-goal" aria-label="What to do next">
      <Face town={town} id={goal.for} />
      <div key={goal.key} className="lv-goal__text" role="status"><small>{goal.key === UNVEILING ? "All twelve have signed" : goal.so ? favourOf(goal.for)!.title : "Your next neighbour"}</small><b>{goal.label}</b><span>{goal.how}</span></div>
      <button type="button" className={`lv-btn is-pop${goal.isThere && !isActing ? " is-ready" : ""}`} disabled={isActing || isOnTheWay} onClick={pursue}>
        {isOnTheWay ? <>On the way<span className="lv-dots" aria-hidden><i /><i /><i /></span></> : <>{!goal.isThere && <WalkIcon />}{verbFor(goal)}{goal.isThere && goal.pays > 0 && <span className="lv-price"><CoinIcon />{goal.pays}</span>}<kbd>Enter</kbd></>}
      </button>
      <button type="button" className="lv-goal__all" aria-label={`${signed.length} of ${FAVOURS.length} have signed. See all of them`} onClick={onAll}><Tally signed={signed} /><span>{signed.length} of {FAVOURS.length} signed</span></button>
    </section>
  );
};
