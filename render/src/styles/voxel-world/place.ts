/** Builds a place out of cubes: fine ones near the cast, ever coarser ones towards the horizon, so they all look alike from the camera. */
import * as THREE from "three";
import { shade } from "../../colors.ts";
import { boundsOf, type Block, type Bounds } from "../../design/block.ts";
import type { PlaceDesign } from "../../design/place.ts";
import { clamp, noise } from "../../geometry.ts";
import { cubesOf } from "./carving.ts";
import { layGround } from "./ground.ts";
import { geometryOf } from "./material.ts";
import { shellOf } from "./mesher.ts";
import { cubeMesh, lettersOf, partMesh } from "./model.ts";
import { CUBE } from "./proportions.ts";
import { slab, Volume } from "./volume.ts";

const CAMERA_AT = 6;
/** How wide a cube is per metre from the camera, for it to look as large as those the cast is made of. */
const PER_METRE = 0.0055;
const cubeAt = ({ left, right, bottom, top, front }: Bounds) => {
  const wanted = PER_METRE * Math.max(3, CAMERA_AT - front);
  const fine = Math.max(right - left, top - bottom) / 22;
  return CUBE * 2 ** clamp(Math.round(Math.log2(clamp(fine, wanted / 2, wanted) / CUBE)), -1, 3);
};

const NEAR = 0.02;
const meets = (a: Bounds, b: Bounds) => a.left <= b.right + NEAR && b.left <= a.right + NEAR && a.bottom <= b.top + NEAR && b.bottom <= a.top + NEAR && a.back <= b.front + NEAR && b.back <= a.front + NEAR;
/** Wider than any sculpture: a sea, which holds on only to the waves that lie on it. */
const isSheet = ({ left, right }: Bounds) => right - left > 24;
const belong = (a: Bounds, b: Bounds) => meets(a, b) && ((!isSheet(a) && !isSheet(b)) || Math.abs(a.top - b.top) < 0.1);
/** Blocks that touch belong to one sculpture, so that they shade each other. */
const clustered = (blocks: readonly Block[]): Block[][] => {
  const left = new Set(blocks.map((block) => ({ block, bounds: boundsOf([block]) })));
  const clusters: Block[][] = [];
  for (const first of left) {
    left.delete(first);
    const cluster = [first];
    for (const one of cluster) for (const other of left) if (belong(one.bounds, other.bounds)) { cluster.push(other); left.delete(other); }
    const members = new Set(cluster.map(({ block }) => block));
    clusters.push(blocks.filter((block) => members.has(block)));
  }
  return clusters;
};
/** Light, not matter: the sun, stars and lit clouds throw no shadow. */
const isAiry = (blocks: readonly Block[]) => blocks.every(({ glow, matter }) => glow > 0.55 || matter === "cloud");
/** Nobody follows the shadows of what stands further back than this. */
const HORIZON = -9;
const meshesOf = (blocks: readonly Block[], wanted: number, grounded: boolean) => {
  const { volume, cube } = cubesOf(blocks, wanted);
  const meshes = [cubeMesh(geometryOf(shellOf(volume, { grounded })), cube), ...lettersOf(blocks, cube).map(partMesh)];
  const airy = isAiry(blocks);
  const far = boundsOf(blocks).front < HORIZON;
  for (const mesh of meshes) { mesh.castShadow = !airy && !far; mesh.receiveShadow = !airy; }
  return meshes;
};

/** Small repeating marks for a wall, in cubes; each room keeps its own. */
const PAPERS: readonly ((x: number, y: number) => boolean)[] = [
  (x, y) => { const [u, v] = [((x + (Math.floor(y / 11) % 2) * 6) % 12) - 6, (y % 11) - 5.5]; return Math.abs(u) + Math.abs(v) < 2.2; },
  (x) => x % 14 < 5,
  (x, y) => { const [u, v] = [((x + (Math.floor(y / 14) % 2) * 8) % 16) - 8, (y % 14) - 6]; return (Math.abs(u) < 1 && Math.abs(v) < 4) || (Math.abs(Math.abs(u) - 2) < 1 && v > -1 && v < 2); },
];
const WALL_CUBE = CUBE * 2;
const PAPERED_TO = 110;
const WAINSCOT = 17;
const hashOf = (text: string) => [...text].reduce((sum, letter) => sum + letter.charCodeAt(0) * 1.7, 0);
/** The shared room lines its side walls with boards of their length. Walls here come with their own. */
const isLining = ({ width, depth, z }: Block, walls: readonly Block[]) => walls.some((wall) => wall.depth > wall.width && wall.depth === depth && wall.z === z && width < wall.width);
/** A papered wall over panelled boards. Side walls are the same, turned. */
const wallOf = ({ color, width, height, depth, x, z }: Block, id: string) => {
  const facing = width > depth;
  const [long, high] = [Math.round((facing ? width : depth) / WALL_CUBE / 2), Math.round(height / WALL_CUBE)];
  const paper = PAPERS[Math.floor(noise(hashOf(id)) * PAPERS.length)]!;
  const trim = shade(color, 0.74);
  const wall = new Volume([-long, 0, -2], [long, high, 3]).add(slab([-long, 0, -1], [long, high, 0]), color);
  wall.recolor({ from: [-long, 0, -1], to: [long, PAPERED_TO, 0], inside: (px, py) => paper(px + 1200, py) }, shade(color, 1.07));
  wall.add(slab([-long, 0, 0], [long, WAINSCOT, 1]), trim).add(slab([-long, WAINSCOT, 0], [long, WAINSCOT + 2, 2]), "#efe6d2").add(slab([-long, 0, 0], [long, 3, 2]), shade(color, 0.62));
  wall.recolor({ from: [-long, 4, 0], to: [long, WAINSCOT - 1, 1], inside: (px, py) => { const u = (px + 1200) % 18; return u > 3 && u < 17 && py > 5 && py < WAINSCOT - 2; } }, shade(color, 0.8));
  const mesh = cubeMesh(geometryOf(shellOf(wall)), WALL_CUBE);
  mesh.castShadow = false;
  mesh.renderOrder = 1.5;
  mesh.position.set(facing ? x : x - Math.sign(x) * (width / 2), 0, facing ? z + depth / 2 : z);
  mesh.rotation.y = facing ? 0 : -Math.sign(x) * (Math.PI / 2);
  return mesh;
};

