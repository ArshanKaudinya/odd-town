/** Where the picture is taken from. It goes after the action, stays with one person, or goes wherever somebody drags it. */
import * as THREE from "three";
import { clamp, lerp, smooth } from "../../render/src/geometry.ts";
import { LENGTH, SQUARE } from "../src/street.ts";
import { streetZ } from "./map.ts";

export type Watching = { readonly kind: "action" } | { readonly kind: "person"; readonly who: string } | { readonly kind: "free" } | { readonly kind: "map" };
/** Looks at x, y, z from so many metres away. Yaw goes round, pitch goes up. */
export interface Aim { readonly x: number; readonly y: number; readonly z: number; readonly yaw: number; readonly pitch: number; readonly distance: number }
/** How much of the picture is covered by what lies over it, in pixels. */
export interface Covered { readonly right: number; readonly bottom: number; readonly top: number }
/** What can be seen past what lies over the picture: how far up and across from the middle, for each metre away. */
export interface Frame { readonly up: number; readonly across: number }
interface Place { readonly x: number; readonly z: number }

const CLOSEST = 3.6;
const [LOWEST, HIGHEST] = [0.015, 1.5];
/** The lens never sinks into the ground. */
const KNEE_HEIGHT = 0.55;
/** A camera that has further to go than this is there at once. */
const TOO_FAR = 90;
const MOST_STREETS_ON_MAP = 9;
/** Close by it is a portrait lens. The further away, the more it takes in, and the deeper the town looks. */
const LENSES = { wide: [29, 43], tall: [35, 52] } as const;
const [CLOSE_UP, FROM_AFAR] = [11, 48];
const GLIDES_FOR = 0.24;
/** So many metres to each side of what is looked at should be seen, too. */
const AROUND_IT = 4;
const FULL_TURN = Math.PI * 2;
const START: Aim = { x: LENGTH / 2, y: 2.2, z: -1, yaw: 0.24, pitch: 0.2, distance: 34 };

const [SIN, COS] = [Math.sin, Math.cos];
const nearestTurn = (yaw: number, to: number) => yaw + Math.round((to - yaw) / FULL_TURN) * FULL_TURN;
/** Where the lens is. */
const lensOf = ({ x, y, z, yaw, pitch, distance }: Aim) => { const out = COS(pitch) * distance; return { x: x + SIN(yaw) * out, y: Math.max(KNEE_HEIGHT, y + SIN(pitch) * distance), z: z + COS(yaw) * out }; };
/** How far away the camera has to be for all of these points to be in the picture. */
const distanceFor = (points: readonly (readonly [x: number, y: number, z: number])[], { x, y, z, yaw, pitch }: Omit<Aim, "distance">, { up, across }: Frame) => points.reduce((most, [px, py, pz]) => {
  const [dx, dy, dz] = [px - x, py - y, pz - z];
  const [right, back] = [dx * COS(yaw) - dz * SIN(yaw), dx * SIN(yaw) + dz * COS(yaw)];
  const [towards, above] = [back * COS(pitch) + dy * SIN(pitch), dy * COS(pitch) - back * SIN(pitch)];
  return Math.max(most, towards + Math.abs(right) / across, towards + Math.abs(above) / up);
}, 0);

