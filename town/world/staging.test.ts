import assert from "node:assert/strict";
import { test } from "node:test";
import type { Pose } from "../../render/src/pose.ts";
import type { Thing } from "../../render/src/story-spec.ts";
import { HOUR } from "../src/clock.ts";
import { DEEDS } from "../src/deeds.ts";
import { createHistory } from "../src/history.ts";
import { lifeOf } from "../src/lives.ts";
import { lookFrom } from "../src/look.ts";
import { RESIDENTS, type Resident } from "../src/residents.ts";
import { BURSTS, cuesOf, GAITS, lengthOf, WAYS, WEATHERS, type Step } from "../src/script.ts";
import { LENGTH, plotX, STRIDE } from "../src/street.ts";
import { everybodyIn, openTown, runTown, scenesAt, type Scene, type TownState } from "../src/town.ts";
import { createDirector } from "./directing.ts";
import { lastsFor, particlesOf } from "./effects.ts";
import { laidOut } from "./labels.ts";
import { onMap, onRoad, streetZ } from "./map.ts";
import { placesIn, stage } from "./staging.ts";

const START = 15 * HOUR;
const CAST = ["kevin", "odile", "gus", "dot"] as const;
const SPOTS = [[-0.8, 0.15], [0.8, 0], [-1.7, -0.7], [1.75, -0.6]] as const;
const CAKE: Thing = { id: "cake", base: "cake", color: "natural", text: "", pieces: [] };
const ALIEN = lookFrom({ id: "zorp", species: "alien", madeOf: "", height: 1, skin: "green", hair: "none", hairColor: "black", outfit: "plain", top: "purple", legs: "navy", hat: "none", face: "none", accent: "yellow" });
const FRAME = 1 / 60;
const playedAs = (steps: readonly Step[], x = 30): { readonly town: TownState; readonly scene: Scene } => {
  const scene: Scene = { id: `scene-at-${x}`, from: START, until: START + lengthOf(steps), title: "A test", x, form: "idea", script: { cast: CAST, things: [CAKE], newcomers: [ALIEN], steps }, told: "", whispers: [], because: [], feelings: [], keeps: [], settles: [], byViewer: true };
  const visits = CAST.map((who, i) => { const at = { x: x + SPOTS[i]![0], z: SPOTS[i]![1], inside: false }; return { who, leaves: START - 5, from: at, arrives: START - 1, at, until: scene.until }; });
  return { scene, town: { ...openTown(), time: START, log: [scene], visits } };
};
const seen = (town: TownState, time: number) => { const scenes = scenesAt(town, time); return stage(town, time, placesIn(town, time, scenes), scenes, () => true); };
const MOVES: readonly (readonly Step[])[] = [
  ...GAITS.map((gait) => WAYS.map((to, i): Step => ({ kind: "move", who: CAST[i % 4]!, to, gait }))),
  GAITS.map((gait, i): Step => ({ kind: "move", who: CAST[i % 4]!, to: CAST[(i + 1) % 4]!, gait })),
  [{ kind: "arrive", who: "zorp" }, { kind: "move", who: "zorp", to: "cake", gait: "run" }, { kind: "move", who: "kevin", to: "round", gait: "run" }, { kind: "move", who: "odile", to: "round", gait: "hop" }, { kind: "act", who: "gus", action: "fall-over", mood: "shocked" }, { kind: "leave", who: "zorp" }, { kind: "leave", who: "dot" }],
];

