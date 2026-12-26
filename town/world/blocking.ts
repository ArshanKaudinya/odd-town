/** Who goes where in a scene, and by which way. Planned once for the whole scene, so that any moment of it can be looked up. */
import { clamp, lerp, noise } from "../drawing/geometry.ts";
import type { Motion } from "../drawing/vocabulary.ts";
import { GETS_THERE, MOUNTS, OPENING, type Cue, type Gait } from "../src/script.ts";
import { isTurned, onGround, stretchAt } from "../src/street.ts";
import { getsOff } from "./riding.ts";

export interface Place { readonly x: number; readonly z: number }
/** "drop" comes down from the sky and "lift-off" goes back up. */
export type Manner = Gait | "drop" | "lift-off";
export interface Leg {
  readonly from: number; readonly until: number; readonly manner: Manner; readonly way: readonly Place[];
  /** How far it is from the start to each point of the way. */ readonly reached: readonly number[];
  /** A step to one side or back, without turning away from what they look at. */ readonly keepsFacing: boolean;
}
export interface Track { readonly start: Place; readonly legs: readonly Leg[]; /** Out of sight before the one and after the other. */ readonly comesAt: number; readonly goesAt: number }
export interface Blocking { readonly tracks: ReadonlyMap<string, Track>; readonly things: ReadonlyMap<string, Place>; /** Where the copies of somebody stand, seen from the original. */ readonly copies: ReadonlyMap<string, readonly Place[]> }
/** Somebody or something that takes up room. */
export interface Actor { readonly id: string; /** Where they are when the scene begins. Whoever comes along with it is nowhere yet. */ readonly at?: Place; readonly radius: number; readonly seed: number; readonly flies: boolean; readonly gait: Gait }
export interface Prop { readonly id: string; readonly width: number; readonly height: number; readonly depth: number }

/** The part of the ground that a scene is played on, seen from its middle. Where the road ends, it is moved back. */
const STAGE = { back: -1.9, front: 3.4, reach: 6.2 } as const;
type Depth = readonly [back: number, front: number];
/** Keeps to the ground there is. */
type Keeps = (x: number, z: number) => Place;
const depthOf = (x: number, z: number, keeps: Keeps): Depth => { const front = keeps(x, z + STAGE.front).z; return [keeps(x, front - STAGE.front + STAGE.back).z, front]; };
const [WINGS, OFFSTAGE, SKY_HIGH] = [4.6, 6.8, 11];
export const DROPS_FROM = SKY_HIGH;
const POINTS = 40;
const STEP_SECONDS = 0.5;
/** Where a lap leaves the spot it starts from, as an angle. */
const JOINS = 0.85;
/** How far each of them gets when they go to one side. */
const REACHES: Record<Gait, number> = { walk: 2.9, sneak: 2.6, hop: 3.1, roll: 3.6, run: 4.3, fly: 4.3 };
/** What makes people jump back when it lands next to them. */
export const LANDS_AFTER: Partial<Record<Motion, number>> = { "drop-in": 0.35, break: 0.35, "tip-over": 0.75, "fall-off": 0.75 };

const apart = (a: Place, b: Place) => Math.hypot(a.x - b.x, a.z - b.z);
const between = (a: Place, b: Place, k: number): Place => ({ x: lerp(a.x, b.x, k), z: lerp(a.z, b.z, k) });
const stretched = (from: Place, to: Place, by: number): Place => { const far = apart(from, to) || 1; return { x: from.x + ((to.x - from.x) / far) * by, z: from.z + ((to.z - from.z) / far) * by }; };

/** Sets off, keeps its speed, and comes to a stop. */
const [SETS_OFF, STOPS] = [0.18, 0.22];
const FASTEST = 1 / (1 - (SETS_OFF + STOPS) / 2);
const eased = (k: number) => (k <= 0 ? 0 : k >= 1 ? 1 : k < SETS_OFF ? (FASTEST * k * k) / (2 * SETS_OFF) : k > 1 - STOPS ? 1 - (FASTEST * (1 - k) ** 2) / (2 * STOPS) : FASTEST * (k - SETS_OFF / 2));
const speedAt = (k: number) => FASTEST * (k <= 0 || k >= 1 ? 0 : Math.min(1, k / SETS_OFF, (1 - k) / STOPS));

