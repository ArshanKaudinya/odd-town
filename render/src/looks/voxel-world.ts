import * as THREE from "three";
import type { Expression, Look } from "../character.ts";
import { PALETTE as P } from "../scene.ts";
import { develop } from "./lens.ts";
import { BAKER, KID, MAYOR, type Player } from "./moment.ts";
import { canvas, random, tint, type Paint } from "./paint.ts";
import { mesh, paintedSky, sign, sunlight, texture } from "./set.ts";

const PIXELS = 16;
type Dot = (x: number, y: number, color: string) => void;
type Tile = (dot: Dot, next: () => number) => void;
const each = (paint: (x: number, y: number) => string): Tile => (dot) => { for (let y = 0; y < PIXELS; y++) for (let x = 0; x < PIXELS; x++) dot(x, y, paint(x, y)); };
const speckled = (color: string, spread: number): Tile => (dot, next) => each(() => tint(color, (next() - 0.5) * spread))(dot, next);
const courses = (color: string, rows: number, columns: number, gap: number): Tile => (dot, next) => {
  const [h, w] = [PIXELS / rows, PIXELS / columns];
  const tones = Array.from({ length: 64 }, () => next() * 0.3 - 0.12);
  each((x, y) => {
    const row = Math.floor(y / h);
    const across = (x + (row % 2 ? w / 2 : 0)) % PIXELS;
    if (y % h === h - 1 || Math.floor(across % w) === w - 1) return tint(color, gap);
    return tint(color, tones[row * 8 + Math.floor(across / w)]! + (y % h === 0 ? 0.14 : 0) + (next() - 0.5) * 0.07);
  })(dot, next);
};
const boards = (color: string): Tile => (dot, next) => { const tones = Array.from({ length: 4 }, () => next() * 0.18 - 0.08); each((x, y) => tint(color, (y % 4 === 3 ? -0.34 : tones[y >> 2]!) + (next() - 0.5) * 0.08 - ((x + (y >> 2) * 5) % 16 === 0 ? 0.18 : 0)))(dot, next); };

const TILES = {
  turf: speckled("#7fb74a", 0.26), dirt: speckled("#94633f", 0.26),
  turfSide: (dot, next) => { const drop = Array.from({ length: 16 }, () => 3 + Math.floor(next() * 3)); each((x, y) => tint(y < drop[x]! ? "#7fb74a" : "#94633f", (next() - 0.5) * 0.26))(dot, next); },
  paving: courses("#cdb8d4", 4, 2, -0.3), sandstone: courses("#f0d7a6", 4, 2, -0.2), brick: courses("#dc6553", 4, 2, -0.42), teal: courses("#3f9f98", 4, 2, -0.35), plank: boards("#c18a55"), darkPlank: boards("#6d4333"),
  quartz: (dot, next) => each((x, y) => tint("#fff3dc", x === 0 || y === 0 ? 0.3 : x === 15 || y === 15 ? -0.16 : (next() - 0.5) * 0.05))(dot, next),
  roof: courses("#7f58b8", 4, 2, -0.36), redRoof: courses("#a8433f", 4, 2, -0.36),
  glass: each((x, y) => (x === 0 || y === 0 || x === 15 || y === 15 || x === 7 || y === 7 ? "#7a4d38" : (x + y) % 9 < 2 ? "#fff3b8" : "#ffd05e")),
  leaves: (dot, next) => each(() => tint(next() > 0.6 ? "#8cc152" : "#4d8a3c", (next() - 0.6) * 0.4))(dot, next),
  bark: (dot, next) => { const tones = Array.from({ length: 16 }, () => next() * 0.36 - 0.2); each((x) => tint("#7c5236", tones[x]! + (next() - 0.5) * 0.12))(dot, next); },
  door: each((x, y) => (x === 0 || x === 15 || y % 8 === 0 ? "#17635d" : tint("#2ba095", x % 5 === 0 ? -0.2 : 0))),
  lampGlow: each((x, y) => (x < 2 || y < 2 || x > 13 || y > 13 ? "#4a3b57" : "#ffe9a0")), cloud: speckled("#ffffff", 0.03),
} satisfies Record<string, Tile>;
type Block = keyof typeof TILES;
const NAMES = Object.keys(TILES) as Block[];
const ACROSS = 8;
const GLOWING: ReadonlySet<Block> = new Set(["glass", "lampGlow"]);

