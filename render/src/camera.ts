import { add, clamp, cross, dot, normalize, scaleVec, smooth, sub, type Vec2, type Vec3 } from "./geometry.ts";
import { partAt } from "./beats.ts";
import type { Beat, CameraPart, Framing } from "./story-spec.ts";
import { HEIGHT, WIDTH } from "./timing.ts";

export interface Camera { readonly eye: Vec3; readonly target: Vec3; readonly fovDegrees: number; readonly roll: number }

/** The part of the world a shot must show. */
export interface Subject { readonly x: number; readonly z: number; readonly bottom: number; readonly top: number; readonly halfWidth: number }

/** Where the subject lands on screen: faces stay clear of the platform's top bar and our captions; legs may stand behind the captions. */
interface Lens { readonly topPixel: number; readonly bottomPixel: number; readonly elevation: number; readonly push: number }
const LENSES: Record<Exclude<Framing, "giant">, Lens> = {
  close: { topPixel: 420, bottomPixel: 1200, elevation: 0.04, push: 0.16 },
  medium: { topPixel: 420, bottomPixel: 1500, elevation: 0.05, push: 0.1 },
  wide: { topPixel: 440, bottomPixel: 1540, elevation: 0.1, push: 0.08 },
  low: { topPixel: 400, bottomPixel: 1580, elevation: -0.14, push: 0.08 },
  high: { topPixel: 480, bottomPixel: 1480, elevation: 0.5, push: 0.07 },
};
const FOV = 45;
const FOCAL = HEIGHT / 2 / Math.tan((FOV * Math.PI) / 360);
const USABLE_WIDTH = WIDTH - 2 * 60;
const LOWEST_EYE = 0.35;
const NEAREST = 0.9;
const FARTHEST = 27;

/** A quick jolt closer as the hit word lands. */
const PUNCH = 0.07;
const PUNCH_SECONDS = 0.13;

/** Neighbouring shots never share an angle, so every cut reads as a cut. */
const ANGLES = [0.14, -0.2, 0.22, -0.11, 0.3, -0.28];

