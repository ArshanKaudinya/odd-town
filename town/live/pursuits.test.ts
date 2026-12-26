import assert from "node:assert/strict";
import { test } from "node:test";
import { HOUR } from "../src/clock.ts";
import { lifeOf, type Life } from "../src/lives.ts";
import { fallingOn, OCCASIONS, looseGooseAt, occasionNumber } from "../src/occasions.ts";
import { ODD_JOBS, stepsOf, type OddJob, type Spot } from "../src/odd-jobs.ts";
import { openTown } from "../src/town.ts";
import { createPursuits, type Deliver } from "./pursuits.ts";

const DT = 0.1;
const FAR_OFF: Spot = { x: 30, z: -17 };
/** Between two events. */
const QUIET = 3 * HOUR + 22 * 60;
const hunting = (life: Life = lifeOf(openTown(), "bea")) => {
  const told: Deliver[] = [];
  const pursuits = createPursuits({ deliver: async (order) => { told.push(order); }, onFound: () => {}, onCaught: () => {}, onStartled: () => {} });
  return { told, pursuits, at: (at: Spot, time: number, height = 0, attracts = 0) => pursuits.next({ life, at, height, attracts, streets: 4 }, time, DT) };
};

test("whoever goes where they are shown to go does every odd job, one step after the other", () => {
  for (const job of ODD_JOBS as readonly OddJob[]) {
    const { told, pursuits, at } = hunting();
    pursuits.follow(job.id);
    let where = FAR_OFF;
    for (let i = 0; i < 60 && told.length < stepsOf(job).length; i++) where = at(where, QUIET + i * DT).goal ?? where;
    assert.deepEqual(told, stepsOf(job).map((_, step) => ({ do: "job", job: job.id, step })), job.id);
  }
});
test("what runs away does so until it is tired of it, and nothing is picked up from the air", () => {
  const { told, pursuits, at } = hunting();
  const job = ODD_JOBS.find(({ id }) => id === "job-cloud")!;
  pursuits.follow(job.id);
  const [first, second] = job.errands[0].spots as readonly [Spot, Spot, ...Spot[]];
  assert.deepEqual([at(FAR_OFF, QUIET).lying[0]!.x, at(first, QUIET + 1, 5).lying[0]!.x, at(first, QUIET + 2).lying[0]!.x], [first.x, first.x, second.x]);
  assert.equal(told.length, 0);
});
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
  for (let i = 0; i < 8; i++) at(beside, time + i * DT, 0, 5);
  assert.ok(pursuits.caught(occasionNumber(6)) >= 1);
});
test("the goose is caught, and then not again for a while", () => {
  const { pursuits, at } = hunting();
  const goose = occasionNumber(1);
  for (let t = 5; t < 12; t += DT) at(looseGooseAt(goose.from + t)!, goose.from + t);
  assert.equal(pursuits.caught(goose), 1);
});
