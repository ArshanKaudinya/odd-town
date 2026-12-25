/** What stands about in the streets and on the square. Each piece stands on y = 0 and faces the front. */
import * as THREE from "three";
import { shade } from "../../render/src/colors.ts";
import type { Chance } from "../src/chance.ts";
import { dusk } from "./ambience.ts";
import { Carving, type Pair, type Triple } from "./carving.ts";
import { BRASS, DARK_LEAF, DARK_WOOD, IRON, LEAF, LIGHT_LEAF, STONE, WOOD } from "./houses.ts";

export const FLAG_COLORS = ["#e8604f", "#f4c03a", "#5aa9a8", "#fbeed8", "#e889a8", "#7f9f5a"] as const;
export const PICKET = "#fbf6ea";
const SIDES = [-1, 1] as const;
export const LAMP_HEIGHT = 4.1;

export const lampModel = () => {
  const to = Carving.start();
  to.turned(IRON, [[0.24, 0], [0.2, 0.2], [0.1, 0.42], [0.07, 0.5]], [0, 0, 0], { sides: 8 }).tube(IRON, [0.05, 0.065, LAMP_HEIGHT - 0.4], [0, LAMP_HEIGHT / 2, 0], { sides: 7 }).ball(BRASS, [0.2, 0.2, 0.2], [0, LAMP_HEIGHT, 0], { sides: 7 })
    .bent(IRON, [[0, 3.1, 0], [0, 3.5, 0.18], [0, 3.42, 0.5]], 0.035, { segments: 5, sides: 5 });
  const lantern = to.within([0, 3, 0.5]);
  lantern.turned(IRON, [[0.27, 0], [0.2, 0.14], [0, 0.26]], [0, 0.17, 0], { sides: 6 }).turned(IRON, [[0, -0.02], [0.13, 0], [0.15, 0.07]], [0, -0.32, 0], { sides: 6 });
  for (let i = 0; i < 6; i++) lantern.within([0, 0, 0], [0, (i * Math.PI) / 3, 0]).pane([0.22, 0.44], [0, -0.04, 0.17]);
  return to.done();
};
const pool = (() => {
  let made: THREE.ShaderMaterial | undefined;
  return () => (made ??= new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { dusk },
    vertexShader: "varying vec2 vAt; void main() { vAt = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }",
    fragmentShader: "uniform float dusk; varying vec2 vAt; void main() { float far = length(vAt); gl_FragColor = vec4(vec3(1., .72, .36) * dusk * (.2 * step(far, .98) + .17 * step(far, .66) + .15 * step(far, .36)), 1.); }",
  }));
})();
/** The light that lamps throw on the ground. */
export const poolsOfLight = (spots: readonly Pair[]) => {
  const pools = new THREE.InstancedMesh(new THREE.PlaneGeometry(6.6, 6.6).rotateX(-Math.PI / 2), pool(), spots.length);
  spots.forEach(([x, z], i) => pools.setMatrixAt(i, new THREE.Matrix4().makeTranslation(x, 0.06, z)));
  pools.renderOrder = 2;
  pools.geometry.addEventListener("dispose", () => pools.dispose());
  return pools;
};

