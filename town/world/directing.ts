/** Chooses which scene to show and how to film it: closer to whoever speaks, wide when everybody does something, low for giants, round a burst, and right up to a punch as it lands. */
import { clamp, noise } from "../drawing/geometry.ts";
import { moveOf } from "../src/movements.ts";
import type { MoveName } from "../src/moves.ts";
import { mountainHeight } from "../src/mountain.ts";
import { placeCalled } from "../src/places.ts";
import { GETS_THERE } from "../src/script.ts";
import type { Scene } from "../src/town.ts";
import { cuesIn, topOf } from "./acting.ts";
import { overTheShoulder, shotFor, type Aim, type Frame, type Subject } from "./camera.ts";
import type { Shown, Somebody } from "./staging.ts";

export interface Shot { readonly aim: Aim; /** How quickly the camera gets there. */ readonly eagerness: number }
interface Set { readonly scene: Scene; /** Where its middle is on the map. */ readonly middle: { readonly x: number; readonly z: number }; readonly time: number; readonly people: readonly Somebody[]; readonly things: readonly Shown[]; readonly frame: Frame }

const [STAYS, TOO_LATE] = [8, 4];
const isEveryday = ({ byViewer, form }: Scene) => !byViewer && form !== "chapter";
const [EASY, BRISK, CRASH] = [1.7, 2.8, 10];
/** The camera is there a moment before a change of clothes, so that nobody misses it. */
const [CRASHES_BEFORE, CRASHES_FOR] = [0.34, 0.5];
const ADMIRES_FROM = 1.3;
/** Metres above the ground, which is where the camera counts from. */
const above = (y: number, at: { readonly x: number; readonly z: number }) => y - mountainHeight(at);
/** Nobody is filmed above this height, however high they fly. */
const HIGHEST = 7;
const GIANT = 1.9;
/** The camera is there just before one of these lands. */
const BLOWS: ReadonlySet<string> = new Set<MoveName>(["punch", "uppercut", "kick", "karate"]);
const [BEFORE_IT_LANDS, SHOWS_IT_LAND] = [0.12, 0.7];
/** These are watched ever closer. */
const TENDER: ReadonlySet<string> = new Set<MoveName>(["kneel", "offer", "accept", "hug", "waltz", "blow-kiss", "swoon"]);
/** Something in town that has a scene to itself is seen whole. */
const PLACE = { half: 1.1, top: 1.8 } as const;
/** From here on somebody shows the camera their back, and is seen from one side instead. */
const [TURNED_AWAY, FROM_ONE_SIDE] = [2, 0.85];
const COSY = 2.4;
/** What two people do is over soon, so the camera has come this many seconds closer before it starts. */
const ALREADY_CLOSE = 4;