const atlas = () => {
  const t = texture(canvas(ACROSS * PIXELS, ACROSS * PIXELS, (g) => NAMES.forEach((name, i) => {
    const [ox, oy] = [(i % ACROSS) * PIXELS, Math.floor(i / ACROSS) * PIXELS];
    (TILES[name] as Tile)((x, y, color) => { g.fillStyle = color; g.fillRect(ox + x, oy + y, 1, 1); }, random(i + 3));
  })));
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  return t;
};

type Cell = `${number},${number},${number}`;
const key = (x: number, y: number, z: number): Cell => `${x},${y},${z}`;
const SIDES = [
  { n: [0, 1, 0], u: [1, 0, 0], v: [0, 0, -1], light: 1 }, { n: [0, -1, 0], u: [1, 0, 0], v: [0, 0, 1], light: 0.55 },
  { n: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0], light: 0.95 }, { n: [0, 0, -1], u: [-1, 0, 0], v: [0, 1, 0], light: 0.8 },
  { n: [1, 0, 0], u: [0, 0, -1], v: [0, 1, 0], light: 0.86 }, { n: [-1, 0, 0], u: [0, 0, 1], v: [0, 1, 0], light: 0.76 },
] as const;

class Blocks {
  private readonly cells = new Map<Cell, Block>();
  put(x: number, y: number, z: number, block: Block) { this.cells.set(key(x, y, z), block); }
  fill([x0, y0, z0]: readonly [number, number, number], [x1, y1, z1]: readonly [number, number, number], block: Block) {
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) this.put(x, y, z, block);
  }
  /** One mesh for lit blocks and one for glowing ones; corners darken where blocks meet. */
  meshes(size: number, map: THREE.Texture) {
    const build = (glowing: boolean) => {
      const [position, normal, color, uv, index]: [number[], number[], number[], number[], number[]] = [[], [], [], [], []];
      const full = (x: number, y: number, z: number) => this.cells.has(key(x, y, z));
      for (const [cell, block] of this.cells) {
        if (GLOWING.has(block) !== glowing) continue;
        const [x, y, z] = cell.split(",").map(Number) as [number, number, number];
        for (const { n, u, v, light } of SIDES) {
          const [ax, ay, az] = [x + n[0], y + n[1], z + n[2]];
          if (full(ax, ay, az)) continue;
          const tile = NAMES.indexOf(block === "turf" ? (n[1] > 0 ? "turf" : n[1] < 0 ? "dirt" : "turfSide") : block);
          const start = position.length / 3;
          const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const;
          const open = corners.map(([du, dv]) => {
            const side = full(ax + u[0] * du, ay + u[1] * du, az + u[2] * du);
            const above = full(ax + v[0] * dv, ay + v[1] * dv, az + v[2] * dv);
            const corner = full(ax + u[0] * du + v[0] * dv, ay + u[1] * du + v[1] * dv, az + u[2] * du + v[2] * dv);
            return side && above ? 0 : 3 - Number(side) - Number(above) - Number(corner);
          });
          corners.forEach(([du, dv], c) => {
            for (let i = 0; i < 3; i++) position.push(([x, y, z][i]! + n[i]! * 0.5 + u[i]! * du * 0.5 + v[i]! * dv * 0.5) * size);
            normal.push(...n);
            const shade = glowing ? 1.5 : light * (0.5 + open[c]! * 0.1667);
            color.push(shade, shade, glowing ? shade : shade * 1.03);
            const inset = 0.02;
            uv.push(((tile % ACROSS) + (du > 0 ? 1 - inset : inset)) / ACROSS, 1 - (Math.floor(tile / ACROSS) + (dv > 0 ? inset : 1 - inset)) / ACROSS);
          });
          index.push(...(open[0]! + open[2]! >= open[1]! + open[3]! ? [0, 1, 2, 0, 2, 3] : [1, 2, 3, 1, 3, 0]).map((i) => start + i));
        }
      }
      const g = new THREE.BufferGeometry();
      for (const [name, values, width] of [["position", position, 3], ["normal", normal, 3], ["color", color, 3], ["uv", uv, 2]] as const) g.setAttribute(name, new THREE.Float32BufferAttribute(values, width));
      g.setIndex(index);
      return mesh(g, glowing ? new THREE.MeshBasicMaterial({ map, vertexColors: true }) : new THREE.MeshLambertMaterial({ map, vertexColors: true }));
    };
    return [build(false), build(true)];
  }
}

