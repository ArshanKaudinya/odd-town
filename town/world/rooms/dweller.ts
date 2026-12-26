/** Whoever is in the room: walks, leaps over what is in the way, and sits, lies or stands on things. */
import { Group, Vector3, type Object3D } from "three";
import { clamp, lerp, smooth } from "../../drawing/geometry.ts";
import type { Pose } from "../../drawing/pose.ts";
import type { Action, Mood } from "../../drawing/vocabulary.ts";
import type { Look } from "../../src/look.ts";
import { pairOfSteps, passing, topOf, type Performer } from "../acting.ts";
import { createFigure, type Figure } from "../figure.ts";
import { flowing, landed, laidOver } from "../layers.ts";
import { discard } from "../solids.ts";
import { arc, type Stay } from "./craft.ts";
import { DOORSTEP } from "./shell.ts";
import type { Spot, Step } from "./ways.ts";

/** Metres a second, and each second. */
const [WALKS, GATHERS, SLOWS] = [3.1, 14, 11];
const TURNS = 11;
/** Seconds in the air for so many metres, and how high. */
const [LEAPS, LEAP_HIGH] = [(metres: number) => 0.34 + metres * 0.09, 0.95];
const GETS_ON = 0.42;
/** Most of what there is to look at is this high. */
const LOOKS_AT = 0.8;
/** From the middle of a back to its outside. */
const BACK = 0.15;
const apart = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from));

interface Doing { readonly action: Action; readonly mood: Mood; readonly from: number }
interface Seat { readonly stay: Stay; readonly on: Object3D; readonly turned: number; readonly from: number; until?: number }
const RESTS: Doing = { action: "stand", mood: "happy", from: 0 };

