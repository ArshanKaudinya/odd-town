/** What lies, floats or stands about for the odd jobs until somebody comes for it. All of it is drawn in one go. */
import * as THREE from "three";
import { clamp, lerp, smooth } from "../drawing/geometry.ts";
import type { Token } from "../src/beats.ts";
import { CREAM, hop, NAVY, popped, RED, SIDES, stopwatch, TAU, TEAL, YELLOW } from "./amusement.ts";
import { whenDrawn } from "./ambience.ts";
import { createBeams } from "./beams.ts";
import { turnedShape, type Carving, type Pair, type Triple } from "./carving.ts";
import { eyes } from "./critters.ts";
import { SOCK_OUTLINE } from "./hidden-socks.ts";
import { BRASS, DARK_WOOD, IRON } from "./houses.ts";
import { GLOVE, layDark, layFlower, laySheep } from "./keepsakes.ts";
import { discard } from "./solids.ts";
import { createWorkshop, type Piece } from "./workshop.ts";
import type { Lying } from "./world.ts";

/** So many of each there can be at once. */
const MOST: Readonly<Record<Token, number>> = { firefly: 3, key: 1, doorbell: 1, cloud: 1, slipper: 2, mushroom: 4, minutes: 1, sheet: 1, "watering-can": 1, leaf: 5, word: 3, dark: 1, flower: 6, glove: 1, hand: 1, sheep: 4 };
const MOST_AT_ONCE = Object.values(MOST).reduce((sum, count) => sum + count, 0);
/** Seconds that it takes to run off, and metres that it leaps on the way. */
const [DASHES_FOR, LEAPS] = [0.5, 0.9];
/** Seconds to swell up when it comes, and to shrink when it goes. */
const [COMES, GOES] = [0.4, 0.25];
/** How eagerly it gets to where it belongs, and how it turns there. Further away than this it is simply there. */
const [GLIDES, TURNS, ELSEWHERE] = [15, 8, 7];
const [WHITE, SKY, DROP] = ["#fffdf6", "#cfe3ee", "#5fb0dc"] as const;
const LIGHT = { count: MOST_AT_ONCE, radius: 0.62, height: 1.7, color: "#ffc93c" } as const;

/** Adds so many of a solid to every token of a kind. Answers with those of each. */
type Add = (count: number, lay: (to: Carving) => void, at?: Triple) => readonly (readonly Piece[])[];
/** Everything is built facing the front, over y = 0. Answers how one of them moves, `since` seconds after it came. */
type Make = (add: Add) => (nth: number, t: number, since: number) => void;

/** Two little legs that tread on the spot, so many metres to each side. */
const treading = (add: Add, color: string, apart: number, long: number) => {
  const legs = add(2, (to) => { to.tube(color, [0.03, 0.03, long], [0, long / 2, 0], { sides: 5, bare: true }).ball(color, [0.13, 0.08, 0.19], [0, 0.04, 0.03], { sides: 7 }); });
  return (nth: number, at: number, high: number) => { for (const [i, side] of SIDES.entries()) legs[nth]![i]!.position.set(side * apart, Math.max(0, Math.sin(at + i * Math.PI)) * high, 0); };
};
/** Drops that fall from under something, one after the other. */
const dripping = (add: Add, count: number) => {
  const drops = add(count, (to) => { to.ball(DROP, [0.07, 0.13, 0.07], [0, 0, 0], { sides: 6, lit: true, bare: true }); });
  return (nth: number, t: number, from: (i: number) => readonly [x: number, y: number], every: number) => drops[nth]!.forEach((drop, i) => {
    const [[x, y], k] = [from(i), (t / every + i / count) % 1];
    drop.position.set(x, lerp(y, 0.05, k * k), 0.05);
    drop.scale.setScalar(Math.min(1, k * 6, (1 - k) * 8) + 1e-3);
  });
};

