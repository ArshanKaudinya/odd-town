/** Where the picture is taken from. It goes after the action, stays with one person, or goes wherever somebody drags it. */
import * as THREE from "three";
import { clamp } from "../../render/src/geometry.ts";
import { LENGTH } from "../src/street.ts";
import { BETWEEN_STREETS, streetZ } from "./map.ts";

export type Watching = { readonly kind: "action" } | { readonly kind: "person"; readonly who: string } | { readonly kind: "free" } | { readonly kind: "map" };
/** Looks at x, y, z from so many metres away. Yaw goes round, pitch goes up. */
export interface Aim { readonly x: number; readonly y: number; readonly z: number; readonly yaw: number; readonly pitch: number; readonly distance: number }
/** How much of the picture is covered by what lies over it, in pixels. */
export interface Covered { readonly right: number; readonly bottom: number; readonly top: number }

const [CLOSEST, FURTHEST, WIDEST_TURN] = [7, 230, 1.15];
const [LOWEST, HIGHEST] = [0.1, 1.25];
/** A camera that has further to go than this is there at once. */
const TOO_FAR = 50;
const MOST_STREETS_ON_MAP = 6;
const [WIDE_LENS, TALL_LENS] = [28, 34];
export const START: Aim = { x: LENGTH / 2, y: 1.4, z: 0, yaw: 0, pitch: 0.3, distance: 34 };

export const createCamera = () => {
  const lens = new THREE.PerspectiveCamera(WIDE_LENS, 16 / 9, 1, 620);
  let [now, wanted] = [START, START];
  let covered: Covered = { right: 0, bottom: 0, top: 0 };
  let shownCovered = covered;
  let size = { width: 16, height: 9 };
  let isPlaced = false;
  const isTall = () => size.width < size.height;
  const kept = (aim: Aim, streets: number): Aim => ({
    ...aim, x: clamp(aim.x, -4, LENGTH + 4), z: clamp(aim.z, streetZ(streets - 1) - 4, 6),
    yaw: clamp(aim.yaw, -WIDEST_TURN, WIDEST_TURN), pitch: clamp(aim.pitch, LOWEST, HIGHEST), distance: clamp(aim.distance, CLOSEST, FURTHEST),
  });
  return {
    lens, isTall,
    /** How wide the uncovered part of the picture is for each unit of height. */
    freeAspect: () => Math.max(0.2, (size.width - covered.right) / size.height),
    now: () => now, wanted: () => wanted,
    aim: (at: Partial<Aim>) => { wanted = { ...wanted, ...at }; },
    /** Moves from where it is now, not from where it was going. */
    takeOver: () => { wanted = now; },
    keepWithin: (streets: number) => { wanted = kept(wanted, streets); },
    pan: (dx: number, dy: number) => {
      const metres = (wanted.distance * 0.5) / size.height;
      const [c, s] = [Math.cos(wanted.yaw), Math.sin(wanted.yaw)];
      wanted = { ...wanted, x: wanted.x - (dx * c + dy * s * 1.4) * metres, z: wanted.z - (dy * c * 1.4 - dx * s) * metres };
    },
    turn: (yaw: number, pitch = 0) => { wanted = { ...wanted, yaw: wanted.yaw + yaw, pitch: wanted.pitch + pitch }; },
    zoom: (by: number) => { wanted = { ...wanted, distance: wanted.distance * by }; },
    cover: (by: Covered) => { covered = by; },
    covered: () => shownCovered,
    resize: (width: number, height: number) => { size = { width, height }; lens.aspect = width / height; lens.fov = isTall() ? TALL_LENS : WIDE_LENS; },
    /** From high up, with as many streets as can be told apart. */
    overTown: (streets: number, near: number): Partial<Aim> => {
      const shown = Math.min(streets, MOST_STREETS_ON_MAP);
      const first = clamp(near - Math.floor(shown / 2), 0, streets - shown);
      const deep = shown * BETWEEN_STREETS + 12;
      const [free, high] = [Math.max(1, size.width - covered.right), Math.max(200, size.height - covered.bottom - covered.top)];
      return { x: LENGTH / 2, y: 0, z: streetZ(first + (shown - 1) / 2), yaw: 0.3, pitch: 0.74, distance: Math.max((200 * size.height) / free, ((deep * 0.68 + 14) * 2 * size.height) / high) * (isTall() ? 0.72 : 1) };
    },
    move: (seconds: number, eagerness: number) => {
      const far = Math.hypot(wanted.x - now.x, wanted.z - now.z) > TOO_FAR + now.distance * 0.5;
      const k = isPlaced && !far ? 1 - Math.exp(-seconds * eagerness) : 1;
      const towards = (from: number, to: number) => from + (to - from) * k;
      isPlaced = true;
      now = { x: towards(now.x, wanted.x), y: towards(now.y, wanted.y), z: towards(now.z, wanted.z), yaw: towards(now.yaw, wanted.yaw), pitch: towards(now.pitch, wanted.pitch), distance: towards(now.distance, wanted.distance) };
      shownCovered = { right: towards(shownCovered.right, covered.right), bottom: towards(shownCovered.bottom, covered.bottom), top: towards(shownCovered.top, covered.top) };
      const out = Math.cos(now.pitch) * now.distance;
      lens.position.set(now.x + Math.sin(now.yaw) * out, now.y + Math.sin(now.pitch) * now.distance, now.z + Math.cos(now.yaw) * out);
      lens.lookAt(now.x, now.y, now.z);
      lens.setViewOffset(size.width, size.height, shownCovered.right / 2, (shownCovered.bottom - shownCovered.top) / 2, size.width, size.height);
    },
  };
};
export type TownCamera = ReturnType<typeof createCamera>;
