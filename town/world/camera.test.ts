import assert from "node:assert/strict";
import { test } from "node:test";
import { HOUR } from "../src/clock.ts";
import { mountainHeight, NIGHTCAP } from "../src/mountain.ts";
import { groundOf, PLACES } from "../src/places.ts";
import { lengthOf, type Step } from "../src/script.ts";
import { OUTSKIRTS } from "../src/street.ts";
import { runTown, openTown, scenesAt, type Scene } from "../src/town.ts";
import { createCamera, createFollower, groundSeen, holding, onTheWay, tripBetween, type Aim, type View, type Watching } from "./camera.ts";
import { meantBy } from "./controls.ts";
import { createDirector } from "./directing.ts";
import { mapOf, onMap } from "./map.ts";
import { placesIn, stage } from "./staging.ts";
import { createSteering } from "./steering.ts";

const VIEW: View = { width: 1440, height: 900, covered: { right: 0, bottom: 0, top: 0 }, streets: 4, ground: 0, downwards: 0 };
const AIM: Aim = { x: 30, y: 1.6, z: -2, yaw: 0.4, pitch: 0.5, distance: 26 };
const FRAME = 1 / 60;
const isClose = (a: number, b: number, by = 1e-6) => assert.ok(Math.abs(a - b) < by, `${a} is not ${b}`);
const steered = () => {
  const camera = createCamera();
  camera.resize(1440, 900);
  camera.keepWithin(4);
  const told: Watching[] = [];
  const steering = createSteering(camera, { still: false, onWatching: (watching) => told.push(watching) });
  steering.goTo({ x: 30, z: -2 }, 26);
  for (let i = 0; i < 240; i++) steering.glide(FRAME);
  return { camera, steering, told };
};
/** The ground at a spot, as the camera shows it. */
const under = ({ now, covered }: ReturnType<typeof createCamera>, spot: { x: number; y: number }) => groundSeen(spot, now(), { ...VIEW, covered: covered() });

