/** Which effects go with what happens: puffs under running feet, notes round a dancer, a poof when somebody changes. All of it on the road, not yet on the map. */
import { lerp, noise } from "../../render/src/geometry.ts";
import type { Pose } from "../../render/src/pose.ts";
import type { Motion } from "../../render/src/story-spec.ts";
import type { Burst } from "../src/script.ts";
import type { Scene } from "../src/town.ts";
import { VANISHES, type HouseAt, type Performer, type Played, type setOf } from "./acting.ts";
import { footfalls, LANDS_AFTER, standingAt, type Leg, type Place } from "./blocking.ts";
import { lastsFor, type Effect3, type EffectKind } from "./effects.ts";
import { DROP_LANDS, STRIDES } from "./gaits.ts";

type At = Effect3["at"];
/** One effect after another for as long as something goes on. */
const streamed = (key: string, burst: EffectKind, since: number, every: number, at: (since: number) => At, more: Partial<Effect3> = {}): Effect3[] => {
  const flourishes: Effect3[] = [];
  for (let nth = Math.floor(since / every); nth >= 0 && since - nth * every < lastsFor(burst); nth--) flourishes.push({ key: `${key}-${nth}`, burst, at: at(since - nth * every), since: since - nth * every, ...more });
  return flourishes;
};
const once = (key: string, burst: EffectKind, since: number, at: At, more: Partial<Effect3> = {}): Effect3[] => (since >= 0 && since < lastsFor(burst) ? [{ key, burst, at, since, ...more }] : []);

/** So many metres up along somebody's back, however they lie or lean. */
const upAlong = ({ x, y, z, yaw, lean, roll }: Pose, metres: number): At => {
  const [side, up, ahead] = [-Math.sin(roll) * Math.cos(lean), Math.cos(roll) * Math.cos(lean), Math.sin(lean)];
  return [x + (side * Math.cos(yaw) + ahead * Math.sin(yaw)) * metres, y + up * metres, z + (ahead * Math.cos(yaw) - side * Math.sin(yaw)) * metres];
};
const crownOf = ({ pose, role: { build } }: Performer) => (build.neck + build.headHeight * build.crown * pose.headScale) * pose.size;

/** What somebody gives off while they are at something. */
export const givenOff = (key: string, performer: Performer): Effect3[] => {
  const { pose, mood, doing: { action, since, speaking } } = performer;
  const [size, crown] = [Math.max(0.6, pose.size), crownOf(performer)];
  const [over, face] = [upAlong(pose, crown + 0.1), upAlong(pose, crown * 0.78)];
  const felt = `${key}-${action}-${mood}`;
  switch (action) {
    case "dance": return streamed(felt, "notes", since, 1.15, () => upAlong(pose, crown * 0.8), { size });
    case "sleep": return streamed(felt, "zzz", since, 1.9, () => over, { size });
    case "cry": return streamed(felt, "tears", since, 0.42, () => face, { size, heading: pose.yaw });
    case "panic": return streamed(felt, "sweat", since, 0.42, () => face, { size });
    case "think": return once(felt, "question", since - 0.25, over, { size: size * 0.8 });
    case "fall-over": return [...once(felt, "impact", since - 0.33, upAlong(pose, crown * 0.6), { size }), ...(since > 0.7 ? streamed(`${felt}-dizzy`, "dizzy", since - 0.7, 1.45, () => { const [x, y, z] = upAlong(pose, crown * 0.85); return [x, y + 0.45 * size, z]; }, { size }) : [])];
  }
  if (!speaking && action !== "stand") return [];
  if (mood === "angry" && speaking) return streamed(felt, "anger", since, 1.35, () => face, { size });
  if (mood === "shocked" && speaking) return once(felt, "exclamation", since, over, { size: size * 0.85 });
  if (mood === "scared" || (mood === "worried" && speaking)) return streamed(felt, "sweat", since, 1.1, () => face, { size });
  return [];
};

