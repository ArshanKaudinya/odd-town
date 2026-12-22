/** What a painter would add to an empty set: panelled walls, a rug, sconces, grass, pebbles, rain and snow. */
import * as THREE from "three";
import { block, type Block } from "../../design/block.ts";
import type { GroundDesign, PlaceDesign } from "../../design/place.ts";
import { clamp, noise, type Vec2, type Vec3 } from "../../geometry.ts";
import { bent, brightness, ellipse, INK, lighter, mix, Pen, shadowOf } from "./pen.ts";
import { EDGES, inked, NO_EDGE, picture } from "./shading.ts";
import { boxSolid, solidOf } from "./solids.ts";
import type { Surface } from "./surfaces.ts";

export const seedOf = (id: string) => [...id].reduce((sum, letter, i) => sum + letter.charCodeAt(0) * (i + 1), 0) % 977;
const isRoom = (block: Block) => block.matter === "wallpaper";
export const isIndoors = ({ blocks }: PlaceDesign) => blocks.some(isRoom);

const placed = (geometry: THREE.BufferGeometry, surface: Surface, color: string, [x, y, z]: Vec3, glow = 0) => {
  const mesh = new THREE.Mesh(geometry, inked(surface, color, glow));
  mesh.position.set(x, y, z);
  mesh.receiveShadow = true;
  return mesh;
};
const slab = (surface: Surface, color: string, [w, h, d]: Vec3, [x, y, z]: Vec3, glow = 0) => placed(boxSolid(w, h, d), surface, color, [x, y + h / 2, z], glow);

type Pattern = GroundDesign["pattern"];
/** The floor says what kind of room this is, so it also chooses the walls. */
const WALLS: Record<Pattern, Surface> = { planks: "wallpaper", plain: "wallpaper", checks: "plaster", slabs: "bricks", tufts: "plaster", grit: "plaster", ripples: "glazed" };
export const wallSurface = ({ ground }: PlaceDesign) => WALLS[ground.pattern];
const LOWER_WALLS: Partial<Record<Pattern, { readonly surface: Surface; readonly height: number }>> = { planks: { surface: "boards", height: 1.04 }, plain: { surface: "boards", height: 1.04 }, checks: { surface: "glazed", height: 1.5 } };

interface Lamp { readonly at: Vec3; readonly color: string }
interface Dressing { readonly parts: readonly THREE.Object3D[]; readonly lamps: readonly Lamp[] }

const FLAME = "#ffcf7a";
const SCONCE_HEIGHT = 2.7;
const sconce = (x: number, z: number, color: string): Dressing => ({
  parts: [slab("brushed", color, [0.16, 0.34, 0.06], [x, SCONCE_HEIGHT - 0.3, z + 0.03]), slab("brushed", color, [0.06, 0.06, 0.2], [x, SCONCE_HEIGHT - 0.2, z + 0.12]), placed(solidOf(block("cone", FLAME, [0.3, 0.32, 0.3], [0, 0, 0])), "brushed", FLAME, [x, SCONCE_HEIGHT + 0.04, z + 0.2], 0.8)],
  lamps: [{ at: [x, SCONCE_HEIGHT, z + 0.45], color: FLAME }],
});
const ventGrille = (x: number, y: number, z: number, color: string) => [slab("brushed", color, [0.62, 0.4, 0.05], [x, y, z + 0.025]), ...[0.07, 0.16, 0.25].map((dy) => slab("brushed", shadowOf(color, 0.7), [0.5, 0.045, 0.02], [x, y + dy, z + 0.056]))];