test("the middle of the picture shows what is looked at", () => {
  const { x, z } = groundSeen({ x: 0.5, y: 0.5 }, { ...AIM, y: 0 }, VIEW);
  isClose(x, AIM.x); isClose(z, AIM.z);
});
test("a piece of ground can be held anywhere in the picture", () => {
  for (const spot of [{ x: 0.2, y: 0.8 }, { x: 0.9, y: 0.5 }, { x: 0.5, y: 0.35 }]) {
    const { x, z } = groundSeen(spot, holding(AIM, { x: 12, z: -20 }, spot, VIEW), VIEW);
    isClose(x, 12, 1e-3); isClose(z, -20, 1e-3);
  }
});
test("the ground stays under a finger that drags it", () => {
  const { camera, steering } = steered();
  const ground = under(camera, { x: 0.5, y: 0.6 });
  steering.hand.touch();
  steering.hand.drag({ x: 0.5, y: 0.6 }, { x: 0.55, y: 0.62 });
  steering.hand.drag({ x: 0.55, y: 0.62 }, { x: 0.4, y: 0.7 });
  steering.glide(FRAME);
  const { x, z } = under(camera, { x: 0.4, y: 0.7 });
  isClose(x, ground.x, 1e-3); isClose(z, ground.z, 1e-3);
});
test("the ground stays between two fingers, however many of their movements come before the next picture", () => {
  const { camera, steering } = steered();
  const ground = under(camera, { x: 0.4, y: 0.6 });
  for (let i = 0; i < 8; i++) steering.hand.pinch(0.95, 0.03, { x: 0.4 + i * 0.01, y: 0.6 }, { x: 0.41 + i * 0.01, y: 0.6 });
  for (let i = 0; i < 90; i++) steering.glide(FRAME);
  const { x, z } = under(camera, { x: 0.48, y: 0.6 });
  isClose(x, ground.x, 0.02); isClose(z, ground.z, 0.02);
});
test("a throw goes on softly and comes to rest", (t) => {
  let clock = 0;
  t.mock.method(performance, "now", () => clock);
  const { camera, steering } = steered();
  steering.hand.touch();
  for (let i = 0; i < 6; i++) { steering.hand.drag({ x: 0.5 + i * 0.01, y: 0.6 }, { x: 0.51 + i * 0.01, y: 0.6 }); clock += 8; }
  steering.hand.letGo();
  const gone: number[] = [];
  for (let i = 0; i < 240; i++) { const { x } = camera.now(); steering.glide(FRAME); gone.push(Math.abs(camera.now().x - x)); }
  assert.ok(gone[0]! > 0);
  gone.slice(1).forEach((by, i) => assert.ok(by <= gone[i]! + 1e-9, "it became faster by itself"));
  assert.equal(gone.at(-1), 0);
});
test("a trip starts and ends exactly where it should", () => {
  const to = { ...AIM, x: -20, z: -50, distance: 9, yaw: -0.3 };
  const trip = tripBetween(AIM, to);
  for (const [share, end] of [[0, AIM], [1, to]] as const) for (const key of ["x", "z", "yaw", "pitch", "distance"] as const) isClose(onTheWay(AIM, to, share, trip)[key], end[key]);
});
/** Everything about a view of somebody that changes while they walk. */
const following = () => {
  const follower = createFollower();
  follower.begin(0);
  let [yaw, x, z] = [0, 0, 0];
  return {
    follower, yaw: () => yaw,
    walk: (seconds: number, way: { readonly x: number; readonly z: number }, more: { readonly curves?: number; readonly isClear?: () => boolean } = {}) => Array.from({ length: Math.round(seconds / FRAME) }, () => {
      [x, z] = [x + way.x * FRAME, z + way.z * FRAME];
      yaw = follower.next({ at: { x, z }, height: 1.6, isWalking: true, isFlying: false, curves: more.curves }, { frame: { up: 0.3, across: 0.5 }, yaw, pitch: 0.32, seconds: FRAME, still: false, eagerness: 4, isClear: more.isClear }).yaw!;
      return yaw;
    }),
  };
};
test("the view comes round softly behind whoever walks by themselves", () => {
  const seen = following();
  const turns = seen.walk(8, { x: 1.4, z: 0 });
  assert.ok(Math.abs(seen.yaw() + Math.PI / 2) < 0.2, `${seen.yaw()}`);
  turns.slice(2).forEach((one, i) => assert.ok(Math.abs(one - 2 * turns[i + 1]! + turns[i]!) < 1e-3, "a jerk"));
});
test("straight on stays straight on, and only going round turns the view of whoever is on the keys", () => {
  const seen = following();
  seen.walk(4, { x: 3, z: 0 }, { curves: 0 });
  assert.equal(seen.yaw(), 0);
  seen.walk(1, { x: 2, z: -2 }, { curves: 0.7 });
  assert.ok(seen.yaw() < -0.4 && seen.yaw() > -1.2, `${seen.yaw()}`);
});
test("in a race the street is seen from the front, however somebody runs and wherever the view was", () => {
  for (const from of [2.8, -1.4]) {
    const follower = createFollower();
    follower.begin(0);
    let [yaw, x] = [from, 0];
    for (let i = 0; i < 3 / FRAME; i++) yaw = follower.next({ at: { x: (x += 6 * FRAME), z: 0 }, height: 1.6, isWalking: true, isFlying: false, curves: 0.7, keptAt: 0 }, { frame: { up: 0.3, across: 0.5 }, yaw, pitch: 0.32, seconds: FRAME, still: false, eagerness: 4 }).yaw!;
    assert.ok(Math.abs(Math.sin(yaw / 2)) < 0.02, `${yaw}`);
  }
});
test("the view does not turn into a house", () => {
  const seen = following();
  let isAtStart = true;
  seen.walk(4, { x: 1.4, z: 0 }, { isClear: () => { isAtStart = !isAtStart; return isAtStart; } });
  assert.ok(Math.abs(seen.yaw()) < 0.05, `${seen.yaw()}`);
});
test("with somebody else, the view goes to where neither hides the other, and not into a house", () => {
  const follower = createFollower();
  follower.begin(0);
  const watch = (from: number, beside: { x: number; z: number }, isClear: (at: { z: number }) => boolean) => { let yaw = from; for (let i = 0; i < 300; i++) yaw = follower.next({ at: { x: 0, z: 0 }, height: 1.6, isWalking: false, isFlying: false, beside }, { frame: { up: 0.3, across: 0.5 }, yaw, pitch: 0.32, seconds: FRAME, still: false, eagerness: 4, isClear }).yaw!; return yaw; };
  assert.ok(Math.abs(Math.sin(watch(1.3, { x: 1.3, z: 0 }, () => true))) < 0.5);
  assert.ok(Math.cos(watch(2.2, { x: 1.3, z: 0 }, ({ z }) => z > -2)) > 0.8, "behind the houses");
});
test("whatever talks to somebody from where it stands is seen over their shoulder", () => {
  for (const from of [-2.6, -1.2, 0, 0.5, 1.6, 3]) {
    const follower = createFollower();
    follower.begin(0);
    let yaw = from;
    for (let i = 0; i < 400; i++) yaw = follower.next({ at: { x: 0, z: 0 }, height: 1.6, isWalking: false, isFlying: false, beside: { x: 0, z: -2, talks: true } }, { frame: { up: 0.3, across: 0.5 }, yaw, pitch: 0.32, seconds: FRAME, still: false, eagerness: 4 }).yaw!;
    const off = Math.abs(Math.atan2(Math.sin(yaw), Math.cos(yaw)));
    assert.ok(off > 0.25 && off < 1.05, `${off} from ${from}`);
  }
});
test("a view that a hand has chosen is left alone for a while", () => {
  const seen = following();
  seen.walk(4, { x: 1.4, z: 0 });
  seen.follower.choose(false);
  const chosen = seen.yaw();
  seen.walk(2, { x: 1.4, z: 0 });
  assert.ok(Math.abs(seen.yaw() - chosen) < 0.3);
});
test("a hand takes over from the director, and going round somebody keeps following them", () => {
  const { steering, told } = steered();
  steering.watch({ kind: "action" });
  steering.film({ aim: AIM, eagerness: 2 }, FRAME);
  steering.hand.drag({ x: 0.5, y: 0.5 }, { x: 0.52, y: 0.5 });
  assert.equal(steering.watching().kind, "free");
  steering.watch({ kind: "person", who: "dot" });
  steering.hand.turn(0.2, 0.1);
  steering.zoom(0.8);
  assert.deepEqual(steering.watching(), { kind: "person", who: "dot" });
  assert.deepEqual(told.map(({ kind }) => kind), ["free", "action", "free", "person"]);
});
test("no view reaches past the town", () => {
  const { camera, steering } = steered();
  for (const [x, z] of [[-500, 0], [500, 0], [0, -500], [0, 500]] as const) for (const distance of [5, 40, 9999]) {
    steering.goTo({ x, z }, distance);
    for (let i = 0; i < 200; i++) steering.glide(FRAME);
    const now = camera.now();
    assert.ok(now.x > OUTSKIRTS.woods.x - 15 && now.x < OUTSKIRTS.point.x + 15 && now.z > -65 && now.z < 38 && now.distance < 250, JSON.stringify(now));
  }
});
test("two fingers either turn the view or pinch it, once that is clear", () => {
  const first = { a: { x: 100, y: 100 }, b: { x: 200, y: 100 } };
  assert.equal(meantBy(first, { a: { x: 103, y: 101 }, b: { x: 204, y: 101 } }), undefined);
  assert.equal(meantBy(first, { a: { x: 130, y: 105 }, b: { x: 231, y: 104 } }), "turn");
  assert.equal(meantBy(first, { a: { x: 85, y: 100 }, b: { x: 216, y: 100 } }), "pinch");
  assert.equal(meantBy(first, { a: { x: 105, y: 70 }, b: { x: 195, y: 130 } }), "pinch");
});
test("the director always knows where to look", () => {
  const director = createDirector(false);
  let filmed = 0;
  for (let time = 9 * HOUR; time < 21 * HOUR; time += 313) {
    const town = runTown(openTown(), time, []);
    const scenes = scenesAt(town, time);
    const { people, things } = stage(town, time, placesIn(town, time, scenes), scenes, () => true);
    for (const scene of scenes) {
      const { aim } = director.film({ scene, middle: onMap(scene.x, scene.z), time, people, things, frame: { up: 0.3, across: 0.5 } });
      assert.ok(Object.values(aim).every(Number.isFinite), `${scene.title}: ${JSON.stringify(aim)}`);
      filmed++;
    }
  }
  assert.ok(filmed > 20);
});
test("whatever is done at a place is filmed there, also past the ends of Main Street", () => {
  const [from, steps] = [15 * HOUR, [{ kind: "act", who: "kevin", action: "wave", mood: "happy" }] as const satisfies readonly Step[]];
  for (const place of PLACES) {
    const { x, z, beside } = groundOf(place);
    const scene: Scene = { id: "scene", from, until: from + lengthOf(steps), title: "A test", x, z, ...(beside !== undefined && { beside }), place: place.id, form: "idea", script: { cast: ["kevin"], things: [], newcomers: [], steps }, told: "", whispers: [], because: [], feelings: [], keeps: [], settles: [], byViewer: true };
    const { aim } = createDirector(false).film({ scene, middle: mapOf(scene), time: from, people: [], things: [], frame: { up: 0.3, across: 0.5 } });
    assert.ok(Math.hypot(aim.x - place.at.x, aim.z - place.at.z) < 1, `${place.id} is at ${place.at.x}, ${place.at.z}, and ${aim.x}, ${aim.z} is filmed`);
  }
});
test("the camera comes closer for what two people do to each other", () => {
  const [from, cast] = [15 * HOUR, ["kevin", "odile", "gus", "dot"]];
  const filmed = (step: Step, into: number) => {
    const steps = [step];
    const scene: Scene = { id: "scene", from, until: from + lengthOf(steps), title: "A test", x: 30, form: "idea", script: { cast, things: [{ id: "cake", base: "cake", color: "natural", text: "", pieces: [] }], newcomers: [], steps }, told: "", whispers: [], because: [], feelings: [], keeps: [], settles: [], byViewer: true };
    const visits = cast.map((who, i) => { const at = { x: 28.4 + i * 1.1, z: 0, inside: false }; return { who, leaves: from - 5, from: at, arrives: from - 1, at, until: scene.until }; });
    const town = { ...openTown(), time: from, log: [scene], visits };
    const time = from + into;
    const { people, things } = stage(town, time, placesIn(town, time, [scene]), [scene], () => true);
    return createDirector(false).film({ scene, middle: onMap(30), time, people, things, frame: { up: 0.3, across: 0.5 } }).aim.distance;
  };
  for (const step of [
    { kind: "perform", who: "kevin", with: "odile", move: "punch", times: 1 }, { kind: "perform", who: "kevin", with: "odile", move: "kneel", times: 1 }, { kind: "give", who: "kevin", thing: "cake", to: "odile" },
  ] as const satisfies readonly Step[]) { const [opening, during] = [filmed(step, 0), filmed(step, 1.1)]; assert.ok(during < opening, `${step.kind} is seen from ${during}, and everybody from ${opening}`); }
});
test("whoever is followed is never left behind by the camera, however long they walk", () => {
  const [follower, eagerness, speed] = [createFollower(), 4, 3.2];
  follower.begin(0);
  let [seen, x] = [0, 0];
  for (let i = 0; i < 6 * 60; i++) {
    x += speed / 60;
    const aim = follower.next({ at: { x, z: 0 }, height: 1.6, isWalking: true, isFlying: false }, { frame: { up: 0.3, across: 0.5 }, yaw: 0, pitch: 0.32, seconds: 1 / 60, still: false, eagerness });
    seen += (aim.x! - seen) * (1 - Math.exp(-eagerness / 60));
  }
  assert.ok(seen > x && seen < x + 1, `${seen - x}`);
});

