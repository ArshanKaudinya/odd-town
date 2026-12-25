/** What people keep in front of their house: between the wall and the pavement, left of the door. */
import * as THREE from "three";
import { shade } from "../../render/src/colors.ts";
import { chanceFor, type Chance } from "../src/chance.ts";
import type { Yard } from "../src/house.ts";
import { roundsOf, whenDrawn } from "./ambience.ts";
import { Carving, type Triple } from "./carving.ts";
import { BRASS, DARK_LEAF, DARK_WOOD, IRON, LEAF, LIGHT_LEAF, STONE, WOOD } from "./houses.ts";

const [MIDDLE, IN_FRONT, WIDE] = [-0.95, 1.95, 2.4];
const [SOIL, POT, WATER, PINK, SKIN] = ["#7a5038", "#c8694a", "#5fc3c9", "#f58fb0", "#f1c6a4"];
const PETALS = ["#e8505b", "#f4c62f", "#f3a0b6", "#fbfaf6", "#9a6fd0", "#f0883a"] as const;
const SIDES = [-1, 1] as const;

export const blossom = (to: Carving, [x, y, z]: Triple, tall: number, color: string) => { to.slab(DARK_LEAF, [0.045, tall, 0.045], [x, y + tall / 2, z], { bare: true }).ball(color, [0.23, 0.19, 0.23], [x, y + tall, z], { sides: 6 }).ball(color === "#f4c62f" ? "#a8623c" : "#f8d94c", [0.1, 0.1, 0.1], [x, y + tall + 0.08, z + 0.03], { sides: 5, bare: true }); };
const row = (count: number, wide: number) => Array.from({ length: count }, (_, i) => ((i + 0.5) / count - 0.5) * wide);
const gnome = (to: Carving, x: number, z: number, coat: string, hat: string, yaw: number) => {
  const at = to.within([x, 0, z], [0, yaw, 0]);
  at.turned(coat, [[0.2, 0], [0.21, 0.12], [0.13, 0.36]], [0, 0, 0], { sides: 9 }).ball(SKIN, [0.24, 0.22, 0.24], [0, 0.44, 0], { sides: 8 }).turned(hat, [[0.17, 0], [0.12, 0.16], [0, 0.42]], [0, 0.48, -0.01], { sides: 9 })
    .turned("#fbfaf6", [[0, -0.24], [0.13, 0], [0.09, 0.05]], [0, 0.42, 0.07], { sides: 7 }).ball("#e58a78", [0.07, 0.07, 0.07], [0, 0.46, 0.13], { sides: 5, bare: true });
  for (const side of SIDES) at.ball(IRON, [0.12, 0.08, 0.18], [side * 0.09, 0.04, 0.12], { sides: 6 });
  return at;
};
const flamingo = (to: Carving, x: number, z: number, yaw: number, size: number) => {
  const at = to.within([x, 0, z], [0, yaw, 0], [size, size, size]);
  at.slab("#d8607f", [0.035, 0.62, 0.035], [0, 0.31, 0]).ball(PINK, [0.46, 0.28, 0.28], [0, 0.74, 0], { sides: 9 }).ball(shade(PINK, 0.86), [0.26, 0.16, 0.3], [0.1, 0.78, 0], { sides: 7 })
    .bent(PINK, [[-0.18, 0.76, 0], [-0.36, 0.95, 0], [-0.2, 1.14, 0], [-0.3, 1.32, 0]], 0.045, { segments: 9, sides: 6 }).ball(PINK, [0.17, 0.15, 0.14], [-0.32, 1.34, 0], { sides: 7 }).cone(IRON, [0.045, 0.16, 6], [-0.44, 1.29, 0], { turn: [0, 0, 2.1] });
};
const sprout = (to: Carving, kind: number, x: number, z: number) => {
  if (kind === 0) to.ball(LIGHT_LEAF, [0.3, 0.24, 0.3], [x, 0.24, z], { sides: 7 }).ball("#c5dd8c", [0.18, 0.18, 0.18], [x, 0.3, z + 0.03], { sides: 6, bare: true });
  else if (kind === 1) { to.ball("#f0883a", [0.12, 0.14, 0.12], [x, 0.18, z], { sides: 6 }); for (const lean of [-0.4, 0, 0.4]) to.cone(LEAF, [0.045, 0.3, 5], [x + lean * 0.15, 0.36, z], { turn: [0, 0, -lean] }); }
  else to.ball("#ee8a35", [0.32, 0.24, 0.3], [x, 0.22, z], { sides: 8 }).tube(DARK_LEAF, [0.025, 0.04, 0.1], [x, 0.36, z], { sides: 5 });
};