/** Who or what a picture is of: the box they stand in. */
export interface Subject { readonly x: number; readonly z: number; readonly width: number; readonly height: number; readonly depth?: number }
interface Filming { readonly frame: Frame; /** Seconds since the shot began. */ readonly into?: number; /** Nothing moves by itself. */ readonly still?: boolean; readonly yaw?: number }
/** Room above heads for what they say, as a share of their height. */
const HEADROOM = 0.42;
const PUSHES_IN_FOR = 7;
const framed = ({ x, z, width, height, depth = 1 }: Subject, { frame, yaw, pitch, closer = 1, up = 0 }: { readonly frame: Frame; readonly yaw: number; readonly pitch: number; readonly closer?: number; readonly up?: number }): Aim => {
  const top = height * (1 + HEADROOM);
  const at = { x, y: top * 0.5 + up, z, yaw, pitch };
  const corners = [-1, 1].flatMap((side) => [-1, 1].flatMap((end) => [0, top].map((y) => [x + (side * width) / 2, y, z + (end * depth) / 2] as const)));
  return { ...at, distance: Math.max(CLOSEST, distanceFor(corners, at, frame) * 1.06 * closer) };
};
type ShotKind = "wide" | "push-in" | "orbit" | "low" | "top" | "reveal";
/** The ways to film a scene. */
export const shotFor = (kind: ShotKind, subject: Subject, { frame, into = 0, still = false, yaw = 0 }: Filming): Aim => {
  const t = still ? 0 : into;
  switch (kind) {
    case "wide": return framed(subject, { frame, pitch: 0.17, yaw: yaw + SIN(t * 0.1) * 0.16, closer: 1.15 });
    case "push-in": return framed(subject, { frame, pitch: 0.12, yaw, closer: lerp(1.3, 0.92, still ? 1 : smooth(clamp(t / PUSHES_IN_FOR))) });
    case "orbit": return framed(subject, { frame, pitch: 0.16, yaw: yaw + t * 0.13 });
    /** From knee height, so that they tower over whoever looks. */
    case "low": return framed(subject, { frame, pitch: 0.02, yaw, up: subject.height * 0.12, closer: 0.95 });
    case "top": return framed(subject, { frame, pitch: 1.2, yaw, closer: 1.2 });
    /** Starts close and rises until the whole street is there. */
    case "reveal": { const k = still ? 1 : smooth(clamp(t / PUSHES_IN_FOR)); return framed(subject, { frame, pitch: lerp(0.08, 0.36, k), yaw: yaw + (1 - k) * 0.4, closer: lerp(0.9, 2.6, k) }); }
  }
};
/** Past the shoulder of one person at another. */
export const overTheShoulder = (whose: Place, at: Place & { readonly height: number }, side: -1 | 1 = 1): Aim => {
  const [dx, dz] = [whose.x - at.x, whose.z - at.z];
  return { x: lerp(at.x, whose.x, 0.25), y: at.height * 0.72, z: lerp(at.z, whose.z, 0.25), yaw: Math.atan2(dx, dz) + side * 0.3, pitch: 0.07, distance: Math.hypot(dx, dz) * 0.75 + 3.4 };
};
/** Walks along with somebody, a little to the side. `heading` is the yaw they walk in; without one they are seen from the front of the street. */
export const following = ({ x, y = 0, z, height, heading }: Place & { readonly y?: number; readonly height: number; readonly heading?: number }, { frame, into = 0, still = false }: Omit<Filming, "yaw">): Aim => {
  /** From behind, on the side away from the houses. */
  const [left, right] = [(heading ?? 0) + Math.PI - 0.55, (heading ?? 0) + Math.PI + 0.55];
  const yaw = heading === undefined ? (still ? 0 : SIN(into * 0.12) * 0.35) : COS(left) > COS(right) ? left : right;
  const aim = framed({ x, z, width: 3.4, height, depth: 1 }, { frame, yaw, pitch: 0.15, closer: 1.35 });
  return { ...aim, y: aim.y + y };
};