interface Obstacle extends Place { readonly radius: number }
/** Bends a way out of whoever stands in it, always to the side that `side` tells. */
const bent = (way: readonly Place[], obstacles: readonly Obstacle[], side: (one: Obstacle, at: Place) => Place, [back, front]: Depth): Place[] => {
  let points = [...way];
  for (let round = 0; round < 6; round++) {
    points = points.map((at, i) => {
      if (!i || i === points.length - 1) return at;
      let now = at;
      for (const one of obstacles) {
        const out = side(one, now);
        const [dx, dz] = [now.x - one.x, now.z - one.z];
        const along = dx * out.x + dz * out.z;
        const across = dx * dx + dz * dz - along * along;
        if (across >= one.radius ** 2) continue;
        const missing = Math.sqrt(one.radius ** 2 - across) - along;
        if (missing > 0) now = { x: now.x + out.x * missing, z: now.z + out.z * missing };
      }
      return now;
    });
    if (round < 5) for (let pass = 0; pass < 3; pass++) points = points.map((at, i) => (i && i < points.length - 1 ? between(at, between(points[i - 1]!, points[i + 1]!, 0.5), 0.6) : at));
  }
  return points.map(({ x, z }) => ({ x, z: clamp(z, back - 0.4, front + 2.1) }));
};
const lengthOf = (way: readonly Place[]) => way.slice(1).reduce((sum, at, i) => sum + apart(at, way[i]!), 0);
const deepest = (way: readonly Place[], obstacles: readonly Obstacle[]) => Math.max(0, ...way.slice(1).flatMap((at) => obstacles.map((one) => one.radius - apart(at, one))));
const wayBetween = (from: Place, to: Place, obstacles: readonly Obstacle[], depth: Depth): readonly Place[] => {
  const straight = Array.from({ length: POINTS + 1 }, (_, i) => between(from, to, i / POINTS));
  const far = apart(from, to);
  if (far < 0.05) return [from, to];
  const left: Place = { x: -(to.z - from.z) / far, z: (to.x - from.x) / far };
  const right: Place = { x: -left.x, z: -left.z };
  const nearest = (one: Obstacle) => ((one.x - from.x) * left.x + (one.z - from.z) * left.z > 0 ? right : left);
  const costs = [nearest, () => left, () => right].map((side) => { const way = bent(straight, obstacles, side, depth); return { way, cost: lengthOf(way) + deepest(way, obstacles) * 30 }; });
  return costs.reduce((best, one) => (one.cost < best.cost - 1e-6 ? one : best)).way;
};
/** The same way in steps of equal length, with its corners rounded off. */
const rounded = (way: readonly Place[]): readonly Place[] => {
  const whole = legAlong(way, 0, 1, "walk");
  const count = Math.max(2, Math.ceil(lengthIn(whole) / 0.12));
  let points = Array.from({ length: count + 1 }, (_, i) => pointAfter(whole, (i / count) * lengthIn(whole)));
  for (let pass = 0; pass < 14; pass++) points = points.map((at, i) => (i && i < count ? between(at, between(points[i - 1]!, points[i + 1]!, 0.5), 0.66) : at));
  return points;
};
/** Rounding a corner may cut it too close. */
const clearOf = (way: readonly Place[], obstacles: readonly Obstacle[]) => way.map((at, i) => (i && i < way.length - 1 ? obstacles.reduce((now, one) => (apart(now, one) < one.radius * 0.9 ? stretched(one, now, one.radius * 0.9) : now), at) : at));
const legAlong = (way: readonly Place[], from: number, until: number, manner: Manner, keepsFacing = false): Leg => {
  const reached = [0];
  for (let i = 1; i < way.length; i++) reached.push(reached[i - 1]! + apart(way[i - 1]!, way[i]!));
  return { from, until, manner, way, reached, keepsFacing };
};
const pointAfter = ({ way, reached }: Leg, distance: number): Place => {
  const i = clamp(reached.findIndex((far) => far >= distance), 1, way.length - 1);
  const [a, b] = [reached[i - 1]!, reached[i]!];
  return between(way[i - 1]!, way[i]!, b > a ? clamp((distance - a) / (b - a)) : 1);
};
const lengthIn = ({ reached }: Leg) => reached.at(-1)!;

