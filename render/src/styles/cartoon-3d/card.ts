/** A see-through card standing in the 3D set, always turned to the viewer and drawn afresh for every picture. */
import * as THREE from "three";
import { clamp, type Vec2, type Vec3 } from "../../geometry.ts";
import { HEIGHT } from "../../timing.ts";
import { Pen } from "./pen.ts";

export interface Area { readonly left: number; readonly right: number; readonly bottom: number; readonly top: number }
export const areaAround = (points: readonly Vec2[], margin: number): Area => ({
  left: Math.min(...points.map(([x]) => x)) - margin, right: Math.max(...points.map(([x]) => x)) + margin,
  bottom: Math.min(...points.map(([, y]) => y)) - margin, top: Math.max(...points.map(([, y]) => y)) + margin,
});

/** `closer` is how much bigger a point looks for standing nearer to the lens than the card. */
export interface Flat { readonly at: Vec2; readonly closer: number }
const NEAREST = 0.3;
/** Finds where points of the set appear on a card that stands at `origin`, in metres from there. */
export const flattener = (lens: THREE.PerspectiveCamera, origin: Vec3) => {
  const angle = Card.angleTo(lens, origin);
  const [across, ahead] = [Math.cos(angle), Math.sin(angle)];
  const { x: ex, y: ey, z: ez } = lens.position;
  const away = ([x, , z]: Vec3) => (ex - x) * ahead + (ez - z) * across;
  const distance = away(origin);
  return (point: Vec3): Flat => {
    const closer = distance / Math.max(NEAREST, away(point));
    const [x, y, z] = [ex + (point[0] - ex) * closer - origin[0], ey + (point[1] - ey) * closer - origin[1], ez + (point[2] - ez) * closer - origin[2]];
    return { at: [x * across - z * ahead, y], closer };
  };
};

/** Paper is cut in steps, so a slow zoom doesn't need a new sheet for every picture. */
const STEP = 96;
const LARGEST = 1920;
const CORNERS = [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const;

/** Only the part the lens sees is drawn, at the picture's own resolution, so close-ups stay sharp and far figures stay cheap. */
export class Card {
  readonly mesh: THREE.Mesh;
  private readonly canvas = document.createElement("canvas");
  private readonly material = new THREE.MeshBasicMaterial({ transparent: true, alphaTest: 0.02, side: THREE.DoubleSide });
  private texture: THREE.CanvasTexture | undefined;
  constructor() {
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.material);
    this.mesh.castShadow = true;
  }
  /** The angle a card at this spot turns to. */
  static angleTo(lens: THREE.PerspectiveCamera, [x, , z]: Vec3) { return Math.atan2(lens.position.x - x, lens.position.z - z); }

  /** `advance` slides the card towards the lens, 0 to 1 of the way, and shrinks it to match: the picture stays the same but passes in front of what it overtakes. */
  show(lens: THREE.PerspectiveCamera, origin: Vec3, area: Area, advance: number, draw: (pen: Pen) => void): THREE.Object3D | undefined {
    const angle = Card.angleTo(lens, origin);
    const seen = this.seenBy(lens, origin, angle, area);
    if (!seen) return undefined;
    const { left, right, bottom, top } = seen;
    const distance = Math.max(0.4, Math.hypot(lens.position.x - origin[0], lens.position.z - origin[2]));
    const focal = HEIGHT / 2 / Math.tan((lens.fov * Math.PI) / 360);
    const sharpness = Math.min(focal / distance, LARGEST / (right - left), LARGEST / (top - bottom));
    const width = Math.ceil(((right - left) * sharpness) / STEP) * STEP;
    const height = Math.ceil(((top - bottom) * sharpness) / STEP) * STEP;
    if (!this.texture || this.canvas.width !== width || this.canvas.height !== height) {
      this.texture?.dispose();
      this.canvas.width = width;
      this.canvas.height = height;
      this.texture = new THREE.CanvasTexture(this.canvas);
      this.texture.colorSpace = THREE.SRGBColorSpace;
      this.texture.generateMipmaps = false;
      this.texture.minFilter = THREE.LinearFilter;
      this.material.map = this.texture;
      this.material.needsUpdate = true;
    }
    // Kept in ordinary memory: without a graphics card, fetching the drawing back for the 3D picture costs more than drawing it.
    const g = this.canvas.getContext("2d", { willReadFrequently: true })!;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, width, height);
    g.setTransform(sharpness, 0, 0, -sharpness, -left * sharpness, height + bottom * sharpness);
    g.save();
    draw(new Pen(g));
    g.restore();
    this.texture.needsUpdate = true;
    const [w, h] = [width / sharpness, height / sharpness];
    const [x, y] = [left + w / 2, bottom + h / 2];
    this.mesh.position.set(origin[0] + Math.cos(angle) * x, origin[1] + y, origin[2] - Math.sin(angle) * x).lerp(lens.position, advance);
    this.mesh.rotation.y = angle;
    this.mesh.scale.set(w * (1 - advance), h * (1 - advance), 1);
    return this.mesh;
  }

  private seenBy(lens: THREE.PerspectiveCamera, origin: Vec3, angle: number, area: Area): Area | undefined {
    const [nx, nz] = [Math.sin(angle), Math.cos(angle)];
    const eye = lens.position;
    const gap = (origin[0] - eye.x) * nx + (origin[2] - eye.z) * nz;
    const points: Vec2[] = [];
    for (const [cx, cy] of CORNERS) {
      const ray = new THREE.Vector3(cx, cy, 0.5).unproject(lens).sub(eye);
      const towards = ray.x * nx + ray.z * nz;
      if (towards > -1e-4) return area;
      const k = gap / towards;
      points.push([(eye.x + ray.x * k - origin[0]) * Math.cos(angle) - (eye.z + ray.z * k - origin[2]) * Math.sin(angle), eye.y + ray.y * k - origin[1]]);
    }
    const view = areaAround(points, 0.02);
    const seen = { left: clamp(view.left, area.left, area.right), right: clamp(view.right, area.left, area.right), bottom: clamp(view.bottom, area.bottom, area.top), top: clamp(view.top, area.bottom, area.top) };
    return seen.right - seen.left > 0.01 && seen.top - seen.bottom > 0.01 ? seen : undefined;
  }
}