export const createCamera = () => {
  const lens = new THREE.PerspectiveCamera(LENSES.wide[0], 16 / 9, 0.8, 2400);
  let [now, wanted] = [START, START];
  let covered: Covered = { right: 0, bottom: 0, top: 0 };
  let shownCovered = covered;
  let size = { width: 16, height: 9 };
  let isPlaced = false;
  let streets = 1;
  /** Pixels a second, after a flick. */
  let glide = { x: 0, y: 0 };
  const isTall = () => size.width < size.height;
  const halfHeightAt = (distance: number) => { const [close, far] = LENSES[isTall() ? "tall" : "wide"]; return Math.tan((lerp(close, far, smooth(clamp((distance - CLOSE_UP) / (FROM_AFAR - CLOSE_UP)))) * Math.PI) / 360); };
  const frameAt = (distance: number): Frame => {
    const half = halfHeightAt(distance);
    return { up: half * Math.max(0.3, 1 - (covered.top + covered.bottom) / size.height), across: half * Math.max(0.2, (size.width - covered.right) / size.height) };
  };
  /** From high up, with as many streets as can be told apart. */
  const overTown = (amount: number, near: number): Aim => {
    const shown = Math.min(amount, MOST_STREETS_ON_MAP);
    const first = clamp(near - Math.floor(shown / 2), 0, amount - shown);
    const [back, front] = [streetZ(first + shown - 1) - 14, streetZ(first) + 16];
    const [left, right] = [first ? -8 : SQUARE.left - 4, LENGTH + 10];
    const at = { x: (left + right) / 2, y: 0, z: (back + front) / 2, yaw: isTall() ? 0.12 : 0.34, pitch: isTall() ? 0.95 : 0.68 };
    const { up, across } = frameAt(FROM_AFAR);
    return { ...at, distance: distanceFor([left, right].flatMap((x) => [back, front].map((z) => [x, 0, z] as const)), at, { up, across: isTall() ? across * 1.3 : across }) * 1.04 };
  };
  const furthest = () => overTown(streets, 0).distance * 1.5 + 40;
  const kept = (aim: Aim): Aim => ({
    ...aim, x: clamp(aim.x, SQUARE.left - 12, LENGTH + 40), z: clamp(aim.z, streetZ(streets - 1) - 45, 22), y: clamp(aim.y, 0, 30),
    pitch: clamp(aim.pitch, LOWEST, HIGHEST), distance: clamp(aim.distance, CLOSEST, furthest()),
  });
  /** As if the ground were held and moved. */
  const pan = (dx: number, dy: number) => {
    const metres = (2 * wanted.distance * halfHeightAt(wanted.distance)) / size.height;
    const deeper = metres / Math.max(0.34, SIN(wanted.pitch));
    const [c, s] = [COS(wanted.yaw), SIN(wanted.yaw)];
    wanted = kept({ ...wanted, x: wanted.x - dx * c * metres - dy * s * deeper, z: wanted.z + dx * s * metres - dy * c * deeper });
  };
  return {
    lens, isTall,
    /** How wide the uncovered part of the picture is for each unit of height. */
    freeAspect: () => Math.max(0.2, (size.width - covered.right) / size.height),
    /** What fits into the uncovered part, for `shotFor` and its like. */
    frame: () => frameAt(CLOSE_UP),
    now: () => now, wanted: () => wanted,
    aim: (at: Partial<Aim>) => { wanted = { ...wanted, ...at, yaw: at.yaw === undefined ? wanted.yaw : nearestTurn(at.yaw, now.yaw) }; },
    /** Moves from where it is now, not from where it was going. */
    takeOver: () => { wanted = now; glide = { x: 0, y: 0 }; },
    keepWithin: (amount: number) => { streets = amount; wanted = kept(wanted); },
    pan,
    /** Goes on for a while after a flick, in pixels a second. */
    fling: (x: number, y: number) => { glide = { x, y }; },
    turn: (yaw: number, pitch = 0) => { wanted = kept({ ...wanted, yaw: wanted.yaw + yaw, pitch: wanted.pitch + pitch }); },
    /** `around` is a place on the ground that stays where it is in the picture. */
    zoom: (by: number, around?: Place) => {
      const distance = clamp(wanted.distance * by, CLOSEST, furthest());
      const k = distance / wanted.distance;
      const at = around ?? wanted;
      wanted = kept({ ...wanted, distance, x: lerp(at.x, wanted.x, k), z: lerp(at.z, wanted.z, k) });
    },
    /** To a place somebody pressed twice. */
    flyTo: ({ x, z }: Place) => { glide = { x: 0, y: 0 }; wanted = kept({ ...wanted, x, y: 1.5, z, distance: clamp(wanted.distance * 0.42, 9, 60), pitch: Math.min(wanted.pitch, 0.42) }); },
    cover: (by: Covered) => { covered = by; },
    covered: () => shownCovered,
    resize: (width: number, height: number) => { size = { width, height }; lens.aspect = width / height; },
    overTown,
    /** Whether something of this size stands between the camera and what it looks at. */
    isBlockedBy: ({ x, z }: Place, { radius, height }: { readonly radius: number; readonly height: number }) => {
      const eye = lensOf(now);
      const [dx, dz] = [eye.x - now.x, eye.z - now.z];
      const out = Math.hypot(dx, dz);
      if (out < 0.1) return false;
      const along = ((x - now.x) * dx + (z - now.z) * dz) / out;
      if (along < radius + 1 || along > out + radius) return false;
      const aside = Math.abs((x - now.x) * dz - (z - now.z) * dx) / out;
      /** From the lens. */
      const away = Math.max(0, out - along);
      const isBeforeIt = aside < radius + (AROUND_IT * away) / out;
      const fillsPicture = away < radius * 5 && aside < radius + away * halfHeightAt(now.distance) * Math.min(2, size.width / size.height) * 0.8;
      /** What is lower than the line from the lens to the ground there hides nothing. */
      return (isBeforeIt || fillsPicture) && height > (eye.y * along) / out;
    },
    move: (seconds: number, eagerness: number) => {
      if (glide.x || glide.y) {
        pan(glide.x * seconds, glide.y * seconds);
        const left = Math.exp(-seconds / GLIDES_FOR);
        glide = Math.hypot(glide.x, glide.y) * left < 8 ? { x: 0, y: 0 } : { x: glide.x * left, y: glide.y * left };
      }
      const far = Math.hypot(wanted.x - now.x, wanted.z - now.z) > TOO_FAR + now.distance * 0.5;
      const k = isPlaced && !far ? 1 - Math.exp(-seconds * eagerness) : 1;
      const towards = (from: number, to: number) => from + (to - from) * k;
      isPlaced = true;
      now = { x: towards(now.x, wanted.x), y: towards(now.y, wanted.y), z: towards(now.z, wanted.z), yaw: towards(now.yaw, wanted.yaw), pitch: towards(now.pitch, wanted.pitch), distance: now.distance * (wanted.distance / now.distance) ** k };
      shownCovered = { right: towards(shownCovered.right, covered.right), bottom: towards(shownCovered.bottom, covered.bottom), top: towards(shownCovered.top, covered.top) };
      const eye = lensOf(now);
      lens.fov = (Math.atan(halfHeightAt(now.distance)) * 360) / Math.PI;
      lens.position.set(eye.x, eye.y, eye.z);
      lens.lookAt(now.x, now.y, now.z);
      lens.setViewOffset(size.width, size.height, shownCovered.right / 2, (shownCovered.bottom - shownCovered.top) / 2, size.width, size.height);
    },
  };
};
