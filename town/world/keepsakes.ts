/** Shapes that go about for an odd job, and also stay in town once that is done. */
import { RED, SIDES, TAU } from "./amusement.ts";
import type { Carving, Pair } from "./carving.ts";
import { eyes } from "./critters.ts";

/** In metres, from its cuff up. */
export const GLOVE: readonly Pair[] = [[-0.08, 0], [0.08, 0], [0.1, 0.1], [0.2, 0.17], [0.21, 0.235], [0.155, 0.25], [0.1, 0.2], [0.125, 0.36], [0.06, 0.38], [0.04, 0.25], [0.035, 0.42], [-0.035, 0.42], [-0.04, 0.25], [-0.06, 0.38], [-0.125, 0.36], [-0.1, 0.15]];
/** The dark. It is only small. */
export const layDark = (to: Carving) => {
  const night = "#372d5e";
  to.turned(night, [[0.3, 0], [0.33, 0.1], [0.3, 0.4], [0.2, 0.62], [0, 0.72]], [0, 0, 0], { sides: 14 });
  for (const side of SIDES) {
    to.ball(night, [0.14, 0.24, 0.14], [side * 0.32, 0.26, 0.05], { sides: 7, turn: [0, 0, side * 0.5] }).cone(night, [0.07, 0.16, 6], [side * 0.15, 0.72, 0], { turn: [0, 0, side * -0.4] });
    to.ball("#fffdf6", [0.17, 0.21, 0.08], [side * 0.1, 0.45, 0.225], { sides: 11, bare: true }).ball("#f3a0b6", [0.09, 0.05, 0.03], [side * 0.18, 0.3, 0.275], { sides: 7, bare: true });
  }
  eyes(to, [0.09, 0.45, 0.262], 0.08);
  for (const [x, y, z] of [[-0.18, 0.14, 0.27], [0.06, 0.1, 0.32], [0.2, 0.18, 0.25], [0.02, 0.62, 0.19]] as const) to.ball("#ffe27a", [0.035, 0.035, 0.03], [x, y, z], { sides: 5, lit: true, bare: true });
};
export const layFlower = (to: Carving, [petals, others]: readonly [string, string] = ["#f4c03a", "#f7d264"]) => {
  to.bent("#5f9a48", [[0, 0, 0], [0.03, 0.2, 0], [0, 0.42, 0.02]], 0.022, { segments: 5, sides: 5 });
  for (const side of SIDES) to.ball("#7cb35a", [0.2, 0.04, 0.09], [side * 0.1, 0.13, 0], { sides: 7, turn: [0, 0, side * 0.5] });
  for (let i = 0; i < 7; i++) { const angle = (i / 7) * TAU; to.ball(i % 2 ? petals : others, [0.13, 0.13, 0.05], [Math.sin(angle) * 0.13, 0.5 + Math.cos(angle) * 0.13, 0.03], { sides: 7 }); }
  to.ball("#8a5426", [0.19, 0.19, 0.09], [0, 0.5, 0.06], { sides: 10 });
  eyes(to, [0.04, 0.52, 0.105], 0.035);
};
/** Somebody under a sheet, or nobody. */
export const layGhost = (to: Carving) => {
  to.turned("#fbfcff", [[0.3, 0], [0.27, 0.3], [0.23, 0.6], [0.14, 0.8], [0, 0.86]], [0, 0, 0], { sides: 13 });
  eyes(to, [0.075, 0.58, 0.215], 0.09);
  to.ball("#26242e", [0.08, 0.1, 0.04], [0, 0.43, 0.245], { sides: 8, bare: true });
};
/** A sheep without its legs. */
export const laySheep = (to: Carving) => {
  const [wool, face] = ["#fffdf6", "#4a4458"];
  to.ball(wool, [0.62, 0.5, 0.74], [0, 0.42, -0.06], { sides: 11 });
  for (const [x, y, z] of [[-0.2, 0.52, 0.1], [0.2, 0.5, 0.06], [-0.18, 0.48, -0.28], [0.19, 0.52, -0.26], [0, 0.62, -0.1], [0, 0.44, -0.4]] as const) to.ball(wool, [0.32, 0.3, 0.32], [x, y, z], { sides: 8 });
  to.ball(face, [0.28, 0.32, 0.26], [0, 0.56, 0.36], { sides: 10 }).ball(wool, [0.26, 0.16, 0.22], [0, 0.73, 0.32], { sides: 8 });
  for (const side of SIDES) to.ball(face, [0.18, 0.08, 0.09], [side * 0.19, 0.62, 0.32], { sides: 6, turn: [0, 0, side * -0.35] });
  eyes(to, [0.065, 0.59, 0.475], 0.075);
};
export const layTinyGlove = (to: Carving) => { to.sawn(RED, GLOVE.map(([x, y]): Pair => [x * 0.55, y * 0.55]), 0.05); };
