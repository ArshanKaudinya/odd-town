import { describe, expect, it } from "vitest";
import { EVERY_JOB, jobCalled, LAST_JOB, ODD_JOBS, stepsOf } from "../town/src/odd-jobs";
import { placeCalled } from "../town/src/places";
import { approached, asideOn, hadEnough, hintFor, learnedBy, nextJob, nextThing, NOTHING_YET, startsJob, taughtBefore, tipFor, TIPS, type Situation } from "./town-guidance";

const QUIET: Situation = { isAsked: false, isHunting: false, hasReward: false, isFollowing: false, isOffered: false, hasLeft: false, isResting: false };
const SQUARE = { x: 0, z: 0 };
const allDone = Object.fromEntries(ODD_JOBS.map((job) => [job.id, stepsOf(job).length]));

describe("the one next thing", () => {
  it("is the most important of everything there would be to say", () => {
    const everything: Situation = { ...QUIET, isHunting: true, hasReward: true, isFollowing: true, isOffered: true, hasLeft: true, tip: "press" };
    expect(nextThing(everything)).toBe("secret");
    expect(nextThing({ ...everything, isHunting: false })).toBe("reward");
    expect(nextThing({ ...everything, isHunting: false, hasReward: false })).toBe("step");
    expect(nextThing({ ...QUIET, isOffered: true, hasLeft: true, tip: "press" })).toBe("left");
    expect(nextThing({ ...QUIET, isOffered: true, tip: "press" })).toBe("offer");
    expect(nextThing({ ...QUIET, tip: "press" })).toBe("tip");
    expect(nextThing(QUIET)).toBeUndefined();
  });
  it("waits while a neighbour is asking something", () => { expect(nextThing({ ...QUIET, isAsked: true, isFollowing: true })).toBeUndefined(); });
});

describe("odd jobs that begin by themselves", () => {
  it("begin at once for a newcomer, who learns to walk on the way", () => {
    expect(startsJob({ ...QUIET, tip: "walk" })).toBe(true);
    expect(nextJob({}, SQUARE)).toBe("job-dark");
  });
  it("wait for the reward to be looked at and the tip to be over", () => {
    expect(startsJob({ ...QUIET, hasReward: true })).toBe(false);
    expect(startsJob({ ...QUIET, tip: "press" })).toBe(false);
    expect(startsJob(QUIET)).toBe(true);
  });
  it("never begin for somebody who has left one", () => { expect(startsJob({ ...QUIET, isResting: true })).toBe(false); });
  it("are what is begun already, and else whatever is nearest", () => {
    const last = ODD_JOBS.at(-1)!;
    const { x, z } = placeCalled(last.giver)!.spot;
    expect(nextJob({ jobs: { "job-dark": stepsOf(ODD_JOBS.find(({ id }) => id === "job-dark")!).length } }, { x, z })).toBe(last.id);
    const long = ODD_JOBS.find((job) => job.id !== "job-dark" && stepsOf(job).length > 1)!;
    expect(nextJob({ jobs: { [long.id]: 1 } }, SQUARE)).toBe(long.id);
  });
  it("go on with whoever the last one sent them to", () => {
    const { giver, sendsTo } = jobCalled("job-dark")!;
    const { x, z } = placeCalled(giver)!.spot;
    expect(nextJob({ jobs: { "job-dark": 2 } }, { x, z }, "job-dark")).toBe(sendsTo!.job);
  });
  it("lead to the secret last one, and then come to an end", () => {
    expect(nextJob({ jobs: allDone }, SQUARE)).toBe(LAST_JOB.id);
    expect(nextJob({ jobs: { ...allDone, [LAST_JOB.id]: stepsOf(LAST_JOB).length } }, SQUARE)).toBeUndefined();
  });
});

describe("tips", () => {
  it("come one after each of the first odd jobs", () => {
    expect(tipFor(new Set(), 0)?.id).toBe("walk");
    expect(tipFor(new Set(["walk"]), 0)).toBeUndefined();
    expect(tipFor(new Set(["walk"]), 1)?.id).toBe("press");
    expect(tipFor(new Set(["walk", "press"]), 1)).toBeUndefined();
    expect(tipFor(new Set(["walk", "press", "secret", "shop"]), EVERY_JOB.length)?.id).toBe("race");
    expect(tipFor(new Set(TIPS.map(({ id }) => id)), EVERY_JOB.length)).toBeUndefined();
  });
  it("are learned by doing, whether they were shown or not", () => {
    expect(learnedBy({ ...NOTHING_YET, walked: 6, picks: 1 }, NOTHING_YET)).toEqual(["walk", "press"]);
    expect(learnedBy({ ...NOTHING_YET, walked: 6 }, { ...NOTHING_YET, walked: 4 })).toEqual([]);
  });
});

describe("whoever had the lessons there used to be", () => {
  it("keeps what they learned", () => { expect(taughtBefore(4)).toEqual(["walk", "jump", "deed", "press"]); });
  it("is left alone when they were through and had no odd job on", () => {
    expect(hadEnough(7, null)).toBe(true);
    expect(hadEnough(7, "job-dark")).toBe(false);
    expect(hadEnough(3, null)).toBe(false);
  });
});

describe("the rest of the page", () => {
  const page = { isElsewhere: false, isNew: false, isStoryOn: false, isOccasionTold: false };
  it("has one more card at most, and none at the first odd job", () => {
    expect(asideOn(page)).toBe("story");
    expect(asideOn({ ...page, isOccasionTold: true })).toBe("occasion");
    expect(asideOn({ ...page, isOccasionTold: true, isStoryOn: true })).toBe("story");
    expect(asideOn({ ...page, isNew: true, isStoryOn: true, isOccasionTold: true })).toBeUndefined();
    expect(asideOn({ ...page, isElsewhere: true })).toBeUndefined();
  });
});

describe("hints", () => {
  const start = approached(undefined, { step: "a", away: 40, time: 100, isBusy: false });
  it("say what it is about, then where to look, and more to whoever gets no nearer", () => {
    expect(hintFor(start, 103, true)).toBe("asks");
    expect(hintFor(start, 103, false)).toBe("hint");
    expect(hintFor(start, 110, true)).toBe("hint");
    expect(hintFor(start, 113, false)).toBe("arrows");
    expect(hintFor(start, 131, false)).toBe("carried");
  });
  it("start again as soon as somebody gets nearer", () => {
    expect(hintFor(approached(start, { step: "a", away: 30, time: 130, isBusy: false }), 131, false)).toBe("hint");
    expect(approached(start, { step: "a", away: 45, time: 130, isBusy: false })).toBe(start);
  });
  it("leave whoever is busy with something else in peace", () => { expect(hintFor(approached(start, { step: "a", away: 40, time: 130, isBusy: true }), 131, false)).toBe("hint"); });
});
