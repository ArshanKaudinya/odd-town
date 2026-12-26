/** Where the house is looked at from: always from the front and above, a little to either side, and as near as somebody wants to be. */
import * as THREE from "three";
import { clamp, lerp } from "../../drawing/geometry.ts";
import { CEILING, HALF_DEEP, HALF_WIDE, SIDES } from "./craft.ts";
import { FRONT } from "./shell.ts";

const FIELD_OF_VIEW = 21;
const [YAW, CLOSEST] = [0.52, 3];
/** Turned a little, and not so far that a wall gets in the way. */
const FIRST_YAW = -0.09;
/** On a tall screen more from above, because there is room for the floor. */
const PITCH = { least: 0.2, most: 1.12, wide: 0.44, tall: 0.74 } as const;
/** How much nearer it comes to where it should be in a second. */
const GLIDES = 7;
/** Pixels between the house and whatever is around it. */
const AROUND = 14;
const CORNERS = SIDES.flatMap((x) => [-0.27, CEILING + 0.12].flatMap((y) => [-HALF_DEEP, FRONT].map((z) => new THREE.Vector3(x * (HALF_WIDE + 0.16), y, z))));
const MIDDLE = new THREE.Vector3(0, CEILING * 0.42, 0.1);
/** In pixels from the top left of the picture. */
interface Frame { readonly left: number; readonly right: number; readonly top: number; readonly bottom: number }

/** Pixels that something lies over, along the sides of the picture. */
export interface Over { readonly top: number; readonly bottom: number; readonly right: number }

export const createView = (isStill: boolean) => {
  const lens = new THREE.PerspectiveCamera(FIELD_OF_VIEW, 1, 0.5, 80);
  let [width, height] = [1, 1];
  let [yaw, pitch, zoom, tipped]: number[] = [FIRST_YAW, 0, 1, 0];
  const wanted = { yaw: FIRST_YAW, pitch: undefined as number | undefined, zoom: 1, at: MIDDLE.clone() };
  const [at, point, back] = [MIDDLE.clone(), new THREE.Vector3(), new THREE.Vector3()];
  const [free, seen] = [{ x: 0, y: 0, wide: 1, high: 1 }, { left: 0, right: 0, top: 0, bottom: 0 }];
  const pitchFor = () => wanted.pitch ?? lerp(PITCH.wide, PITCH.tall, clamp((free.high / free.wide - 0.6) / 0.9));

  const lookFrom = (far: number) => {
    back.set(Math.sin(yaw!) * Math.cos(pitch!), Math.sin(pitch!), Math.cos(yaw!) * Math.cos(pitch!));
    lens.position.copy(MIDDLE).addScaledVector(back, far);
    lens.up.set(0, 1, 0);
    lens.lookAt(MIDDLE);
    lens.updateMatrixWorld();
  };
  const across = (one: THREE.Vector3) => { point.copy(one).project(lens); return { x: ((point.x + 1) / 2) * width, y: ((1 - point.y) / 2) * height }; };
  /** How much of the picture the house takes up from here. */
  const measure = (): Frame => {
    [seen.left, seen.right, seen.top, seen.bottom] = [Infinity, -Infinity, Infinity, -Infinity];
    for (const corner of CORNERS) { const { x, y } = across(corner); seen.left = Math.min(seen.left, x); seen.right = Math.max(seen.right, x); seen.top = Math.min(seen.top, y); seen.bottom = Math.max(seen.bottom, y); }
    return seen;
  };
  /** As near as it gets with all of it inside. */
  const distance = () => {
    let [near, far] = [6, 60];
    for (let i = 0; i < 16; i++) {
      const middle = (near + far) / 2;
      lookFrom(middle);
      const { left, right, top, bottom } = measure();
      if (right - left > free.wide || bottom - top > free.high) near = middle; else far = middle;
    }
    return far;
  };
  /** Shifts the picture so that `middle` of what is seen comes to the middle of what is free, without showing nothing beside the house. */
  const shifted = (from: number, until: number, middle: number, start: number, room: number) => { const spare = Math.max(0, (until - from - room) / 2); const centre = (from + until) / 2; return clamp(middle, centre - spare, centre + spare) - (start + room / 2); };
  const aim = () => {
    lens.clearViewOffset();
    lens.updateProjectionMatrix();
    lookFrom(distance());
    /** Nearer by a longer lens, so that nothing gets out of shape. */
    lens.zoom = zoom!;
    lens.updateProjectionMatrix();
    const { left, right, top, bottom } = measure();
    const focus = across(at);
    lens.setViewOffset(width, height, shifted(left, right, focus.x, free.x, free.wide), shifted(top, bottom, focus.y, free.y, free.high), width, height);
    lens.rotateZ(tipped!);
    lens.updateMatrixWorld();
    lens.zoom = 1;
  };
  return {
    lens,
    resize: (w: number, h: number, over: Over) => { [width, height] = [w, h]; lens.aspect = w / h; Object.assign(free, { x: AROUND, y: over.top + AROUND, wide: Math.max(80, w - over.right - AROUND * 2), high: Math.max(80, h - over.top - over.bottom - AROUND * 2) }); },
    turn: (by: number, up: number) => { wanted.yaw = clamp(wanted.yaw + by, -YAW, YAW); wanted.pitch = clamp(pitchFor() + up, PITCH.least, PITCH.most); },
    nearer: (by: number) => { wanted.zoom = clamp(wanted.zoom * by, 1, CLOSEST); },
    tip: (by: number) => { tipped = by; },
    /** Moves on towards where it should be. `closer` is how much nearer it goes by itself for a while. Answers whether it is on its way. */
    move: (seconds: number, to: { readonly x: number; readonly y: number; readonly z: number }, closer: number): boolean => {
      const k = isStill ? 1 : 1 - Math.exp(-GLIDES * seconds);
      const [toPitch, toZoom] = [pitchFor(), Math.min(CLOSEST, wanted.zoom * closer)];
      const isMoving = Math.abs(yaw! - wanted.yaw) + Math.abs(pitch! - toPitch) + Math.abs(zoom! - toZoom) > 1e-3 || (toZoom > 1 && at.distanceTo(to as THREE.Vector3) > 0.01);
      yaw = lerp(yaw!, wanted.yaw, k); pitch = pitch ? lerp(pitch, toPitch, k) : toPitch; zoom = lerp(zoom!, toZoom, k);
      at.lerp(to as THREE.Vector3, k * 0.6);
      aim();
      return isMoving;
    },
    yaw: () => yaw!,
    /** Points that a line one point wide has to be scaled by. */
    lineScale: (points: number) => (points * 2 * Math.tan(THREE.MathUtils.degToRad(FIELD_OF_VIEW / 2))) / (1.7 * height * Math.sqrt(zoom!)),
    /** Where something in the room is in the picture, in pixels. */
    onScreen: (one: THREE.Vector3) => across(one),
  };
};
export type View = ReturnType<typeof createView>;
