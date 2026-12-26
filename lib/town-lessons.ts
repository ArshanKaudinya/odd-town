/** How to get about, which everything else needs. What somebody has done by themselves they are not told to do. */

/** What somebody has done since the page was opened. None of it ever gets less. */
export interface Progress { /** In metres. */ readonly walked: number; readonly jumps: number }
export const NOTHING_YET: Progress = { walked: 0, jumps: 0 };

interface Lesson {
  readonly id: string; readonly title: string; readonly text: string; /** Without a keyboard. */ readonly touch: string;
  /** Goes up with everything that teaches it. */ readonly count: (progress: Progress) => number; readonly goal: number;
}
const WALKS = 5;
export const LESSONS: readonly Lesson[] = [
  { id: "walk", title: "Walk about", text: "Use W A S D or the arrow keys. Hold Shift to run.", touch: "Push the stick, or press the ground to walk there. A full push makes you run.", count: ({ walked }) => walked, goal: WALKS },
  { id: "jump", title: "Now jump", text: "Press the space bar.", touch: "Press Jump.", count: ({ jumps }) => jumps, goal: 1 },
];
/** Which of the lessons somebody no longer needs. Whoever is taught again starts from what they had done by `since`. */
export const learnedBy = (now: Progress, since: Progress): readonly boolean[] => LESSONS.map(({ count, goal }) => count(now) - count(since) >= goal);
/** The first from `from` on that is still to be learned, or as many as there are. */
export const nextLesson = (learned: readonly boolean[], from: number) => { const next = learned.findIndex((isLearned, i) => i >= from && !isLearned); return next < 0 ? learned.length : next; };