export const createDirector = (still: boolean) => {
  let showing: { readonly id: string; readonly since: number } | undefined;
  const seen = new Map<string, number>();
  let latest = -Infinity;

  /** `own` is the character of whoever watches, who would rather not miss what it does. */
  const choose = (scenes: readonly Scene[], time: number, own?: string): Scene | undefined => {
    /** Somebody went back to an earlier moment. */
    if (time < latest) { seen.clear(); showing = undefined; }
    latest = time;
    const now = scenes.find(({ id }) => id === showing?.id);
    /** People came to see their own idea happen, from its first second to its last. */
    const theirs = own === undefined ? undefined : (now?.by === own ? now : scenes.find(({ by }) => by === own));
    if (theirs) { if (theirs !== now) showing = { id: theirs.id, since: time }; seen.set(theirs.id, time); return theirs; }
    const mayLeave = !now || (time - showing!.since > STAYS && now.until - time > TOO_LATE);
    if (!mayLeave) { seen.set(now.id, time); return now; }
    const open = scenes.filter((scene) => scene === now || scenes.length === 1 || scene.until - time > TOO_LATE);
    const special = open.filter((scene) => !isEveryday(scene) || (own !== undefined && scene.script.cast.includes(own)));
    const lastSeen = ({ id }: Scene) => seen.get(id) ?? -Infinity;
    const next = (special.length ? special : open.length ? open : scenes).reduce<Scene | undefined>((best, one) => (!best || lastSeen(one) < lastSeen(best) || (lastSeen(one) === lastSeen(best) && one.from < best.from) ? one : best), undefined);
    if (next && next !== now) showing = { id: next.id, since: time };
    if (next) seen.set(next.id, time);
    for (const id of seen.keys()) if (!scenes.some((one) => one.id === id)) seen.delete(id);
    return next;
  };

  const film = ({ scene, middle, time, people, things, frame }: Set): Shot => {
    const into = time - scene.from;
    const names = new Set([...scene.script.cast, ...scene.script.newcomers.map(({ id }) => id)]);
    const cast = people.filter(({ id, pose }) => names.has(id) && Math.abs(pose.x - middle.x) < 7.5 && Math.abs(pose.z - middle.z) < 8);
    const props = things.filter(({ scene: owner, at }) => owner === scene.id && Math.abs(at[3]! - middle.x) < 6 && above(at[7]!, { x: at[3]!, z: at[11]! }) < 5);
    const place = placeCalled(scene.place);
    const site = place && { ...place.at, half: place.up?.reach ?? PLACE.half, top: PLACE.top + (place.up?.height ?? 0) };
    /** The box that all of them stand in. */
    const around = (who: readonly Somebody[], what: readonly Shown[] = [], where: typeof site = undefined): Subject => {
      const boxes = [
        ...who.map((one) => ({ x: one.pose.x, z: one.pose.z, half: one.pose.size * 0.5, top: Math.min(HIGHEST, above(topOf(one), one.pose)) })),
        ...what.map(({ design, at }) => ({ x: at[3]!, z: at[11]!, half: (design.width * at[0]!) / 2, top: above(at[7]!, { x: at[3]!, z: at[11]! }) + design.height * at[5]! })),
        ...(where ? [where] : []),
      ];
      if (!boxes.length) return { ...middle, width: 4, height: 2 };
      const [left, right] = [Math.min(...boxes.map(({ x, half }) => x - half)), Math.max(...boxes.map(({ x, half }) => x + half))];
      const [back, front] = [Math.min(...boxes.map(({ z }) => z)), Math.max(...boxes.map(({ z }) => z))];
      return { x: (left + right) / 2, z: (back + front) / 2, width: right - left, depth: front - back + 0.6, height: Math.max(1.5, ...boxes.map(({ top }) => top)) };
    };
    const everybody = around(cast, props, site);
    const wide = (eagerness = EASY, more: { readonly yaw?: number; readonly into?: number } = {}): Shot => ({ eagerness, aim: shotFor("wide", everybody, { frame, into: time % 60, still, ...more }) });
    const pulledBack = ({ aim, eagerness }: Shot, by: number, up = 0): Shot => ({ eagerness, aim: { ...aim, distance: aim.distance * by, y: aim.y + up } });
    const cues = cuesIn(scene);
    const i = cues.findLastIndex(({ step: { kind }, from }) => from - (kind === "wear" ? CRASHES_BEFORE : 0) <= into);
    const cue = cues[i];
    if (still || !cue || into > cue.until + 0.4) return wide();
    const { step, from, until } = cue;
    const since = into - from;
    const share = clamp(since / (until - from));
    const [luck, turned] = [noise(i * 3.3 + scene.id.length + scene.x), noise(i * 1.9 + scene.x)];
    const way = turned > 0.5 ? 1 : -1;
    const find = (id: string) => cast.find((somebody) => somebody.id === id);
    const near = (id: string, reach: number) => { const one = find(id); return one ? cast.filter(({ pose }) => Math.hypot(pose.x - one.pose.x, pose.z - one.pose.z) < reach) : cast; };
    /** Seen from the side they turn to. */
    const facing = (id: string) => { const yaw = find(id)?.pose.yaw ?? 0; const turned = Math.atan2(Math.sin(yaw), Math.cos(yaw)); return Math.abs(turned) > TURNED_AWAY ? FROM_ONE_SIDE * Math.sign(turned) : clamp(turned * 0.35, -0.4, 0.4); };
    const closeOn = (id: string, reach: number, eagerness = EASY): Shot => ({ eagerness, aim: shotFor("push-in", around(near(id, reach)), { frame, into: since * 1.6, yaw: facing(id) }) });
    const orbit = (subject: Subject, eagerness = BRISK): Shot => ({ eagerness, aim: shotFor("orbit", subject, { frame, into: since * way, yaw: -0.2 * way }) });
    /** Two people, or somebody and a thing, and nobody else. */
    const both = (id: string, other: string): Subject => around([find(id), find(other)].filter((one) => one !== undefined), props.filter(({ key }) => key === `${scene.id}-${other}`));
    const closeOnBoth = (id: string, other: string, eagerness = EASY, hurry = 1): Shot => ({ eagerness, aim: shotFor("push-in", both(id, other), { frame, into: ALREADY_CLOSE + since * 1.4 * hurry, yaw: 0.18 * way }) });
    if (cast.some(({ pose }) => pose.size > GIANT) && step.kind !== "wear") return { eagerness: BRISK, aim: shotFor("low", everybody, { frame, yaw: 0.24 * way }) };
    switch (step.kind) {
      case "say": {
        if (step.mood === "shocked") return closeOn(step.who, 0.5, since < CRASHES_FOR ? CRASH : EASY);
        const [speaker, listener] = [find(step.who), cast.find(({ id }) => id !== step.who)];
        const isPair = cast.length === 2 && speaker && listener && Math.hypot(speaker.pose.x - listener.pose.x, speaker.pose.z - listener.pose.z) < COSY && listener.pose.size >= speaker.pose.size * 0.8;
        if (isPair && luck > 0.78) return { eagerness: EASY, aim: overTheShoulder(listener.pose, { ...speaker.pose, height: topOf(speaker) - speaker.pose.y }, way) };
        return luck < 0.5 ? closeOn(step.who, COSY) : luck < 0.9 ? closeOn(step.who, 1.2) : wide();
      }
      case "act": return step.action === "fall-over" ? wide(BRISK) : closeOn(step.who, 1.9);
      case "all": return orbit(everybody);
      case "perform": {
        const name = typeof step.move === "string" ? step.move : step.move.id;
        if (!step.with || !find(step.with)) return pulledBack(closeOn(step.who, 0.5, BRISK), 1.35);
        if (TENDER.has(name)) return closeOnBoth(step.who, step.with, EASY, 1.6);
        if (!BLOWS.has(name)) return closeOnBoth(step.who, step.with, BRISK);
        const { seconds, answer } = moveOf(step.move);
        const landed = ((since - GETS_THERE + BEFORE_IT_LANDS) % seconds) - seconds * (answer?.at ?? 0.5);
        return since > GETS_THERE && landed > 0 && landed < SHOWS_IT_LAND ? { eagerness: CRASH, aim: shotFor("low", around(near(step.with, 0.5)), { frame, yaw: 0.35 * way }) } : closeOnBoth(step.who, step.with, BRISK);
      }
      case "hold": return closeOn(step.who, 0.8);
      case "give": return closeOnBoth(step.who, step.to, BRISK);
      case "throw": return pulledBack({ eagerness: BRISK, aim: shotFor("wide", both(step.who, step.to), { frame, yaw: 0.2 * way }) }, 1.1);
      case "brawl": return orbit(both(step.who, step.with));
      case "ride": return pulledBack({ eagerness: BRISK, aim: shotFor("wide", both(step.who, step.on), { frame, yaw: 0.2 * way }) }, 1.3);
      case "move": return step.to === "round" ? pulledBack({ eagerness: BRISK, aim: { ...wide().aim, pitch: 0.32 } }, 1.1) : wide(BRISK);
      case "arrive": case "leave": return wide(BRISK);
      case "wear": return since < ADMIRES_FROM ? pulledBack(closeOn(step.who, 0.5, since < CRASHES_FOR ? CRASH : EASY), 1.15) : closeOn(step.who, 2.6);
      case "become": return closeOn(step.who, 0.5);
      case "change": return closeOn(step.who, 3, BRISK);
      case "thing": return wide(EASY, { yaw: 0.16 * way });
      case "paint": return pulledBack(wide(BRISK), 1.35, 1.1);
      /** With the sky over their heads. */
      case "weather": case "sky": return pulledBack({ eagerness: EASY, aim: shotFor("low", everybody, { frame, yaw: way * (share - 0.5) * 0.35 }) }, 1.25, 0.9);
      case "burst": return step.burst === "fireworks" ? pulledBack({ eagerness: BRISK, aim: shotFor("low", everybody, { frame, yaw: 0.15 * way }) }, 1.7, 1.5) : orbit(find(step.at) ? around(near(step.at, COSY)) : everybody);
    }
  };
  return { choose, film };
};