const YARD_BUILDS: Record<Exclude<Yard, "none">, (to: Carving, chance: Chance) => void> = {
  flowers: (to, chance) => {
    for (const [x, wide] of [[MIDDLE, WIDE], [1.98, 0.56]] as const) {
      to.crate(STONE, [wide, 0.18, 0.66], [x, 0.09, IN_FRONT]).slab(SOIL, [wide - 0.14, 0.05, 0.52], [x, 0.18, IN_FRONT], { bare: true });
      for (const [i, dx] of row(Math.round(wide / 0.24), wide - 0.2).entries()) blossom(to, [x + dx, 0.18, IN_FRONT + (i % 2 ? 0.14 : -0.12)], chance.between(0.22, 0.5) + (i % 2 ? 0 : 0.16), chance.pick(PETALS));
    }
  },
  vegetables: (to, chance) => {
    to.crate(WOOD, [WIDE, 0.16, 0.7], [MIDDLE, 0.08, IN_FRONT]).slab(SOIL, [WIDE - 0.12, 0.08, 0.58], [MIDDLE, 0.15, IN_FRONT], { bare: true });
    for (const [line, z] of [-0.15, 0.15].entries()) for (const dx of row(6, WIDE - 0.7)) sprout(to, line ? 0 : chance.pick([1, 1, 2]), MIDDLE + 0.2 + dx, IN_FRONT + z);
    const crow = to.within([-2.05, 0, IN_FRONT - 0.1], [0, 0.35, 0]);
    crow.slab(DARK_WOOD, [0.07, 1.25, 0.07], [0, 0.62, 0]).slab(DARK_WOOD, [0.78, 0.07, 0.07], [0, 0.92, 0]).crate("#5f7fb0", [0.34, 0.42, 0.2], [0, 0.8, 0.02]).ball("#e6c884", [0.32, 0.32, 0.3], [0, 1.2, 0], { sides: 8 }).tube("#c9974a", [0.3, 0.32, 0.04], [0, 1.33, 0], { sides: 10 }).turned("#c9974a", [[0.17, 0], [0.13, 0.17], [0, 0.2]], [0, 1.33, 0], { sides: 8 });
    for (const side of SIDES) crow.ball(IRON, [0.05, 0.05, 0.04], [side * 0.07, 1.22, 0.14], { sides: 4, bare: true }).cone("#e6c25a", [0.07, 0.16, 5], [side * 0.42, 0.92, 0], { turn: [0, 0, side * 1.57] });
  },
  pond: (to, chance) => {
    const at = to.within([MIDDLE, 0, IN_FRONT - 0.02]);
    at.tube(WATER, [1, 1, 0.08], [0, 0.05, 0], { size: [1.12, 1, 0.33], sides: 18 }).ring("#a5e3df", [0.6, 0.02], [0.2, 0.095, 0.02], { turn: [Math.PI / 2, 0, 0], size: [0.7, 0.24, 1], bare: true, sides: 14 });
    for (let i = 0; i < 15; i++) { const angle = (i / 15) * Math.PI * 2; at.ball(shade(STONE, chance.between(0.8, 1.05)), [0.3, 0.2, 0.2], [Math.cos(angle) * 1.14, 0.07, Math.sin(angle) * 0.34], { sides: 6, turn: [0, -angle, 0] }); }
    for (const [x, z] of [[-0.55, 0.05], [0.62, -0.08]] as const) at.tube(LEAF, [0.15, 0.15, 0.03], [x, 0.1, z], { sides: 9 });
    at.ball(PINK, [0.12, 0.1, 0.12], [-0.55, 0.16, 0.05], { sides: 6 });
    at.ball("#fbf3da", [0.34, 0.2, 0.2], [0.1, 0.18, 0], { sides: 8 }).ball("#fbf3da", [0.17, 0.17, 0.16], [-0.06, 0.36, 0], { sides: 7 }).ball("#f0a02c", [0.12, 0.04, 0.09], [-0.17, 0.34, 0], { sides: 5 }).ball(IRON, [0.03, 0.03, 0.03], [-0.1, 0.39, 0.075], { sides: 4, bare: true });
    for (const [x, tall] of [[-1.02, 0.85], [-0.92, 0.66], [-1.1, 0.6]] as const) at.slab(DARK_LEAF, [0.035, tall, 0.035], [x, tall / 2, -0.16], { bare: true }).ball("#8a5a36", [0.09, 0.2, 0.09], [x, tall, -0.16], { sides: 6 });
  },
  gnomes: (to) => {
    gnome(to, -1.95, IN_FRONT, "#4f7fc0", "#d8433a", 0.4);
    gnome(to, -1.2, IN_FRONT + 0.08, "#5f9a4c", "#e8a52c", -0.1).bent(WOOD, [[0.16, 0.24, 0.1], [0.36, 0.55, 0.14], [0.6, 0.68, 0.16]], 0.018, { segments: 4, sides: 4 });
    gnome(to, 0.1, IN_FRONT, "#c4567a", "#5a4a9c", -0.4);
    for (const [x, z, size] of [[-1.6, IN_FRONT - 0.14, 0.9], [-0.3, IN_FRONT - 0.1, 1.15], [-0.52, IN_FRONT + 0.12, 0.7]] as const) to.tube("#fbeed8", [0.05, 0.06, 0.2], [x, 0.1, z], { size: [size, size, size], sides: 7 }).turned("#d8433a", [[0.16, 0], [0.12, 0.1], [0, 0.14]], [x, 0.17 * size, z], { size: [size, size, size], sides: 9 });
    to.ball(shade(STONE, 0.9), [0.42, 0.26, 0.3], [-0.78, 0.1, IN_FRONT - 0.1], { sides: 7 });
  },
  topiary: (to) => {
    const pot = (x: number) => { const at = to.within([x, 0, IN_FRONT]); at.turned(POT, [[0.2, 0], [0.27, 0.32], [0.31, 0.32], [0.31, 0.42], [0, 0.42]], [0, 0, 0], { sides: 11 }).tube(DARK_WOOD, [0.05, 0.05, 0.4], [0, 0.55, 0], { sides: 6 }); return at; };
    pot(-1.95).ball(LEAF, [0.62, 0.56, 0.62], [0, 0.82, 0], { sides: 10 }).ball(LIGHT_LEAF, [0.42, 0.4, 0.42], [0, 1.24, 0], { sides: 9 }).ball(LEAF, [0.26, 0.26, 0.26], [0, 1.53, 0], { sides: 8 });
    const bird = pot(-1);
    bird.ball(LEAF, [0.86, 0.46, 0.44], [0, 0.84, 0], { sides: 10 }).ball(LIGHT_LEAF, [0.3, 0.34, 0.3], [-0.34, 1.12, 0], { sides: 8 }).cone(LEAF, [0.08, 0.22, 6], [-0.55, 1.12, 0], { turn: [0, 0, 1.57] }).ball(LEAF, [0.34, 0.5, 0.16], [0.42, 1.06, 0], { sides: 8, turn: [0, 0, -0.5] });
    pot(-0.05).turned(LEAF, [[0.02, 0], [0.33, 0.06], [0.24, 0.32], [0.27, 0.34], [0.17, 0.6], [0.2, 0.62], [0, 0.98]], [0, 0.6, 0], { sides: 10 });
  },
  "washing-line": (to, chance) => {
    const [left, right, high] = [-2.12, 0.36, 1.42];
    for (const x of [left, right]) to.crate(WOOD, [0.09, high + 0.12, 0.09], [x, (high + 0.12) / 2, IN_FRONT - 0.08]).slab(WOOD, [0.08, 0.08, 0.4], [x, high, IN_FRONT - 0.08]);
    to.bent("#efe6d2", [[left, high, IN_FRONT - 0.08], [(left + right) / 2, high - 0.09, IN_FRONT - 0.08], [right, high, IN_FRONT - 0.08]], 0.014, { segments: 6, sides: 4 });
    const hang = to.within([0, high - 0.07, IN_FRONT - 0.08]);
    const shirt = chance.pick(["#e8505b", "#4f9fc4", "#f4c62f"]);
    hang.sawn(shirt, [[-0.17, -0.55], [0.17, -0.55], [0.17, -0.18], [0.3, -0.26], [0.36, -0.12], [0.15, 0], [-0.15, 0], [-0.36, -0.12], [-0.3, -0.26], [-0.17, -0.18]], 0.05, [-1.62, 0, 0]);
    hang.sawn("#fbfaf6", [[-0.26, -0.18], [-0.24, 0], [0.24, 0], [0.26, -0.18], [0.24, -0.34], [0.04, -0.34], [0, -0.22], [-0.04, -0.34], [-0.24, -0.34]], 0.05, [-0.88, -0.01, 0]);
    for (const [x, y] of [[-1.02, -0.1], [-0.78, -0.14], [-0.92, -0.24], [-0.72, -0.27]] as const) hang.ball("#e8505b", [0.07, 0.07, 0.03], [x, y - 0.01, 0.026], { sides: 5, bare: true });
    for (const x of [-0.42, -0.22]) hang.sawn("#7cc06a", [[-0.06, 0], [0.06, 0], [0.06, -0.24], [0.17, -0.32], [0.13, -0.4], [-0.06, -0.36]], 0.05, [x, -0.01, 0]);
    hang.sawn("#b7a2dc", [[-0.15, 0], [0.15, 0], [0.18, -0.5], [-0.18, -0.5]], 0.04, [0.1, -0.01, 0]);
    to.turned(shade(WOOD, 1.2), [[0.2, 0], [0.27, 0.24], [0.22, 0.24], [0, 0.16]], [-1.2, 0, IN_FRONT + 0.08], { sides: 10 });
  },
  telescope: (to) => {
    const at = to.within([-1.35, 0, IN_FRONT - 0.02]);
    for (const [x, z] of [[-0.3, 0.16], [0.3, 0.16], [0, -0.28]] as const) at.bent(DARK_WOOD, [[x, 0, z], [x * 0.1, 0.92, z * 0.1]], 0.035, { segments: 1, sides: 5 });
    const tube = at.within([0, 1.04, 0], [-0.5, -0.6, 0]);
    tube.tube(BRASS, [0.13, 0.13, 0.62], [0, 0, 0.1], { turn: [Math.PI / 2, 0, 0], sides: 10 }).tube("#4f6fa8", [0.17, 0.17, 0.56], [0, 0, 0.6], { turn: [Math.PI / 2, 0, 0], sides: 10 }).tube(BRASS, [0.2, 0.2, 0.1], [0, 0, 0.88], { turn: [Math.PI / 2, 0, 0], sides: 10 }).tube(IRON, [0.07, 0.07, 0.2], [0, 0, -0.28], { turn: [Math.PI / 2, 0, 0], sides: 8 });
    const chart = to.within([-0.25, 0, IN_FRONT - 0.12], [-0.12, 0, 0]);
    chart.crate(WOOD, [0.94, 0.7, 0.06], [0, 0.85, 0]).slab("#2f3d6e", [0.8, 0.56, 0.03], [0, 0.85, 0.035], { bare: true });
    for (const side of SIDES) chart.slab(WOOD, [0.06, 0.9, 0.06], [side * 0.34, 0.45, -0.04]);
    for (const [x, y, size] of [[-0.24, 0.95, 0.06], [-0.05, 1.02, 0.045], [0.12, 0.9, 0.07], [0.26, 0.98, 0.045], [0.02, 0.74, 0.05], [-0.2, 0.7, 0.045]] as const) chart.ball("#ffe48a", [size, size, 0.02], [x, y, 0.055], { sides: 5, bare: true });
  },
  trampoline: (to) => {
    const at = to.within([-1.1, 0, IN_FRONT - 0.05], [0, 0, 0], [1, 1, 0.42]);
    at.tube(IRON, [0.78, 0.78, 0.05], [0, 0.55, 0], { sides: 20 }).ring("#3f8fd0", [0.84, 0.1], [0, 0.55, 0], { turn: [Math.PI / 2, 0, 0], sides: 20 });
    for (let i = 0; i < 6; i++) { const angle = (i / 6) * Math.PI * 2 + 0.5; at.tube("#c9ccd2", [0.035, 0.035, 0.55], [Math.cos(angle) * 0.8, 0.27, Math.sin(angle) * 0.8], { sides: 5 }); }
    const ball = to.within([-0.02, 0, IN_FRONT]);
    ball.ball("#e8505b", [0.4, 0.4, 0.4], [0, 0.2, 0], { sides: 11 }).ring("#fbfaf6", [0.198, 0.03], [0, 0.2, 0], { turn: [0.4, 0.5, 0], sides: 12, bare: true });
  },
  flamingos: (to) => { flamingo(to, -1.8, IN_FRONT, 0.35, 1); flamingo(to, -0.95, IN_FRONT + 0.06, -0.3, 0.84); flamingo(to, -0.2, IN_FRONT - 0.06, 3.3, 0.94); },
  campfire: (to) => {
    const at = to.within([MIDDLE, 0, IN_FRONT]);
    for (let i = 0; i < 9; i++) { const angle = (i / 9) * Math.PI * 2; at.ball(shade(STONE, i % 2 ? 0.75 : 0.9), [0.2, 0.17, 0.17], [Math.cos(angle) * 0.42, 0.07, Math.sin(angle) * 0.3], { sides: 6 }); }
    for (const yaw of [0.5, 2.1, 3.6]) at.tube(DARK_WOOD, [0.06, 0.06, 0.62], [0, 0.14, 0], { turn: [0.2, yaw, 1.35], sides: 6 });
    for (const side of SIDES) at.tube(WOOD, [0.2, 0.22, 0.34], [side * 0.92, 0.17, 0], { sides: 10 }).tube("#e2bd87", [0.17, 0.17, 0.02], [side * 0.92, 0.345, 0], { sides: 10, bare: true });
    at.bent(DARK_WOOD, [[0.86, 0.4, 0.1], [0.5, 0.66, 0.12], [0.16, 0.74, 0.14]], 0.016, { segments: 3, sides: 4 }).crate("#fffaf0", [0.11, 0.1, 0.1], [0.14, 0.75, 0.14]);
  },
  statue: (to) => {
    const at = to.within([MIDDLE - 0.1, 0, IN_FRONT - 0.02]);
    const bronze = "#7fae98";
    at.crate(STONE, [0.95, 0.16, 0.7], [0, 0.08, 0]).crate(shade(STONE, 1.08), [0.72, 0.56, 0.52], [0, 0.42, 0]).crate(STONE, [0.84, 0.1, 0.62], [0, 0.74, 0]).slab(BRASS, [0.42, 0.2, 0.03], [0, 0.42, 0.27], { bare: true });
    at.ball(bronze, [0.5, 0.56, 0.44], [0, 1.06, 0], { sides: 11 }).ball(bronze, [0.36, 0.34, 0.34], [0, 1.46, 0.02], { sides: 10 }).ball(shade(bronze, 0.85), [0.2, 0.08, 0.2], [0, 1.43, 0.22], { sides: 7 }).tube(shade(bronze, 0.85), [0.24, 0.24, 0.03], [0, 1.6, 0], { sides: 11 }).tube(shade(bronze, 0.85), [0.15, 0.15, 0.24], [0, 1.72, 0], { sides: 10 });
    for (const side of SIDES) at.ball(shade(bronze, 0.92), [0.14, 0.4, 0.32], [side * 0.26, 1.06, -0.02], { sides: 8, turn: [0, 0, side * 0.2] }).ball(IRON, [0.04, 0.05, 0.04], [side * 0.08, 1.5, 0.17], { sides: 5, bare: true });
    for (const side of SIDES) for (const dx of [0.62, 0.86]) blossom(to, [MIDDLE - 0.1 + side * dx, 0, IN_FRONT + 0.05], 0.3, side > 0 ? "#e8505b" : "#fbfaf6");
  },
};
const FLICKER = roundsOf(0.9);
const flames = () => {
  const root = new THREE.Group();
  for (const [color, wide, high, front] of [["#f0762c", 0.27, 0.62, 0], ["#ffd23d", 0.16, 0.38, 0.12]] as const) {
    const flame = Carving.start().turned(color, [[wide * 0.7, 0], [wide, high * 0.24], [wide * 0.5, high * 0.62], [0, high]], [0, 0, 0], { sides: 9, lit: true }).done(false);
    flame.position.set(MIDDLE, 0.14, IN_FRONT + front);
    whenDrawn(flame, (time) => { flame.scale.set(1 + Math.sin(time * FLICKER * 1 + front * 9) * 0.08, 1 + Math.sin(time * FLICKER * 2 + front * 20) * 0.16, 1); });
    root.add(flame);
  }
  return root;
};
/** Goes with a house of the same place: put it at the same spot. Answers with what moves by itself. */
export const layYard = (to: Carving, yard: Yard, seed: number | string): readonly THREE.Object3D[] => {
  if (yard === "none") return [];
  YARD_BUILDS[yard](to, chanceFor("yard", yard, seed));
  return yard === "campfire" ? [flames()] : [];
};
export const yardModel = (yard: Yard, seed: number | string): THREE.Object3D => { const to = Carving.start(); const moving = layYard(to, yard, seed); const root = to.done(); for (const one of moving) root.add(one); return root; };