/** Puffs under the feet of whoever is in a hurry, on the spots where they were put down. */
const raisedBy = (key: string, leg: Leg, into: number, size: number): Effect3[] => {
  const stride = STRIDES[leg.manner];
  const heading = (at: number) => standingAt({ start: { x: 0, z: 0 }, legs: [leg], comesAt: 0, goesAt: 0 }, at).going?.heading ?? 0;
  const steps = stride === undefined || leg.keepsFacing ? [] : footfalls(leg, stride * size).flatMap(({ x, z, at }, i) => once(`${key}-step-${i}`, "dust", into - at, [x, 0, z], { size: size * (leg.manner === "hop" ? 1.2 : 1), heading: heading(at) }));
  if (leg.manner !== "run" && leg.manner !== "roll" && leg.manner !== "fly") return steps;
  const now = standingAt({ start: { x: 0, z: 0 }, legs: [leg], comesAt: 0, goesAt: 0 }, into);
  if (!now.going || now.going.speed < 2.4) return steps;
  const past = (since: number): At => { const { x, z } = standingAt({ start: { x: 0, z: 0 }, legs: [leg], comesAt: 0, goesAt: 0 }, into - since); return [x, 0, z]; };
  return [...steps, ...(leg.manner === "roll" ? streamed(`${key}-dust`, "dust", now.going.seconds, 0.16, past, { size, heading: now.going.heading }) : leg.manner === "fly" ? streamed(`${key}-trail`, "twinkle", now.going.seconds, 0.35, (since) => { const [x, , z] = past(since); return [x, 1.6 * size, z]; }, { size: size * 0.7 }) : streamed(`${key}-speed`, "speed", now.going.seconds, 0.13, (since) => past(since), { size, heading: now.going.heading }))];
};

/** From the ground, from the middle of a body, or from above its head. */
const LEVELS: Record<Burst, "ground" | "middle" | "top"> = { hearts: "top", stars: "middle", confetti: "middle", smoke: "middle", notes: "top", fireworks: "ground", sparks: "middle", splash: "ground", poof: "middle", question: "top", exclamation: "top", anger: "top", zzz: "top", money: "middle" };
const STIRS: Partial<Record<Motion, EffectKind>> = { "pop-in": "poof", "drop-in": "impact", "tip-over": "impact", "fall-off": "impact", break: "smoke", vanish: "poof", grow: "twinkle", shrink: "twinkle", "slide-in": "dust", "fly-away": "boom" };

