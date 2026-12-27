import assert from "node:assert/strict";
import { test } from "node:test";
import { HOUR } from "../src/clock.ts";
import { lifeOf, type Life } from "../src/lives.ts";
import { fallingOn, OCCASIONS, looseGooseAt, occasionNumber } from "../src/occasions.ts";
import { spotsOf, type Spot } from "../src/beats.ts";
import { jobCalled, LAST_JOB, ODD_JOBS, stepsDone, stepsOf, type OddJob } from "../src/odd-jobs.ts";
import { openTown } from "../src/town.ts";
import type { Quarry } from "../world/world.ts";
import { createPursuits, type Deliver, type Following } from "./pursuits.ts";

const DT = 0.1;
const FAR_OFF: Spot = { x: 30, z: -17 };
/** Between two events. */
const QUIET = 3 * HOUR + 22 * 60;
const [WALKS, RUNS] = [3.6, 7.2];
const ALL_JOBS: readonly OddJob[] = [...ODD_JOBS, LAST_JOB];
const newcomer = lifeOf(openTown(), "bea");
const readyFor = (job: OddJob, step = 0): Life => ({ ...newcomer, jobs: { ...Object.fromEntries((job.after ?? []).map((id) => [id, stepsOf(jobCalled(id)!).length])), [job.id]: step } });
const hunting = (from: Life = newcomer, deliver?: (order: Deliver) => Promise<void>) => {
  const told: Deliver[] = [];
  let life = from;
  const hears = async (order: Deliver) => { told.push(order); if (order.do === "job") life = { ...life, jobs: { ...life.jobs, [order.job]: order.step + 1 } }; };
  const pursuits = createPursuits({ deliver: deliver ?? hears, onFound: () => {}, onCaught: () => {}, onStartled: () => {}, onPop: () => {}, onSnore: () => {}, onGesture: () => {} });
  return { told, pursuits, at: (at: Spot, time: number, { height = 0, attracts = 0, speed = 0 } = {}) => pursuits.next({ life, at, speed, height, attracts, streets: 4 }, time, DT) };
};
/** Goes where they are shown to go, stands still if there is nowhere to go, and answers what they are asked. */
const playing = (job: OddJob, { pace, answers = 0, life = readyFor(job) }: { readonly pace: number | "as shown"; readonly answers?: number; readonly life?: Life }) => {
  const { told, pursuits, at } = hunting(life);
  const [heard, seen]: [Set<string>, Following[]] = [new Set(), []];
  pursuits.follow(job.id);
  let [where, time, speed]: [Spot, number, number] = [FAR_OFF, QUIET, 0];
  const tick = (): Quarry => {
    const quarry = at(where, time, { speed });
    time += DT;
    if (quarry.said) heard.add(quarry.said.text);
    return quarry;
  };
  const go = (isEnough: () => boolean) => {
    for (; !isEnough() && time < QUIET + 400;) {
      const before = told.length;
      const { goal, said } = tick();
      const now = pursuits.following();
      if (now && told.length === before && !said) seen.push(now);
      if (now?.answers.length) pursuits.answer(answers);
      const far = goal ? Math.hypot(goal.x - where.x, goal.z - where.z) : 0;
      speed = far > 0.3 ? (pace === "as shown" ? (now?.bestStill ? 0 : now?.bestWalked ? WALKS : RUNS) : pace) : 0;
      if (goal && speed) { const by = Math.min(1, (speed * DT) / far); where = { x: where.x + (goal.x - where.x) * by, z: where.z + (goal.z - where.z) * by }; }
    }
  };
  return { told, heard, seen, pursuits, tick, go, took: () => time - QUIET, moveTo: (to: Spot) => { where = to; } };
};