test("a spot on any street leads back to the same spot on the road", () => {
  for (const stretch of [0, 1, 2, 5]) for (const along of [3, LENGTH / 2, LENGTH - 3]) {
    const road = stretch * STRIDE + along;
    const { x, z } = onMap(road);
    assert.ok(Math.abs(onRoad(x, z, 8) - road) < 1e-6, `${road} came back as ${onRoad(x, z, 8)}`);
  }
});
test("the plots of a street all lie on that street", () => {
  for (const stretch of [1, 2, 3]) for (let number = 0; number < 12; number++) {
    const { x, z, isOnCorner } = onMap(plotX({ stretch, number }));
    assert.equal(isOnCorner, false);
    assert.equal(z, streetZ(stretch));
    assert.ok(x > -3 && x < LENGTH + 3);
  }
});
test("people who are only passing do not stand inside anybody", () => {
  let [checked, played] = [0, 0];
  for (let time = 15 * HOUR; time < 18 * HOUR; time += 197) {
    const town = runTown(openTown(), time, []);
    const scenes = scenesAt(town, time);
    const acting = new Set(scenes.flatMap(({ script }) => script.cast));
    played += scenes.length;
    const { people } = stage(town, time, placesIn(town, time, scenes), scenes, () => true);
    for (const one of people) for (const other of people) {
      if (one.key >= other.key || (acting.has(one.id) && acting.has(other.id))) continue;
      checked++;
      assert.ok(Math.hypot(one.pose.x - other.pose.x, one.pose.z - other.pose.z) > 0.25, `${one.id} and ${other.id} at ${time}`);
    }
  }
  assert.ok(checked > 100 && played > 20);
});
test("looking ahead tells what then happens, and changes nothing now", () => {
  const history = createHistory();
  const now = 16 * HOUR;
  const before = history.at(now);
  const foreseen = history.ahead(now, now + 600).log.filter(({ from }) => from > now).map(({ id }) => id);
  assert.deepEqual(history.at(now), before);
  assert.ok(foreseen.length > 3);
  const later = new Set(history.at(now + 600).log.map(({ id }) => id));
  assert.ok(foreseen.every((id) => later.has(id)));
});