/** Soft darkness on the floor under everything that stands on it. */
const SHEET = { width: 16, depth: 16, front: 3, dots: 40 } as const;
const contactShade = (blocks: readonly Block[]) => {
  const canvas = document.createElement("canvas");
  canvas.width = SHEET.width * SHEET.dots;
  canvas.height = SHEET.depth * SHEET.dots;
  const g = canvas.getContext("2d")!;
  g.fillStyle = "rgba(34,24,52,0.62)";
  g.filter = `blur(${SHEET.dots * 0.13}px)`;
  const grow = 0.07;
  for (const { x, y, z, width, depth, shape, matter } of blocks) {
    if (y > 0.2 || matter === "earth" || width > SHEET.width) continue;
    const [left, top] = [(x - width / 2 - grow + SHEET.width / 2) * SHEET.dots, (z - depth / 2 - grow - SHEET.front + SHEET.depth) * SHEET.dots];
    g.beginPath();
    if (shape === "box" || shape === "roof") g.rect(left, top, (width + 2 * grow) * SHEET.dots, (depth + 2 * grow) * SHEET.dots);
    else g.ellipse(left + (width / 2 + grow) * SHEET.dots, top + (depth / 2 + grow) * SHEET.dots, (width / 2 + grow) * SHEET.dots, (depth / 2 + grow) * SHEET.dots, 0, 0, Math.PI * 2);
    g.fill();
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(SHEET.width, SHEET.depth).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, fog: false }));
  mesh.position.set(0, 0.006, SHEET.front - SHEET.depth / 2);
  mesh.renderOrder = 3;
  return mesh;
};

export interface Lamp { readonly at: readonly [x: number, y: number, z: number]; readonly color: string }
/** Up to two things in a place that really light up their surroundings. */
const lampsIn = (blocks: readonly Block[]): Lamp[] => blocks.filter(({ glow, z, y, width }) => glow >= 0.4 && glow <= 0.8 && z > -5 && y < 4 && width < 1.2)
  .sort((a, b) => Math.abs(a.x) - Math.abs(b.x)).slice(0, 2).map(({ x, y, z, height, color }) => ({ at: [x, y + height / 2, z + 0.25], color }));

export interface VoxelPlace { readonly root: THREE.Group; readonly lamps: readonly Lamp[]; readonly animate: (t: number) => void; readonly dispose: () => void }
export const createVoxelPlace = ({ id, ground, blocks, living }: PlaceDesign): VoxelPlace => {
  const root = new THREE.Group();
  const walls = blocks.filter(({ matter }) => matter === "wallpaper");
  const solid = blocks.filter((block) => block.matter !== "wallpaper" && !isLining(block, walls));
  const underfoot = contactShade(solid);
  root.add(layGround(ground), underfoot, ...walls.map((wall) => wallOf(wall, id)));
  for (const cluster of clustered(solid)) {
    const bounds = boundsOf(cluster);
    root.add(...meshesOf(cluster, cubeAt(bounds), Math.abs(bounds.bottom) < 0.05));
  }
  const movers = living.map(({ blocks: moving, at }) => {
    const group = new THREE.Group();
    const [bounds, [, , z]] = [boundsOf(moving), at(0)];
    group.add(...meshesOf(moving, cubeAt({ ...bounds, front: bounds.front + z }), false));
    root.add(group);
    return { group, at };
  });
  return {
    root, lamps: lampsIn(solid),
    animate: (t) => { for (const { group, at } of movers) group.position.set(...at(t)); },
    dispose: () => {
      root.traverse((part) => { if (part instanceof THREE.Mesh) part.geometry.dispose(); });
      underfoot.material.map?.dispose();
      underfoot.material.dispose();
    },
  };
};