const firefly: Make = (add) => {
  const bodies = add(1, (to) => {
    to.ball(NAVY, [0.3, 0.3, 0.3], [0, 0.2, 0.06], { sides: 10 }).ball(RED, [0.26, 0.2, 0.26], [0, 0.06, 0], { sides: 9 });
    eyes(to, [0.075, 0.23, 0.2], 0.085);
    for (const side of SIDES) to.bent(NAVY, [[side * 0.05, 0.32, 0.06], [side * 0.1, 0.44, 0.08], [side * 0.17, 0.46, 0.1]], 0.014, { segments: 4, sides: 4, bare: true });
  });
  const lamps = add(1, (to) => { to.ball("#dcf94e", [0.3, 0.34, 0.3], [0, -0.13, 0], { sides: 10, lit: true }); });
  const wings = add(2, (to) => { to.ball(SKY, [0.34, 0.03, 0.18], [0.18, 0, 0], { sides: 9 }); });
  return (nth, t) => {
    const [x, y] = [Math.sin(t * 1.3) * 0.2, 0.75 + Math.sin(t * 2.1) * 0.1];
    const isDark = hop(t, 2.3, 0.7);
    bodies[nth]![0]!.position.set(x, y, 0);
    lamps[nth]![0]!.position.set(x, y, 0);
    lamps[nth]![0]!.tint.setScalar(1 - isDark * 0.72);
    wings[nth]!.forEach((wing, i) => { wing.position.set(x, y + 0.16, -0.08); wing.rotation.set(0, i ? Math.PI : 0, 0.45 + Math.sin(t * 34) * 0.4); });
  };
};
const key: Make = (add) => {
  const keys = add(1, (to) => {
    to.ring(YELLOW, [0.15, 0.05], [0, 0.26, 0], { sides: 14 }).tube(YELLOW, [0.045, 0.045, 0.46], [0, -0.13, 0], { sides: 8 }).ball(BRASS, [0.14, 0.09, 0.14], [0, 0.07, 0], { sides: 8 });
    for (const [y, long] of [[-0.32, 0.17], [-0.2, 0.12]] as const) to.crate(YELLOW, [long, 0.07, 0.06], [long / 2, y, 0]);
  });
  const labels = add(1, (to) => { to.bent(IRON, [[0, 0, 0], [-0.05, -0.09, 0.02], [-0.04, -0.16, 0.02]], 0.01, { segments: 4, sides: 4, bare: true }).crate(RED, [0.17, 0.24, 0.03], [-0.04, -0.28, 0.02]).slab(CREAM, [0.11, 0.035, 0.035], [-0.04, -0.25, 0.022], { bare: true }).slab(CREAM, [0.11, 0.035, 0.035], [-0.04, -0.32, 0.022], { bare: true }); });
  return (nth, t) => {
    const [one, label, y] = [keys[nth]![0]!, labels[nth]![0]!, 0.62 + Math.sin(t * 1.8) * 0.06];
    one.position.set(0, y, 0);
    one.rotation.set(0, Math.sin(t * 1.1) * 0.6, 0.35);
    label.position.set(-0.22, y + 0.2, 0.05);
    label.rotation.z = Math.sin(t * 1.8 + 1) * 0.25;
  };
};
/** Seconds between two times that it rings, and how long it does. */
const [RINGS_EVERY, RINGS_FOR] = [1.9, 1.1];
const doorbell: Make = (add) => {
  const bodies = add(1, (to) => {
    to.crate(TEAL, [0.44, 0.58, 0.16], [0, 0.29, 0], { bevel: 0.07 }).tube(BRASS, [0.16, 0.16, 0.05], [0, 0.22, 0.09], { sides: 14, turn: [Math.PI / 2, 0, 0] }).ball(RED, [0.19, 0.19, 0.12], [0, 0.22, 0.12], { sides: 10 });
    eyes(to, [0.085, 0.45, 0.085], 0.075);
  });
  const tread = treading(add, IRON, 0.11, 0.2);
  const arcs = add(4, (to) => { to.ring(YELLOW, [0.2, 0.026, 1.5], [0, 0, 0], { sides: 7, turn: [0, 0, -0.75] }); });
  return (nth, t) => {
    const into = t % RINGS_EVERY;
    const isRinging = into < RINGS_FOR && t > 0 ? 1 : 0;
    const body = bodies[nth]![0]!;
    body.position.set(0, 0.17 + Math.abs(Math.sin(t * 9)) * 0.03, 0);
    body.rotation.z = Math.sin(t * 46) * 0.12 * isRinging;
    tread(nth, t * 9, 0.09);
    arcs[nth]!.forEach((arc, i) => {
      const [side, k] = [SIDES[i % 2]!, isRinging ? clamp((into - (i >> 1) * 0.2) / (RINGS_FOR - 0.2)) : t > 0 ? 0 : 0.45 + (i >> 1) * 0.3];
      arc.position.set(side * (0.12 + k * 0.32), 0.52, 0);
      arc.rotation.y = side < 0 ? Math.PI : 0;
      const size = Math.sin(k * Math.PI) * (0.6 + k * 0.7);
      arc.visible = size > 0.05;
      arc.scale.setScalar(size);
    });
  };
};
const cloud: Make = (add) => {
  const bodies = add(1, (to) => {
    to.ball(WHITE, [0.52, 0.46, 0.4], [0.02, 0.06, 0], { sides: 12 }).ball(WHITE, [0.36, 0.32, 0.32], [-0.29, -0.02, 0], { sides: 10 }).ball(WHITE, [0.38, 0.34, 0.32], [0.31, -0.01, 0], { sides: 10 }).ball(SKY, [0.78, 0.2, 0.34], [0, -0.13, -0.01], { sides: 11 });
    eyes(to, [0.09, 0.03, 0.195], 0.07);
    for (const side of SIDES) to.ball("#f3a0b6", [0.09, 0.05, 0.03], [side * 0.19, -0.04, 0.165], { sides: 7, bare: true });
  });
  const drip = dripping(add, 5);
  return (nth, t) => {
    const [body, y] = [bodies[nth]![0]!, 0.95 + Math.sin(t * 1.4) * 0.07];
    body.position.set(0, y, 0);
    body.scale.set(1 + Math.sin(t * 2.8) * 0.03, 1 - Math.sin(t * 2.8) * 0.03, 1);
    body.rotation.y = Math.sin(t * 0.8) * 0.35;
    drip(nth, t, (i) => [((i * 2) % 5) * 0.14 - 0.28, y - 0.2], 0.9);
  };
};
const slipper: Make = (add) => {
  const [felt, lining] = ["#7d6cc0", "#f6d9e2"];
  const slippers = add(1, (to) => {
    to.ball(DARK_WOOD, [0.34, 0.09, 0.86], [0, 0.05, 0], { sides: 13 }).ball(lining, [0.29, 0.1, 0.78], [0, 0.085, -0.01], { sides: 12 });
    /** Open at the back. */
    to.put(new THREE.SphereGeometry(0.5, 14, 7, Math.PI, Math.PI, 0, Math.PI / 2), felt, [0, 0.07, 0.02], { size: [0.37, 0.56, 0.8], turn: [0, Math.PI, 0] }).ring(WHITE, [0.17, 0.045, Math.PI], [0, 0.08, 0.02], { sides: 10, size: [1, 1.5, 1] });
    to.ball(YELLOW, [0.17, 0.17, 0.17], [0, 0.27, 0.3], { sides: 8 });
  });
  return (nth, t) => {
    const one = slippers[nth]![0]!;
    const up = Math.abs(Math.sin(t * 2.6));
    one.position.set(0, 0.12 + up * 0.16, 0);
    one.rotation.set(0.1 - up * 0.3, 0.85 + Math.sin(t * 1.3) * 0.25, 0, "YXZ");
  };
};
const mushroom: Make = (add) => {
  const bodies = add(1, (to) => {
    to.turned(CREAM, [[0, 0], [0.13, 0.01], [0.15, 0.1], [0.11, 0.3], [0, 0.32]], [0, 0, 0], { sides: 11 }).turned(RED, [[0, 0.25], [0.29, 0.23], [0.32, 0.29], [0.26, 0.42], [0.13, 0.52], [0, 0.54]], [0, 0, 0], { sides: 13 });
    for (const [angle, y, out] of [[0.35, 0.37, 0.27], [-0.55, 0.4, 0.25], [1.6, 0.38, 0.27], [2.9, 0.38, 0.27], [-1.8, 0.37, 0.27], [0, 0.51, 0.11]] as const) to.ball(WHITE, [0.11, 0.09, 0.11], [Math.sin(angle) * out, y, Math.cos(angle) * out], { sides: 7, bare: true });
    eyes(to, [0.05, 0.16, 0.12], 0.05);
  });
  const tread = treading(add, CREAM, 0.08, 0.17);
  return (nth, t) => {
    const [body, at] = [bodies[nth]![0]!, t * 5.5];
    body.position.set(0, 0.15 + Math.abs(Math.cos(at)) * 0.04, 0);
    body.rotation.set(0, Math.sin(t * 0.9) * 0.5, Math.sin(at) * 0.09);
    tread(nth, at, 0.1);
  };
};
const minutes: Make = (add) => {
  const boards = add(1, (to) => {
    to.crate(DARK_WOOD, [0.5, 0.66, 0.05], [0, 0, 0]).slab(WHITE, [0.41, 0.53, 0.03], [0, -0.03, 0.025]).crate(BRASS, [0.22, 0.09, 0.07], [0, 0.3, 0.03]);
    for (let i = 0; i < 4; i++) { const long = [0.28, 0.3, 0.2, 0.12][i]!; to.slab(NAVY, [long, 0.034, 0.01], [long / 2 - 0.15, 0.14 - i * 0.09, 0.044], { bare: true }); }
    to.tube(RED, [0.055, 0.055, 0.02], [0.12, -0.21, 0.045], { sides: 10, turn: [Math.PI / 2, 0, 0], bare: true });
  });
  /** It is still being written. */
  const pencils = add(1, (to) => { to.tube(YELLOW, [0.028, 0.028, 0.28], [0, 0.22, 0], { sides: 6 }).cone(CREAM, [0.028, 0.08, 6], [0, 0.04, 0], { turn: [Math.PI, 0, 0], bare: true }).ball(RED, [0.06, 0.06, 0.06], [0, 0.37, 0], { sides: 6 }); });
  return (nth, t) => {
    const [y, turn] = [0.68 + Math.sin(t * 1.7) * 0.05, Math.sin(t * 0.9) * 0.22];
    const [board, pencil] = [boards[nth]![0]!, pencils[nth]![0]!];
    board.position.set(0, y, 0);
    board.rotation.set(-0.16, turn, 0);
    pencil.position.set(0.02 + Math.sin(t * 7) * 0.09, y - 0.12 + Math.sin(t * 1.9) * 0.05, 0.12);
    pencil.rotation.set(0.45, 0, -0.45 + Math.sin(t * 7) * 0.12);
  };
};
/** How far its hem goes in and out all round. */
const [FOLDS, FOLDED] = [6, 0.05];
const drapedShape = () => {
  const shape = turnedShape([[0.31, 0], [0.26, 0.16], [0.225, 0.36], [0.2, 0.52], [0.12, 0.64], [0, 0.68]], FOLDS * 4);
  const at = shape.getAttribute("position");
  for (let i = 0; i < at.count; i++) {
    const [x, y, z] = [at.getX(i), at.getY(i), at.getZ(i)];
    const waves = Math.sin(Math.atan2(x, z) * FOLDS);
    const by = 1 + (waves * FOLDED * Math.max(0, 0.5 - y)) / 0.1;
    at.setXYZ(i, x * by, y + (y === 0 ? waves * FOLDED : 0), z * by);
  }
  shape.computeVertexNormals();
  return shape;
};
const sheet: Make = (add) => {
  const bodies = add(1, (to) => {
    to.put(drapedShape(), WHITE);
    for (const side of SIDES) to.ball(IRON, [0.085, 0.13, 0.05], [side * 0.075, 0.46, 0.2], { sides: 8, bare: true });
    /** Straight off the line. */
    to.crate(RED, [0.05, 0.19, 0.05], [0.09, 0.69, 0], { turn: [0, 0, -0.3] });
  });
  const sleeves = add(2, (to) => { to.cone(WHITE, [0.1, 0.3, 7], [0.13, 0, 0], { turn: [0, 0, -Math.PI / 2] }); });
  return (nth, t) => {
    const [body, y] = [bodies[nth]![0]!, 0.22 + Math.sin(t * 2) * 0.09];
    const flaps = Math.sin(t * 6.5);
    body.position.set(0, y, 0);
    body.rotation.set(Math.sin(t * 2.4) * 0.09, Math.sin(t * 0.7) * 0.4, Math.sin(t * 1.6) * 0.12);
    body.scale.set(1 + flaps * 0.07, 1 - flaps * 0.04, 1 - flaps * 0.07);
    sleeves[nth]!.forEach((sleeve, i) => { sleeve.position.set(SIDES[i]! * 0.16, y + 0.36, 0.05); sleeve.rotation.set(0, i ? 0 : Math.PI, 0.35 + flaps * 0.4); });
  };
};
const wateringCan: Make = (add) => {
  const cans = add(1, (to) => {
    to.tube(TEAL, [0.2, 0.24, 0.38], [0, 0, 0], { sides: 14 }).tube(IRON, [0.17, 0.17, 0.01], [0, 0.192, 0], { sides: 14, bare: true }).tube(CREAM, [0.226, 0.232, 0.07], [0, -0.05, 0], { sides: 14, bare: true });
    to.bent(TEAL, [[0.17, -0.1, 0], [0.32, 0.02, 0], [0.43, 0.24, 0]], 0.045, { segments: 6, sides: 7 }).tube(BRASS, [0.1, 0.05, 0.1], [0.46, 0.29, 0], { sides: 10, turn: [0, 0, -0.5] });
    to.ring(TEAL, [0.17, 0.032, 4], [-0.2, 0.08, 0], { sides: 13, turn: [0, 0, 1.1] });
  });
  const drip = dripping(add, 3);
  return (nth, t) => {
    const [can, y] = [cans[nth]![0]!, 0.6 + Math.sin(t * 1.6) * 0.05];
    const tilt = Math.sin(t * 1.2) * 0.12;
    can.position.set(-0.08, y, 0);
    can.rotation.set(0, 0.25, -0.28 + tilt);
    drip(nth, t, () => [0.43, y + 0.1 + tilt * 0.4], 1.5);
  };
};
const HALF_A_LEAF: readonly Pair[] = [[0.07, -0.2], [0.28, -0.24], [0.23, -0.08], [0.38, 0.04], [0.21, 0.09], [0.24, 0.26], [0.09, 0.22]];
const LEAF_OUTLINE: readonly Pair[] = [[0, -0.28], ...HALF_A_LEAF, [0, 0.44], ...HALF_A_LEAF.map(([x, y]): Pair => [-x, y]).reverse()];
const leaf: Make = (add) => {
  const leaves = add(1, (to) => {
    to.sawn("#ee8a3c", LEAF_OUTLINE, 0.05).bent("#a4512c", [[0, -0.24, 0], [0.01, -0.34, 0], [0.05, -0.48, 0.02]], 0.024, { segments: 5, sides: 5 }).slab("#a4512c", [0.026, 0.52, 0.066], [0, 0.02, 0], { bare: true });
    for (const side of SIDES) for (const y of [-0.12, 0.06]) to.slab("#a4512c", [0.2, 0.022, 0.066], [side * 0.09, y + 0.05, 0], { turn: [0, 0, side * 0.55], bare: true });
  });
  return (nth, t) => {
    const one = leaves[nth]![0]!;
    const swings = Math.sin(t * 1.7);
    one.position.set(swings * 0.16, 0.55 + Math.cos(t * 3.4) * 0.06, 0);
    one.rotation.set(-0.35, Math.sin(t * 1.1) * 0.5, 0.25 - swings * 0.4);
  };
};
const BUBBLE_OUTLINE: readonly Pair[] = Array.from({ length: 24 }, (_, i): Pair => { const angle = (i / 24) * TAU; const [x, y] = [Math.cos(angle), Math.sin(angle)]; return [Math.sign(x) * Math.abs(x) ** 0.55 * 0.43, Math.sign(y) * Math.abs(y) ** 0.55 * 0.32]; });
/** Seconds between two times that it is said. */
const SAID_EVERY = 1.6;
const word: Make = (add) => {
  const bubbles = add(1, (to) => {
    to.sawn(WHITE, BUBBLE_OUTLINE, 0.14).sawn(WHITE, [[-0.24, -0.26], [-0.02, -0.26], [-0.26, -0.5]], 0.12);
    /** Goes right through, so that it can be read from behind. */
    to.within([-0.05, -0.2, 0], [0, 0, 0], [0.5, 0.5, 1]).sawn(RED, SOCK_OUTLINE, 0.2, [0, 0, 0], { bare: true }).slab(NAVY, [0.36, 0.12, 0.21], [-0.01, 0.78, 0], { bare: true });
  }, [0, 0.72, 0]);
  return (nth, t) => {
    const one = bubbles[nth]![0]!;
    const said = Math.exp(-(t % SAID_EVERY) * 4) * Math.cos((t % SAID_EVERY) * 17) * (t > 0 ? 1 : 0);
    one.scale.set(1 + said * 0.16, 1 - said * 0.12, 1);
    one.rotation.set(0, Math.sin(t * 0.8) * 0.3, Math.sin(t * 1.3) * 0.06);
  };
};
const dark: Make = (add) => {
  const bodies = add(1, layDark);
  return (nth, t) => { const [one, breath] = [bodies[nth]![0]!, Math.sin(t * 2.2)]; one.scale.set(1 - breath * 0.03, 1 + breath * 0.04, 1 - breath * 0.03); one.rotation.set(0, Math.sin(t * 0.9) * 0.3, Math.sin(t * 1.3) * 0.05); };
};
const flower: Make = (add) => {
  const stems = add(1, (to) => layFlower(to));
  return (nth, t, since) => { const one = stems[nth]![0]!; one.rotation.z = Math.sin(t * 1.6) * 0.1; one.scale.y = popped(since / 0.7) + 1e-3; };
};
const glove: Make = (add) => {
  const gloves = add(1, (to) => { to.sawn(RED, GLOVE.map(([x, y]): Pair => [x * 2.4, y * 2.4]), 0.22).crate(CREAM, [0.52, 0.2, 0.34], [0, 0.08, 0]); });
  return (nth, t) => { const one = gloves[nth]![0]!; one.position.set(0, 0.55 + Math.sin(t * 1.7) * 0.05, 0); one.rotation.set(0, Math.sin(t * 0.8) * 0.3, Math.sin(t * 2.3) * 0.12); };
};
const sheep: Make = (add) => {
  const bodies = add(1, laySheep, [0, 0.08, 0]);
  const tread = treading(add, "#4a4458", 0.14, 0.24);
  return (nth, t) => {
    const [body, at] = [bodies[nth]![0]!, t * 7];
    body.position.y = 0.08 + Math.abs(Math.cos(at)) * 0.07;
    body.rotation.set(Math.sin(at * 2) * 0.05, 0, Math.sin(at) * 0.07);
    tread(nth, at, 0.12);
  };
};
/** Seconds until it is down, and how high it comes from. */
const [REACHES_DOWN_IN, FROM_HIGH_UP] = [1.6, 9];
/** Somebody's, from above. It ends in a sleeve that goes up out of sight. */
const hand: Make = (add) => {
  const hands = add(1, (to) => {
    to.within([0, 0, 0], [0, 0, Math.PI]).sawn(RED, GLOVE.map(([x, y]): Pair => [x * 4.6, y * 4.6]), 0.4);
    to.crate(CREAM, [1.05, 0.4, 0.7], [0, 0.08, 0], { bevel: 0.09 }).tube(TEAL, [0.45, 0.56, 9], [0, 4.7, 0], { sides: 14 });
    for (let i = 0; i < 3; i++) to.ball(YELLOW, [0.15, 0.15, 0.09], [0, 0.65 + i * 0.58, 0.52], { sides: 9 });
  });
  return (nth, t, since) => {
    const k = clamp(since / REACHES_DOWN_IN);
    const pushes = Math.max(0, Math.sin(since * 2.4)) * smooth((since - REACHES_DOWN_IN) / 0.5);
    hands[nth]![0]!.position.set(-pushes * 0.45, 2.25 + (1 - k) ** 3 * FROM_HIGH_UP + Math.sin(t * 1.4) * 0.06, 0);
    hands[nth]![0]!.rotation.set(0, 0, -0.22 - pushes * 0.12);
  };
};
const MAKES: Readonly<Record<Token, Make>> = { firefly, key, doorbell, cloud, slipper, mushroom, minutes, sheet, "watering-can": wateringCan, leaf, word, dark, flower, glove, hand, sheep };

