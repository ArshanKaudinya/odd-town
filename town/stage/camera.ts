/** Where the camera is. It cuts between people while they talk and strolls along the street when nobody does. */
import type { Camera } from "../../render/src/camera.ts";
import type { Performer, StagedThing } from "../../render/src/director.ts";
import { clamp, lerp, smooth, type Vec3 } from "../../render/src/geometry.ts";
import { HEIGHT, WIDTH } from "../../render/src/timing.ts";
import { LENGTH } from "../src/street.ts";
import type { Scene } from "../src/town.ts";
import { setOf, topOf } from "./acting.ts";

const FOV = 30;
const HALF = Math.tan((FOV * Math.PI) / 360);
const RATIO = WIDTH / HEIGHT;
interface Frame { readonly left: number; readonly right: number; readonly top: number; readonly bottom: number; readonly z: number }
/** Room over heads for a bubble, and under feet for the name of the scene. */
const framed = ({ left, right, top, bottom, z }: Frame, azimuth: number, pushed: number): Camera => {
  const [wide, high] = [right - left, top - bottom];
  const distance = Math.max(wide / (2 * HALF * RATIO), high / (2 * HALF)) * (1 - pushed * 0.07);
  const target = [(left + right) / 2, (top + bottom) / 2, z] as const;
  return { target, eye: [target[0] + Math.sin(azimuth) * distance, Math.max(0.5, target[1] + distance * 0.075), z + Math.cos(azimuth) * distance], fovDegrees: FOV, roll: 0 };
};

const LOOK_SECONDS = 12;
const STROLL_SECONDS = 130;
/** Which stretch of `LOOK_SECONDS` this is, and how far into it. */
export const lookAt = (time: number) => ({ turn: Math.floor(time / LOOK_SECONDS), since: time % LOOK_SECONDS });
export const startOfLook = (turn: number) => turn * LOOK_SECONDS;
/** Up and down the street, for when nobody is worth stopping for. */
export const strolling = (time: number): Camera => {
  const swing = (time % (STROLL_SECONDS * 2)) / STROLL_SECONDS;
  const x = lerp(7, LENGTH - 7, swing < 1 ? smooth(swing) : 1 - smooth(swing - 1));
  return framed({ left: x - 6.2, right: x + 6.2, top: 5.4, bottom: -1.5, z: -0.6 }, 0.05 * Math.sin(time / 17), 0);
};
/** Keeps an eye on one person going about their day, sliding past a little as it does. */
export const watching = ([x, , z]: Vec3, since: number, turn: number): Camera => {
  const side = turn % 2 ? 1 : -1;
  const slide = side * (since / LOOK_SECONDS - 0.5) * 1.1;
  return framed({ left: x + slide - 3.4, right: x + slide + 3.4, top: 3.1, bottom: -0.75, z }, side * 0.07, since / LOOK_SECONDS);
};

/** How far into a look the camera has stopped sliding. */
export const LOOKS_STILL = LOOK_SECONDS / 2;
/** Wherever somebody drags it, as wide as they like. */
export const roaming = (x: number, wide: number): Camera => framed({ left: x - wide / 2, right: x + wide / 2, top: Math.max(3.2, wide * 0.44), bottom: -Math.max(0.75, wide * 0.12), z: -0.6 }, 0, 0);

const ANGLES = [0.1, -0.13, 0.16, -0.08];
export const filming = (scene: Scene, performers: readonly Performer[], things: readonly StagedThing[], into: number): Camera => {
  const { cues } = setOf(scene);
  const index = Math.max(0, cues.findLastIndex(({ from }) => from <= into));
  const cue = cues[index]!;
  const { step, from, until } = cue;
  const pushed = clamp((into - from) / (until - from));
  const close = step.kind === "say" && index > 0 && index % 3 !== 0 ? performers.find(({ role }) => role.character.id === step.who) : undefined;
  if (close) {
    const [x, top, z] = topOf(close);
    const face = Math.max(0.9, close.pose.size * close.pose.headScale) ;
    return framed({ left: x - 1.5 * face, right: x + 1.5 * face, top: top + 0.62 * face, bottom: top - 1.25 * face, z }, ANGLES[index % 4]! * 1.5, pushed);
  }
  const [tops, sides] = [performers.map(topOf), performers.map(({ pose, role }) => ({ left: pose.x - role.build.shoulder * pose.size, right: pose.x + role.build.shoulder * pose.size }))];
  const boxes = things.filter(({ inHand }) => !inHand).map(({ design, at }) => ({ left: at[3]! - design.width / 2, right: at[3]! + design.width / 2, top: Math.min(8, at[7]! + design.height) }));
  const settled = [...sides, ...boxes].map((one) => ({ left: Math.max(scene.x - 6, one.left), right: Math.min(scene.x + 6, one.right) }));
  return framed({ left: Math.min(...settled.map((one) => one.left)) - 0.7, right: Math.max(...settled.map((one) => one.right)) + 0.7, top: Math.max(2.1, ...tops.map(([, y]) => y), ...boxes.map(({ top }) => top)) + 0.75, bottom: -0.45, z: 0 }, ANGLES[index % 4]!, pushed);
};