const RUGS = [["#a8433f", "#e8c98f"], ["#33607a", "#e3d3a6"], ["#6b4a7d", "#e7b95c"], ["#3f6b52", "#e9d6a4"], ["#b0623a", "#f0dcb0"]] as const;
const RUG = { width: 3.5, depth: 2.1, sheet: 768 } as const;
const rug = (seed: number): THREE.Object3D => {
  const [main, trim] = RUGS[Math.floor(noise(seed) * RUGS.length)]!;
  const oval = noise(seed + 1) > 0.5;
  const { width, depth, sheet } = RUG;
  const [w, h] = [sheet, Math.round((sheet * depth) / width)];
  const canvas = document.createElement("canvas");
  [canvas.width, canvas.height] = [w, h];
  const g = canvas.getContext("2d")!;
  const pen = new Pen(g);
  const inset = (gap: number): Vec2[] => (oval ? ellipse(w / 2, h / 2, w / 2 - gap, h / 2 - gap) : [[gap, gap], [w - gap, gap], [w - gap, h - gap], [gap, h - gap]]);
  for (const [gap, color] of [[0, INK], [7, main], [30, INK], [34, trim], [54, INK], [58, main]] as const) pen.fill(inset(gap), color);
  pen.clipped(inset(58), () => {
    for (let row = 0; row < 3; row++) for (let i = -1; i < 7; i++) {
      const [x, y] = [(i + (row % 2 ? 1 : 0.5)) * (w / 6), (row + 0.5) * (h / 3)];
      pen.fill([[x - 34, y], [x, y - 40], [x + 34, y], [x, y + 40]], (i + row) % 2 ? trim : shadowOf(main, 0.3));
      pen.fill([[x - 15, y], [x, y - 18], [x + 15, y], [x, y + 18]], main);
    }
    for (let x = 0; x < w; x += 9) pen.line([[x, 0], [x, h]], 1.5, "rgba(36,18,40,0.12)");
  });
  const texture = new THREE.CanvasTexture(canvas);
  texture.anisotropy = 4;
  const geometry = (oval ? new THREE.CircleGeometry(0.5, 48) : new THREE.PlaneGeometry(1, 1)).rotateX(-Math.PI / 2).scale(width, 1, depth);
  geometry.setAttribute(EDGES, new THREE.Float32BufferAttribute(new Float32Array(geometry.getAttribute("uv").count * 4).fill(NO_EDGE), 4));
  const mesh = new THREE.Mesh(geometry, picture(texture));
  mesh.position.set(0, 0.006, 0.15);
  mesh.receiveShadow = true;
  return mesh;
};

/** The widest stretches of wall nothing hangs on, from left to right. */
const bareWall = (blocks: readonly Block[], back: number, half: number) => {
  const hung = blocks.filter((b) => !isRoom(b) && b.z - b.depth / 2 < back + 2.6 && b.y + b.height > 1.7).map((b) => [b.x - b.width / 2, b.x + b.width / 2] as const).sort((a, b) => a[0] - b[0]);
  const gaps: (readonly [number, number])[] = [];
  let from = -half;
  for (const [left, right] of hung) { if (left - from > 0.7) gaps.push([from, left]); from = Math.max(from, right); }
  return half - from > 0.7 ? [...gaps, [from, half] as const] : gaps;
};
/** As much of a wall as a picture usually shows. */
const IN_VIEW = 3;
const room = ({ id, blocks, ground, sky }: PlaceDesign): Dressing => {
  const seed = seedOf(id);
  const wall = sky.low;
  const trim = brightness(wall) > 0.45 ? shadowOf(wall, 0.4) : lighter(wall, 0.18);
  const rail = brightness(wall) > 0.45 ? "#efe6d2" : lighter(wall, 0.4);
  const back = Math.min(...blocks.filter(isRoom).map((b) => b.z)) + 0.1;
  const lower = LOWER_WALLS[ground.pattern];
  const width = 12.4;
  const wainscot = lower ? [slab(lower.surface, trim, [width, lower.height - 0.14, 0.05], [0, 0.14, back + 0.025]), slab("brushed", rail, [width, 0.09, 0.09], [0, lower.height, back + 0.045]), slab("brushed", shadowOf(trim, 0.35), [width, 0.15, 0.08], [0, 0, back + 0.04])] : [];
  const cornice = [slab("brushed", rail, [width, 0.08, 0.07], [0, 3.9, back + 0.035]), slab("brushed", trim, [width, 0.3, 0.3], [0, 5.2, back + 0.15])];
  const gaps = bareWall(blocks, back, IN_VIEW).sort((a, b) => b[1] - b[0] - (a[1] - a[0]));
  const middles = gaps.map(([a, b]) => (a + b) / 2);
  const lights = middles.slice(0, 2).map((x) => sconce(x, back, shadowOf(trim, 0.45)));
  const vent = middles[2] === undefined ? [] : ventGrille(middles[2], 3.2, back, rail);
  const covered = ground.pattern === "planks" || ground.pattern === "slabs" || ground.pattern === "plain";
  return { parts: [...wainscot, ...cornice, ...vent, ...lights.flatMap(({ parts }) => parts), ...(covered && noise(seed + 2) > 0.2 ? [rug(seed)] : [])], lamps: lights.flatMap(({ lamps }) => lamps) };
};