/** Where one of them is, and where it is off to. */
interface Slot { readonly stand: THREE.Object3D; readonly token: Token; /** Among those of its kind. */ readonly nth: number; lying?: Lying; fromX: number; fromZ: number; x: number; z: number; up: number; yaw: number; /** Seconds since it came, since it last ran off, and since it went. */ since: number; ranFor: number; goneFor: number }

export const createTokens = () => {
  const [root, shop, beams] = [new THREE.Group(), createWorkshop(), createBeams(LIGHT)];
  const slots: Slot[] = [];
  const moves = Object.fromEntries((Object.keys(MAKES) as Token[]).map((token) => {
    const stands = Array.from({ length: MOST[token] }, () => { const stand = new THREE.Object3D(); stand.visible = false; root.add(stand); return stand; });
    stands.forEach((stand, nth) => slots.push({ stand, token, nth, fromX: 0, fromZ: 0, x: 0, z: 0, up: 0, yaw: 0, since: 0, ranFor: DASHES_FOR, goneFor: GOES }));
    return [token, MAKES[token]((count, lay, at) => {
      const pieces = shop.several(root, count * stands.length, lay, at);
      return stands.map((stand, i) => { const own = pieces.slice(i * count, (i + 1) * count); stand.add(...own); return own; });
    })];
  })) as unknown as Readonly<Record<Token, ReturnType<Make>>>;
  const made = shop.finish({ castsFrom: 0.2 });
  root.add(made.root, beams.root);
  root.visible = false;
  whenDrawn(made.root, () => { if (root.visible) made.settle(); });
  const passedBy = stopwatch();
  const spot = { x: 0, z: 0 };

  const slotFor = (one: Lying) => {
    let free: Slot | undefined;
    for (const slot of slots) if (slot.token === one.token) { if (slot.lying?.key === one.key) return slot; if (!slot.lying) free ??= slot; }
    if (free) Object.assign(free, { fromX: one.x, fromZ: one.z, x: one.x, z: one.z, up: one.up ?? 0, yaw: one.yaw ?? 0, since: 0, ranFor: DASHES_FOR, goneFor: 0 });
    return free;
  };
  /** From spot to spot in one leap, or after whoever it goes with. */
  const goOn = (slot: Slot, one: Lying, passed: number, still: boolean) => {
    if (one.glides) {
      const isFar = still || Math.hypot(one.x - slot.x, one.z - slot.z) > ELSEWHERE;
      const [k, turn] = [isFar ? 1 : 1 - Math.exp(-passed * GLIDES), (one.yaw ?? 0) - slot.yaw];
      slot.x = lerp(slot.x, one.x, k); slot.z = lerp(slot.z, one.z, k); slot.up = lerp(slot.up, one.up ?? 0, k);
      slot.yaw += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-passed * TURNS));
      [slot.fromX, slot.fromZ, slot.ranFor] = [slot.x, slot.z, DASHES_FOR];
    } else if (slot.lying && (slot.lying.x !== one.x || slot.lying.z !== one.z)) [slot.fromX, slot.fromZ, slot.ranFor] = [slot.stand.position.x, slot.stand.position.z, 0];
    slot.lying = one;
  };
  const show = (slot: Slot, i: number, t: number, passed: number, still: boolean, heightAt: (at: { readonly x: number; readonly z: number }) => number) => {
    const { stand, token, nth, lying } = slot;
    slot.since += passed;
    slot.ranFor += passed;
    slot.goneFor = lying ? 0 : slot.goneFor + passed;
    stand.visible = slot.goneFor < GOES && (lying !== undefined || !still);
    if (!stand.visible) { beams.place(i, 0, 0, 0, 0); return; }
    const share = still || lying?.glides ? 1 : clamp(slot.ranFor / DASHES_FOR);
    const leaps = Math.sin(share * Math.PI);
    if (lying && !lying.glides) { slot.x = lerp(slot.fromX, lying.x, smooth(share)); slot.z = lerp(slot.fromZ, lying.z, smooth(share)); }
    [spot.x, spot.z] = [slot.x, slot.z];
    const [ground, size] = [heightAt(spot), (still ? 1 : popped(slot.since / COMES)) * (1 - slot.goneFor / GOES) + 1e-3];
    stand.position.set(slot.x, ground + slot.up + leaps * LEAPS, slot.z);
    stand.rotation.set(0, slot.yaw, -Math.sign(slot.x - slot.fromX) * leaps * 0.45);
    stand.scale.setScalar(size);
    moves[token](nth, still ? 0 : t + nth * 1.7, still ? Infinity : slot.since);
    beams.place(i, slot.x, ground, slot.z, lying && !lying.isTaken ? size * (1 - leaps * 0.6) : 0);
  };
  return {
    root,
    /** `lying` is all there is just now. What is at another spot than before under the same key runs there. */
    update: (t: number, still: boolean, lying: readonly Lying[], heightAt: (at: { readonly x: number; readonly z: number }) => number) => {
      const passed = passedBy(t);
      root.visible = lying.length > 0 || slots.some(({ stand }) => stand.visible);
      if (!root.visible) return;
      for (const slot of slots) if (slot.lying && !lying.some(({ key }) => key === slot.lying!.key)) slot.lying = undefined;
      for (const one of lying) { const slot = slotFor(one); if (slot) goOn(slot, one, passed, still); }
      slots.forEach((slot, i) => show(slot, i, t, passed, still, heightAt));
    },
    close: () => { made.close(); beams.close(); discard(root); },
  };
};
