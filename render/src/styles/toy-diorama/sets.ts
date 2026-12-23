/** Stands a place on the desk: a board with painted ground, a backdrop, and what a model maker adds so that no set looks empty. */
import * as THREE from "three";
import type { Block } from "../../design/block.ts";
import type { GroundDesign, Living, PlaceDesign } from "../../design/place.ts";
import { noise, type Vec3 } from "../../geometry.ts";
import { backdropFor } from "./backdrops.ts";
import { HOUR_LIGHTS, hourOf, isRoom, type Hour } from "./hour.ts";
import { brightness, darker, lighter, mix, PAPER } from "./ink.ts";
import { stand } from "./models.ts";
import { BACKGROUND, LAID_OVER, LIGHT, madeWith, plain } from "./shading.ts";
import { boxSolid, lumpSolid, rodSolid, solidOf } from "./solids.ts";
import type { Surface } from "./surfaces.ts";

/** Where the set ends and the bare desk begins. A room is shallower, so that its front edge is seen more often. */
const FRONT = { room: 2.5, outdoors: 3.3 } as const;
const DESK = -0.72;
const LAYER = 0.09;
const FAR = -42;
const GROUNDS: Record<GroundDesign["pattern"], Surface> = { plain: "felt", slabs: "cobbles", checks: "tiles", planks: "planks", tufts: "felt", grit: "sanded", ripples: "resin" };
const seedOf = (id: string) => [...id].reduce((sum, letter, i) => sum + letter.charCodeAt(0) * (i + 1), 0) % 977;

const placed = (geometry: THREE.BufferGeometry, surface: Surface, color: string, [x, y, z]: Vec3, glow = 0) => {
  const mesh = new THREE.Mesh(geometry, madeWith(surface, color, glow));
  mesh.position.set(x, y, z);
  mesh.receiveShadow = true;
  return mesh;
};
const casting = <T extends THREE.Object3D>(mesh: T) => { mesh.castShadow = true; return mesh; };
/** Given by its underside, as blocks are. */
const slab = (surface: Surface, color: string, [w, h, d]: Vec3, [x, y, z]: Vec3, glow = 0) => placed(boxSolid(w, h, d), surface, color, [x, y + h / 2, z], glow);

const BOARD_WIDTH = 84;
const board = ({ color, pattern }: GroundDesign, front: number, back: number): THREE.Object3D[] => {
  const depth = front - back;
  const top = slab(GROUNDS[pattern], color, [BOARD_WIDTH, LAYER, depth], [0, -LAYER, front - depth / 2]);
  top.renderOrder = BACKGROUND - 1;
  return [
    top,
    slab("timber", "#c98f58", [BOARD_WIDTH, -DESK - LAYER, depth + 0.12], [0, DESK, front - depth / 2]),
  ];
};
/** What lies about on the desk in front of the set, seen only from far back and always out of focus. */
const DESK_TOP = [90, 76] as const;
const desk = (seed: number, front: number): THREE.Object3D[] => {
  const top = placed(new THREE.PlaneGeometry(...DESK_TOP).rotateX(-Math.PI / 2), "planks", "#8a4f30", [0, DESK, 0]);
  top.geometry.setAttribute("tone", new THREE.Float32BufferAttribute(new Float32Array(4), 1));
  const uv = top.geometry.getAttribute("uv");
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * DESK_TOP[0], uv.getY(i) * DESK_TOP[1]);
  const side = noise(seed) > 0.5 ? 1 : -1;
  const pencil = (color: string, at: Vec3, turn: number) => {
    const group = new THREE.Group();
    group.add(placed(rodSolid(0.24, 3.4, 6), "painted", color, [0, 0, 0]), placed(rodSolid(0.245, 0.3, 24), "painted", "#c9ccd2", [0, -1.8, 0]), placed(rodSolid(0.235, 0.34, 24), "clay", "#e58a92", [0, -2.1, 0]), placed(solidOf({ shape: "cone", facing: "up", width: 0.24, height: 0.5, depth: 0.24 }), "timber", "#e8c08a", [0, 1.95, 0]));
    group.children.forEach(casting);
    group.rotation.set(0, turn, Math.PI / 2);
    group.position.set(...at);
    return group;
  };
  const eraser = casting(slab("clay", "#e9e4da", [0.9, 0.28, 0.5], [-side * 1.5, DESK, front + 2.6]));
  eraser.rotation.y = 0.5;
  return [top, pencil("#e2a42c", [side * 1.7, DESK + 0.12, front + 0.95], side * 0.22), pencil("#bf4436", [-side * 2.4, DESK + 0.12, front + 4.2], -side * 0.5), eraser];
};

