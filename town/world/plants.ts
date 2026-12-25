/** Trees and bushes. Each stands on y = 0. */
import { chanceFor } from "../src/chance.ts";
import { Carving, type Triple } from "./carving.ts";
import { DARK_LEAF, LEAF, LIGHT_LEAF } from "./houses.ts";

const BARK = "#8d6242";
export type Tree = "oak" | "pine" | "poplar" | "blossom" | "palm";

const leafy = (to: Carving, balls: readonly (readonly [Triple, number, string])[], sides = 9) => { for (const [at, size, color] of balls) to.ball(color, [size, size * 0.86, size], at, { sides }); };
/** `round` is how many sides what is round has. */
const TREE_BUILDS: Record<Tree, (to: Carving, round: number) => void> = {
  oak: (to, round) => {
    to.turned(BARK, [[0.34, 0], [0.2, 0.35], [0.17, 1.7]], [0, 0, 0], { sides: 6 });
    leafy(to, [[[0, 2.5, 0], 2.3, LEAF], [[-0.75, 2.1, 0.35], 1.45, DARK_LEAF], [[0.8, 2.2, 0.15], 1.5, LEAF], [[0.15, 3.35, 0.05], 1.5, LIGHT_LEAF]], round);
  },
  pine: (to, round) => {
    to.tube(BARK, [0.16, 0.22, 0.9], [0, 0.45, 0], { sides: 5 });
    for (const [y, radius, tall, color] of [[0.6, 1.15, 1.6, "#3f7a52"], [1.6, 0.92, 1.5, "#4a8a58"], [2.55, 0.68, 1.75, "#5a9a5c"]] as const) to.turned(color, [[radius * 0.3, 0.12], [radius, 0], [0, tall]], [0, y, 0], { sides: round });
  },
  poplar: (to, round) => { to.tube(BARK, [0.12, 0.17, 0.9], [0, 0.45, 0], { sides: 5 }).ball(LEAF, [1.3, 3.9, 1.3], [0, 2.6, 0], { sides: round }).ball(LIGHT_LEAF, [0.85, 2.2, 0.85], [0.14, 3.7, 0.12], { sides: round }); },
  blossom: (to, round) => { to.bent(BARK, [[0, 0, 0], [0.12, 0.7, 0], [-0.05, 1.5, 0]], 0.15, { segments: 3, sides: 5 }); leafy(to, [[[0, 2.2, 0], 1.95, "#f2a3b8"], [[-0.75, 1.95, 0.25], 1.3, "#e789a6"], [[0.72, 2, 0.1], 1.35, "#f2a3b8"], [[0.1, 2.85, 0.1], 1.2, "#fcc9d2"]], round); },
  palm: (to, round) => {
    to.bent("#b08a5c", [[0, 0, 0], [0.18, 1.3, 0], [0.55, 2.6, 0], [1, 3.6, 0]], 0.15, { segments: 6, sides: 5 });
    for (let i = 0; i < 7; i++) { const leaf = to.within([1, 3.62, 0], [0, (i / 7) * Math.PI * 2 + 0.3, 0]); leaf.ball(i % 2 ? "#5fae52" : "#4f9a4a", [0.5, 0.1, 1.35], [0, 0.1, 0.62], { turn: [0.1, 0, 0], sides: round - 1 }).ball(i % 2 ? "#5fae52" : "#4f9a4a", [0.42, 0.1, 1.15], [0, -0.22, 1.55], { turn: [0.75, 0, 0], sides: round - 1 }); }
    for (const [x, z] of [[0.86, 0.16], [1.12, 0.1]] as const) to.ball("#7a4a2a", [0.26, 0.28, 0.26], [x, 3.42, z], { sides: 6 });
  },
};
const [ROUND, ROUND_ENOUGH] = [9, 6];
/** A plain one will do where there are many. */
export const treeModel = (tree: Tree, isPlain = false) => { const to = Carving.start(); TREE_BUILDS[tree](to, isPlain ? ROUND_ENOUGH : ROUND); return to.done(); };

/** Few and simple solids, for where a tree is one of many far away. */
export const layFarTree = (to: Carving, tree: Tree) => {
  if (tree === "palm") {
    to.slab("#b08a5c", [0.26, 3.8, 0.26], [0.5, 1.8, 0], { turn: [0, 0, -0.27], bare: true });
    for (let i = 0; i < 5; i++) to.within([1, 3.6, 0], [0, i * 1.26 + 0.3, 0]).cone("#5fae52", [0.42, 2, 3], [0, -0.05, 0.9], { turn: [Math.PI / 2 + 0.3, 0, 0], size: [1, 1, 0.3] });
    return;
  }
  to.slab(BARK, [0.3, 1.4, 0.3], [0, 0.7, 0], { bare: true });
  if (tree === "pine") to.cone("#3f7a52", [1.15, 2.2, 6], [0, 1.7, 0]).cone("#5a9a5c", [0.8, 2, 6], [0, 3.2, 0]);
  else if (tree === "poplar") to.ball(LEAF, [1.35, 4.2, 1.35], [0, 2.8, 0], { sides: 6 });
  else { const [main, light] = tree === "blossom" ? ["#f2a3b8", "#fcc9d2"] : [LEAF, LIGHT_LEAF]; to.ball(main!, [2.7, 2, 2.3], [0, 2.3, 0.1], { sides: 7 }).ball(light!, [1.5, 1.3, 1.5], [0.12, 3.25, 0.05], { sides: 6 }); }
};

export const bushModel = () => { const to = Carving.start(); leafy(to, [[[0, 0.36, 0], 0.95, LEAF], [[0.42, 0.28, 0.08], 0.7, DARK_LEAF], [[-0.38, 0.3, 0.06], 0.66, LIGHT_LEAF]], 7); return to.done(); };
export const rockModel = (seed: number) => {
  const chance = chanceFor("rock", seed);
  const to = Carving.start();
  for (let i = 0; i < 2; i++) { const size = i ? chance.between(0.45, 0.75) : 1.1; to.ball(i % 2 ? "#a99a88" : "#bfb19c", [size, size * 0.72, size * 0.85], [i ? chance.between(-0.7, 0.7) : 0, size * 0.24, i ? chance.between(-0.5, 0.5) : 0], { sides: 5, turn: [chance.between(-0.3, 0.3), chance.between(0, 3), 0] }); }
  return to.done(false);
};