test("nobody jumps from one place to another within a scene, or into and out of it", () => {
  /** Whoever rolls or flies turns about their middle, so that is what has to move smoothly. */
  const middleOf = ({ x, z, yaw, lean, size }: Pose) => { const out = Math.sin(lean) * 0.75 * size; return { x: x + Math.sin(yaw) * out, z: z + Math.cos(yaw) * out }; };
  for (const steps of MOVES) {
    const { town, scene } = playedAs(steps);
    let before = new Map<string, { readonly x: number; readonly z: number }>();
    for (let time = scene.from - 4; time < scene.until + 4; time += FRAME) {
      const now = new Map(seen(town, time).people.filter(({ id }) => CAST.some((who) => who === id) || id === "zorp").map(({ key, pose }) => [key, middleOf(pose)]));
      for (const [key, { x, z }] of now) {
        const last = before.get(key);
        if (last) assert.ok(Math.hypot(x - last.x, z - last.z) < 18 * FRAME, `${key} went ${Math.hypot(x - last.x, z - last.z).toFixed(2)} m in one picture, ${(time - scene.from).toFixed(2)} s into ${JSON.stringify(steps)}`);
      }
      before = now;
    }
  }
});
test("nobody in a scene stands inside anybody else", () => {
  for (const steps of MOVES) {
    const { town, scene } = playedAs(steps);
    for (let time = scene.from; time < scene.until + 3; time += 0.05) {
      const { people } = seen(town, time);
      for (const one of people) for (const other of people) {
        if (one.key >= other.key || Math.abs(one.pose.y - other.pose.y) > 1) continue;
        const apart = Math.hypot(one.pose.x - other.pose.x, one.pose.z - other.pose.z);
        assert.ok(apart > 0.4, `${one.id} and ${other.id} are ${apart.toFixed(2)} m apart, ${(time - scene.from).toFixed(2)} s into ${JSON.stringify(steps)}`);
      }
    }
  }
});
test("whoever stands in front of a scene walks aside for it, and comes back", () => {
  const { town, scene } = playedAs([{ kind: "say", who: "kevin", text: "Down in front, please.", mood: "happy" }]);
  const [id] = everybodyIn(town).map((one) => one.id).filter((one) => !CAST.some((who) => who === one)) as [string];
  const at = { x: scene.x + 0.6, z: 4, inside: false };
  const crowded: TownState = { ...town, visits: [...town.visits, { who: id, leaves: START - 20, from: at, arrives: START - 19, at, until: scene.until + 20 }] };
  let last: { readonly x: number; readonly z: number } | undefined;
  for (let time = scene.from - 5; time < scene.until + 5; time += FRAME) {
    const { pose } = seen(crowded, time).people.find((one) => one.id === id)!;
    if (last) assert.ok(Math.hypot(pose.x - last.x, pose.z - last.z) < 4 * FRAME, `a jump ${(time - scene.from).toFixed(2)} s into it`);
    last = pose;
    if (time > scene.from && time < scene.until) assert.ok(Math.abs(pose.x - scene.x) > 3.5, `in the way ${(time - scene.from).toFixed(2)} s into it`);
  }
  assert.ok(Math.abs(last!.x - at.x) < 0.1);
});
test("clothes change in the middle of the turn, and stay changed until the scene is over", () => {
  const steps: readonly Step[] = [{ kind: "say", who: "odile", text: "Try this on.", mood: "happy" }, { kind: "wear", who: "kevin", change: { hat: "crown" } }, { kind: "say", who: "kevin", text: "I am king now.", mood: "proud" }];
  const { town, scene } = playedAs(steps);
  const { from, until } = cuesOf(steps)[1]!;
  const hatAt = (into: number) => seen(town, scene.from + into).people.find(({ id }) => id === "kevin")!.look.hat;
  const usual = everybodyIn(town).find(({ id }) => id === "kevin")!.look.hat;
  assert.notEqual(usual, "crown");
  assert.equal(hatAt(from - 0.05), usual);
  let changes = 0;
  for (let into = from - FRAME / 2; into < until; into += FRAME) if (hatAt(into) !== hatAt(into + FRAME)) { changes++; assert.ok(seen(town, scene.from + into + FRAME).effects.some(({ burst }) => burst === "poof"), "it changed without a cloud to hide it"); }
  assert.equal(changes, 1);
  for (let into = until; into < scene.until - scene.from; into += 0.1) assert.equal(hatAt(into), "crown");
});
test("every step can be staged", () => {
  const steps: readonly Step[] = [
    { kind: "arrive", who: "zorp" }, { kind: "say", who: "zorp", text: "Hello, street.", mood: "happy", action: "wave" }, { kind: "all", action: "cheer", mood: "happy" }, { kind: "thing", thing: "cake", motion: "drop-in" },
    { kind: "wear", who: "gus", change: { species: "frog" } }, { kind: "become", who: "gus", name: "Gustav", job: "frog" }, { kind: "change", who: "dot", effect: "size", level: 1, pileOf: "" }, { kind: "change", who: "odile", effect: "copies", level: 0.5, pileOf: "" },
    { kind: "paint", place: "bank", change: { wall: "#ff66aa" } }, { kind: "sky", sky: "sunset" }, ...WEATHERS.map((weather): Step => ({ kind: "weather", weather, of: weather === "things" ? "cake" : "" })), ...BURSTS.map((burst, i): Step => ({ kind: "burst", at: i % 2 ? "cake" : "kevin", burst })),
    { kind: "act", who: "kevin", action: "dance", mood: "happy" }, { kind: "leave", who: "zorp" },
  ];
  const { town, scene } = playedAs(steps);
  for (let time = scene.from; time < scene.until; time += 0.1) {
    const { people, things, effects } = seen(town, time);
    for (const { id, pose } of people) assert.ok([pose.x, pose.y, pose.z, pose.yaw, pose.lean, pose.roll, pose.size, pose.stretch, pose.crouch, ...pose.leftArm, ...pose.rightArm, ...pose.legs, ...pose.elbows].every(Number.isFinite), `${id} at ${time - scene.from}`);
    assert.ok(things.every(({ at }) => at.every(Number.isFinite)));
    assert.ok(effects.every(({ at, since }) => at.every(Number.isFinite) && Number.isFinite(since)));
  }
  for (const { step, from } of cuesOf(steps)) if (step.kind === "burst") assert.ok(seen(town, scene.from + from + 0.5).effects.some(({ burst }) => burst === step.burst), step.burst);
});
test("the same moment always looks the same", () => {
  const { town, scene } = playedAs([{ kind: "burst", at: "kevin", burst: "fireworks" }, { kind: "move", who: "gus", to: "round", gait: "run" }]);
  const pictures = () => { const { people, effects } = seen(town, scene.from + 1.7); return { poses: people.map(({ pose }) => pose), effects, particles: effects.map(particlesOf) }; };
  const first = pictures();
  assert.ok(first.effects.length > 0 && first.particles.some((all) => all.length > 5));
  seen(town, scene.from + 3);
  assert.deepEqual(pictures(), first);
});
test("every burst is over in the end", () => {
  for (const burst of BURSTS) {
    assert.ok(particlesOf({ key: "one", burst, at: [0, 0, 0], since: 0.3 }).length > 0, burst);
    assert.equal(particlesOf({ key: "one", burst, at: [0, 0, 0], since: lastsFor(burst) + 0.01 }).length, 0, burst);
  }
});
test("two scenes can be played next to each other", () => {
  const steps: readonly Step[] = [{ kind: "say", who: "kevin", text: "One of two.", mood: "happy" }];
  const one = playedAs(steps);
  const others = everybodyIn(one.town).map(({ id }) => id).filter((id) => !CAST.some((who) => who === id)).slice(0, 2);
  const second: Scene = { ...one.scene, id: "second", x: 44, script: { cast: others, things: [], newcomers: [], steps: [{ kind: "say", who: others[0]!, text: "Two of two.", mood: "happy" }] } };
  const town: TownState = { ...one.town, log: [one.scene, second], visits: [...one.town.visits, ...others.map((who, i) => { const at = { x: 43.2 + i * 1.6, z: 0, inside: false }; return { who, leaves: START - 5, from: at, arrives: START, at, until: second.until }; })] };
  assert.deepEqual(seen(town, START + 1.5).spoken.map(({ text }) => text).sort(), ["One of two.", "Two of two."]);
});
test("the camera sees every scene that goes on at once, and stays long enough to follow it", () => {
  const { scene } = playedAs(Array.from({ length: 30 }, (): Step => ({ kind: "all", action: "dance", mood: "happy" })));
  const scenes = [scene, { ...scene, id: "second", x: 50 }, { ...scene, id: "third", x: 60 }];
  const director = createDirector(false);
  const shown: { id: string; seconds: number }[] = [];
  for (let into = 0; into < 40; into += 0.1) { const { id } = director.choose(scenes, START + into)!; const last = shown.at(-1); if (last?.id === id) last.seconds += 0.1; else shown.push({ id, seconds: 0.1 }); }
  assert.equal(new Set(shown.slice(0, 3).map(({ id }) => id)).size, 3);
  assert.ok(shown.slice(0, -1).every(({ seconds }) => seconds > 7.5));
});
test("bubbles never lie over each other", () => {
  const area = { left: 12, right: 988, top: 12 };
  const wanted = [[480, 300], [520, 310], [500, 290], [610, 305], [390, 320]].map(([x, y], i) => ({ x: x!, y: y!, width: 180 + i * 12, height: 64 + (i % 2) * 22 }));
  const boxes = laidOut(wanted, area, []).map(({ x, y }, i) => ({ left: x - wanted[i]!.width / 2, right: x + wanted[i]!.width / 2, top: y - wanted[i]!.height, bottom: y }));
  boxes.forEach((a, i) => {
    assert.ok(a.left >= area.left && a.right <= area.right && a.top >= area.top);
    boxes.slice(i + 1).forEach((b) => assert.ok(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top, "two bubbles overlap"));
  });
});
test("a bubble does not hide a face next to the one who speaks", () => {
  const face = { left: 560, right: 640, top: 290, bottom: 370 };
  const [place] = laidOut([{ x: 480, y: 330, width: 260, height: 64 }], { left: 12, right: 988, top: 12 }, [face]);
  assert.ok(place!.x + 130 <= face.left || place!.y <= face.top);
});
test("the camera goes to one's own idea at once, and stays until it is over", () => {
  const { scene } = playedAs(Array.from({ length: 30 }, (): Step => ({ kind: "all", action: "dance", mood: "happy" })));
  const own = { ...scene, id: "own", x: 60, by: "me", byViewer: true, from: scene.from + 2 };
  const [others, director] = [[scene, { ...scene, id: "second", x: 50, by: "you", byViewer: true }], createDirector(false)];
  assert.notEqual(director.choose(others, START + 1, "me")?.id, "own");
  for (let into = 2; into < 40; into += 0.5) assert.equal(director.choose([...others, own], START + into, "me")?.id, "own");
});
test("every deed can be watched until everybody has gone their way again", () => {
  const at = 13.2 * HOUR;
  const bea: Resident = { ...RESIDENTS[1]!, id: "bea", name: "Bea", look: { ...RESIDENTS[1]!.look, id: "bea" }, home: "plot-1-3", work: "plot-1-3" };
  const begun = runTown(openTown(), at + 90, [{ id: "in", at, kind: "arrival", resident: bea }]);
  const rich: TownState = { ...begun, lives: { bea: { ...lifeOf(begun, "bea"), coins: 50 } } };
  for (const { id, needs } of DEEDS) {
    let town = runTown(rich, at + 91.5, [{ id: "told", at: at + 91, kind: "order", who: "bea", order: { do: "deed", deed: id, always: false, ...(needs === "somebody" && { other: "gus" }) } }]);
    const { until } = town.log.find((scene) => scene.id === "told")!;
    /** The page only ever has the town as it is at that moment. */
    for (let time = town.time; time < until + 4; time += 0.4) {
      town = runTown(town, time, []);
      const { people } = seen(town, time);
      for (const { id: who, pose } of people) assert.ok(Object.values(pose).flat().every((one) => typeof one !== "number" || Number.isFinite(one)), `${id}: ${who} is nowhere after ${time - until} s`);
      assert.equal(new Set(people.map(({ key }) => key)).size, people.length, `${id}: somebody is there twice`);
    }
  }
});
test("nobody is in two places on an ordinary evening", () => {
  let town = runTown(openTown(), 17 * HOUR, []);
  for (let time = town.time; time < 23 * HOUR; time += 11) {
    town = runTown(town, time, []);
    const changed = new Set(town.log.filter(({ until }) => until + 4 > time).flatMap(({ script }) => script.steps.flatMap((step) => (step.kind === "change" ? [step.who] : []))));
    const seenNow = seen(town, time).people.map(({ id }) => id).filter((id) => !changed.has(id));
    assert.equal(new Set(seenNow).size, seenNow.length, `at ${time}: ${seenNow.filter((id, i) => seenNow.indexOf(id) !== i).join()}`);
  }
});
test("what was left behind makes room for whatever is played there next, and comes back", () => {
  const { town, scene } = playedAs([{ kind: "say", who: "kevin", text: "Mind the cake.", mood: "happy" }]);
  const littered: TownState = { ...town, relics: [{ thing: CAKE, x: scene.x, since: scene.from - 60, scene: "before" }] };
  const isThere = (time: number) => seen(littered, time).things.some(({ key }) => key.startsWith("relic-before"));
  assert.deepEqual([scene.from - 30, scene.from + 0.5, scene.until + 30].map(isThere), [true, false, true]);
});
