/** Where the race along Main Street is run: a gate at the line, and a flag to turn round at. */
import * as THREE from "three";
import { TRACK } from "../src/sprint.ts";
import { Carving, type Pair } from "./carving.ts";
import { DARK_WOOD, IRON } from "./houses.ts";
import { asScenery } from "./outdoors.ts";
import { discard } from "./solids.ts";
import { touchable, type Touchable } from "./touch.ts";

const [WHITE, BLACK, RED, YELLOW] = ["#fffdf6", "#33303d", "#e8604f", "#f4c03a"] as const;
const SIDES = [-1, 1] as const;
const [HALF, HIGH] = [1.7, 3];
const TILE = 0.34;

/** Across the road, where feet are to start from. */
const chequers = (to: Carving) => {
  for (let row = 0; row < 2; row++) for (let i = 0; i < 10; i++) to.slab((row + i) % 2 ? BLACK : WHITE, [TILE, 0.02, TILE], [(row - 0.5) * TILE, 0.03, (i - 4.5) * TILE], { bare: true });
  return to;
};
/** A flag of squares, on a pole at x = 0. */
const banner = (to: Carving, [wide, high]: Pair, at: readonly [number, number, number]) => {
  const [across, down] = [wide / 4, high / 3];
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) to.slab((i + j) % 2 ? BLACK : WHITE, [across, down, 0.05], [at[0] + (i + 0.5) * across, at[1] - (j + 0.5) * down, at[2] + Math.sin(i * 1.3) * 0.05]);
  return to;
};
const gate = () => {
  const to = chequers(Carving.start());
  for (const side of SIDES) to.tube(side < 0 ? RED : YELLOW, [0.07, 0.08, HIGH], [0, HIGH / 2, side * HALF], { sides: 8 }).ball(YELLOW, [0.24, 0.24, 0.24], [0, HIGH + 0.08, side * HALF], { sides: 8 });
  to.crate(RED, [0.12, 0.36, HALF * 2], [0, HIGH - 0.24, 0]);
  return to.board("RACE", DARK_WOOD, [1.15, 0.46, 0.1], [0, 1.72, HALF + 0.12]).done();
};
const flag = () => {
  const to = chequers(Carving.start()).tube(IRON, [0.05, 0.06, HIGH + 0.5], [0, (HIGH + 0.5) / 2, -HALF], { sides: 7 }).ball(YELLOW, [0.2, 0.2, 0.2], [0, HIGH + 0.55, -HALF], { sides: 8 });
  return banner(to, [1.5, 1], [0.04, HIGH + 0.42, -HALF]).done();
};

export const RACE = "race";
export const createTrack = () => {
  const root = new THREE.Group();
  const stand = (made: THREE.Object3D, x: number, id: string, name: string, note: string, size: readonly [number, number, number]) => {
    const one = new THREE.Group();
    one.add(made);
    one.position.set(x, 0, TRACK.z);
    root.add(one);
    return touchable("race", id, one, size, { name, note });
  };
  const touchables: readonly Touchable[] = [
    stand(gate(), TRACK.line, RACE, "The race", "To the flag and back. The clock is honest.", [0.9, HIGH, HALF * 2 + 0.6]),
    stand(flag(), TRACK.flag, "flag", "The flag", "Everybody who is anybody has turned round here.", [1.9, HIGH + 0.6, 1]),
  ];
  return { root: asScenery(root), touchables, close: () => discard(root) };
};