export interface Standing extends Place { /** Under way. Without it, they stand. */ readonly going?: Going }
export interface Going { readonly leg: Leg; /** From 0 to 1, in time. */ readonly share: number; /** In metres. */ readonly gone: number; readonly far: number; readonly speed: number; readonly seconds: number; /** Where they are headed, as a yaw. */ readonly heading: number }
export const standingAt = ({ start, legs }: Track, into: number): Standing => {
  const leg = legs.findLast(({ from }) => from <= into);
  if (!leg) return start;
  const share = (into - leg.from) / (leg.until - leg.from);
  if (share >= 1) return leg.way.at(-1)!;
  const [far, gone] = [lengthIn(leg), eased(share) * lengthIn(leg)];
  const speed = (speedAt(share) * far) / (leg.until - leg.from);
  /** The faster somebody goes, the further ahead they look. */
  const view = 0.2 + speed * 0.05;
  const [behind, ahead] = [pointAfter(leg, Math.max(0, gone - view)), pointAfter(leg, Math.min(far, gone + view))];
  return { ...pointAfter(leg, gone), going: { leg, share, gone, far, speed, seconds: into - leg.from, heading: Math.atan2(ahead.x - behind.x, ahead.z - behind.z) } };
};
/** When and where they put a foot down, or land. */
export const footfalls = (leg: Leg, stride: number): readonly (Place & { readonly at: number })[] => {
  const far = lengthIn(leg);
  return Array.from({ length: Math.floor(far / stride) }, (_, i) => {
    const gone = (i + 1) * stride;
    let [low, high] = [0, 1];
    for (let turn = 0; turn < 18; turn++) { const middle = (low + high) / 2; if (eased(middle) * far < gone) low = middle; else high = middle; }
    return { ...pointAfter(leg, gone), at: leg.from + low * (leg.until - leg.from) };
  });
};

/** The nearest spot to where somebody wants to be that nobody else takes up. */
const freeSpot = (wanted: Place, radius: number, others: readonly Obstacle[], isGround: (at: Place) => boolean): Place => {
  const isFree = (at: Place) => isGround(at) && others.every((one) => apart(at, one) >= radius + one.radius);
  if (isFree(wanted)) return wanted;
  for (let away = 0.15; away < 7; away += 0.15) {
    const free = Array.from({ length: 24 }, (_, i) => ({ x: wanted.x + Math.sin((i / 24) * Math.PI * 2) * away, z: wanted.z + Math.cos((i / 24) * Math.PI * 2) * away * 0.8 })).filter(isFree);
    if (free.length) return free.reduce((best, at) => (apart(at, wanted) < apart(best, wanted) ? at : best));
  }
  return wanted;
};

export interface Stage {
  readonly x: number; readonly z: number; /** Off the road, there is room to all sides. */ readonly beside?: number;
  /** Where the first of the actors goes before anything else, and how much room they need there. */ readonly mark?: Place & { readonly room: number };
  /** How far apart two people are who do something together. */ readonly nearIn: (cue: Cue) => number;
  readonly cues: readonly Cue[]; readonly actors: readonly Actor[]; readonly props: readonly Prop[]; /** How much room somebody takes up from a cue on. */ readonly radiusAfter: (id: string, cue: Cue) => number | undefined; readonly copiesAfter: (cue: Cue) => number; readonly addressee: (cue: Cue) => string | undefined;
}
const isBig = ({ width, height }: Prop) => width > 1.5 || height > 1.9;