export const flourishesIn = (scene: Scene, { cues, blocking: { tracks, things: spots }, things }: ReturnType<typeof setOf>, { performers }: Played, into: number, houseAt: HouseAt): Effect3[] => {
  const bodyOf = (id: string) => performers.find(({ look }) => look.id === id);
  const placeOf = (id: string, at: number): Place | undefined => { const track = tracks.get(id); return track ? standingAt(track, at) : spots.get(id); };
  const seen = new Set<string>();
  const people = performers.flatMap((performer) => {
    const { id } = performer.look;
    if (seen.has(id)) return [];
    seen.add(id);
    return givenOff(`${scene.id}-${id}`, performer);
  });
  const ways = [...tracks].flatMap(([id, { start, legs, comesAt, goesAt }]) => {
    const [size, key] = [Math.max(0.6, bodyOf(id)?.pose.size ?? 1), `${scene.id}-${id}`];
    const stays = scene.settles.some((one) => one.id === id) || !scene.script.newcomers.some((one) => one.id === id);
    const [first, end] = [legs[0], scene.until - scene.from];
    const last = placeOf(id, into);
    return [
      ...legs.flatMap((leg, i) => (into < leg.from || into > leg.until + 1 ? [] : raisedBy(`${key}-${i}`, leg, into, size))),
      ...legs.flatMap((leg, i) => (leg.manner === "roll" ? once(`${key}-${i}-dizzy`, "dizzy", into - leg.until, [leg.way.at(-1)!.x, crownOf(bodyOf(id) ?? performers[0]!), leg.way.at(-1)!.z], { size }) : [])),
      ...(Number.isFinite(comesAt) && first ? (first.manner === "drop" ? once(`${key}-lands`, "impact", into - lerp(first.from, first.until, DROP_LANDS), [start.x, 0, start.z], { size: size * 1.2 }) : once(`${key}-comes`, "poof", into - comesAt + 0.08, [start.x, 0.8 * size, start.z], { size })) : []),
      ...(Number.isFinite(goesAt) && last ? (legs.at(-1)?.manner === "lift-off" ? once(`${key}-goes`, "boom", into - legs.at(-1)!.from - 0.35, [last.x, 0.3, last.z], { size: 0.8 }) : once(`${key}-goes`, "poof", into - goesAt + 0.1, [last.x, 0.8 * size, last.z], { size })) : []),
      ...(!stays && last && into < goesAt ? once(`${key}-ends`, "poof", into - end + VANISHES + 0.1, [last.x, 0.8 * size, last.z], { size }) : []),
    ];
  });
  const steps = cues.flatMap(({ step: now, from }, i): Effect3[] => {
    const since = into - from;
    if (since < -0.5 || since > 6) return [];
    const key = `${scene.id}-${i}`;
    switch (now.kind) {
      case "burst": {
        const [body, spot] = [bodyOf(now.at), placeOf(now.at, from)];
        if (!spot) return [];
        const tall = body ? crownOf(body) : things(now.at).height;
        const level = LEVELS[now.burst];
        const isAttached = level === "top" && body;
        const at: At = isAttached ? upAlong(body.pose, tall + 0.08) : [spot.x, level === "ground" ? 0.1 : level === "middle" ? tall * 0.55 : tall + 0.1, spot.z + (now.burst === "fireworks" ? -1 : 0.1)];
        return once(key, now.burst, since, at, { size: now.burst === "fireworks" ? 1 : Math.max(0.8, body?.pose.size ?? Math.min(1.8, tall / 1.6)) });
      }
      case "wear": { const at = placeOf(now.who, into); const size = Math.max(0.6, bodyOf(now.who)?.look.height ?? 1); return at ? [...once(key, "poof", since + 0.24, [at.x, 1.2 * size, at.z + 0.2], { size: size * 1.4 }), ...once(`${key}-shine`, "twinkle", since - 0.4, [at.x, 1.05 * size, at.z], { size }), ...once(`${key}-stars`, "stars", since - 0.02, [at.x, 1.1 * size, at.z], { size: size * 0.75 })] : []; }
      case "become": { const [at, body] = [placeOf(now.who, into), bodyOf(now.who)]; return at && body ? [...once(key, "twinkle", since, [at.x, 1.1 * body.pose.size, at.z], { size: body.pose.size * 1.2 }), ...once(`${key}-stars`, "stars", since - 0.15, upAlong(body.pose, crownOf(body)), { size: 0.8 })] : []; }
      case "change": { const at = placeOf(now.who, into); const size = bodyOf(now.who)?.pose.size ?? 1; return at && now.effect !== "none" ? once(key, now.effect === "float" || now.effect === "big-head" ? "twinkle" : "poof", since + 0.05, [at.x, 0.8 * size, at.z], { size }) : []; }
      case "paint": { const at = houseAt(now.place); return at ? [...[[-1.4, 1], [0.2, 2.6], [1.5, 1.2], [-0.8, 3.7], [1, 3.9]].flatMap(([x, y], n) => once(`${key}-${n}`, "poof", since + 0.26 - noise(n) * 0.08, [at.x + x!, y!, at.z + 0.7], { size: 1.7 })), ...once(`${key}-shine`, "twinkle", since - 0.5, [at.x, 2.4, at.z + 1], { size: 3.2 })] : []; }
      case "thing": {
        const [at, kind] = [spots.get(now.thing), STIRS[now.motion]];
        if (!at || !kind) return [];
        const { width, height } = things(now.thing);
        const size = Math.min(2.2, Math.max(0.6, Math.max(width, height) / 1.3));
        const onGround = kind === "impact" || kind === "dust" || kind === "boom";
        return once(key, kind, since - (LANDS_AFTER[now.motion] ?? (now.motion === "pop-in" ? 0.3 : 0.36)), [at.x, onGround ? 0.05 : height * 0.5, at.z + 0.1], { size: kind === "smoke" ? size * 0.7 : size });
      }
    }
    return [];
  });
  return [...people, ...ways, ...steps];
};
