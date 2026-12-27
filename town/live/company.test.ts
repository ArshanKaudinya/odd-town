import assert from "node:assert/strict";
import { test } from "node:test";
import { CROWD, expectedAt, GONE_AFTER, type Footing, type KnownFooting } from "../src/footing.ts";
import { HOUR } from "../src/clock.ts";
import type { TownEvent } from "../src/events.ts";
import { openTown, runTown, type TownState } from "../src/town.ts";
import { RESIDENTS } from "../src/residents.ts";
import { onMap } from "../world/map.ts";
import { AT, BESIDE, createCompany } from "./company.ts";

const DT = 1 / 60;
const AT_NOON = 12 * HOUR;
const somebody = (id: string, name: string, home: string) => ({ ...RESIDENTS[1]!, id, name, home, work: home, wakes: 0, sleeps: 24, look: { ...RESIDENTS[1]!.look, id } });
const town = runTown(openTown(), AT_NOON, [["ann", "Ann", "plot-1-0"], ["ben", "Ben", "plot-1-1"]].map(([id, name, home], i): TownEvent => ({ id: `in-${id}`, at: AT_NOON - 700 + i, kind: "arrival", resident: somebody(id!, name!, home!) })));
interface Player { readonly company: ReturnType<typeof createCompany>; readonly said: { at: number; footing: Footing }[] }
let clock = AT_NOON;
const player = (own: string): Player => {
  const said: { at: number; footing: Footing }[] = [];
  const company = createCompany({ page: own, tell: async (footing) => { said.push({ at: clock, footing }); }, keep: () => {} });
  company.setOwn(own);
  company.setWatchers(2);
  return { company, said };
};
const row = (who: string, { at, footing }: { at: number; footing: Footing }): KnownFooting => ({ who, page: who, at, ...footing });
const settle = () => new Promise((done) => setImmediate(done));