export const createDweller = (parent: Object3D, { onStep, isStill }: { readonly onStep: () => void; readonly isStill: boolean }) => {
  let who: { readonly key: string; readonly look: Look; readonly role: Performer["role"]; readonly figure: Figure } | undefined;
  let [x, z, heading, speed, steps, up, size] = [DOORSTEP.x, DOORSTEP.z, Math.PI / 2, 0, 0, 0, 1];
  let way: readonly Step[] = [];
  let arrives: (() => void) | undefined;
  let leap: { readonly from: Spot; readonly lasts: number; gone: number } | undefined;
  let turnsTo: number | undefined;
  let cameDown = -9;
  let [doing, before]: [Doing, Doing] = [RESTS, RESTS];
  let seat: Seat | undefined;
  const gaze: { at: readonly [number, number, number]; weight: number; isWanted: boolean } = { at: [0, 0, 0], weight: 0, isWanted: false };
  let top = 1.7;
  const [seatAt, holder] = [new Vector3(), new Group()];
  parent.add(holder);

  const begin = (next: Doing) => { [before, doing] = [doing, next]; };
  const halt = () => { [way, arrives, leap, speed, up] = [[], undefined, undefined, 0, 0]; };
  const go = (seconds: number, now: number) => {
    const next = way[0];
    if (!next) { speed = 0; if (turnsTo !== undefined) heading += apart(heading, turnsTo) * (1 - Math.exp(-TURNS * seconds)); return; }
    if (next.isLeap) {
      leap ??= { from: { x, z }, lasts: LEAPS(Math.hypot(next.x - x, next.z - z)), gone: 0 };
      leap.gone += seconds;
      const k = clamp(leap.gone / leap.lasts);
      [x, z, up] = [lerp(leap.from.x, next.x, k), lerp(leap.from.z, next.z, k), arc(k) * LEAP_HIGH];
      heading += apart(heading, Math.atan2(next.x - leap.from.x, next.z - leap.from.z)) * (1 - Math.exp(-TURNS * 1.6 * seconds));
      if (k >= 1) { [leap, up, cameDown, way] = [undefined, 0, now, way.slice(1)]; onStep(); if (!way.length) finish(); }
      return;
    }
    const [dx, dz] = [next.x - x, next.z - z];
    const ahead = Math.hypot(dx, dz);
    const isLast = way.length === 1 || way[1]!.isLeap;
    const left = isLast ? ahead : ahead + 0.6;
    const wanted = Math.min(WALKS, Math.sqrt(2 * SLOWS * left) + 0.15);
    const off = apart(heading, Math.atan2(dx, dz));
    if (ahead > 0.05) heading += off * (1 - Math.exp(-TURNS * seconds));
    speed += clamp(wanted * (Math.abs(off) > 1.3 ? 0.35 : 1) - speed, -SLOWS * 2 * seconds, GATHERS * seconds);
    const by = Math.min(ahead, speed * seconds);
    if (ahead > 0) { x += (dx / ahead) * by; z += (dz / ahead) * by; }
    walked(by);
    if (ahead - by < (isLast ? 0.015 : 0.16)) { way = way.slice(1); if (!way.length) finish(); }
  };
  const walked = (metres: number) => {
    const next = steps + metres / pairOfSteps(speed, who?.look.height ?? 1);
    if (Math.floor(next * 2) !== Math.floor(steps * 2)) onStep();
    steps = next;
  };
  const finish = () => { speed = 0; const then = arrives; arrives = undefined; then?.(); };

  const standing = (look: Look, now: number): Pose => {
    const played = ({ action, mood, from }: Doing) => passing({ look }, { x, z }, {
      t: now % 3600, action, mood, since: now - from, stride: { heading, speed, steps, leans: 0, up },
      drawn: gaze.weight > 0.02 ? [{ weight: gaze.weight, at: gaze.at }] : [],
    }).performers[0].pose;
    const k = smooth((now - doing.from) / 0.25);
    const pose = k < 1 ? flowing(played(before), played(doing), k) : played(doing);
    return laidOver(pose, isStill ? {} : landed(now - cameDown, 0.7));
  };
  /** Their hips, the back of their head or their feet are where the piece wants them. */
  const staying = (look: Look, { stay: { how, at, faces = 0, moves }, on, turned, from }: Seat, now: number): Pose => {
    seatAt.set(...at).applyMatrix4(on.matrixWorld);
    const yaw = turned + faces;
    const action = how === "sits" ? "sit" : "stand";
    const { pose, role } = passing({ look }, { x: seatAt.x, z: seatAt.z }, { t: now % 3600, action, mood: "happy", since: now - from, stride: { heading: yaw, speed: 0, steps: 0, leans: 0, up: 0 } }).performers[0];
    const tall = topOf({ role, pose: { ...pose, y: 0 } });
    const placed: Pose = how === "lies"
      ? { ...pose, x: seatAt.x + Math.sin(yaw) * (tall - 0.2), z: seatAt.z + Math.cos(yaw) * (tall - 0.2), y: seatAt.y + BACK * look.height, yaw, lean: -Math.PI / 2, roll: 0, headYaw: 0, headPitch: 0.1, legs: [0, 0], leftArm: [0, 0.12], rightArm: [0, 0.12], expression: { ...pose.expression, eyeOpen: 0, mouth: "smile" } }
      : { ...pose, yaw, y: how === "sits" ? pose.y + seatAt.y : seatAt.y };
    return moves ? laidOver(placed, moves(now - from, tall)) : placed;
  };
  return {
    holder,
    show: (look: Look) => {
      const key = JSON.stringify(look);
      if (who?.key === key) return;
      const { role, things } = passing({ look }, { x: 0, z: 0 }, { t: 0, action: "stand", mood: "happy", since: 0 }).performers[0];
      if (who) discard(who.figure.root);
      const figure = createFigure(look, things, { isCloseUp: true });
      who = { key, look, role, figure };
      holder.add(figure.root);
    },
    where: () => ({ x, z, heading, up, top }),
    isBusy: () => way.length > 0 || speed > 0,
    isSeated: () => seat !== undefined && seat.until === undefined,
    /** Along these steps, and does something at the end of them. */
    follow: (next: readonly Step[], then?: () => void) => { halt(); turnsTo = undefined; way = next; arrives = then; if (!next.length) finish(); },
    halt,
    /** By hand. `isFree` tells where there is floor. */
    stroll: (dx: number, dz: number, seconds: number, isFree: (at: Spot) => boolean) => {
      halt();
      const long = Math.hypot(dx, dz);
      if (!long) return;
      heading += apart(heading, Math.atan2(dx, dz)) * (1 - Math.exp(-TURNS * seconds));
      speed = WALKS * 0.9;
      const [by, was] = [(speed * seconds) / long, { x, z }];
      if (isFree({ x: x + dx * by, z })) x += dx * by;
      if (isFree({ x, z: z + dz * by })) z += dz * by;
      const metres = Math.hypot(x - was.x, z - was.z);
      if (metres < 1e-4) speed = 0;
      walked(metres);
    },
    stops: () => { if (!way.length) speed = 0; },
    turn: (to: number) => { turnsTo = to; },
    put: (at: Spot, faces: number) => { halt(); [x, z, heading, turnsTo] = [at.x, at.z, faces, undefined]; },
    grow: (to: number) => { size = to; },
    play: (action: Action, mood: Mood, now: number) => begin({ action, mood, from: now }),
    rest: (now: number) => { if (doing.action !== "stand") begin({ ...RESTS, from: now }); },
    /** Gets onto something. `turned` is which way it faces. */
    stay: (stay: Stay, on: Object3D, turned: number, now: number) => { seat = { stay, on, turned, from: now }; },
    /** Gets off again, to a place on the floor. */
    leave: (to: Spot, now: number) => { if (!seat || seat.until !== undefined) return; seat.until = now; heading = seat.turned + (seat.stay.faces ?? 0); [x, z] = [to.x, to.z]; },
    drop: () => { seat = undefined; },
    look: (at: { readonly x: number; readonly z: number } | undefined) => { gaze.isWanted = Boolean(at); if (at) gaze.at = [at.x, LOOKS_AT, at.z]; },
    move: (seconds: number, now: number) => {
      if (!who) return;
      gaze.weight = clamp(gaze.weight + (gaze.isWanted ? 1 : -1) * seconds * 4);
      if (!seat || seat.until !== undefined) go(seconds, now);
      let pose = standing(who.look, now);
      if (seat) {
        const { from, until } = seat;
        const k = isStill ? Number(until === undefined) : until === undefined ? clamp((now - from) / GETS_ON) : 1 - clamp((now - until) / GETS_ON);
        if (k <= 0 && until !== undefined) { seat = undefined; cameDown = now; } else {
          const on = staying(who.look, seat, now);
          const near = { ...pose, yaw: on.yaw - apart(pose.yaw, on.yaw) };
          pose = k < 1 ? { ...flowing(near, on, smooth(k)), y: lerp(near.y, on.y, smooth(k)) + arc(k) * 0.35 } : on;
        }
      }
      top = pose.lean < -1 ? pose.y + 0.3 : topOf({ role: who.role, pose });
      holder.visible = size > 0.02;
      who.figure.pose({ ...pose, size: pose.size * size }, { time: now });
    },
    close: () => { if (who) discard(who.figure.root); holder.removeFromParent(); },
  };
};
export type Dweller = ReturnType<typeof createDweller>;
