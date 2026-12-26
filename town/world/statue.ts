/** Whoever was unveiled last, in stone, on the pedestal on the square. It gets out of the way of anybody who wants to stand there. */
import { smooth } from "../drawing/geometry.ts";
import type { Look } from "../src/look.ts";
import { placeCalled } from "../src/places.ts";
import type { Resident } from "../src/residents.ts";
import { passing } from "./acting.ts";
import type { Somebody } from "./staging.ts";

export const STATUE = "statue";
const PEDESTAL = placeCalled("pedestal")!;
/** Times as large as life, and metres. */
const [LARGER, STEPS_ASIDE_FROM, SINKS] = [1.25, 1.6, 3];
/** Of the salute it is caught in. */
const CAUGHT_AT = 1.1;
/** What is lighter on somebody is lighter in stone. */
const inStone = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number];
  const light = 0.5 + 0.42 * (0.3 * r + 0.59 * g + 0.11 * b);
  return `#${[1, 0.965, 0.9].map((tint) => Math.round(light * tint * 255).toString(16).padStart(2, "0")).join("")}`;
};
const looks = new WeakMap<Look, Look>();
export const stoneLook = (look: Look): Look => {
  let stone = looks.get(look);
  if (!stone) looks.set(look, (stone = { ...(JSON.parse(JSON.stringify(look).replace(/#[0-9a-f]{6}(?=")/g, inStone)) as Look), id: STATUE }));
  return stone;
};
const awayFromIt = ({ pose }: Pick<Somebody, "pose">) => Math.hypot(pose.x - PEDESTAL.spot.x, pose.z - PEDESTAL.spot.z);
export const statueOf = ({ look }: Pick<Resident, "look">, people: readonly Pick<Somebody, "pose">[]): Somebody => {
  const { spot: { x, z }, faces, up } = PEDESTAL;
  const [{ pose, role, look: stone, things }] = passing({ look: stoneLook(look) }, PEDESTAL.spot, { t: 0, action: "stand", mood: "proud", move: "salute", since: CAUGHT_AT }).performers;
  const nearest = Math.min(STEPS_ASIDE_FROM, ...people.map(awayFromIt));
  return { key: STATUE, id: STATUE, role, look: stone, things, led: "town", pose: { ...pose, x, z, y: up!.height - SINKS * smooth(1 - nearest / STEPS_ASIDE_FROM), yaw: faces, size: pose.size * LARGER } };
};
/** What it would look like if somebody had it now. Whoever is on the pedestal just then is not in the picture. */
export const imaginedOf = (one: Pick<Resident, "look">, people: readonly Somebody[]): readonly Somebody[] => [...people.filter((other) => awayFromIt(other) >= STEPS_ASIDE_FROM), statueOf(one, [])];
