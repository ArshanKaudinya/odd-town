/** What somebody is told to do next: one thing at a time, in one place, and only what they have not done by themselves. */
import type { Spot } from "../town/src/beats.ts";
import { deedCalled } from "../town/src/deeds.ts";
import type { Life } from "../town/src/lives.ts";
import { EVERY_JOB, isDone, jobCalled, jobsFor, stepsDone, type JobId } from "../town/src/odd-jobs.ts";
import { placeCalled } from "../town/src/places.ts";
import { foundBy, SECRETS } from "../town/src/secrets.ts";

type Known = Pick<Life, "done" | "jobs" | "owns" | "sprint" | "furniture">;
/** Everything somebody has done that a tip could be about. None of it ever gets less. */
export interface Progress {
  /** In metres. */ readonly walked: number;
  /** How often they did each deed. */ readonly done: Readonly<Record<string, number>>;
  /** How often they picked somebody or something to do something with. */ readonly picks: number;
  readonly shopVisits: number; /** Without what they were given for odd jobs. */ readonly bought: number; readonly races: number; readonly furniture: number;
}
export const NOTHING_YET: Progress = { walked: 0, done: {}, picks: 0, shopVisits: 0, bought: 0, races: 0, furniture: 0 };
const GIVEN: ReadonlySet<string> = new Set(EVERY_JOB.map(({ gives }) => gives));
export const progressOf = ({ done, owns = [], sprint, furniture = [] }: Known, since: Pick<Progress, "walked" | "picks" | "shopVisits">): Progress => ({ ...since, done, bought: owns.filter((id) => !GIVEN.has(id)).length, races: Number(sprint !== undefined), furniture: furniture.length });

const WALKS = 5;
const ALL_OF_THEM = EVERY_JOB.length;
const takesTwo = (id: string) => id === "chat" || deedCalled(id)?.needs === "somebody";
const doneTogether = (done: Progress["done"]) => Object.entries(done).reduce((sum, [id, times]) => (takesTwo(id) ? sum + times : sum), 0);
interface Tip {
  readonly id: string; readonly title: string; readonly text: string; /** Without a keyboard. */ readonly touch?: string;
  /** It comes up once they have done so many odd jobs. */ readonly after: number;
  /** Goes up with everything that teaches it. */ readonly count: (progress: Progress) => number; readonly goal: number;
}
/** A breather after each of the first odd jobs, and what else there is once all of them are done. */
export const TIPS = [
  { id: "walk", after: 0, title: "Walk about", text: "Use W A S D or the arrow keys. Hold Shift to run.", touch: "Push the stick, or press the ground.", count: ({ walked }) => walked, goal: WALKS },
  { id: "press", after: 1, title: "Press anybody", text: "Or any house or thing you see. You choose what happens.", count: ({ picks, done }) => picks + doneTogether(done), goal: 1 },
  { id: "secret", after: 2, title: "Find a secret", text: "The town is full of them. Your character does the steps, and it pays coins.", count: ({ done }) => foundBy({ done }).length, goal: 1 },
  { id: "shop", after: 3, title: "Spend your coins", text: "The shop has wings, a water pistol and a puppy.", count: ({ shopVisits, bought }) => shopVisits + bought, goal: 1 },
  { id: "race", after: ALL_OF_THEM, title: "Run the race", text: "Down Main Street and back. The best times are kept.", count: ({ races }) => races, goal: 1 },
  { id: "house", after: ALL_OF_THEM, title: "Do up your house", text: "Go in and furnish it. Anybody can drop by.", count: ({ furniture }) => furniture, goal: 1 },
  { id: "secrets", after: ALL_OF_THEM, title: "There is more to find", text: "Your finds say what is left, and who is passing by.", count: ({ done }) => foundBy({ done }).length, goal: SECRETS.length },
] as const satisfies readonly Tip[];
export type TipId = (typeof TIPS)[number]["id"];
export const learnedBy = (now: Progress, since: Progress): readonly TipId[] => TIPS.filter(({ count, goal }) => count(now) - count(since) >= goal).map(({ id }) => id);
export const jobsDone = (life: Pick<Life, "jobs">) => EVERY_JOB.filter((job) => isDone(life, job)).length;
/** The first that somebody has yet to learn, if its time has come. */
export const tipFor = (learned: ReadonlySet<string>, jobs: number) => TIPS.find(({ id, after }) => after <= jobs && !learned.has(id));

