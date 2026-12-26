import { useEffect, useState } from "react";
import { browserStorage } from "@/lib/storage";
import { learnedBy, LESSONS, nextLesson, NOTHING_YET, type Progress } from "@/lib/town-lessons";

const [LEARNED, STARTED_OVER] = ["lessons-learned", "lessons-started-over"];

/** One small thing after another that shows somebody how the town works. Each is over as soon as they have done it, and never comes up if they already have. */
export const useLessons = (known: Omit<Progress, "picks" | "shopVisits"> | undefined) => {
  const [pressed, setPressed] = useState({ picks: 0, shopVisits: 0 });
  const [at, setAt] = useState<number>();
  const [since, setSince] = useState(NOTHING_YET);
  const now = known && { ...known, ...pressed };
  if (now && at === undefined) { setAt(Number(browserStorage.read(LEARNED) ?? 0)); if (browserStorage.read(STARTED_OVER)) setSince(now); }
  const learned = now && learnedBy(now, since);
  const nth = learned && at !== undefined ? nextLesson(learned, at) : undefined;
  if (nth !== undefined && nth !== at) setAt(nth);
  useEffect(() => {
    if (at === undefined) return;
    browserStorage.write(LEARNED, String(at));
    if (at >= LESSONS.length) browserStorage.remove(STARTED_OVER);
  }, [at]);
  const lesson = nth === undefined ? undefined : LESSONS[nth];
  return {
    ...(lesson && { lesson: { ...lesson, nth: nth!, learned: learned!.map((isLearned, i) => isLearned || i < nth!) } }),
    /** They chose somebody or something to do something with, in whatever way. */
    picked: () => setPressed((before) => ({ ...before, picks: before.picks + 1 })),
    wentToShop: () => setPressed((before) => ({ ...before, shopVisits: before.shopVisits + 1 })),
    skip: () => setAt(LESSONS.length),
    again: () => { browserStorage.write(STARTED_OVER, "yes"); setSince(now ?? NOTHING_YET); setAt(0); },
  };
};
export type Lessons = ReturnType<typeof useLessons>;
