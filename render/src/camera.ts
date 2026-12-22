import { clamp, smooth, type Vec3 } from "./geometry.ts";
import type { Framing } from "./story-spec.ts";
import { HEIGHT, WIDTH } from "./timing.ts";

export interface Camera { readonly eye: Vec3; readonly target: Vec3; readonly fovDegrees: number; readonly roll: number }

/** The part of the world a shot must show. */
export interface Subject { readonly x: number; readonly z: number; readonly bottom: number; readonly top: number; readonly halfWidth: number }

/** Where the subject lands on screen: clear of the platform's top bar, its side buttons, and our captions. */
interface Lens { readonly topPixel: number; readonly bottomPixel: number; readonly elevation: number; readonly push: number }
const LENSES: Record<Exclude<Framing, "giant">, Lens> = {
  close: { topPixel: 420, bottomPixel: 1200, elevation: 0.04, push: 0.16 },
  medium: { topPixel: 430, bottomPixel: 1250, elevation: 0.05, push: 0.1 },
  wide: { topPixel: 620, bottomPixel: 1290, elevation: 0.14, push: 0.08 },
  low: { topPixel: 400, bottomPixel: 1420, elevation: -0.14, push: 0.08 },
  high: { topPixel: 560, bottomPixel: 1270, elevation: 0.5, push: 0.07 },
};
const FOV = 45;
const FOCAL = HEIGHT / 2 / Math.tan((FOV * Math.PI) / 360);
const USABLE_WIDTH = WIDTH - 2 * 95;
const LOWEST_EYE = 0.35;
const FARTHEST = 27;

/** Neighbouring shots never share an angle, so every cut reads as a cut. */
const ANGLES = [0.14, -0.2, 0.22, -0.11, 0.3, -0.28];

export const frameSubject = (framing: Exclude<Framing, "giant">, subject: Subject, shotIndex: number, progress: number): Camera => {
  const { topPixel, bottomPixel, elevation, push } = LENSES[framing];
  const pixelsPerUnit = Math.min((bottomPixel - topPixel) / (subject.top - subject.bottom), USABLE_WIDTH / (2 * subject.halfWidth));
  const distance = clamp(FOCAL / pixelsPerUnit, 1.6, FARTHEST) * (1 - smooth(progress) * push);
  const middlePixel = (topPixel + bottomPixel) / 2;
  const target: Vec3 = [subject.x, (subject.top + subject.bottom) / 2 - (HEIGHT / 2 - middlePixel) / pixelsPerUnit, subject.z];
  const azimuth = ANGLES[shotIndex % ANGLES.length]!;
  const eye: Vec3 = [
    target[0] + Math.sin(azimuth) * Math.cos(elevation) * distance,
    Math.max(LOWEST_EYE, target[1] + Math.sin(elevation) * distance),
    target[2] + Math.cos(azimuth) * Math.cos(elevation) * distance,
  ];
  return { eye, target, fovDegrees: FOV, roll: 0 };
};
