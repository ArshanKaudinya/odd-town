import assert from "node:assert/strict";
import { test } from "node:test";
import { inTurn, type TownEvent } from "./events.ts";
import { lifeOf } from "./lives.ts";
import { ODD_JOBS, PAYS_A_JOB, stepsDone, stepsOf } from "./odd-jobs.ts";
import { RESIDENTS } from "./residents.ts";
import { hasFurniture, FURNITURE_IDS, furnitureCalled } from "./room.ts";
import { ODDITY_IDS } from "./shop.ts";
import { openTown, runTown, type TownState } from "./town.ts";

const WHO = "bea";
const begun = runTown(openTown(), 100, [{ id: "in", at: 50, kind: "arrival", resident: { ...RESIDENTS[1]!, id: WHO, look: { ...RESIDENTS[1]!.look, id: WHO }, home: "plot-1-3" } }]);
const took = (town: TownState, ...steps: readonly (readonly [job: string, step: number])[]) => runTown(town, town.time + 10, inTurn(steps.map(([job, step], i): TownEvent => ({ kind: "order", id: `j${i}`, at: town.time + 1 + i / 10, who: WHO, order: { do: "job", job, step } }))));
const everyStep = (job: (typeof ODD_JOBS)[number]) => stepsOf(job).map((_, step) => [job.id, step] as const);

test("every odd thing is thanks for one odd job, and every job has furniture of its own to give", () => {
  assert.deepEqual(ODD_JOBS.map(({ gives }) => gives).toSorted(), ODDITY_IDS.toSorted());
  for (const { id } of ODD_JOBS) assert.equal(FURNITURE_IDS.filter((one) => furnitureCalled(one).thanks === id).length, 1, id);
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