/** A bulb in the set. */
interface Bulb { readonly at: Vec3; readonly color: string }
interface Dressing { readonly parts: readonly THREE.Object3D[]; readonly bulbs: readonly Bulb[] }
const FLAME = "#ffcf7a";
/** Lamps that already stand in the place burn too. */
const standingLamps = (blocks: readonly Block[]): Bulb[] => blocks
  .filter(({ glow, width, y, z }) => glow >= 0.4 && glow < 0.95 && width < 1 && y < 4 && z > -9)
  .map(({ x, y, z, height, depth, color }) => ({ at: [x, y + height / 2, z + depth / 2 + 0.3], color }));

const sconce = (x: number, z: number, color: string): Dressing => {
  const height = 2.72;
  return {
    parts: [slab("painted", color, [0.15, 0.36, 0.05], [x, height - 0.34, z + 0.025]), slab("painted", color, [0.05, 0.05, 0.2], [x, height - 0.22, z + 0.12]), placed(solidOf({ shape: "cone", facing: "up", width: 0.34, height: 0.34, depth: 0.34 }), "card", FLAME, [x, height + 0.1, z + 0.22], 0.7)],
    bulbs: [{ at: [x, height, z + 0.5], color: FLAME }],
  };
};
const RUGS = [["#b04a42", "#eccf98"], ["#3b6a86", "#e8d8ac"], ["#74518a", "#ecc06a"], ["#467a5c", "#eedcab"], ["#bd6a3e", "#f3e1b8"]] as const;
/** Rings of felt laid on each other. */
const rug = (seed: number): THREE.Object3D[] => {
  const [main, trim] = RUGS[Math.floor(noise(seed) * RUGS.length)]!;
  return ([[3.6, trim], [3.36, main], [2.7, trim], [2.56, darker(main, 0.2)], [1.2, trim], [1.06, main]] as const).map(([width, color], i) => {
    const mesh = placed(rodSolid(1, 0.014, 40), "felt", color, [0, 0.004 + i * 0.004, 0.1]);
    mesh.scale.set(width, 1, width * 0.6);
    return mesh;
  });
};
/** The widest stretches of wall that nothing hangs on or stands before, widest first. */
const bareWall = (blocks: readonly Block[], back: number) => {
  const half = 2.9;
  const covered = blocks.filter((b) => b.matter !== "wallpaper" && b.z - b.depth / 2 < back + 2.6 && b.y + b.height > 1.7).map((b) => [b.x - b.width / 2, b.x + b.width / 2] as const).sort((a, b) => a[0] - b[0]);
  const gaps: (readonly [number, number])[] = [];
  let from = -half;
  for (const [left, right] of covered) { if (left - from > 0.7) gaps.push([from, Math.min(half, left)]); from = Math.max(from, right); }
  if (half - from > 0.7) gaps.push([from, half]);
  return gaps.sort((a, b) => b[1] - b[0] - (a[1] - a[0]));
};