type FacePainter = (g: Paint, w: number, h: number) => void;
const PER_UNIT = 20;
/** A box whose six sides are painted pixel by pixel. */
const pixelBox = (w: number, h: number, d: number, color: string, at: readonly [number, number, number], front?: FacePainter, seed = 1) => {
  const next = random(seed);
  const side = (sw: number, sh: number, paint?: FacePainter) => {
    const [pw, ph] = [Math.max(1, Math.round(sw * PER_UNIT)), Math.max(1, Math.round(sh * PER_UNIT))];
    const t = texture(canvas(pw, ph, (g) => {
      for (let y = 0; y < ph; y++) for (let x = 0; x < pw; x++) {
        const edge = y >= ph - 1 ? -0.14 : y === 0 ? 0.12 : 0;
        g.fillStyle = tint(color, edge + (next() - 0.5) * 0.09);
        g.fillRect(x, y, 1, 1);
      }
      paint?.(g, pw, ph);
    }));
    t.magFilter = t.minFilter = THREE.NearestFilter;
    t.generateMipmaps = false;
    return new THREE.MeshLambertMaterial({ map: t });
  };
  const m = mesh(new THREE.BoxGeometry(w, h, d), side(w, h), at);
  m.material = [side(d, h), side(d, h), side(w, d), side(w, d), side(w, h, front), side(w, h)] as unknown as THREE.Material;
  return m;
};

const HEAD = { w: 0.8, h: 0.7, d: 0.7 };
const pixelFace = (e: Expression, look: Look): FacePainter => (g, w, h) => {
  const dot = (x: number, y: number, dw: number, dh: number, color: string) => { g.fillStyle = color; g.fillRect(x, y, dw, dh); };
  const look4 = Math.round(e.gaze[0]);
  for (const left of [2, w - 6]) {
    dot(left, 5, 4, 5, "#fffaf0");
    dot(left + (look4 > 0 ? 2 : look4 < 0 ? 0 : 1), 6, 2, 3, P.ink);
    dot(left, e.browRaise > 1 ? 2 : 3, 4, 1, tint(look.hair, -0.25));
  }
  dot(1, h - 4, 2, 1, "#f08f8f");
  dot(w - 3, h - 4, 2, 1, "#f08f8f");
  if (e.mouth === "round" || e.mouthOpen > 0.05) { dot(w / 2 - 2, h - 5, 4, 4, "#5c1730"); dot(w / 2 - 2, h - 2, 4, 1, P.coral); }
  else { dot(w / 2 - 2, h - 4, 4, 1, P.ink); dot(w / 2 - 3, h - 3, 1, 1, P.ink); dot(w / 2 + 2, h - 3, 1, 1, P.ink); }
};
const voxelPerson = (player: Player, turn: number, arms: readonly [number, number]) => {
  const { look, headScale, expression } = player;
  const group = new THREE.Group();
  for (const side of [-1, 1]) group.add(pixelBox(0.26, 0.45, 0.28, look.legs, [side * 0.15, 0.225, 0], (g, w, h) => { g.fillStyle = tint(look.legs, -0.45); g.fillRect(0, h - 2, w, 2); }));
  group.add(pixelBox(0.6, 0.62, 0.36, look.top, [0, 0.76, 0], (g, w) => {
    g.fillStyle = look.headwear === "topHat" ? P.butter : look.accent;
    if (look.headwear === "chef") { g.fillRect(0, 1, w, 2); g.fillStyle = P.ink; for (const y of [5, 8]) for (const x of [4, 7]) g.fillRect(x, y, 1, 1); }
    else if (look.headwear === "topHat") for (let i = 0; i < w; i++) g.fillRect(i, Math.min(10, i), 1, 3);
    else g.fillRect(0, 4, w, 3);
  }));
  arms.forEach((lift, i) => {
    const side = i ? 1 : -1;
    const shoulder = new THREE.Group();
    shoulder.add(pixelBox(0.19, 0.42, 0.24, look.top, [0, -0.17, 0]), pixelBox(0.19, 0.14, 0.24, look.skin, [0, -0.45, 0]));
    shoulder.position.set(side * 0.4, 1, 0.02);
    shoulder.rotation.set(-lift, 0, side * (0.1 + lift * 0.16));
    group.add(shoulder);
  });
  const head = new THREE.Group();
  const top = HEAD.h;
  head.add(pixelBox(HEAD.w, HEAD.h, HEAD.d, look.skin, [0, HEAD.h / 2, 0], pixelFace(expression, look)));
  switch (look.headwear) {
    case "chef": head.add(pixelBox(0.86, 0.12, 0.76, look.hair, [0, top + 0.02, 0]), pixelBox(0.7, 0.2, 0.6, P.cream, [0, top + 0.18, 0]), pixelBox(0.92, 0.28, 0.8, P.cream, [0, top + 0.42, 0])); break;
    case "topHat": head.add(pixelBox(1.04, 0.07, 0.94, "#4a3a78", [0, top + 0.035, 0]), pixelBox(0.66, 0.1, 0.58, P.butter, [0, top + 0.12, 0]), pixelBox(0.64, 0.4, 0.56, "#4a3a78", [0, top + 0.37, 0])); break;
    default: head.add(pixelBox(0.88, 0.14, 0.78, look.hair, [0, top + 0.02, 0]), pixelBox(0.84, 0.4, 0.1, look.hair, [0, top - 0.2, -0.38]), ...[-0.28, 0, 0.28].map((x) => pixelBox(0.2, 0.18, 0.3, look.hair, [x, top + 0.17, 0.05])));
  }
  head.position.y = 1.08;
  head.rotation.z = -player.headTilt;
  head.scale.setScalar(headScale);
  group.add(head);
  group.position.set(player.x, 0, player.z);
  group.rotation.y = turn;
  group.scale.setScalar(player.height);
  return group;
};

