/** What everything that can be used in town has in common: what it is told of the moment, its colours, and the little ways in which it moves. */
import * as THREE from "three";
import { clamp, smooth } from "../drawing/geometry.ts";
import type { Place } from "../src/places.ts";
import { dusk } from "./ambience.ts";
import type { Carving, Pair, Triple } from "./carving.ts";
import type { Piece, Workshop } from "./workshop.ts";

export const SIDES = [-1, 1] as const;
export const TAU = Math.PI * 2;
export const [CREAM, RED, TEAL, YELLOW, PINK, NAVY] = ["#fff6e2", "#e8604f", "#3f9c9a", "#f4c03a", "#e889a8", "#3f4f86"] as const;
/** What steps are covered with. */
export const TREAD = "#e2bd86";
/** Somebody's feet, from the middle of the place. */
export interface Feet { readonly x: number; readonly y: number; readonly z: number }
export interface Moment {
  /** Fine enough to move by, and at rest for whoever wants nothing to move. */ readonly t: number;
  /** Seconds since somebody started to use it. */ readonly used?: number; /** The same as long as things may fly about. */ readonly flying?: number;
  /** How far something gets in this moment that comes to rest by itself. */ readonly eased: number;
  readonly feet: readonly Feet[];
  /** Which answer whoever watches gave it when they did its odd job, counted from 0. Without one, they have not. */ readonly helped?: number;
}
export interface Amusement {
  /** What can be pressed. */ readonly size: Triple;
  readonly move?: (now: Moment) => void; /** How far the ground gives way there. */ readonly givesAt?: (x: number, z: number) => number;
}
export type Make = (shop: Workshop, root: THREE.Object3D, place: Place) => Amusement;

const [GLOWS_BY_DAY, GLOWS_BY_NIGHT] = [new THREE.Color("#c9bf9a"), new THREE.Color("#ffd98a")];
/** The colour of a lamp at this hour. */
export const lit = (piece: Piece, strength = 1) => piece.tint.copy(GLOWS_BY_DAY).lerp(GLOWS_BY_NIGHT, smooth(dusk.value)).multiplyScalar(strength);
const [POSTER_BY_DAY, POSTER_BY_NIGHT] = [new THREE.Color("#fffaf0"), new THREE.Color("#8d80b8")];
/** What is painted gets darker with everything round it. */
export const unlit = (piece: Piece) => piece.tint.copy(POSTER_BY_DAY).lerp(POSTER_BY_NIGHT, dusk.value);
/** From 0 to 1 and back within `of`, once every `every` seconds. */
export const hop = (time: number, every: number, of: number) => { const k = (time % every) / of; return k < 1 ? Math.sin(k * Math.PI) : 0; };
export const popped = (k: number) => (k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2);
export const bulb = (to: Carving, at: Triple, size = 0.13) => to.ball("#ffffff", [size, size, size], at, { sides: 5, lit: true, bare: true });
/** How many seconds have gone by since it was last asked, for what goes on from where it was. */
export const stopwatch = () => { let last: number | undefined; return (t: number) => { const passed = last === undefined ? 0 : clamp(t - last, 0, 0.1); last = t; return passed; }; };
/** A star with so many points, as an outline. */
export const starOutline = (points: number, inner: number, outer: number): Pair[] => Array.from({ length: points * 2 }, (_, i) => { const [angle, out] = [(i / points) * Math.PI, i % 2 ? inner : outer]; return [Math.sin(angle) * out, Math.cos(angle) * out]; });