/** Small drawings that stand on the ground, a quarter of one sheet each. */
type Sprig = (pen: Pen) => void;
const SHEET = 512;
const drawnSheet = (sprigs: readonly [Sprig, Sprig, Sprig, Sprig]) => {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SHEET;
  const g = canvas.getContext("2d")!;
  sprigs.forEach((sprig, i) => {
    g.setTransform(SHEET / 2, 0, 0, -SHEET / 2, (SHEET / 4) * (1 + 2 * (i % 2)), (SHEET / 2) * (1 + Math.floor(i / 2)) - 8);
    sprig(new Pen(g));
  });
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
};
const blades = (color: string, spread: readonly number[]): Sprig => (pen) => { for (const [i, x] of spread.entries()) pen.solid([...bent([x * 0.35 - 0.035, 0], [x * 0.5 - 0.02, 0.25], [x, 0.42 + noise(i + spread.length) * 0.32]), ...bent([x, 0.42 + noise(i + spread.length) * 0.32], [x * 0.6 + 0.05, 0.22], [x * 0.35 + 0.045, 0])], color, { ink: 0.022, shade: 0.3 }); };
const flower = (color: string, leaf: string): Sprig => (pen) => {
  pen.line(bent([0, 0], [0.05, 0.3], [0.02, 0.5]), 0.07);
  pen.line(bent([0, 0], [0.05, 0.3], [0.02, 0.5]), 0.032, leaf);
  for (let i = 0; i < 5; i++) pen.solid(ellipse(0.02 + Math.cos(i * 1.257 + 0.3) * 0.1, 0.56 + Math.sin(i * 1.257 + 0.3) * 0.1, 0.075, 0.075), color, { ink: 0.02, shade: 0.15 });
  pen.solid(ellipse(0.02, 0.56, 0.055, 0.055), "#f6c945", { ink: 0.014 });
};
const pebbles = (color: string, sizes: readonly number[]): Sprig => (pen) => { for (const [i, r] of sizes.entries()) pen.solid(ellipse((i - (sizes.length - 1) / 2) * 0.24, r * 0.68 + 0.02, r, r * 0.68), mix(color, i % 2 ? "#ffffff" : INK, 0.12), { ink: 0.022, shade: 0.4 }); };
const SPRIGS: Partial<Record<Pattern, (color: string) => readonly [Sprig, Sprig, Sprig, Sprig]>> = {
  tufts: (color) => [blades(shadowOf(color, 0.12), [-0.24, -0.1, 0.05, 0.2]), blades(lighter(color, 0.12), [-0.18, 0, 0.16]), flower("#fff6e6", shadowOf(color, 0.3)), pebbles("#b7ab9b", [0.12, 0.08])],
  grit: (color) => [pebbles(shadowOf(color, 0.15), [0.16, 0.09]), pebbles(lighter(color, 0.1), [0.08, 0.13, 0.07]), pebbles(color, [0.19]), pebbles(shadowOf(color, 0.3), [0.06, 0.06, 0.09])],
};
const SPRIG_COUNT = 90;
/** Thick at the edges and in front, thin where the cast stands. */
const scattered = ({ ground, id }: PlaceDesign): THREE.Object3D[] => {
  const sprigs = SPRIGS[ground.pattern];
  if (!sprigs) return [];
  const seed = seedOf(id);
  const [positions, uvs, order]: [number[], number[], number[]] = [[], [], []];
  const spots = Array.from({ length: SPRIG_COUNT }, (_, i) => ({ x: (noise(seed + i) - 0.5) * 9, z: 2.5 - noise(seed + i + 0.5) * 7.6, size: 0.24 + noise(seed + i + 0.7) * 0.3, kind: Math.floor(noise(seed + i + 0.9) ** 1.6 * 4) }))
    .filter(({ x, z }) => Math.abs(x) > 1.5 || z > 1.3 || z < -1).sort((a, b) => a.z - b.z);
  for (const [i, { x, z, size, kind }] of spots.entries()) {
    const [u, v] = [(kind % 2) / 2, kind < 2 ? 0.5 : 0];
    const drop = (8 / (SHEET / 2)) * size;
    for (const [dx, dy] of [[0, 0], [1, 0], [1, 1], [0, 1]] as const) { positions.push(x + (dx - 0.5) * size, dy * size - drop, z); uvs.push(u + dx / 2, v + dy / 2); }
    order.push(...[0, 1, 2, 0, 2, 3].map((k) => i * 4 + k));
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(order);
  return [new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ map: drawnSheet(sprigs(ground.color)), alphaTest: 0.35 }))];
};