test("whoever goes where they are shown to go does every odd job, whatever they answer and however fast they are", () => {
  for (const job of ALL_JOBS) for (const pace of [WALKS, RUNS, "as shown"] as const) for (const answers of [0, 1]) {
    const { told, go, took, seen } = playing(job, { pace, answers });
    go(() => told.length === stepsOf(job).length);
    assert.deepEqual(told.map((one) => one.do === "job" && [one.job, one.step]), stepsOf(job).map((_, step) => [job.id, step]), `${job.id} at ${pace}`);
    assert.deepEqual(told.map((one) => one.do === "job" && one.chose).filter((chose) => chose !== undefined), job.legs.some(({ beats }) => beats.some((beat) => beat.kind === "ask" && beat.isKept)) ? [answers] : [], job.id);
    assert.ok(took() < 180, `${job.id} takes ${took().toFixed(0)} s`);
    assert.ok(seen.every(({ told: next, hint, goal, answers: open }) => next && hint && (goal || open.length || /still|dig/i.test(`${next} ${hint}`))), `${job.id} leaves them without a next thing to do`);
  }
});
test("the mountain hears whoever moves while it does not snore, and nobody who stands still", () => {
  const job = jobCalled("job-foot")!;
  const MUMBLES = /knee|five more minutes/i;
  for (const [pace, isHeard] of [["as shown", false], [WALKS, true]] as const) {
    const { heard, seen, go, told } = playing(job, { pace, life: readyFor(job, 1) });
    go(() => told.length === 1);
    assert.equal([...heard].some((one) => MUMBLES.test(one)), isHeard, `${pace}`);
    assert.ok(seen.some(({ bestStill, told: next }) => bestStill && next === "Stand still"));
  }
});
test("whoever walks down to the foot instead of sliding is counted, too", () => {
  const job = jobCalled("job-foot")!;
  const { told, go, moveTo, tick } = playing(job, { pace: WALKS, life: readyFor(job, 2) });
  tick();
  moveTo(job.legs[2]!.beats[1]!.kind === "ask" ? job.legs[2]!.beats[1].spot : FAR_OFF);
  go(() => told.length === 1);
  assert.equal(told.length, 1);
});
test("what has been done of a job before is not asked again", () => {
  for (const job of ALL_JOBS) for (let step = 1; step < stepsOf(job).length; step++) {
    const { told, go } = playing(job, { pace: "as shown", life: readyFor(job, step) });
    go(() => told.length === stepsOf(job).length - step);
    assert.equal(told[0]!.do === "job" && told[0]!.step, step, job.id);
  }
});
test("no two things are drawn under one name, and everybody who comes along keeps theirs", () => {
  for (const job of ALL_JOBS) {
    const { told, tick, go } = playing(job, { pace: "as shown" });
    go(() => { const keys = tick().lying.map(({ key }) => key); assert.equal(new Set(keys).size, keys.length, `${job.id}: ${keys.join(", ")}`); return told.length === stepsOf(job).length; });
  }
  const { pursuits, at } = hunting(readyFor(jobCalled("job-meeting")!));
  pursuits.follow("job-meeting");
  const [first] = at(FAR_OFF, QUIET).lying;
  const taken = at(first!, QUIET + DT).lying.filter(({ isTaken }) => isTaken);
  assert.deepEqual(taken.map(({ key }) => key), [first!.key]);
});
test("a small cloud lets a walker come close and is off when it hears somebody run", () => {
  const cloud = jobCalled("job-cloud")!;
  const [first] = spotsOf(cloud.legs[0]!.beats[0]!) as [Spot];
  const near = { x: first.x + 4, z: first.z };
  const after = (speed: number, height = 0) => { const { pursuits, at } = hunting(); pursuits.follow(cloud.id); at(FAR_OFF, QUIET); at(near, QUIET + DT, { speed, height }); return at(near, QUIET + 2 * DT, { speed: 0 }).lying[0]!; };
  assert.deepEqual([after(WALKS).x, after(RUNS, 5).x], [first.x, first.x]);
  assert.notEqual(after(RUNS).x, first.x);
});
test("whoever stops standing still begins again a little later, and loses nothing else", () => {
  const job = jobCalled("job-dark")!;
  const { told, go, tick, took, moveTo } = playing(job, { pace: WALKS });
  go(() => took() > 12);
  assert.equal(told.length, 0);
  moveTo(FAR_OFF);
  for (let i = 0; i < 40; i++) assert.ok(tick().goal);
  go(() => told.length === stepsOf(job).length);
  assert.equal(told.length, 2);
});
test("what the town never heard of is done again, and until it hears of it the page does not go on asking", async () => {
  const job = jobCalled("job-door")!;
  let [isHeard, life, asked]: [boolean, Life, number] = [false, newcomer, 0];
  const deliver = async (order: Deliver) => { asked++; if (!isHeard || order.do !== "job") throw new Error("no connection"); if (stepsDone(life, job.id) === order.step) life = { ...life, jobs: { ...life.jobs, [job.id]: order.step + 1 } }; };
  const pursuits = createPursuits({ deliver, onFound: () => {}, onCaught: () => {}, onStartled: () => {}, onPop: () => {}, onSnore: () => {}, onGesture: () => {} });
  pursuits.follow(job.id);
  let [where, time]: [Spot, number] = [FAR_OFF, QUIET];
  const goOnFor = async (seconds: number) => {
    for (const until = time + seconds; time < until; time += DT) {
      const { goal } = pursuits.next({ life, at: where, speed: 0, height: 0, attracts: 0, streets: 4 }, time, DT);
      if (goal) where = goal;
      if (pursuits.following()?.answers.length) pursuits.answer(0);
      await Promise.resolve();
    }
  };
  await goOnFor(60);
  assert.ok(asked > 1 && asked <= 60 / 2, `${asked}`);
  assert.equal(stepsDone(life, job.id), 0);
  isHeard = true;
  await goOnFor(120);
  assert.equal(stepsDone(life, job.id), stepsOf(job).length);
});
test("something they helped greets them once a visit, and says who else needs a hand", () => {
  const life = readyFor(jobCalled("job-dark")!, 2);
  const { at } = hunting(life);
  const by = { x: 97.7, z: 8.9 };
  const heardIn = (from: number) => { const heard = new Set<string>(); for (let i = 0; i < 400; i++) { const { said } = at(by, from + i * DT); if (said) heard.add(said.text); } return [...heard]; };
  assert.deepEqual(heardIn(QUIET), [LINES[0], "I can see a door from up here, in the woods on the left. Nobody ever knocks."]);
  at(FAR_OFF, QUIET + 50);
  assert.equal(heardIn(QUIET + 60)[0], LINES[1]);
});
const LINES = ODD_JOBS[0].later[0].map(([, text]) => text);
test("socks are caught once each, told of now and then, and never more than pay", () => {
  const { told, pursuits, at } = hunting();
  const { from } = occasionNumber(6);
  for (let t = 1; t < 400; t += DT) { const [sock] = fallingOn(0, from + t).filter(({ lands }) => lands === 0); if (sock) at({ x: sock.x, z: sock.z }, from + t); }
  assert.equal(pursuits.caught(occasionNumber(6)), OCCASIONS.shower.pays.most);
  assert.deepEqual(told.at(-1), { do: "caught", nth: 6, total: OCCASIONS.shower.pays.most });
  assert.ok(told.length <= OCCASIONS.shower.pays.most);
});
test("a magnet brings socks from metres away", () => {
  const { pursuits, at } = hunting();
  const time = occasionNumber(6).from + 60;
  const lying = fallingOn(0, time).find(({ lands }) => lands === 0)!;
  const beside = { x: lying.x + 3, z: lying.z };
  for (let i = 0; i < 8; i++) at(beside, time + i * DT, { attracts: 5 });
  assert.ok(pursuits.caught(occasionNumber(6)) >= 1);
});
test("the goose is caught, and then not again for a while", () => {
  const { pursuits, at } = hunting();
  const goose = occasionNumber(1);
  for (let t = 5; t < 12; t += DT) at(looseGooseAt(goose.from + t)!, goose.from + t);
  assert.equal(pursuits.caught(goose), 1);
});