/** The walls are cut from one sheet of board, not much higher than what hangs on them, so that the edge and the dim room behind it come into the picture. */
const LOWEST_CUT = 3.5;
const cutOf = (blocks: readonly Block[]) => Math.max(LOWEST_CUT, ...blocks.filter(({ matter, z }) => matter !== "wallpaper" && z < -3).map(({ y, height }) => y + height + 0.3));
/** A room ends right behind its back wall. */
const backOf = (blocks: readonly Block[]) => Math.min(...blocks.filter(({ matter }) => matter === "wallpaper").map(({ z, depth }) => z - depth / 2)) - 0.25;
/** Walls end where the board does, and at the cut. */
const cutDown = (block: Block, cut: number): Block => {
  const over = Math.max(0, block.z + block.depth / 2 - FRONT.room);
  const lost = block.matter === "wallpaper" ? Math.max(0, block.height - cut) : 0;
  return over && block.depth > 4 || lost
    ? { ...block, depth: block.depth - over, z: block.z - over / 2, height: block.height - lost, panels: block.panels.map((panel) => ({ ...panel, y: panel.y + lost / 2 })) }
    : block;
};
const RAW_BOARD = "#efe0c2";
const TAPE = "#dcc183";
/** The pale cut edges of the walls, and the tape that holds them up. */
const boardEdges = (walls: readonly Block[], cut: number, seed: number): THREE.Object3D[] => {
  const [behind, ...sides] = walls;
  if (!behind) return [];
  const front = behind.z + behind.depth / 2;
  const tapes = [-1, 1].map((side) => {
    const strip = slab("card", TAPE, [0.3, 0.66, 0.012], [side * (1.25 + noise(seed + side) * 0.9), cut - 0.5, front + 0.03]);
    strip.rotation.z = (noise(seed + side + 5) - 0.5) * 0.5;
    return strip;
  });
  return [
    casting(slab("card", RAW_BOARD, [behind.width, 0.11, behind.depth + 0.05], [0, cut, behind.z])), ...tapes,
    ...sides.flatMap(({ x, z, width, depth }) => [slab("card", RAW_BOARD, [width + 0.03, 0.11, depth], [x, cut, z]), slab("card", RAW_BOARD, [width + 0.03, cut, 0.03], [x, 0, z + depth / 2])]),
  ];
};
const roomDressing = ({ id, blocks, ground, sky }: PlaceDesign, cut: number): Dressing => {
  const seed = seedOf(id);
  const wall = sky.low;
  const light = brightness(wall) > 0.45;
  const [trim, rail] = [light ? darker(wall, 0.3) : lighter(wall, 0.2), light ? "#f1e6cf" : lighter(wall, 0.45)];
  const back = Math.min(...blocks.filter(({ matter }) => matter === "wallpaper").map(({ z }) => z)) + 0.1;
  const width = 12.4;
  const panelled = ground.pattern !== "slabs";
  const lower = panelled ? [slab(ground.pattern === "checks" ? "tiles" : "card", trim, [width, 0.98, 0.05], [0, 0.14, back + 0.025]), slab("painted", rail, [width, 0.08, 0.1], [0, 1.1, back + 0.05]), slab("painted", rail, [width, 0.17, 0.09], [0, 0, back + 0.045])] : [];
  const battens = panelled && ground.pattern !== "checks" ? Array.from({ length: 13 }, (_, i) => slab("painted", rail, [0.07, 0.94, 0.03], [(i - 6) * 0.78, 0.16, back + 0.06])) : [];
  const lights = bareWall(blocks, back).slice(0, 2).map(([a, b]) => sconce((a + b) / 2, back, darker(trim, 0.5)));
  return { parts: [...lower, ...battens, ...boardEdges(blocks.filter(({ matter }) => matter === "wallpaper").map((wall) => cutDown(wall, cut)), cut, seed), ...lights.flatMap(({ parts }) => parts), ...(ground.pattern !== "checks" && ground.pattern !== "ripples" && noise(seed + 2) > 0.25 ? rug(seed) : [])], bulbs: lights.flatMap(({ bulbs }) => bulbs) };
};