test("what the camera is about to back into is out of the way before it gets there", () => {
  const camera = createCamera();
  camera.aim({ x: 0, y: 1, z: 0, yaw: 0, pitch: 0.3, distance: 14 });
  camera.move(0, 1);
  const lens = camera.lens.position;
  const house = { radius: 3, height: 9 };
  assert.equal(camera.isBlockedBy({ x: lens.x, z: lens.z + 5 }, house), true);
  assert.equal(camera.isBlockedBy({ x: lens.x, z: lens.z + 9 }, house), false);
  assert.equal(camera.isBlockedBy({ x: lens.x + 9, z: lens.z + 5 }, house), false);
});
test("the house that somebody stands in front of is out of the way when they are seen from behind it", () => {
  const seenFrom = (yaw: number) => { const camera = createCamera(); camera.aim({ x: 0, y: 1, z: 0, yaw, pitch: 0.3, distance: 13 }); camera.move(0, 1); return camera; };
  const house = { radius: 3, height: 9, deep: 2.2 };
  assert.equal(seenFrom(Math.PI + 0.3).isBlockedBy({ x: 0.9, z: -2.9 }, house), true);
  assert.equal(seenFrom(0).isBlockedBy({ x: 0.9, z: -2.9 }, house), false, "seen from the front");
  assert.equal(seenFrom(Math.PI / 2).isBlockedBy({ x: 0.9, z: -2.9 }, house), false, "seen along the street");
  assert.equal(seenFrom(Math.PI).isBlockedBy({ x: 0, z: 0.4 }, { radius: 0.6, height: 2.4 }), false, "they are using it");
});
test("no house sinks because the view passes along the row with nobody to look at", () => {
  const camera = createCamera();
  for (let x = 0; x < 11; x += 0.25) for (const yaw of [-0.3, 0, 0.3]) {
    camera.aim({ x, y: 1.5, z: -3, yaw, pitch: 0.35, distance: 22 });
    camera.move(0, 1);
    for (const left of [0, 5.5, 11]) assert.equal(camera.isBlockedBy({ x: left, z: -4.5 }, { radius: 3, height: 9, deep: 2.2 }), false, `the house at ${left}, seen from ${x}`);
  }
});
/** Somebody who flies there, with the camera after them for that many seconds. */
const flownTo = (at: { readonly x: number; readonly y: number; readonly z: number }, { seconds = 4, climbs = 0, choose = false } = {}) => {
  const { camera, steering } = steered();
  steering.watch({ kind: "person", who: "ann" });
  for (let t = 0; t < seconds; t += FRAME) {
    if (choose && Math.abs(t - 1) < FRAME / 2) steering.hand.turn(0, 0.3);
    steering.follow({ at, height: 2.5, isWalking: true, isFlying: true, climbs }, FRAME);
  }
  return { camera, steering };
};
test("the camera goes along with whoever flies, however far out and up", () => {
  for (const at of [{ x: 49, y: 12, z: 68 }, { x: -110, y: 40, z: 0 }, { x: 130, y: 4, z: 30 }, { x: 30, y: 20, z: -100 }]) {
    const { x, y, z } = flownTo(at).camera.now();
    assert.ok(Math.hypot(x - at.x, z - at.z) < 1 && y > at.y, `${x}, ${y}, ${z}`);
  }
});
test("it stays out there when a hand takes over", () => {
  const { camera, steering } = flownTo({ x: 49, y: 12, z: 68 });
  steering.hand.drag({ x: 0.5, y: 0.6 }, { x: 0.5, y: 0.61 });
  assert.ok(camera.now().z > 60);
});
test("whoever flies is seen from nearly level, and from above while they sink, unless a hand has tilted the view", () => {
  const at = { x: 30, y: 12, z: 5 };
  const [level, sinking, chosen] = [flownTo(at), flownTo(at, { climbs: -6 }), flownTo(at, { choose: true })].map(({ camera }) => camera.now().pitch) as [number, number, number];
  assert.ok(level < 0.2 && sinking > 0.4 && chosen > level + 0.2, `${level}, ${sinking}, ${chosen}`);
});
test("a house far below whoever flies hides nothing, and one beside whoever walks does", () => {
  const house = { radius: 3, height: 9, deep: 2.2 };
  const { camera } = flownTo({ x: 30, y: 14, z: -4 });
  assert.ok(!camera.isBlockedBy({ x: 30, z: 6 }, house));
  const { camera: below } = flownTo({ x: 30, y: 1, z: -4 });
  assert.ok(below.isBlockedBy({ x: 30, z: 6 }, house));
});
test("on the summit things stand in the way as they do on the lawn, and a tree far below does not", () => {
  const camera = createCamera();
  const at = { x: -50.4, z: -55.2 };
  camera.aim({ ...at, y: 1, yaw: 0, pitch: 0.25, distance: 16 });
  for (let i = 0; i < 300; i++) camera.move(FRAME, 3);
  const [near, below] = [{ x: at.x, z: at.z + 3 }, { x: at.x, z: at.z + 9 }];
  assert.ok(mountainHeight(near) > 20 && mountainHeight(below) < 17);
  const tree = { radius: 1.5, height: 7 };
  assert.equal(camera.isBlockedBy(near, tree), true);
  assert.equal(camera.isBlockedBy(below, tree), false);
});
test("nothing jumps when somebody takes off from the summit, flies off the edge and lands below", () => {
  const { camera, steering } = steered();
  steering.watch({ kind: "person", who: "ann" });
  const seen = (x: number, z: number, up: number, isFlying: boolean) => { steering.follow({ at: { x, y: up + (isFlying ? mountainHeight({ x, z }) : 0), z }, height: 1.6, isWalking: isFlying, isFlying }, FRAME); return camera.lens.position.clone(); };
  let before = seen(-50.4, -55.2, 0, false);
  for (let i = 0; i < 200; i++) before = seen(-50.4, -55.2, 0, false);
  const ground = mountainHeight({ x: -50.4, z: -55.2 });
  for (let i = 0; i < 900; i++) {
    const share = Math.min(1, i / 600);
    const [x, z, altitude] = [-50.4 - share * 5, -55.2 + share * 40, ground * (1 - share) + 6 * Math.sin(share * Math.PI)];
    const isFlying = share > 0 && share < 1;
    const now = seen(x, z, isFlying ? altitude - mountainHeight({ x, z }) : 0, isFlying);
    assert.ok(now.distanceTo(before) < 0.6, `${now.distanceTo(before).toFixed(2)} m at once, ${share.toFixed(2)} of the way`);
    before = now;
  }
});
test("the lens stays above the ground of the mountain, and never in the nightcap", () => {
  const camera = createCamera();
  for (const [x, z] of [[-50.4, -55.2], [-54, -37.6], [-71, -34.5], [-39.6, -42], [-36.8, -53.6]] as const) for (let yaw = 0; yaw < 6.2; yaw += 0.2) for (const distance of [9, 14, 24]) {
    camera.aim({ x, y: 1.2, z, yaw, pitch: 0.25, distance });
    for (let i = 0; i < 40; i++) camera.move(0.1, 8);
    const { x: left, y, z: deep } = camera.lens.position;
    assert.ok(y > mountainHeight({ x: left, z: deep }) + 0.5, `in the rock at ${left.toFixed(1)}, ${deep.toFixed(1)}`);
    assert.ok(y > NIGHTCAP.top - 3 || Math.hypot(left - NIGHTCAP.x, deep - NIGHTCAP.z) > NIGHTCAP.radius, `in the nightcap, seen from ${yaw.toFixed(1)}`);
  }
});