export const frameSubject = (framing: Exclude<Framing, "giant">, subject: Subject, shotIndex: number, progress: number, sinceHit: number): Camera => {
  const { topPixel, bottomPixel, elevation, push } = LENSES[framing];
  const pixelsPerUnit = Math.min((bottomPixel - topPixel) / (subject.top - subject.bottom), USABLE_WIDTH / (2 * subject.halfWidth));
  const distance = clamp(FOCAL / pixelsPerUnit, NEAREST, FARTHEST) * (1 - smooth(progress) * push) * (1 - PUNCH * smooth(sinceHit / PUNCH_SECONDS));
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

/** Plays a shot's own camera beats over the camera its framing gives. */
export const steered = (camera: Camera, beats: readonly Beat<CameraPart>[] | undefined, t: number, sinceWord: (word: number) => number): Camera => {
  if (!beats?.length) return camera;
  const at = (part: CameraPart, resting: number) => partAt(beats, part, resting, sinceWord);
  const { eye, target } = camera;
  const [dx, dy, dz] = [eye[0] - target[0], eye[1] - target[1], eye[2] - target[2]];
  const distance = (Math.hypot(dx, dy, dz) * 100) / at("zoom", 100);
  const azimuth = Math.atan2(dx, dz) + (at("orbit", 0) * Math.PI) / 180;
  const elevation = Math.atan2(dy, Math.hypot(dx, dz)) + (at("height", 0) * Math.PI) / 180;
  const shake = at("shake", 0) / 100;
  const across = at("sideways", 0) + Math.sin(t * 43) * 0.05 * shake;
  const up = at("up", 0) + Math.sin(t * 37 + 1) * 0.05 * shake;
  const aim: Vec3 = [target[0] + across, target[1] + up, target[2]];
  return {
    ...camera, target: aim, roll: camera.roll + (at("roll", 0) * Math.PI) / 180 + Math.sin(t * 51) * 0.012 * shake,
    eye: [aim[0] + Math.sin(azimuth) * Math.cos(elevation) * distance, Math.max(LOWEST_EYE, aim[1] + Math.sin(elevation) * distance), aim[2] + Math.cos(azimuth) * Math.cos(elevation) * distance],
  };
};

/** Where a point of the scene lands on the picture, or nothing if it is behind the camera. Camera roll is ignored. */
export const projectPoint = ({ eye, target, fovDegrees }: Camera, point: Vec3): Vec2 | undefined => {
  const [fx, fy, fz] = [target[0] - eye[0], target[1] - eye[1], target[2] - eye[2]];
  const [length, flat] = [Math.hypot(fx, fy, fz), Math.hypot(fx, fz)];
  const [dx, dy, dz] = [point[0] - eye[0], point[1] - eye[1], point[2] - eye[2]];
  const depth = (dx * fx + dy * fy + dz * fz) / length;
  if (depth < 0.05) return undefined;
  const right = (dz * fx - dx * fz) / flat;
  const up = (dy * flat * flat - fy * (dx * fx + dz * fz)) / (flat * length);
  const focal = HEIGHT / 2 / Math.tan((fovDegrees * Math.PI) / 360);
  return [WIDTH / 2 + (right * focal) / depth, HEIGHT / 2 - (up * focal) / depth];
};

export interface Head { readonly at: Vec3; readonly radius: number }
/** Faces may fill the frame but never leave it, whatever the movement asks for. */
const FACE_WINDOW = { left: 40, right: WIDTH - 40, top: 230, bottom: 1290 } as const;
const shifted = (low: number, high: number, [from, to]: Vec2) => (high - low > to - from ? (low + high - from - to) / 2 : Math.min(0, low - from) + Math.max(0, high - to));

/** `others` only have to stay between the sides; a caption or a face may well be above or below them. */
export const keepingInSight = (camera: Camera, heads: readonly Head[], others: readonly Head[] = []): Camera => {
  if (!heads.length) return camera;
  const { eye, target, fovDegrees } = camera;
  const forward = normalize(sub(target, eye));
  const right = normalize(cross(forward, [0, 1, 0]));
  const up = cross(right, forward);
  const focal = HEIGHT / 2 / Math.tan((fovDegrees * Math.PI) / 360);
  const seenFrom = ({ at, radius }: Head) => { const away = sub(at, eye); return { x: dot(away, right), y: dot(away, up), depth: dot(away, forward), radius }; };
  const faces = heads.map(seenFrom);
  const seen = [...faces, ...others.map(seenFrom)];
  const spread = (axis: "x" | "y") => { const counted = axis === "x" ? seen : faces; return [Math.min(...counted.map((h) => h[axis] - h.radius)), Math.max(...counted.map((h) => h[axis] + h.radius))] as const; };
  const [[left, rightmost], [lowest, highest]] = [spread("x"), spread("y")];
  const nearest = Math.min(...seen.map(({ depth }) => depth));
  const needed = focal * Math.max((rightmost - left) / (FACE_WINDOW.right - FACE_WINDOW.left), (highest - lowest) / (FACE_WINDOW.bottom - FACE_WINDOW.top));
  const depth = Math.max(nearest, needed);
  const perPixel = depth / focal;
  const across = shifted(left / perPixel + WIDTH / 2, rightmost / perPixel + WIDTH / 2, [FACE_WINDOW.left, FACE_WINDOW.right]) * perPixel;
  const down = shifted(HEIGHT / 2 - highest / perPixel, HEIGHT / 2 - lowest / perPixel, [FACE_WINDOW.top, FACE_WINDOW.bottom]) * perPixel;
  const slide = add(scaleVec(right, across), scaleVec(up, -down));
  return { ...camera, eye: add(add(eye, slide), scaleVec(forward, nearest - depth)), target: add(target, slide) };
};
