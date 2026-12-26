/** The first minutes in town, one small thing after another. What somebody has done by themselves they are not told to do. */
import { deedCalled } from "../town/src/deeds.ts";
import { foundBy } from "../town/src/secrets.ts";

/** Everything somebody has done that a lesson could ask for. None of it ever gets less. */
export interface Progress {
  /** In metres. */ readonly walked: number; readonly jumps: number;
  /** How often they did each deed. */ readonly done: Readonly<Record<string, number>>;
  /** How often they picked somebody or something to do something with. */ readonly picks: number;
  readonly shopVisits: number; /** What they have bought. */ readonly owned: number; /** Odd jobs they began. */ readonly jobs: number;
}
export const NOTHING_YET: Progress = { walked: 0, jumps: 0, done: {}, picks: 0, shopVisits: 0, owned: 0, jobs: 0 };

interface Lesson {
  readonly id: string; readonly title: string; readonly text: string; /** Without a keyboard. */ readonly touch?: string;
  /** Goes up with everything that teaches it. */ readonly count: (progress: Progress) => number; readonly goal: number;
}
const WALKS = 5;
const sumOf = (done: Progress["done"], counts: (id: string) => boolean) => Object.entries(done).reduce((sum, [id, times]) => (counts(id) ? sum + times : sum), 0);
/** Races and socks are among what somebody did, too. */
const isDeed = (id: string) => id === "chat" || deedCalled(id) !== undefined;
const takesTwo = (id: string) => id === "chat" || deedCalled(id)?.needs === "somebody";

export const LESSONS: readonly Lesson[] = [
  { id: "walk", title: "Walk about", text: "Use W A S D or the arrow keys. Hold Shift to run.", touch: "Push the stick, or press the ground to walk there. A full push makes you run.", count: ({ walked }) => walked, goal: WALKS },
  { id: "jump", title: "Now jump", text: "Press the space bar.", touch: "Press Jump.", count: ({ jumps }) => jumps, goal: 1 },
  { id: "deed", title: "Do something", text: "Press one of the pictures at the bottom. Everybody sees it.", count: ({ done }) => sumOf(done, isDeed), goal: 1 },
  { id: "press", title: "Press anybody", text: "Or any house or thing you see, and choose what to do. No mouse? Press Everything, then With somebody.", touch: "Or any house or thing you see. You get to choose what to do with them.", count: ({ picks, done }) => picks + sumOf(done, takesTwo), goal: 1 },
  { id: "secret", title: "Find a secret", text: "Press the golden button. Your character does the rest, and it pays coins.", count: ({ done }) => foundBy({ done }).length, goal: 1 },
  { id: "shop", title: "Spend your coins", text: "Open the shop. It has wings, a water pistol and more.", count: ({ shopVisits, owned }) => shopVisits + owned, goal: 1 },
  { id: "job", title: "Lend a hand", text: "The lighthouse is afraid of the dark. Open Finds and press Help on any odd job. You get something no shop has.", count: ({ jobs }) => jobs, goal: 1 },
];
/** Which of the lessons somebody no longer needs. Whoever is taught again starts from what they had done by `since`. */
export const learnedBy = (now: Progress, since: Progress): readonly boolean[] => LESSONS.map(({ count, goal }) => count(now) - count(since) >= goal);
/** The first from `from` on that is still to be learned, or as many as there are. */
export const nextLesson = (learned: readonly boolean[], from: number) => { const next = learned.findIndex((isLearned, i) => i >= from && !isLearned); return next < 0 ? learned.length : next; };
