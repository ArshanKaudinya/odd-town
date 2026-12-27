import { useEffect, useState } from "react";
import { browserStorage } from "@/lib/storage";
import { jobsDone, learnedBy, NOTHING_YET, progressOf, taughtBefore, tipFor } from "@/lib/town-guidance";
import type { LifeNow, Snapshot } from "@/town/live/engine";

const LEARNED = "tips-learned";
/** Of the lessons there were before. */
export const LESSONS_OVER = "lessons-learned";
const kept = () => new Set(browserStorage.read(LEARNED)?.split(" ") ?? taughtBefore(Number(browserStorage.read(LESSONS_OVER) ?? 0)));

/** What somebody has yet to learn about the town. Whatever they do by themselves never comes up. */
export const useTips = (life: LifeNow | undefined, practice: Snapshot["practice"] | undefined) => {
  const [learned, setLearned] = useState<ReadonlySet<string>>(kept);
  const [pressed, setPressed] = useState({ picks: 0, shopVisits: 0 });
  const [since, setSince] = useState(NOTHING_YET);
  const now = life && practice && progressOf(life, { walked: practice.walked, ...pressed });
  const fresh = now ? learnedBy(now, since).filter((id) => !learned.has(id)) : [];
  if (fresh.length) setLearned(new Set([...learned, ...fresh]));
  useEffect(() => { browserStorage.write(LEARNED, [...learned].join(" ")); }, [learned]);
  const tip = life && tipFor(learned, jobsDone(life));
  return {
    tip, canWalk: learned.has("walk"), /** They know that things can be pressed. */ knowsAround: learned.has("press"),
    /** They chose somebody or something to do something with, in whatever way. */
    picked: () => setPressed((before) => ({ ...before, picks: before.picks + 1 })),
    wentToShop: () => setPressed((before) => ({ ...before, shopVisits: before.shopVisits + 1 })),
    skip: () => { if (tip) setLearned(new Set([...learned, tip.id])); },
    again: () => { setSince(now ?? NOTHING_YET); setLearned(new Set()); },
  };
};
export type Tips = ReturnType<typeof useTips>;
