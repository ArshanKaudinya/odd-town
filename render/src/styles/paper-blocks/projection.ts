import { convexHull, cross, dot, normalize, sub, type Vec2, type Vec3 } from "../../geometry.ts";
import type { Camera } from "../../camera.ts";
import type { Solid } from "./solids.ts";

const NEAR = 0.15;
export interface Projector {
  readonly eye: Vec3;
  readonly pixelsPerUnitAt: (depth: number) => number;
  readonly depth: (v: Vec3) => number;
  readonly polygon: (points: readonly Vec3[]) => Vec2[];
}

export const createProjector = (camera: Camera, width: number, height: number): Projector => {
  const forward = normalize(sub(camera.target, camera.eye));
  const flatRight = normalize(cross(forward, [0, 1, 0]));
  const flatUp = cross(flatRight, forward);
  const c = Math.cos(camera.roll);
  const s = Math.sin(camera.roll);
  const right: Vec3 = [flatRight[0] * c + flatUp[0] * s, flatRight[1] * c + flatUp[1] * s, flatRight[2] * c + flatUp[2] * s];
  const up: Vec3 = [flatUp[0] * c - flatRight[0] * s, flatUp[1] * c - flatRight[1] * s, flatUp[2] * c - flatRight[2] * s];
  const focal = height / 2 / Math.tan((camera.fovDegrees * Math.PI) / 360);
  const toView = (v: Vec3): Vec3 => {
    const d = sub(v, camera.eye);
    return [dot(d, right), dot(d, up), dot(d, forward)];
  };
  const toScreen = ([x, y, z]: Vec3): Vec2 => [width / 2 + (focal * x) / z, height / 2 - (focal * y) / z];
  return {
    eye: camera.eye,
    pixelsPerUnitAt: (depth) => focal / Math.max(NEAR, depth),
    depth: (v) => dot(sub(v, camera.eye), forward),
    polygon: (points) => {
      const view = points.map(toView);
      const out: Vec2[] = [];
      view.forEach((a, i) => {
        const b = view[(i + 1) % view.length]!;
        if (a[2] >= NEAR) out.push(toScreen(a));
        if (a[2] >= NEAR !== b[2] >= NEAR) {
          const k = (NEAR - a[2]) / (b[2] - a[2]);
          out.push(toScreen([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, NEAR]));
        }
      });
      return out;
    },
  };
};

export interface DrawableFace { readonly index: number; readonly polygon: Vec2[] }
export interface Drawable { /** Its place in the list of solids. */ readonly order: number; readonly solid: Solid; readonly faces: readonly DrawableFace[]; readonly outline: Vec2[]; readonly depth: number; readonly bounds: readonly [number, number, number, number] }

const facesEye = (solid: Solid, index: number, eye: Vec3) => {
  const face = solid.faces[index]!;
  return dot(face.normal, sub(eye, solid.vertices[face.indices[0]!]!)) > 0;
};

const visible = (solids: readonly Solid[], view: Projector, width: number, height: number): Drawable[] => solids.flatMap((solid, order) => {
  const faces = solid.faces.flatMap((face, index): DrawableFace[] => {
    if (!facesEye(solid, index, view.eye)) return [];
    const polygon = view.polygon(face.indices.map((i) => solid.vertices[i]!));
    return polygon.length > 2 ? [{ index, polygon }] : [];
  });
  if (faces.length === 0) return [];
  const outline = convexHull(faces.flatMap((f) => f.polygon));
  const xs = outline.map((p) => p[0]);
  const ys = outline.map((p) => p[1]);
  const bounds = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] as const;
  if (bounds[2] < 0 || bounds[3] < 0 || bounds[0] > width || bounds[1] > height) return [];
  return [{ order, solid, faces, outline, bounds, depth: solid.vertices.reduce((sum, v) => sum + view.depth(v), 0) / solid.vertices.length }];
});

const TOUCHING = 1e-3;
/** For convex solids, any face plane that separates two of them decides which hides the other. */
const inFront = (a: Solid, b: Solid, eye: Vec3): boolean | undefined => {
  for (const face of a.faces) {
    const origin = a.vertices[face.indices[0]!]!;
    if (b.vertices.every((v) => dot(face.normal, sub(v, origin)) >= -TOUCHING)) return dot(face.normal, sub(eye, origin)) < 0;
  }
  return undefined;
};

const thickness = ({ solid }: Drawable, view: Projector) => { const depths = solid.vertices.map(view.depth); return Math.max(...depths) - Math.min(...depths); };
/** Solids that poke into each other have no true order: unless one is clearly further away, the one listed later is a detail on the other. */
const overlapsInFront = (a: Drawable, b: Drawable, view: Projector) => {
  const further = a.depth - b.depth;
  return Math.abs(further) > 0.3 * Math.min(thickness(a, view), thickness(b, view)) ? further < 0 : a.order > b.order;
};

/** Far-to-near order. Sorting by centre depth alone puts long walls in front of people standing beside them. */
export const paintOrder = (solids: readonly Solid[], view: Projector, width: number, height: number): Drawable[] => {
  const items = visible(solids, view, width, height).sort((a, b) => b.depth - a.depth);
  const nearer: number[][] = items.map(() => []);
  const waitingOn = items.map(() => 0);
  for (let i = 0; i < items.length; i++) {
    for (let j = i + 1; j < items.length; j++) {
      const a = items[i]!;
      const b = items[j]!;
      if (a.bounds[2] < b.bounds[0] || b.bounds[2] < a.bounds[0] || a.bounds[3] < b.bounds[1] || b.bounds[3] < a.bounds[1]) continue;
      const aInFront = inFront(a.solid, b.solid, view.eye);
      const bInFront = aInFront === undefined ? inFront(b.solid, a.solid, view.eye) ?? !overlapsInFront(a, b, view) : !aInFront;
      const [far, near] = bInFront ? [i, j] : [j, i];
      nearer[far]!.push(near);
      waitingOn[near]!++;
    }
  }
  const order: Drawable[] = [];
  const done = items.map(() => false);
  while (order.length < items.length) {
    let next = items.findIndex((_, i) => !done[i] && waitingOn[i] === 0);
    if (next < 0) next = done.indexOf(false);
    done[next] = true;
    order.push(items[next]!);
    for (const n of nearer[next]!) waitingOn[n]!--;
  }
  return order;
};