/** Ann walks in curves for ten seconds and stands about for some more, and Ben, who stands that many metres off, sees it. */
const watched = async (metresOff: number, { watchers = 2, stands = 2, isSparing = false, many = 2, late = 0.12 } = {}) => {
  clock = AT_NOON;
  const [ann, ben] = [player("ann"), player("ben")];
  ann.company.setWatchers(watchers);
  ann.company.setSparing(isSparing);
  let [furthest, fastest] = [0, 0];
  let before: { x: number; z: number } | undefined;
  for (let i = 0; i < 60 * (10 + stands); i++) {
    clock += DT;
    const into = i * DT;
    const wish = into < 10 ? { x: Math.sin(into * 0.9), z: Math.cos(into * 0.9), runs: into > 5 } : undefined;
    const from = ann.company.ownSpot();
    if (from && i % 600 === 1) ann.company.learn(Array.from({ length: many - 1 }, (_, one) => ({ who: one ? `ben-${one}` : "ben", page: "ben", at: clock, x: from.x + -metresOff, z: from.z, vx: 0, vz: 0, heading: 0, left: 0 })));
    ann.company.next({ town, time: clock, seconds: DT, wish });
    await settle();
    const heard = ann.said.findLast(({ at }) => at < clock - late);
    if (heard) ben.company.learn([row("ann", heard)]);
    const seen = ben.company.next({ town, time: clock, seconds: DT }).strollers.get("ann");
    if (!seen || into < 1) { before = seen; continue; }
    const real = ann.company.ownSpot()!;
    furthest = Math.max(furthest, Math.hypot(seen.x - real.x, seen.z - real.z));
    if (before) fastest = Math.max(fastest, Math.hypot(seen.x - before.x, seen.z - before.z) / DT);
    before = seen;
  }
  const real = ann.company.ownSpot()!;
  return { furthest, fastest, told: ann.said.length, endsOff: Math.hypot(before!.x - real.x, before!.z - real.z) };
};
test("somebody close by is seen to walk where they walk, softly and close behind", async () => {
  const { furthest, fastest, told, endsOff } = await watched(5);
  assert.ok(furthest < 1.6, `${furthest.toFixed(2)} m off`);
  assert.ok(fastest < 11, `${fastest.toFixed(1)} m/s`);
  assert.ok(told < 12 * 5, `told ${told} times`);
  assert.ok(endsOff < 0.4, "they stopped somewhere else");
});
test("whoever is only seen by onlookers is heard of less often, and still walks softly", async () => {
  const [near, far] = [await watched(5), await watched(90, { watchers: 3 })];
  assert.ok(far.told < near.told * 0.7, `told ${far.told} times, and ${near.told} close by`);
  assert.ok(far.furthest < 3.5, `${far.furthest.toFixed(2)} m off`);
  assert.ok(far.fastest < 11, `${far.fastest.toFixed(1)} m/s`);
  assert.ok(far.endsOff < 0.4, "they stopped somewhere else");
});
test("with nobody near to see it hardly anything is told, but in the end where they are", async () => {
  const { told, endsOff } = await watched(90, { stands: 10 });
  assert.ok(told <= 4, `told ${told} times`);
  assert.ok(endsOff < 0.4, "they stopped somewhere else");
});
test("a town that has to be sparing hears of people every ten seconds at most", async () => {
  const { told, endsOff } = await watched(5, { stands: 12, isSparing: true });
  assert.ok(told <= 4, `told ${told} times`);
  assert.ok(endsOff < 0.4, "they stopped somewhere else");
});
test("the more there are in one place, the less each of them tells", async () => {
  /** What everybody tells and is told. A crowd asks instead. */
  const callsAmong = async (many: number) => { const { told } = await watched(5, { many }); return many < CROWD.from ? told * many * (many + 1) : (told + 12 / CROWD.heardEvery) * many; };
  const [seven, ten, twenty] = [await callsAmong(7), await callsAmong(10), await callsAmong(20)];
  assert.ok(ten < seven * 1.2 && twenty < seven * 2.4, `${seven} calls among seven, ${ten} among ten, ${twenty} among twenty`);
});
test("in a crowd, somebody who is heard of a second late is still seen to walk and not to jump", async () => {
  const { fastest, endsOff } = await watched(5, { many: 20, late: CROWD.heardEvery, stands: 5 });
  assert.ok(fastest < 14, `${fastest.toFixed(1)} m a second`);
  assert.ok(endsOff < 0.4, "they stopped somewhere else");
});
test("whoever stands about is hardly heard of, and whoever is not heard of at all is gone", async () => {
  clock = AT_NOON;
  const [ann, ben] = [player("ann"), player("ben")];
  for (let i = 0; i < 60 * 60; i++) { clock += DT; ann.company.next({ town, time: clock, seconds: DT }); if (i % 60 === 0) await settle(); }
  assert.ok(ann.said.length <= 3, `${ann.said.length}`);
  ben.company.learn([row("ann", ann.said.at(-1)!)]);
  assert.deepEqual(ben.company.others(clock), ["ann"]);
  assert.deepEqual(ben.company.others(clock + GONE_AFTER * 2), []);
});
test("they walk up to somebody, even if that one walks on, and turn to them", async () => {
  clock = AT_NOON;
  const ann = player("ann");
  const ben: KnownFooting = { who: "ben", page: "b", at: clock, x: 20, z: 3, vx: 1, vz: 0, heading: Math.PI / 2, left: 0 };
  ann.company.learn([ben]);
  ann.company.next({ town, time: clock, seconds: DT });
  let answer: boolean | undefined;
  void ann.company.approach({ to: () => ann.company.spotOf("ben"), near: BESIDE, who: "ben" }, clock).then((is) => { answer = is; });
  for (let i = 0; i < 60 * 40 && answer === undefined; i++) {
    clock += DT;
    if (i % 60 === 0) ann.company.learn([{ ...ben, ...expectedAt(ben, Math.min(4, clock - ben.at)), at: clock, ...(clock - ben.at > 4 && { vx: 0 }) }]);
    ann.company.next({ town, time: clock, seconds: DT });
    await settle();
  }
  assert.equal(answer, true);
  const [a, b] = [ann.company.ownSpot()!, ann.company.spotOf("ben")!];
  assert.ok(Math.hypot(a.x - b.x, a.z - b.z) < BESIDE + 0.1);
});
test("a key calls off what they were on their way to do", async () => {
  clock = AT_NOON;
  const ann = player("ann");
  ann.company.next({ town, time: clock, seconds: DT });
  const going = ann.company.approach({ to: () => ({ x: 60, z: 3 }), near: AT }, clock);
  ann.company.next({ town, time: clock + 0.1, seconds: 0.1 });
  ann.company.next({ town, time: clock + 0.2, seconds: 0.1, wish: { x: 1, z: 0, runs: false } });
  assert.equal(await going, false);
});
test("a scene takes along whoever is there for it, and lets go of whoever walks out", () => {
  const ann = player("ann");
  const [x, z] = [30, 2];
  const begun: TownState = runTown(town, AT_NOON + 1, [{ id: "bow", at: AT_NOON + 0.5, kind: "order", who: "ann", order: { do: "deed", deed: "bow" }, stood: [{ who: "ann", x, z, left: AT_NOON + 0.5 }] }]);
  const scene = begun.log.find(({ by }) => by === "ann")!;
  assert.ok(scene && scene.from < AT_NOON + 2 && Math.abs(scene.x - x) < 2 && Math.abs((scene.z ?? 0) - z) < 1, JSON.stringify(scene && [scene.from - AT_NOON, scene.x, scene.z]));
  ann.company.learn([{ who: "ann", page: "ann", at: AT_NOON, ...onMap(x, z), vx: 0, vz: 0, heading: 0, left: 0 }]);
  const seen = (time: number, wish?: { x: number; z: number; runs: boolean }) => ann.company.next({ town: begun, time, seconds: 0.05, wish });
  assert.ok(seen(scene.from - 0.3).strollers.has("ann"));
  assert.ok(!seen(scene.from + 0.1).strollers.has("ann"), "the scene goes on without them");
  assert.ok(seen(scene.from + 0.4, { x: 1, z: 0, runs: false }).strollers.has("ann"), "they can not walk out");
  assert.equal(seen(scene.from + 0.5).scenes.some(({ id }) => id === scene.id), false);
});
test("two people who stand in the same place make room for each other, and then stand still", async () => {
  clock = AT_NOON;
  const [ann, ben] = [player("ann"), player("ben")];
  const pages = [["ann", ann, ben], ["ben", ben, ann]] as const;
  for (const [id, one] of pages) one.company.learn([{ who: id, page: "before", at: clock - 1, x: 20, z: 3, vx: 0, vz: 0, heading: 0, left: 0 }]);
  for (const [, one] of pages) { one.company.next({ town, time: clock, seconds: DT }); one.company.gesture("hello", clock); }
  for (let i = 0; i < 60 * 6; i++) {
    clock += DT;
    for (const [id, one, other] of pages) { one.company.next({ town, time: clock, seconds: DT }); await settle(); const heard = one.said.at(-1); if (heard) other.company.learn([row(id, heard)]); }
  }
  const between = () => { const [a, b] = [ann.company.ownSpot()!, ben.company.ownSpot()!]; return Math.hypot(a.x - b.x, a.z - b.z); };
  const now = between();
  assert.ok(now > 0.5 && now < 1.5, `${now.toFixed(2)} m apart`);
  const told = ann.said.length;
  for (let i = 0; i < 60 * 5; i++) { clock += DT; for (const [, one] of pages) one.company.next({ town, time: clock, seconds: DT }); await settle(); }
  assert.ok(Math.abs(between() - now) < 0.1 && ann.said.length - told <= 1);
});