/** Lamps that already stand in the place shine too. */
const standingLamps = (blocks: readonly Block[]): Lamp[] => blocks
  .filter(({ glow, width, y, z }) => glow >= 0.4 && glow < 0.95 && width < 1 && y < 4 && z > -9)
  .map(({ x, y, z, height, depth, color }) => ({ at: [x, y + height / 2, z + depth / 2 + 0.25], color }));

export const dress = (place: PlaceDesign): Dressing => {
  const { parts, lamps } = isIndoors(place) ? room(place) : { parts: scattered(place), lamps: [] };
  return { parts, lamps: [...standingLamps(place.blocks), ...lamps] };
};

/** Drops or flakes that all fall and wrap around within one box in front of the set. */
interface Fall { readonly count: number; readonly size: Vec3; readonly speed: number; readonly sway: number; readonly color: string; readonly opacity: number }
const RAIN: Fall = { count: 130, size: [0.009, 0.36, 0], speed: 9, sway: 0, color: "#dbe8f6", opacity: 0.5 };
const SNOW: Fall = { count: 110, size: [0.055, 0.055, 0], speed: 0.8, sway: 0.25, color: "#ffffff", opacity: 0.95 };
const colorfulness = (color: string) => { const [r, g, b] = [1, 3, 5].map((i) => Number.parseInt(color.slice(i, i + 2), 16)) as [number, number, number]; return 1 - Math.min(r, g, b) / Math.max(r, g, b); };
/** A grey sky rains and white ground means snow. */
const fallIn = (place: PlaceDesign): Fall | undefined => {
  if (isIndoors(place)) return undefined;
  if (brightness(place.ground.color) > 0.9) return SNOW;
  return colorfulness(place.sky.top) < 0.35 ? RAIN : undefined;
};
const AIR = { width: 7, height: 6.5, back: -4, front: 1.4 };
export const airOf = (place: PlaceDesign): { readonly mesh: THREE.InstancedMesh; readonly animate: (t: number) => void } | undefined => {
  const fall = fallIn(place);
  if (!fall) return undefined;
  const { count, size: [w, h], speed, sway, color, opacity } = fall;
  const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false }), count);
  mesh.frustumCulled = false;
  const at = new THREE.Matrix4();
  return { mesh, animate: (t) => {
    for (let i = 0; i < count; i++) {
      const pace = speed * (0.75 + noise(i + 200) * 0.5);
      const y = (((noise(i) * AIR.height - t * pace) % AIR.height) + AIR.height) % AIR.height;
      const x = (noise(i + 100) - 0.5) * AIR.width + Math.sin(t * (0.5 + noise(i + 400)) + i) * sway;
      mesh.setMatrixAt(i, at.makeTranslation(x, y, AIR.back + noise(i + 300) * (AIR.front - AIR.back)));
    }
    mesh.instanceMatrix.needsUpdate = true;
  } };
};
const darkness = (place: PlaceDesign) => 1 - brightness(place.sky.tint ?? "#ffffff");
export const isNight = (place: PlaceDesign) => darkness(place) > 0.16 && colorfulness(place.sky.tint!) > 0.12;
/** How far lamps are lit: fully at night, barely in daylight. */
export const lampStrength = (place: PlaceDesign) => clamp(darkness(place) * 5) * 0.9 + (isIndoors(place) ? 0.2 : 0);