/** Whom somebody goes up to in a step, to do something with them. */
const metIn = ({ step }: Cue) => (step.kind === "perform" || step.kind === "brawl" ? step.with : step.kind === "give" ? step.to : undefined);
/** Seen from the side, or a little less so when there is no room. Counted from where somebody comes from. */
const SIDES = [0, 0.4, -0.4, Math.PI, Math.PI - 0.4, Math.PI + 0.4] as const;
const [HURRIES, THROWS_FROM, CLOUD] = [1.6, 1.9, 1.25];
/** So near, nobody looks away from the other one to get to them. */
const STEPS_UP = 1.2;

export const block = ({ x: middle, z: depth, beside, mark, nearIn, cues, actors, props, radiusAfter, copiesAfter, addressee }: Stage): Blocking => {
  const keeps: Keeps = beside === undefined ? onGround : (x, z) => ({ x, z });
  const [back, front] = depthOf(middle, depth, keeps);
  const wayTo = (from: Place, to: Place, obstacles: readonly Obstacle[]) => wayBetween(from, to, obstacles, [back, front]);
  /** On a turned street, everything is seen in a mirror. */
  const right = isTurned(beside ?? stretchAt(middle)) ? -1 : 1;
  const isGround = ({ x, z }: Place) => { const on = keeps(x, z); return Math.abs(on.x - x) < 1e-6 && z >= back && z <= front && Math.abs(x - middle) <= STAGE.reach; };
  const radius = new Map(actors.map((one) => [one.id, one.radius]));
  const at = new Map<string, Place>();
  const starts = new Map<string, Place>();
  const legs = new Map<string, Leg[]>(actors.map(({ id }) => [id, []]));
  const [comesAt, goesAt] = [new Map<string, number>(), new Map<string, number>()];
  const things = new Map<string, Place>();
  const shown: Obstacle[] = [];
  const copies = new Map<string, readonly Place[]>();
  const actorOf = (id: string) => actors.find((one) => one.id === id)!;
  /** What everybody who is up on something sits on. */
  const seats = new Map<string, string>();
  const people = (...but: readonly string[]): Obstacle[] => [...at].filter(([id]) => !but.includes(id) && !seats.has(id)).map(([id, place]) => ({ ...place, radius: radius.get(id)! }));
  const solid = (...but: readonly string[]) => [...people(...but), ...shown];
  const busyUntil = (id: string) => legs.get(id)!.at(-1)?.until ?? -Infinity;

  const go = (id: string, way: readonly Place[], from: number, until: number, manner: Manner, keepsFacing = false) => {
    const starting = Math.max(from, busyUntil(id));
    if (lengthOf(way) > 0.02 || manner === "drop" || manner === "lift-off") legs.get(id)!.push(legAlong(way, starting, Math.max(until, starting + 0.3), manner, keepsFacing));
    at.set(id, way.at(-1)!);
  };
  const goTo = (id: string, wanted: Place, { from, until }: Pick<Cue, "from" | "until">, gait: Gait) => {
    const own = radius.get(id)!;
    const others = solid(id);
    const to = freeSpot(wanted, own, others, isGround);
    go(id, wayTo(at.get(id)!, to, others.map((one) => ({ ...one, radius: one.radius + own }))), from, until, gait);
  };
  const step = (id: string, wanted: Place, from: number) => {
    const here = at.get(id);
    if (!here || busyUntil(id) > from) return;
    const to = freeSpot(wanted, radius.get(id)!, solid(id), isGround);
    if (apart(to, wanted) < 0.5) go(id, [here, to], from, from + STEP_SECONDS, "walk", true);
  };
  /** Everybody who is too near to a place gets out of it. */
  const makeRoom = (place: Place, room: number, from: number, but: readonly string[] = []) => {
    for (const [id, here] of [...at]) {
      const need = room + radius.get(id)!;
      if (but.includes(id) || apart(here, place) >= need || busyUntil(id) > from + 0.4) continue;
      const out = apart(here, place) < 0.05 ? { x: place.x + need, z: place.z } : stretched(place, here, need);
      const to = freeSpot(out, radius.get(id)!, [...solid(id), { ...place, radius: room }], isGround);
      go(id, wayTo(here, to, []), from, from + STEP_SECONDS, "walk", true);
    }
  };

  /** Goes up to somebody and stands before them, so that both are seen from the side. */
  const meet = (who: string, whom: string, near: number, from: number) => {
    /** Whoever the place is for stays there, and is come up to. */
    const [id, other] = mark && who === actors[0]?.id ? [whom, who] : [who, whom];
    const [here, there] = [at.get(id), at.get(other)];
    if (!here || !there) return;
    const comesFrom = here.x < there.x ? Math.PI : 0;
    const others = solid(id, other);
    const own = radius.get(id)!;
    /** Or from where they are, if that is close by. */
    const isFrom = Math.atan2(here.z - there.z, here.x - there.x) - comesFrom;
    const spots = [isFrom, ...SIDES].map((angle) => ({ x: there.x + Math.cos(comesFrom + angle) * near, z: there.z + Math.sin(comesFrom + angle) * near }));
    const costOf = (spot: Place) => apart(here, spot) + (isGround(spot) ? 0 : 20) + others.reduce((sum, one) => sum + Math.max(0, one.radius + own - apart(one, spot)) * 6, 0) + Math.abs(spot.z - there.z);
    const to = spots.reduce((best, spot) => (costOf(spot) < costOf(best) - 1e-6 ? spot : best));
    const way = wayTo(here, to, [...others.map((one) => ({ ...one, radius: one.radius + own * 0.6 })), { ...there, radius: near * 0.92 }]);
    const far = lengthOf(way);
    if (far > 0.08) go(id, way, from, from + GETS_THERE, far > HURRIES ? "run" : "walk", far < STEPS_UP);
    makeRoom(to, own, from, [id, other]);
  };

  for (const { id, at: place } of actors) if (place) { at.set(id, place); starts.set(id, place); }
  if (mark && actors[0] && at.has(actors[0].id)) {
    const [{ id }, here] = [actors[0], at.get(actors[0].id)!];
    go(id, [here, mark], 0, OPENING, "walk");
    makeRoom(mark, mark.room, 0, [id]);
  }
  for (const [i, prop] of props.entries()) {
    const wanted = isBig(prop) ? { x: middle + i * 1.2, z: depth + Math.max(-1.4, -2.9 + prop.depth / 2) } : { x: middle + [0, 1.9, -1.9, 3][i % 4]!, z: depth + (i ? -0.6 : 0.15) };
    const placed = [...things].map(([id, place]) => ({ ...place, radius: props.find((one) => one.id === id)!.width / 2 }));
    things.set(prop.id, isBig(prop) ? wanted : freeSpot(wanted, prop.width / 2, [...people(), ...placed], isGround));
  }
  /** Residents who come in later wait at the side. */
  for (const [i, { step: { kind, ...step } }] of cues.entries()) {
    if (kind !== "arrive" || !("who" in step) || cues.slice(0, i).some((cue) => "who" in cue.step && cue.step.who === step.who)) continue;
    const mark = at.get(step.who);
    if (mark) starts.set(step.who, { x: keeps(middle + (Math.sign(mark.x - middle) || 1) * WINGS, 0).x, z: Math.min(front, depth + 0.4 + noise(actorOf(step.who).seed)) });
  }

  const lap = (runners: readonly { readonly id: string; readonly gait: Gait }[], from: number, until: number) => {
    const still = solid(...runners.map(({ id }) => id));
    const centre: Place = { x: still.length ? still.reduce((sum, one) => sum + one.x, 0) / still.length : middle, z: Math.min(front - 1.4, depth + 0.35) };
    const widest = Math.max(...runners.map(({ id }) => radius.get(id)!));
    const wide = clamp(Math.max(1.5, ...still.map((one) => Math.abs(one.x - centre.x) + one.radius + widest)), 1.5, 4.4);
    const deep = clamp(Math.max(1.4, ...still.map((one) => Math.abs(one.z - centre.z) + one.radius + widest)), 1.4, 2.5);
    const angleOf = ({ x, z }: Place) => Math.atan2((z - centre.z) / deep, (x - centre.x) / wide);
    const turned = (angle: number) => ((angle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    const way = noise(actorOf(runners[0]!.id).seed + 31) > 0.5 ? 1 : -1;
    /** The one with the most room behind them is chased by all the others. */
    const inOrder = runners.map((one) => ({ ...one, angle: angleOf(at.get(one.id)!) })).sort((a, b) => (turned(b.angle) - turned(a.angle)) * way);
    const gaps = inOrder.map(({ angle }, i) => turned((inOrder.at(i - 1)!.angle - angle) * way) || Math.PI * 2);
    const first = gaps.indexOf(Math.max(...gaps));
    const laps = Math.max(1, Math.round((until - from) / 3.4));
    inOrder.forEach((_, i) => {
      const { id, gait, angle } = inOrder[(first + i) % inOrder.length]!;
      const start = at.get(id)!;
      const obstacles = still.map((one) => ({ ...one, radius: one.radius + radius.get(id)! }));
      /** Onto the circle a little further on, and off it a little earlier. */
      const [on, off] = [angle + way * JOINS, angle + way * (laps * Math.PI * 2 - JOINS)];
      const circle = Array.from({ length: POINTS * 2 * laps + 1 }, (_, n) => { const now = lerp(on, off, n / (POINTS * 2 * laps)); return { x: centre.x + Math.cos(now) * wide, z: centre.z + Math.sin(now) * deep }; });
      const outward = (_: Obstacle, now: Place) => { const away = apart(now, centre) || 1; return { x: (now.x - centre.x) / away, z: (now.z - centre.z) / away }; };
      const round = bent(circle, obstacles, outward, [back, front]);
      const later = i * 0.32;
      go(id, clearOf(rounded([...wayTo(start, round[0]!, obstacles), ...round, ...wayTo(round.at(-1)!, start, obstacles)]), obstacles), from + later, until - (inOrder.length - 1 - i) * 0.1, gait);
    });
  };

  const comeIn = ({ id, seed, flies, gait }: Actor, { from, until }: Cue) => {
    const known = at.get(id);
    if (known) { go(id, wayTo(starts.get(id)!, known, solid(id).map((one) => ({ ...one, radius: one.radius + radius.get(id)! }))), from, until, gait === "walk" ? "run" : gait); return; }
    const nth = comesAt.size;
    const side = (nth % 2 ? -1 : 1) * (noise(seed) > 0.5 ? 1 : -1);
    const mark = freeSpot({ x: middle + side * 2.1, z: depth + 0.7 + noise(seed + 3) * 0.7 }, radius.get(id)!, solid(), isGround);
    comesAt.set(id, from);
    if (flies) { starts.set(id, mark); go(id, [mark, mark], from, until, "drop"); return; }
    const [comesFrom, isFromFront] = [keeps(middle, front + 2.6).z, noise(seed + 5) > 0.72 && mark.z < front - 1];
    const start = isFromFront ? { x: mark.x + side * 1.5, z: comesFrom } : { x: keeps(mark.x + side * OFFSTAGE, 0).x, z: mark.z + 0.3 };
    starts.set(id, start);
    at.set(id, start);
    go(id, wayTo(start, mark, solid(id).map((one) => ({ ...one, radius: one.radius + radius.get(id)! }))), from, until, gait);
  };
  const goOut = ({ id, flies, gait, at: isLocal }: Actor, { from, until }: Cue) => {
    const here = at.get(id);
    if (!here) return;
    if (flies && !isLocal) go(id, [here, here], from, until, "lift-off");
    else {
      const side = Math.sign(here.x - middle) || 1;
      const out = keeps(here.x + side * (isLocal ? WINGS : OFFSTAGE), 0).x;
      go(id, wayTo(here, { x: out, z: Math.min(front, (here.z + depth) * 0.5 + 0.4) }, solid(id).map((one) => ({ ...one, radius: one.radius + radius.get(id)! }))), from, until, gait === "walk" ? "run" : gait);
    }
    if (!isLocal) { goesAt.set(id, busyUntil(id)); at.delete(id); }
  };

  /** Laps that follow one another are run at the same time, so that one of them chases the other. */
  const chaseFrom = (i: number) => {
    const runners: { readonly id: string; readonly gait: Gait; readonly until: number }[] = [];
    for (const { step: now, until } of cues.slice(i)) {
      if (now.kind !== "move" || now.to !== "round" || !at.has(now.who) || runners.some(({ id }) => id === now.who)) break;
      runners.push({ id: now.who, gait: now.gait, until });
    }
    return runners;
  };
  /** Where one of the `WAYS` leads. */
  const wayOut = (to: string, here: Place, gait: Gait, nth: number): Place => {
    if (to !== "left" && to !== "right") return { x: to === "middle" ? middle : lerp(here.x, middle, 0.5), z: depth + (to === "front" ? 2.7 : to === "back" ? -1.7 : 0.9) };
    const side = (to === "right" ? 1 : -1) * right;
    const wanted = middle + side * REACHES[gait];
    return { x: Math.abs(here.x - wanted) < 1.2 ? here.x + side * 1.6 : wanted, z: depth + 0.5 + noise(nth) * 0.8 };
  };
  let chaseEnds = -Infinity;
  cues.forEach((cue, i) => {
    const { step: now, from } = cue;
    const seat = "who" in now ? seats.get(now.who) : undefined;
    if (seat && "who" in now && getsOff(now, now.who, things.has(seat))) { seats.delete(now.who); at.set(now.who, at.get(seat) ?? at.get(now.who)!); }
    if ("who" in now) { const wider = radiusAfter(now.who, cue); if (wider) { radius.set(now.who, wider); const here = at.get(now.who); if (here) makeRoom(here, wider, from + 0.1, [now.who]); } }
    switch (now.kind) {
      case "arrive": comeIn(actorOf(now.who), cue); break;
      case "leave": goOut(actorOf(now.who), cue); break;
      case "move": {
        const here = at.get(now.who);
        if (!here || from < chaseEnds) break;
        if (now.to === "round") {
          const runners = chaseFrom(i);
          chaseEnds = runners.at(-1)!.until;
          lap(runners, from, chaseEnds);
          break;
        }
        const target = at.get(now.to) ?? things.get(now.to);
        const room = radius.get(now.who)!;
        if (target) goTo(now.who, stretched(target, { x: here.x, z: here.z + 0.6 }, room + (radius.get(now.to) ?? props.find(({ id }) => id === now.to)!.width / 2) + 0.12), cue, now.gait);
        else goTo(now.who, wayOut(now.to, here, now.gait, i), cue, now.gait);
        break;
      }
      case "ride": {
        const [here, place] = [at.get(now.who), things.get(now.on) ?? at.get(now.on)];
        if (!here || !place) break;
        const isThing = things.has(now.on);
        if (isThing) { const taken = shown.findIndex(({ x, z }) => x === place.x && z === place.z); if (taken >= 0) shown.splice(taken, 1); radius.set(now.who, Math.max(radius.get(now.who)!, Math.min(1.5, props.find(({ id }) => id === now.on)!.width / 2))); }
        go(now.who, wayTo(here, place, solid(now.who, now.on)), from, from + MOUNTS, "hop");
        const driver = isThing ? now.who : now.on;
        if (!isThing) seats.set(now.who, now.on);
        const trip = { from: from + MOUNTS, until: cue.until };
        const there = at.get(now.to);
        if (now.to === "round") lap([{ id: driver, gait: now.gait }], trip.from, trip.until);
        else if (there) goTo(driver, stretched(there, at.get(driver)!, radius.get(driver)! + radius.get(now.to)! + 0.12), trip, now.gait);
        else goTo(driver, wayOut(now.to, at.get(driver)!, now.gait, i), trip, now.gait);
        break;
      }
      case "perform": case "give": case "brawl": { const other = metIn(cue); if (!other) break;
        meet(now.who, other, nearIn(cue), from);
        const [one, two] = [at.get(now.who), at.get(other)];
        if (now.kind === "brawl" && one && two) makeRoom(between(one, two, 0.5), CLOUD, from, [now.who, other]);
        break;
      }
      case "throw": {
        const [here, there] = [at.get(now.who), at.get(now.to) ?? things.get(now.to)];
        if (here && there && apart(here, there) < THROWS_FROM) step(now.who, stretched(there, here, THROWS_FROM), from);
        break;
      }
      case "thing": {
        const prop = props.find(({ id }) => id === now.thing)!;
        const place = things.get(now.thing)!;
        const room = Math.min(prop.width / 2, 1.6);
        if (!shown.some(({ x, z }) => x === place.x && z === place.z)) { shown.push({ ...place, radius: room }); makeRoom(place, room, from); }
        if (now.motion === "grow") makeRoom(place, room * 1.4, from + 0.3);
        const lands = LANDS_AFTER[now.motion];
        if (lands !== undefined) for (const [id, here] of [...at]) if (apart(here, place) < room + 1.7) step(id, stretched(place, here, apart(here, place) + 0.35), from + lands + 0.06 + noise(actorOf(id).seed + i) * 0.1);
        break;
      }
      case "act": case "say": {
        const [here, to] = [at.get(now.who), addressee(cue)];
        const there = to && at.get(to);
        if (!here || !there || !to) break;
        if (now.action === "fall-over") { const side = fallsTo(here, people(now.who)); for (const far of [0.75, 1.35]) makeRoom({ x: here.x + side * far, z: here.z }, 0.35, from + 0.1, [now.who]); break; }
        const near = radius.get(now.who)! + radius.get(to)!;
        if (now.kind === "say" && now.mood === "angry") { step(now.who, stretched(there, here, Math.max(near + 0.05, apart(here, there) - 0.4)), from + 0.05); step(to, stretched(here, there, apart(here, there) + 0.35), from + 0.5); }
        else if (now.action === "whisper") step(now.who, stretched(there, here, near + 0.03), from);
        else if (now.kind === "say" && (now.mood === "sad" || now.action === "cry")) step(to, stretched(here, there, Math.max(near + 0.08, apart(here, there) - 0.45)), from + 0.7);
        else if (now.kind === "say" && (now.mood === "scared" || now.mood === "shocked")) step(now.who, stretched(there, here, apart(here, there) + 0.3), from + 0.1);
        break;
      }
      case "change": {
        const count = copiesAfter(cue);
        const here = at.get(now.who);
        if (!count || !here) break;
        const own = radius.get(now.who)!;
        const taken = solid();
        copies.set(now.who, Array.from({ length: count }, (_, n) => {
          const spot = freeSpot({ x: here.x + (n % 2 ? 1 : -1) * (0.9 + Math.floor(n / 2) * 0.75), z: here.z - 0.45 + noise(n + 3) * 0.9 }, own, taken, isGround);
          taken.push({ ...spot, radius: own });
          return { x: spot.x - here.x, z: spot.z - here.z };
        }));
      }
    }
  });
  return {
    things, copies,
    tracks: new Map(actors.flatMap(({ id, at: isLocal }) => { const start = starts.get(id); return start ? [[id, { start, legs: legs.get(id)!, comesAt: isLocal ? -Infinity : comesAt.get(id) ?? Infinity, goesAt: goesAt.get(id) ?? Infinity }] as const] : []; })),
  };
};
/** People fall to the side where there is most room. */
export const fallsTo = (here: Place, others: readonly Place[]): -1 | 1 => {
  const room = (side: -1 | 1) => Math.min(9, ...others.filter(({ x, z }) => (x - here.x) * side > 0 && Math.abs(z - here.z) < 1).map(({ x }) => Math.abs(x - here.x)));
  return room(1) >= room(-1) ? 1 : -1;
};