export const voxelWorld = (renderer: THREE.WebGLRenderer) => {
  const scene = new THREE.Scene();
  scene.background = paintedSky((g) => {
    const fade = g.createLinearGradient(0, 0, 0, 1000);
    fade.addColorStop(0, "#3f8fe0");
    fade.addColorStop(1, "#d4efff");
    g.fillStyle = fade;
    g.fillRect(0, 0, 1080, 1920);
  });
  scene.fog = new THREE.Fog("#cfeaff", 18, 62);
  scene.add(new THREE.HemisphereLight("#dbeaff", "#b59ac0", 1.9), sunlight("#fff0cc", 3.1, [13, 20, 14], 19, 2));
  const size = 0.62;
  const b = new Blocks();
  const next = random(8);
  b.fill([-34, -1, -52], [34, -1, 12], "turf");
  b.fill([-4, -1, -19], [4, -1, 12], "paving");
  const z = -21;
  b.fill([-7, 0, z - 5], [7, 7, z], "sandstone");
  b.fill([-7, 0, z], [7, 0, z + 1], "quartz");
  for (const x of [-7, -4, 4, 7]) { b.fill([x, 1, z + 1], [x, 7, z + 1], "quartz"); }
  b.fill([-8, 8, z - 5], [8, 8, z + 1], "quartz");
  for (let step = 0; step <= 8; step++) for (const zz of Array.from({ length: 7 }, (_, i) => z + 1 - i)) {
    b.fill([-8 + step, 9 + (step >> 1), zz], [8 - step, 9 + (step >> 1), zz], zz === z + 1 && step > 1 ? "sandstone" : "roof");
  }
  for (let step = 0; step <= 8; step += 1) { b.put(-8 + step, 9 + (step >> 1), z + 2, "roof"); b.put(8 - step, 9 + (step >> 1), z + 2, "roof"); }
  for (const x of [-2, -1, 1, 2]) b.fill([x, 1, z + 1], [x, 4, z + 1], "door");
  b.fill([-3, 1, z + 1], [-3, 5, z + 1], "quartz");
  b.fill([0, 1, z + 1], [0, 5, z + 1], "quartz");
  b.fill([3, 1, z + 1], [3, 5, z + 1], "quartz");
  b.fill([-3, 5, z + 1], [3, 5, z + 1], "quartz");
  for (const x of [-6, -5, 5, 6]) b.fill([x, 2, z], [x, 5, z], "glass");
  const home = (x0: number, z0: number, w: number, h: number, wall: Block, roof: Block) => {
    b.fill([x0, 0, z0 - 6], [x0 + w, h, z0], wall);
    for (let i = 0; i <= (w + 2) / 2; i++) b.fill([x0 - 1 + i, h + 1 + i, z0 - 7], [x0 + w + 1 - i, h + 1 + i, z0 + 1], roof);
    for (const x of [x0 + 1, x0 + w - 2]) for (const y of [2, h - 2]) b.fill([x, y, z0], [x + 1, y + 1, z0], "glass");
    for (const x of [x0, x0 + w]) b.fill([x, 0, z0], [x, h, z0], "darkPlank");
    b.fill([x0, 5, z0], [x0 + w, 5, z0], "darkPlank");
  };
  home(-16, -14, 8, 8, "brick", "redRoof");
  home(8, -15, 8, 9, "teal", "roof");
  const tree = (x: number, zz: number, h: number) => {
    b.fill([x, 0, zz], [x, h, zz], "bark");
    for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) for (let dy = 0; dy <= 3; dy++) if (Math.abs(dx) + Math.abs(dz) + dy * 0.9 < 4.3 - (next() > 0.7 ? 1 : 0)) b.put(x + dx, h - 1 + dy, zz + dz, "leaves");
  };
  tree(-7, -9, 5);
  tree(8, -10, 6);
  tree(-16, -26, 8);
  tree(17, -28, 9);
  for (let x = -34; x <= 34; x++) for (let zz = -52; zz < -34; zz++) {
    const h = Math.floor(3 + 3.2 * Math.sin(x * 0.17 + 1) + 2.6 * Math.cos(zz * 0.21 + x * 0.05));
    if (h > 0) b.fill([x, Math.max(0, h - 1), zz], [x, h, zz], "turf");
  }
  for (const [x, zz] of [[-5, -5], [5, -8]] as const) { b.fill([x, 0, zz], [x, 3, zz], "darkPlank"); b.put(x, 4, zz, "lampGlow"); }
  for (const [x, y, zz] of [[-5, 0, -3], [-5, 1, -3], [-6, 0, -3], [5, 0, -3]] as const) b.put(x, y, zz, "plank");
  for (const [cx, cy, cz, w] of [[-17, 26, -46, 9], [12, 31, -50, 12], [2, 21, -52, 6]] as const) { b.fill([cx, cy, cz], [cx + w, cy + 1, cz + 3], "cloud"); b.fill([cx + 2, cy + 2, cz], [cx + w - 3, cy + 2, cz + 2], "cloud"); }
  const blocks = b.meshes(size, atlas());
  for (const m of blocks) m.position.y = size / 2;
  scene.add(...blocks);
  const clockFace = pixelBox(1.5, 1.5, 0.12, P.cream, [0, 11.2 * size, (z + 2.56) * size], (g, w, h) => {
    g.fillStyle = P.butter;
    g.fillRect(0, 0, w, 3); g.fillRect(0, h - 3, w, 3); g.fillRect(0, 0, 3, h); g.fillRect(w - 3, 0, 3, h);
    g.fillStyle = P.ink;
    g.fillRect(w / 2 - 1, 7, 3, h / 2 - 5);
    g.fillRect(w / 2 - 1, h / 2 - 1, 9, 3);
  });
  scene.add(clockFace, mesh(new THREE.BoxGeometry(3.4, 0.68, 0.14), sign("TOWN HALL", 3.4, 0.68, P.ink, P.butter), [0, 6.95 * size, (z + 1.62) * size]));
  const flowers = ["#f4d35e", "#ee6c5b", "#ffffff", "#b48be0"];
  for (let i = 0; i < 46; i++) {
    const x = (next() > 0.5 ? 1 : -1) * (3.1 + next() * 3.4);
    const zz = -6 + next() * 7;
    scene.add(pixelBox(0.05, 0.22, 0.05, "#4d8a3c", [x, 0.11, zz]), pixelBox(0.16, 0.12, 0.16, flowers[i % 4]!, [x, 0.26, zz], undefined, i));
  }
  scene.add(voxelPerson(MAYOR, -0.18, [0.1, 0.1]), voxelPerson(BAKER, 0.14, [0.35, 0.35]), voxelPerson(KID, -0.5, [2.35, 0.1]));
  const camera = new THREE.PerspectiveCamera(48, 1080 / 1920, 0.1, 200);
  camera.position.set(0.85, 1.95, 7.6);
  camera.lookAt(0.08, 1.68, 0);
  camera.updateMatrixWorld();
  develop(renderer, scene, camera, { inkWidth: 0, contactShade: 0.7, focus: 7.6, aperture: 5, maxBlur: 3, glow: 0.4, exposure: 0.9, saturation: 1.14, contrast: 1.05, shadowTint: "#080414", vignette: 0.3 });
};