test("whoever comes by a friend's link starts right beside them, wherever they have walked to", () => {
  const ben = player("ben");
  ben.company.next({ town, time: AT_NOON, seconds: DT });
  const home = ben.company.ownSpot()!;
  ben.company.learn([row("ann", { at: AT_NOON, footing: { x: home.x + 40, z: home.z, vx: 0, vz: 0, heading: 0, left: AT_NOON } })]);
  ben.company.next({ town, time: AT_NOON + DT, seconds: DT });
  const friend = ben.company.spotOf("ann")!;
  assert.equal(ben.company.appearBeside("nobody", AT_NOON + DT), false);
  assert.ok(ben.company.appearBeside("ann", AT_NOON + DT));
  const spot = ben.company.ownSpot()!;
  assert.ok(Math.hypot(spot.x - friend.x, spot.z - friend.z) < 2 * BESIDE);
});
test("whoever goes down the slide sits all the way, for themselves and for whoever sees them", async () => {
  clock = AT_NOON;
  const [ann, ben] = [player("ann"), player("ben")];
  ann.company.next({ town, time: clock, seconds: DT });
  ann.company.appearAt({ x: -47.6, z: -55.2 }, clock);
  const [own, seen]: { isSliding: boolean; since: number }[][] = [[], []];
  let furthest = 0;
  for (let i = 0; i < 60 * 7; i++) {
    clock += DT;
    const mine = ann.company.next({ town, time: clock, seconds: DT, wish: i < 48 ? { x: 1, z: 0, runs: false } : undefined }).strollers.get("ann")!;
    await settle();
    const heard = ann.said.findLast(({ at }) => at < clock - 0.12);
    if (heard) ben.company.learn([row("ann", heard)]);
    const theirs = ben.company.next({ town, time: clock, seconds: DT }).strollers.get("ann");
    own!.push({ isSliding: mine.isSliding ?? false, since: mine.since });
    if (!theirs) continue;
    seen!.push({ isSliding: theirs.isSliding ?? false, since: theirs.since });
    if (i > 60) furthest = Math.max(furthest, Math.hypot(theirs.x - mine.x, theirs.z - mine.z));
  }
  for (const pictures of [own!, seen!]) {
    assert.equal(pictures.filter(({ isSliding }, i) => isSliding !== (pictures[i - 1]?.isSliding ?? false)).length, 2, "they get up on the way");
    assert.ok(Math.max(...pictures.filter(({ isSliding }) => isSliding).map(({ since }) => since)) > 2.5, "they never get to sit down");
  }
  assert.ok(furthest < 3, `${furthest.toFixed(1)} m off`);
});
test("whoever is taken somewhere waits when they had better, and goes on from the end of the slide", async () => {
  const [top, foot] = [{ x: -42, z: -55.9 }, { x: -55.9, z: -23.4 }];
  const { company } = player("ann");
  const waitsUntil = AT_NOON + 4;
  let [hasSlid, isThere]: [boolean, boolean | undefined] = [false, undefined];
  clock = AT_NOON;
  company.next({ town, time: clock, seconds: DT });
  const from = company.ownSpot()!;
  void company.approach({ to: () => (hasSlid ? foot : top), near: AT, waits: () => clock < waitsUntil }, clock).then((done) => { isThere = done; });
  while (isThere === undefined && clock < AT_NOON + 150) {
    clock += DT;
    company.next({ town, time: clock, seconds: DT });
    await settle();
    const at = company.ownSpot()!;
    if (clock < waitsUntil) assert.ok(Math.hypot(at.x - from.x, at.z - from.z) < 0.5, "they did not wait");
    hasSlid ||= Math.hypot(at.x - top.x, at.z - top.z) < 1.7;
  }
  const at = company.ownSpot()!;
  assert.ok(hasSlid && isThere && Math.hypot(at.x - foot.x, at.z - foot.z) <= AT, `${isThere}, at ${at.x.toFixed(1)} ${at.z.toFixed(1)}`);
});
