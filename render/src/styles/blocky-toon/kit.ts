/** Toon shading, ink hulls and painted signs. Ported from roblox-reels (MIT), see THIRD_PARTY_NOTICES.md. */
import * as THREE from "three";

export const INK = "#0b0a0c";
export const SIGN_FONT = "DejaVu Sans";

const STEPS = 64;
/** Flat tones by how squarely a side faces the sun, from 0 (straight away from it) to 1 (full on). */
const rampOf = (tones: readonly { readonly upTo: number; readonly tone: number }[]) => {
  const toneAt = (step: number) => tones.find(({ upTo }) => (step + 0.5) / STEPS <= upTo)!.tone;
  const ramp = new THREE.DataTexture(new Uint8Array(Array.from({ length: STEPS }, (_, i) => [toneAt(i), toneAt(i), toneAt(i), 255]).flat()), STEPS, 1, THREE.RGBAFormat);
  ramp.minFilter = ramp.magFilter = THREE.NearestFilter;
  ramp.needsUpdate = true;
  return ramp;
};
const ramp = rampOf([{ upTo: 0.53, tone: 88 }, { upTo: 0.69, tone: 178 }, { upTo: 1, tone: 255 }]);
/** A nodding head must not flicker between tones, so a face stays lit until it has really turned away. */
const faceRamp = rampOf([{ upTo: 0.54, tone: 178 }, { upTo: 1, tone: 255 }]);

const materials = new Map<string, THREE.MeshToonMaterial>();
export const toon = (color: string, glow = 0) => {
  const key = `${color}|${glow}`;
  let material = materials.get(key);
  if (!material) {
    material = new THREE.MeshToonMaterial({ color, gradientMap: ramp });
    if (glow) {
      material.emissive = new THREE.Color(color);
      material.emissiveIntensity = glow;
    }
    materials.set(key, material);
  }
  return material;
};
export const painted = (map: THREE.Texture) => new THREE.MeshToonMaterial({ map, gradientMap: ramp });
export const paintedFace = (map: THREE.Texture) => new THREE.MeshToonMaterial({ map, gradientMap: faceRamp });

const inkMaterial = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });
const shells: { readonly shell: THREE.Mesh; readonly growth: THREE.Vector3 }[] = [];
/** An inside-out shell, a constant thickness larger than a w x h x d shape on every side. */
export const ink = (mesh: THREE.Mesh, w: number, h: number, d: number, thickness = 0.045) => {
  const shell = new THREE.Mesh(mesh.geometry, inkMaterial);
  shells.push({ shell, growth: new THREE.Vector3(1 / w, 1 / h, 1 / d).multiplyScalar(2 * thickness) });
  mesh.add(shell);
  return mesh;
};
/** Makes every line in the picture this many times as thick as it was drawn. */
export const setInkWeight = (weight: number) => { for (const { shell, growth } of shells) shell.scale.set(1 + growth.x * weight, 1 + growth.y * weight, 1 + growth.z * weight); };

const boxes = new Map<string, THREE.BoxGeometry>();
export const boxGeometry = (w: number, h: number, d: number) => {
  const key = `${w}|${h}|${d}`;
  let geometry = boxes.get(key);
  if (!geometry) boxes.set(key, (geometry = new THREE.BoxGeometry(w, h, d)));
  return geometry;
};

type Paint = string | THREE.Material | THREE.Material[];
export const solid = (parent: THREE.Object3D, geometry: THREE.BufferGeometry, size: readonly [number, number, number], paint: Paint, x: number, y: number, z: number, thickness: number | false = 0.045) => {
  const mesh = new THREE.Mesh(geometry, typeof paint === "string" ? toon(paint) : paint);
  mesh.position.set(x, y, z);
  mesh.castShadow = mesh.receiveShadow = true;
  if (thickness !== false) ink(mesh, ...size, thickness);
  parent.add(mesh);
  return mesh;
};
export const box = (parent: THREE.Object3D, w: number, h: number, d: number, paint: Paint, x = 0, y = 0, z = 0, thickness: number | false = 0.045) =>
  solid(parent, boxGeometry(w, h, d), [w, h, d], paint, x, y, z, thickness);

export const canvasTexture = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext("2d")!);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
};

/** Words painted across a face that is `aspect` times as wide as it is tall. */
export const signTexture = (text: string, background: string, color: string, aspect: number) => {
  const high = Math.round(512 / aspect);
  return canvasTexture(512, high, (g) => {
    g.fillStyle = background;
    g.fillRect(0, 0, 512, high);
    g.strokeStyle = INK;
    g.lineWidth = 12;
    g.strokeRect(6, 6, 500, high - 12);
    g.fillStyle = color;
    g.textAlign = "center";
    g.textBaseline = "middle";
    const largest = Math.min(high * 0.62, 150);
    g.font = `900 ${largest}px "${SIGN_FONT}"`;
    g.font = `900 ${Math.min(largest, (largest * 440) / g.measureText(text.toUpperCase()).width)}px "${SIGN_FONT}"`;
    g.fillText(text.toUpperCase(), 256, high / 2 + 4);
  });
};