/** One small shape stood many times about the ground. */
interface Scatter { readonly geometry: THREE.BufferGeometry; readonly surface: Surface; readonly color: string; readonly count: number; readonly size: readonly [number, number]; readonly glow?: number }
const tuftSolid = (() => {
  let made: THREE.BufferGeometry | undefined;
  return () => (made ??= (() => {
    const [positions, normals, uvs, tones]: [number[], number[], number[], number[]] = [[], [], [], []];
    for (let i = 0; i < 9; i++) {
      const [angle, reach, height] = [noise(i) * 6.28, 0.1 + noise(i + 20) * 0.34, 0.6 + noise(i + 40) * 0.4];
      const [dx, dz] = [Math.cos(angle), Math.sin(angle)];
      for (const [side, up] of [[-1, 0], [1, 0], [0, 1]] as const) {
        positions.push(dx * (0.05 + reach * up) - dz * 0.07 * side, height * up, dz * (0.05 + reach * up) + dx * 0.07 * side);
        normals.push(dx * 0.3, 0.8, 0.5);
        uvs.push(side * 0.05, up * 0.4);
        tones.push(up * 0.35 - 0.15);
      }
    }
    const geometry = new THREE.BufferGeometry();
    for (const [name, values, size] of [["position", positions, 3], ["normal", normals, 3], ["uv", uvs, 2], ["tone", tones, 1]] as const) geometry.setAttribute(name, new THREE.Float32BufferAttribute(values, size));
    return geometry;
  })());
})();
const flowerSolid = () => solidOf({ shape: "cylinder", facing: "front", width: 1, height: 1, depth: 0.2 });
const SCATTERED: Record<GroundDesign["pattern"], (color: string) => readonly Scatter[]> = {
  tufts: (color) => [
    { geometry: tuftSolid(), surface: "card", color: darker(color, 0.1), count: 130, size: [0.14, 0.34] }, { geometry: tuftSolid(), surface: "card", color: lighter(color, 0.12), count: 90, size: [0.1, 0.24] },
    { geometry: flowerSolid(), surface: "card", color: PAPER, count: 26, size: [0.06, 0.1] }, { geometry: flowerSolid(), surface: "card", color: "#f2b23e", count: 18, size: [0.05, 0.08] }, { geometry: lumpSolid("pebble", 1, 0.6, 1), surface: "clay", color: "#b9ab9b", count: 14, size: [0.08, 0.2] },
  ],
  grit: (color) => [{ geometry: lumpSolid("pebble", 1, 0.6, 1), surface: "clay", color: darker(color, 0.16), count: 46, size: [0.05, 0.2] }, { geometry: lumpSolid("pebble", 1, 0.62, 0.9), surface: "clay", color: lighter(color, 0.3), count: 40, size: [0.04, 0.14] }],
  slabs: () => [{ geometry: tuftSolid(), surface: "card", color: "#7fa055", count: 34, size: [0.07, 0.15] }],
  planks: () => [], checks: () => [], plain: () => [], ripples: () => [],
};
/** Thick at the edges, thin where people stand. */
const scattered = ({ ground, id }: PlaceDesign): THREE.Object3D[] => SCATTERED[ground.pattern](ground.color).map(({ geometry, surface, color, count, size: [small, large] }, kind) => {
  const seed = seedOf(id) + kind * 131;
  const spots = Array.from({ length: count }, (_, i) => ({ x: (noise(seed + i) - 0.5) * 11, z: 3.1 - noise(seed + i + 0.5) * 9, size: small + noise(seed + i + 0.7) ** 2 * (large - small), turn: noise(seed + i + 0.9) * 6.28 }))
    .filter(({ x, z }) => Math.abs(x) > 1.4 || z > 1.7 || z < -1.2);
  const mesh = new THREE.InstancedMesh(geometry, madeWith(surface, color), spots.length);
  spots.forEach(({ x, z, size, turn }, i) => mesh.setMatrixAt(i, new THREE.Matrix4().makeRotationY(geometry === flowerSolid() ? turn / 6 - 0.5 : turn).setPosition(x, geometry === flowerSolid() ? size * 1.6 : 0, z).scale(new THREE.Vector3(size, size, size))));
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  return mesh;
});

