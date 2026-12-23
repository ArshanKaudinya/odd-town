/**
 * How a three-dimensional set becomes a flat drawing. The camera decides where each cutout lands and how large it is, so near ones
 * slide past far ones; but every cutout is drawn as seen from straight ahead, so uprights stay upright and nothing looks like a tilted box.
 */
import type { Camera } from "../../camera.ts";
import { cross, dot, normalize, sub, type Vec2, type Vec3 } from "../../geometry.ts";
import { HEIGHT, WIDTH } from "../../timing.ts";

const NEAREST = 0.35;
export interface Lens {
  readonly eye: Vec3;
  /** Which way it looks: radians round the scene, and downwards. */ readonly azimuth: number; readonly down: number;
  /** Pixels a metre takes up, straight across. */ readonly scaleAt: (depth: number) => number;
  readonly depthOf: (point: Vec3) => number;
  /** Metres from the viewer along the ground, however high something is. */ readonly awayOf: (point: Vec3) => number;
  readonly place: (point: Vec3) => Vec2;
  /** Where something infinitely far away is seen, by its direction. */ readonly across: (azimuth: number) => number;
  readonly azimuthAt: (x: number) => number;
  readonly horizon: number;
}

export const createLens = ({ eye, target, fovDegrees }: Camera): Lens => {
  const forward = normalize(sub(target, eye));
  const right = normalize(cross(forward, [0, 1, 0]));
  const up = cross(right, forward);
  const focal = HEIGHT / 2 / Math.tan((fovDegrees * Math.PI) / 360);
  const depthOf = (point: Vec3) => dot(sub(point, eye), forward);
  const ahead = normalize([forward[0], 0, forward[2]]);
  const azimuth = Math.atan2(eye[0] - target[0], eye[2] - target[2]);
  return {
    eye, azimuth, down: -Math.asin(forward[1]), depthOf,
    awayOf: (point) => dot(sub(point, eye), ahead),
    scaleAt: (depth) => focal / Math.max(NEAREST, depth),
    place: (point) => {
      const away = sub(point, eye);
      const scale = focal / Math.max(NEAREST, dot(away, forward));
      return [WIDTH / 2 + dot(away, right) * scale, HEIGHT / 2 - dot(away, up) * scale];
    },
    across: (angle) => WIDTH / 2 + focal * Math.tan(Math.max(-1.3, Math.min(1.3, angle + azimuth))),
    azimuthAt: (x) => Math.atan((x - WIDTH / 2) / focal) - azimuth,
    horizon: HEIGHT / 2 + (focal * forward[1]) / Math.hypot(forward[0], forward[2]),
  };
};