/** The seven lessons there used to be, in their order. Browsers still keep how many of them were over. */
const ONCE_TAUGHT = ["walk", "jump", "deed", "press", "secret", "shop", "job"] as const;
export const taughtBefore = (lessons: number): readonly string[] => ONCE_TAUGHT.slice(0, lessons);
/** Whoever was through with the lessons and has no odd job on had put it away, and is not asked again. */
export const hadEnough = (lessons: number, following: string | null) => lessons >= ONCE_TAUGHT.length && following === null;

/** It begins where everybody starts to walk, and shows how all of them go. */
const FIRST_JOB: JobId = "job-dark";
/** What they have begun comes first, then whoever the one they have just finished sends them to, and then whoever is nearest. */
export const nextJob = (life: Pick<Life, "jobs">, at: Spot, finished?: JobId): JobId | undefined => {
  const open = jobsFor(life);
  const begun = open.filter(({ id }) => stepsDone(life, id) > 0);
  if (!begun.length && !jobsDone(life)) return FIRST_JOB;
  const sentTo = finished && jobCalled(finished)?.sendsTo?.job;
  const next = begun.length ? undefined : open.find(({ id }) => id === sentTo);
  if (next) return next.id;
  const awayFrom = ({ giver }: (typeof open)[number]) => { const { x, z } = placeCalled(giver)!.spot; return Math.hypot(x - at.x, z - at.z); };
  return (begun.length ? begun : open).toSorted((a, b) => (awayFrom(a) < awayFrom(b) ? -1 : 1))[0]?.id;
};

/** What there would be to say. */
export interface Situation {
  /** A neighbour waits for an answer. */ readonly isAsked: boolean; /** They have asked for a secret. */ readonly isHunting: boolean;
  /** An odd job is just over. */ readonly hasReward: boolean; readonly isFollowing: boolean; /** They stand at somebody who needs a hand. */ readonly isOffered: boolean;
  /** They have just put an odd job away. */ readonly hasLeft: boolean; /** And have not taken one up since. */ readonly isResting: boolean; readonly tip?: TipId;
}
export type Next = "secret" | "reward" | "step" | "left" | "offer" | "tip";
/** The one thing that is said, the most important first. */
export const nextThing = ({ isAsked, isHunting, hasReward, isFollowing, isOffered, hasLeft, tip }: Situation): Next | undefined => {
  if (isAsked) return undefined;
  if (isHunting) return "secret";
  if (hasReward) return "reward";
  if (isFollowing) return "step";
  if (hasLeft) return "left";
  if (isOffered) return "offer";
  return tip && "tip";
};
/** Whether another odd job begins by itself. Learning to walk is part of the first one. */
export const startsJob = ({ isHunting, hasReward, isFollowing, isResting, tip }: Situation) => !isHunting && !hasReward && !isFollowing && !isResting && (tip === undefined || tip === "walk");

/** Everything else that would like to be on the page. */
export interface Page { /** A replay, or somebody who has yet to come in. */ readonly isElsewhere: boolean; /** They are at their very first odd job. */ readonly isNew: boolean; readonly isStoryOn: boolean; readonly isOccasionTold: boolean }
/** Beside what comes next there is room for one more card. */
export const asideOn = ({ isElsewhere, isNew, isStoryOn, isOccasionTold }: Page): "story" | "occasion" | undefined => (isElsewhere || isNew ? undefined : isOccasionTold && !isStoryOn ? "occasion" : "story");

/** How somebody gets on with a step. */
export interface Approach { readonly step: string; readonly from: number; /** Metres from it, at the best so far. */ readonly nearest: number; /** When that was. */ readonly since: number }
/** Metres, so that nobody who walks up and down gets anywhere. */
const NEARER_BY = 2;
export const approached = (before: Approach | undefined, { step, away, time, isBusy }: { readonly step: string; readonly away: number; readonly time: number; /** They are at something else, and in no need of help. */ readonly isBusy: boolean }): Approach => {
  if (before?.step !== step) return { step, from: time, nearest: away, since: time };
  if (away <= before.nearest - NEARER_BY) return { ...before, nearest: away, since: time };
  return isBusy && before.since !== time ? { ...before, since: time } : before;
};
/** Seconds. */
const [INTRODUCED_FOR, POINTS_OUT_AFTER, OFFERS_AFTER] = [8, 12, 30];
/** What an errand is about comes first, then where to look. Whoever gets no nearer is told of the arrows, and then that they need not walk. */
export const hintFor = ({ from, since }: Approach, time: number, isBeginning: boolean): "asks" | "hint" | "arrows" | "carried" =>
  time - since > OFFERS_AFTER ? "carried" : time - since > POINTS_OUT_AFTER ? "arrows" : isBeginning && time - from < INTRODUCED_FOR ? "asks" : "hint";