/** Whatever hangs in the sky hangs on a thread. */
const threadFor = (blocks: readonly Block[], color: string) => {
  const top = blocks.reduce((highest, block) => (block.y + block.height > highest.y + highest.height ? block : highest));
  const [from, distance] = [top.y + top.height * 0.9, Math.abs(top.z)];
  return placed(new THREE.BoxGeometry(distance > 20 ? 0.05 : 0.014, 44, 0.01).setAttribute("tone", new THREE.Float32BufferAttribute(new Float32Array(24), 1)), "card", color, [top.x, from + 22, top.z]);
};
const HUNG_FROM = 2.4;
const moving = ({ blocks, at }: Living, thread: string) => {
  const group = new THREE.Group();
  stand(group, blocks);
  const [, y] = at(0);
  if (y > HUNG_FROM && !blocks.every(({ shape, width }) => shape === "ball" && width < 0.5)) group.add(threadFor(blocks, thread));
  return { group, at };
};
const heavenly = (blocks: readonly Block[], thread: string) => blocks.filter(({ shape, z, width, y }) => shape === "ball" && z < -25 && width > 2 && y > 5).map((ball) => threadFor([ball], thread));

/** Rain is drawn out of silver thread and snow is punched out of paper. */
interface Fall { readonly count: number; readonly size: Vec3; readonly speed: number; readonly sway: number; readonly color: string; readonly alpha: number }
const RAIN: Fall = { count: 130, size: [0.009, 0.4, 1], speed: 9, sway: 0, color: "#e6f0fa", alpha: 0.42 };
const SNOW: Fall = { count: 120, size: [0.06, 0.06, 1], speed: 0.8, sway: 0.25, color: "#ffffff", alpha: 0.95 };
const AIR = { width: 7, height: 6.5, back: -4.5, front: 0.7 };
const fallIn = (hour: Hour, ground: GroundDesign): Fall | undefined => (hour === "storm" ? RAIN : hour !== "indoors" && hour !== "evening indoors" && hour !== "underwater" && brightness(ground.color) > 0.9 ? SNOW : undefined);
const falling = ({ count, size, speed, sway, color, alpha }: Fall) => {
  const mesh = new THREE.InstancedMesh(size[1] > size[0] ? new THREE.PlaneGeometry(1, 1) : new THREE.CircleGeometry(0.5, 7), new THREE.ShaderMaterial({
    ...LAID_OVER, uniforms: { color: { value: new THREE.Color(color) }, alpha: { value: alpha } },
    vertexShader: "void main() { gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }",
    fragmentShader: "uniform vec3 color; uniform float alpha; void main() { gl_FragColor = vec4(sqrt(color * 0.5), alpha); }",
  }), count);
  mesh.frustumCulled = false;
  const at = new THREE.Matrix4();
  return { mesh, animate: (t: number) => {
    for (let i = 0; i < count; i++) {
      const pace = speed * (0.75 + noise(i + 200) * 0.5);
      const y = (((noise(i) * AIR.height - t * pace) % AIR.height) + AIR.height) % AIR.height;
      at.makeScale(...size).setPosition((noise(i + 100) - 0.5) * AIR.width + Math.sin(t * (0.5 + noise(i + 400)) + i) * sway, y, AIR.back + noise(i + 300) * (AIR.front - AIR.back));
      mesh.setMatrixAt(i, at);
    }
    mesh.instanceMatrix.needsUpdate = true;
  } };
};
/** The glow around a lit bulb. */
const halo = ({ at, color }: Bulb) => {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.2), plain({ color: { value: new THREE.Color(color) }, strength: { value: 0 } }, "uniform vec3 color; uniform float strength; void main() { float r = length(at - 0.5) * 2.0; gl_FragColor = vec4(exposed(color) * strength * pow(max(0.0, 1.0 - r), 2.4), 1.0); }", { ...LAID_OVER, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor }));
  mesh.position.set(at[0], at[1], at[2] - 0.1);
  return mesh;
};

