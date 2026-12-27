import assert from "node:assert/strict";
import { test } from "node:test";
import { inTurn, type TownEvent } from "./events.ts";
import { lifeOf } from "./lives.ts";
import { changedBy, helped, isDone, isOffered, jobAt, jobCalled, jobsFor, LAST_JOB, ODD_JOBS, PAYS_A_JOB, stepsDone, stepsOf, type OddJob } from "./odd-jobs.ts";

import { RESIDENTS } from "./residents.ts";
import { hasFurniture, FURNITURE_IDS, furnitureCalled } from "./room.ts";
import { ODDITY_IDS } from "./shop.ts";
import { asText, openTown, readTown, runTown, type TownState } from "./town.ts";

const WHO = "bea";
const begun = runTown(openTown(), 100, [{ id: "in", at: 50, kind: "arrival", resident: { ...RESIDENTS[1]!, id: WHO, look: { ...RESIDENTS[1]!.look, id: WHO }, home: "plot-1-3" } }]);
const took = (town: TownState, ...steps: readonly (readonly [job: string, step: number])[]) => runTown(town, town.time + 10, inTurn(steps.map(([job, step], i): TownEvent => ({ kind: "order", id: `j${i}`, at: town.time + 1 + i / 10, who: WHO, order: { do: "job", job, step } }))));
const ALL_JOBS: readonly OddJob[] = [...ODD_JOBS, LAST_JOB];
const everyStep = (job: OddJob) => stepsOf(job).map((_, step) => [job.id, step] as const);

test("every odd thing is thanks for one odd job, and every job has furniture of its own to give", () => {
  assert.deepEqual(ALL_JOBS.map(({ gives }) => gives).toSorted(), ODDITY_IDS.toSorted());
  for (const { id } of ALL_JOBS) assert.equal(FURNITURE_IDS.filter((one) => furnitureCalled(one).thanks === id).length, 1, id);
});
test("whoever does all there is to do gets what it gives, coins, and nothing before that", () => {
  for (const job of ODD_JOBS) {
    const steps = everyStep(job);
    const [nearly, over] = [took(begun, ...steps.slice(0, -1)), took(begun, ...steps)].map((town) => lifeOf(town, WHO)) as [ReturnType<typeof lifeOf>, ReturnType<typeof lifeOf>];
    assert.equal(nearly.owns?.includes(job.gives) ?? false, false, job.id);
    assert.ok(over.owns?.includes(job.gives) && over.done[job.id], job.id);
    assert.equal(over.coins - nearly.coins, PAYS_A_JOB, job.id);
    assert.ok(FURNITURE_IDS.filter((id) => furnitureCalled(id).thanks === job.id).every((id) => hasFurniture(over, id) && !hasFurniture(nearly, id)));
  }
});
test("no step can be left out, done twice or made up", () => {
  const [job] = ODD_JOBS;
  assert.equal(stepsDone(lifeOf(took(begun, [job.id, 1]), WHO), job.id), 0);
  assert.equal(stepsDone(lifeOf(took(begun, [job.id, 0], [job.id, 0]), WHO), job.id), 1);
  const paid = took(begun, ...everyStep(job));
  assert.equal(lifeOf(took(paid, ...everyStep(job)), WHO).coins, lifeOf(paid, WHO).coins);
  assert.deepEqual(took(begun, ["job-nothing", 0]).lives, begun.lives);
});

/** What the town has written down of people from the days when every job was fetching and bringing. */
const WRITTEN_DOWN = { "job-dark": 2, "job-door": 3, "job-cloud": 2, "job-moon": 2, "job-meeting": 3, "job-sheet": 2, "job-tree": 3, "job-echo": 2, "job-foot": 3 } as const;
test("whatever was written down of a job before still means as much of it", () => {
  for (const [id, steps] of Object.entries(WRITTEN_DOWN)) {
    const job = jobCalled(id)!;
    assert.equal(stepsOf(job).length, steps, id);
    assert.ok(isDone({ jobs: { [id]: steps } }, job) && !isDone({ jobs: { [id]: steps - 1 } }, job), id);
    assert.equal(changedBy({ jobs: { [id]: steps } }).get(job.giver), 0, id);
  }
});
test("the last job is a secret until all the others are done, and can then be done by everybody who did", () => {
  const all: Record<string, number> = Object.fromEntries(ODD_JOBS.map((job) => [job.id, stepsOf(job).length]));
  assert.ok(isOffered({ jobs: all }, LAST_JOB));
  assert.equal(jobAt(LAST_JOB.giver, { jobs: all })?.id, LAST_JOB.id);
  for (const id of LAST_JOB.after) { const jobs = { ...all, [id]: all[id]! - 1 }; assert.ok(!isOffered({ jobs }, LAST_JOB), id); assert.deepEqual(jobsFor({ jobs }).map((job) => job.id), [id]); }
  assert.deepEqual(new Set<string>(LAST_JOB.after), new Set(ODD_JOBS.map(({ id }) => id)));
  assert.equal(stepsDone(lifeOf(took(begun, [LAST_JOB.id, 0]), WHO), LAST_JOB.id), 0);
  const [early, over] = [took(begun, ...ODD_JOBS.flatMap(everyStep)), took(begun, ...ODD_JOBS.flatMap(everyStep), ...everyStep(LAST_JOB))].map((town) => lifeOf(town, WHO)) as [ReturnType<typeof lifeOf>, ReturnType<typeof lifeOf>];
  assert.ok(!early.owns?.includes(LAST_JOB.gives) && over.owns?.includes(LAST_JOB.gives));
  assert.deepEqual(jobsFor(over), []);
});
test("an answer is remembered with its step, also in what is stored, and nothing else is", () => {
  const job = ODD_JOBS[0];
  const [half] = [took(begun, [job.id, 0])];
  const chosen = (chose: number, step = 1, town = half) => helped(town, WHO, { job: job.id, step, chose })?.town.lives[WHO]?.chose;
  assert.deepEqual([chosen(1), chosen(0), chosen(7), chosen(-1), chosen(0.5), chosen(1, 0, begun)], [{ [job.id]: 1 }, { [job.id]: 0 }, undefined, undefined, undefined, undefined]);
  const town = { ...half, ...helped(half, WHO, { job: job.id, step: 1, chose: 1 })!.town };
  assert.equal(changedBy(lifeOf(readTown(asText(town, town.time)), WHO)).get(job.giver), 1);
});
test("every job leads to another that is there, and all of them lead to the last", () => {
  const seen = new Set<string>();
  let at: OddJob = ODD_JOBS[0];
  while (at.sendsTo && !seen.has(at.id)) { seen.add(at.id); at = jobCalled(at.sendsTo.job)!; }
  assert.equal(at.id, LAST_JOB.id);
  assert.equal(seen.size, ODD_JOBS.length);
});
test("each answer that is remembered has something to say for itself later on", () => {
  for (const { id, legs, later } of ALL_JOBS) {
    const kept = legs.flatMap(({ beats }) => beats.flatMap((beat) => (beat.kind === "ask" && beat.isKept ? [beat.answers] : [])));
    assert.equal(kept.length, 1, id);
    assert.equal(later.length, kept[0]!.length, id);
    assert.equal(legs.findIndex(({ beats }) => beats.some((beat) => beat.kind === "ask" && beat.isKept)), legs.length - 1, id);
  }
});
