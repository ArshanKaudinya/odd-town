import { useEffect, useState } from "react";
import { browserStorage } from "@/lib/storage";
import type { Practice } from "@/town/live/engine";
import { foundBy } from "@/town/src/secrets";

/** What somebody has done by now, and what they have open. */
export interface Progress { readonly practice: Practice; readonly done: Readonly<Record<string, number>>; readonly hasPicked: boolean; readonly isShopping: boolean }
interface Lesson { readonly id: string; readonly title: string; readonly text: string; /** Without a keyboard. */ readonly touch?: string; readonly isLearned: (now: Progress, begun: Progress) => boolean }
const WALKS = 5;
const deedsIn = ({ done }: Progress) => Object.entries(done).reduce((sum, [id, times]) => (id.includes(":") ? sum : sum + times), 0);
const LESSONS: readonly Lesson[] = [
  { id: "walk", title: "Walk about", text: "Use W A S D or the arrow keys. Hold Shift to run.", touch: "Push the stick. All the way, and you run.", isLearned: ({ practice }, begun) => practice.walked - begun.practice.walked > WALKS },
  { id: "jump", title: "Now jump", text: "Press the space bar.", touch: "Press Jump.", isLearned: ({ practice }, begun) => practice.jumps > begun.practice.jumps },
  { id: "deed", title: "Do something", text: "Press one of the pictures at the bottom. Everybody sees it.", isLearned: (now, begun) => deedsIn(now) > deedsIn(begun) },
  { id: "press", title: "Press anybody", text: "Or any house or thing you see. You get to choose what to do with them.", isLearned: ({ hasPicked }) => hasPicked },
  { id: "secret", title: "Find a secret", text: "Press the golden button. Your character does the rest, and it pays coins.", isLearned: (now, begun) => foundBy(now).length > foundBy(begun).length },
  { id: "shop", title: "Spend your coins", text: "Open the shop. It has wings, a water pistol and more.", isLearned: ({ isShopping }) => isShopping },
];
const LEARNED = "lessons-learned";

/** One small thing after another that shows somebody how the town works. Each is over as soon as they have done it. */
export const useLessons = (now: Progress | undefined) => {
  const [learned, setLearned] = useState<number>();
  const [begun, setBegun] = useState<Progress>();
  if (now && learned === undefined) { setLearned(Number(browserStorage.read(LEARNED) ?? 0)); setBegun(now); }
  const lesson = learned === undefined ? undefined : LESSONS[learned];
  if (now && begun && lesson?.isLearned(now, begun)) { setLearned(learned! + 1); setBegun(now); }
  useEffect(() => { if (learned) browserStorage.write(LEARNED, String(learned)); }, [learned]);
  const go = (to: number) => { browserStorage.write(LEARNED, String(to)); setLearned(to); setBegun(now); };
  return { ...(now && lesson && { lesson: { ...lesson, nth: learned!, of: LESSONS.length } }), skip: () => go(LESSONS.length), again: () => go(0) };
};
export type Lessons = ReturnType<typeof useLessons>;