export interface ModelSet { readonly root: THREE.Group; /** Moves whatever lives here, and sets the lights, `spread` times as far as usual. */ readonly animate: (t: number, spread: number) => void; /** Gives back the memory of what only this set has. */ readonly putAway: () => void }
const KEPT = 0.6;
export const buildSet = (place: PlaceDesign): ModelSet => {
  const { ground, blocks, living, sky } = place;
  const hour = hourOf(place);
  const light = HOUR_LIGHTS[hour];
  const seed = seedOf(place.id);
  const thread = mix(sky.low, PAPER, 0.5);
  const root = new THREE.Group();
  const indoors = isRoom(place);
  const front = indoors ? FRONT.room : FRONT.outdoors;
  const cut = cutOf(blocks);
  const { parts, bulbs: added } = indoors ? roomDressing(place, cut) : { parts: scattered(place), bulbs: [] };
  const bulbs = [...standingLamps(blocks), ...added].slice(0, 2);
  const halos = bulbs.map(halo);
  const backdrop = backdropFor(hour, sky);
  root.add(backdrop, ...board(ground, front, indoors ? backOf(blocks) : FAR), ...desk(seed, front), ...parts, ...heavenly(blocks, thread), ...halos);
  stand(root, indoors ? blocks.map((block) => cutDown(block, cut)) : blocks);
  const movers = living.map((one) => moving(one, thread));
  for (const { group } of movers) root.add(group);
  const fall = fallIn(hour, ground);
  const air = fall && falling(fall);
  if (air) root.add(air.mesh);

  const [left, right] = bulbs;
  const putAway = () => {
    backdrop.material.uniforms.map!.value.dispose();
    root.traverse((part) => { if (part instanceof THREE.Mesh) part.geometry.dispose(); if (part instanceof THREE.InstancedMesh) part.dispose(); });
  };
  return { root, putAway, animate: (t, spread) => {
    for (const { group, at } of movers) group.position.set(...at(t));
    air?.animate(t);
    LIGHT.key.value.setRGB(...light.key);
    LIGHT.above.value.setRGB(...light.above);
    LIGHT.below.value.setRGB(...light.below);
    LIGHT.outside.value = Math.min(1, light.outside * spread);
    LIGHT.complexion.value.set(sky.tint ?? "#ffffff");
    LIGHT.complexion.value.setRGB(LIGHT.complexion.value.r ** -KEPT, LIGHT.complexion.value.g ** -KEPT, LIGHT.complexion.value.b ** -KEPT);
    LIGHT.cellophane.value = light.cellophane;
    LIGHT.second.value = t;
    LIGHT.haze.value = light.haze;
    LIGHT.hazeColor.value.set(sky.low);
    const burning = light.bulbs * (1 + 0.03 * Math.sin(t * 9 + seed));
    LIGHT.bulbs.value = left ? burning : 0;
    for (const { material } of halos) material.uniforms.strength!.value = 0.28 * burning;
    if (!left) return;
    const other = right ?? left;
    LIGHT.bulbX.value.set(left.at[0], other.at[0]);
    LIGHT.bulbY.value.set(left.at[1], other.at[1]);
    LIGHT.bulbZ.value.set(left.at[2], other.at[2]);
    LIGHT.leftBulb.value.set(left.color);
    LIGHT.rightBulb.value.set(right ? right.color : "#000000");
  } };
};