export const bunting = (to: Carving, from: Triple, until: Triple, sag: number) => {
  const along = (k: number): Triple => [from[0] + (until[0] - from[0]) * k, from[1] + (until[1] - from[1]) * k - sag * 4 * k * (1 - k), from[2] + (until[2] - from[2]) * k];
  const [long, yaw] = [Math.hypot(until[0] - from[0], until[2] - from[2]), Math.atan2(from[2] - until[2], until[0] - from[0])];
  to.bent("#fbf3e0", [0, 0.25, 0.5, 0.75, 1].map(along), 0.016, { segments: 12, sides: 3, bare: true });
  const flags = Math.round(long / 0.55);
  for (let i = 0; i < flags; i++) to.within(along((i + 0.5) / flags), [0, yaw, 0]).sawn(FLAG_COLORS[i % FLAG_COLORS.length]!, [[-0.19, 0], [0.19, 0], [0, -0.42]], 0.02, [0, 0, 0], { bare: true });
};
export const picketFence = (to: Carving, from: number, until: number, z: number, color: string = PICKET) => {
  const pickets = Math.max(2, Math.round((until - from) / 0.24));
  for (let i = 0; i < pickets; i++) to.sawn(color, [[-0.075, 0], [0.075, 0], [0.075, 0.62], [0, 0.74], [-0.075, 0.62]], 0.05, [from + ((i + 0.5) * (until - from)) / pickets, 0, z]);
  for (const y of [0.2, 0.48]) to.slab(shade(color, 0.92), [until - from, 0.08, 0.04], [(from + until) / 2, y, z - 0.04], { bare: true });
};
export const hedge = (to: Carving, from: number, until: number, z: number, height: number) => {
  to.crate(DARK_LEAF, [until - from, height, 0.62], [(from + until) / 2, height / 2, z], { bevel: 0.16 });
  const tufts = Math.round((until - from) / 1.7);
  for (let i = 0; i < tufts; i++) to.ball(i % 2 ? LEAF : LIGHT_LEAF, [1.1, 0.34, 0.66], [from + ((i + 0.5) * (until - from)) / tufts, height - 0.02, z], { sides: 6, bare: true, fine: true });
};
export const letterBox = (to: Carving, x: number, z: number, color: string) => { to.slab(DARK_WOOD, [0.08, 0.86, 0.08], [x, 0.43, z]).sawn(color, [[-0.13, 0], [0.13, 0], [0.13, 0.2], [0.07, 0.3], [-0.07, 0.3], [-0.13, 0.2]], 0.42, [x, 0.84, z]).slab(IRON, [0.16, 0.03, 0.02], [x, 1, z + 0.22], { bare: true, fine: true }).slab("#d9483b", [0.02, 0.2, 0.1], [x + 0.15, 1.12, z], { bare: true, fine: true }); };
export const bench = (to: Carving, at: Triple, yaw = 0) => {
  const seat = to.within(at, [0, yaw, 0]);
  for (const x of SIDES) seat.slab(IRON, [0.09, 0.42, 0.4], [x * 0.66, 0.21, 0]).slab(IRON, [0.08, 0.5, 0.07], [x * 0.66, 0.66, -0.2], { turn: [-0.16, 0, 0] });
  for (const z of [-0.12, 0.1]) seat.crate(WOOD, [1.6, 0.07, 0.19], [0, 0.45, z]);
  for (const y of [0.64, 0.85]) seat.crate(WOOD, [1.6, 0.16, 0.06], [0, y, -0.18 - (y - 0.64) * 0.16], { turn: [-0.16, 0, 0] });
};
export const bicycle = (to: Carving, at: Triple, yaw: number, color: string) => {
  const bike = to.within(at, [-0.14, yaw, 0]);
  for (const x of SIDES) bike.ring(IRON, [0.31, 0.035], [x * 0.5, 0.35, 0], { sides: 14 }).slab("#d6d2ca", [0.56, 0.02, 0.02], [x * 0.5, 0.35, 0], { bare: true, fine: true }).slab("#d6d2ca", [0.02, 0.56, 0.02], [x * 0.5, 0.35, 0], { bare: true, fine: true });
  bike.bent(color, [[-0.5, 0.35, 0], [-0.22, 0.76, 0], [0.34, 0.74, 0]], 0.035, { segments: 6, sides: 5 }).bent(color, [[-0.22, 0.76, 0], [-0.02, 0.36, 0], [0.34, 0.74, 0]], 0.035, { segments: 6, sides: 5 }).bent(color, [[0.5, 0.35, 0], [0.36, 0.76, 0], [0.3, 1, 0]], 0.035, { segments: 3, sides: 5 })
    .slab(DARK_WOOD, [0.28, 0.07, 0.13], [-0.27, 0.86, 0]).tube(IRON, [0.025, 0.025, 0.5], [0.3, 1.02, 0], { turn: [Math.PI / 2, 0, 0], sides: 5 }).crate("#c99a5a", [0.3, 0.24, 0.32], [0.56, 0.86, 0]);
};
export const barrel = (to: Carving, x: number, z: number, blooms?: string) => {
  to.turned(WOOD, [[0.24, 0], [0.31, 0.3], [0.25, 0.62], [0.2, 0.62], [0.2, 0.54], [0, 0.54]], [x, 0, z], { sides: 11 });
  for (const y of [0.13, 0.48]) to.ring(IRON, [0.285, 0.02], [x, y, z], { turn: [Math.PI / 2, 0, 0], sides: 11, bare: true, fine: true });
  if (blooms) { to.ball(LEAF, [0.62, 0.42, 0.56], [x, 0.7, z], { sides: 8 }); for (const [dx, y, dz] of [[-0.18, 0.86, 0.12], [0.12, 0.92, 0.1], [0.22, 0.76, 0.18], [-0.04, 0.8, 0.26]] as const) to.ball(blooms, [0.16, 0.14, 0.16], [x + dx, y, z + dz], { sides: 5, bare: true }); }
};
export const crates = (to: Carving, x: number, z: number, chance: Chance) => {
  to.crate("#c89250", [0.56, 0.4, 0.44], [x, 0.2, z], { turn: [0, chance.between(-0.2, 0.2), 0] }).crate("#b98242", [0.52, 0.38, 0.42], [x + 0.03, 0.59, z], { turn: [0, chance.between(-0.3, 0.3), 0] });
  const fruit = chance.pick(["#e8604f", "#f0a83a", "#8dbb55", "#fbe08a"]);
  for (const [dx, dz] of [[-0.14, 0.08], [0.02, -0.06], [0.16, 0.07], [0.02, 0.12]] as const) to.ball(fruit, [0.18, 0.17, 0.18], [x + 0.03 + dx, 0.82, z + dz], { sides: 6, bare: true });
};
/** A sitting one, looking down on everybody. */
export const cat = (to: Carving, at: Triple, coat: string, yaw: number) => {
  const sits = to.within(at, [0, yaw, 0]);
  sits.turned(coat, [[0.17, 0], [0.19, 0.12], [0.11, 0.36], [0.05, 0.42]], [0, 0, 0], { sides: 8 }).ball(coat, [0.29, 0.25, 0.25], [0, 0.5, 0.04], { sides: 8 }).ball(shade(coat, 1.3), [0.13, 0.09, 0.08], [0, 0.46, 0.15], { sides: 6, bare: true }).bent(coat, [[0.1, 0.05, -0.12], [0.3, 0.08, -0.12], [0.38, 0.28, -0.1], [0.3, 0.42, -0.1]], 0.04, { segments: 7, sides: 5 });
  for (const side of SIDES) sits.cone(coat, [0.065, 0.14, 4], [side * 0.09, 0.64, 0.03]).ball(IRON, [0.035, 0.05, 0.03], [side * 0.06, 0.53, 0.155], { sides: 4, bare: true });
};
export const flowerPatch = (to: Carving, x: number, z: number, chance: Chance, wide = 1) => {
  const color = chance.pick(["#e8505b", "#f4c62f", "#f3a0b6", "#fbfaf6", "#9a6fd0", "#f0883a"]);
  for (let i = 0; i < 5; i++) { const [dx, dz, tall] = [chance.between(-0.5, 0.5) * wide, chance.between(-0.2, 0.2), chance.between(0.16, 0.34)]; to.slab(DARK_LEAF, [0.035, tall, 0.035], [x + dx, tall / 2, z + dz], { bare: true, fine: true }).ball(color, [0.17, 0.13, 0.17], [x + dx, tall, z + dz], { sides: 5, bare: true }); }
};
/** Where Dot sells whatever Dot sells today. Somebody stands behind it. */
export const stallModel = () => {
  const to = Carving.start();
  const [yellow, cream] = ["#f4c03a", "#fff6e2"];
  to.crate(yellow, [2.2, 0.86, 0.6], [0, 0.43, 0]).crate(cream, [2.4, 0.09, 0.78], [0, 0.9, 0]);
  for (const x of SIDES) to.tube(PICKET, [0.05, 0.05, 2.7], [x * 1.08, 1.35, -0.22], { sides: 6 });
  const awning = to.within([0, 2.74, -0.24], [0.5, 0, 0]);
  for (let i = 0; i < 8; i++) { const x = (i - 3.5) * 0.31; awning.slab(i % 2 ? cream : "#e8604f", [0.31, 0.06, 1.05], [x, 0, 0.46]).tube(i % 2 ? cream : "#e8604f", [0.155, 0.155, 0.06], [x, 0, 0.98], { sides: 8 }); }
  for (const [x, color] of [[-0.8, "#f08a3a"], [-0.55, "#f08a3a"], [-0.68, "#f4a03a"]] as const) to.ball(color, [0.2, 0.2, 0.2], [x, 1.05 + (color === "#f4a03a" ? 0.14 : 0), 0.08], { sides: 7 });
  to.tube("#cfe9f0", [0.17, 0.14, 0.36], [0.72, 1.12, 0.05], { sides: 9 }).tube("#f8dc62", [0.172, 0.15, 0.24], [0.72, 1.07, 0.05], { sides: 9, bare: true });
  for (const x of [0.3, 0.46]) to.tube("#f8dc62", [0.065, 0.05, 0.16], [x, 1.02, 0.14], { sides: 7 });
  to.sawn("#e8604f", [[-0.26, 0], [0.26, 0], [0.32, 0.2], [0, 0.34], [-0.32, 0.2]], 0.03, [0, 0.36, 0.32], { bare: true });
  return to.done();
};
export const vegetableBed = (to: Carving, x: number, z: number, chance: Chance) => {
  to.slab(STONE, [2, 0.12, 1.1], [x, 0.06, z]).slab("#7a5038", [1.84, 0.04, 0.94], [x, 0.13, z], { bare: true });
  const isLeafy = chance.roll() < 0.5;
  for (let i = 0; i < 8; i++) to.ball(isLeafy ? LIGHT_LEAF : chance.pick(["#ee8a35", LEAF]), [0.26, 0.24, 0.26], [x - 0.68 + (i % 4) * 0.45, 0.24, z + (i < 4 ? -0.24 : 0.24)], { sides: 5, bare: true });
};
