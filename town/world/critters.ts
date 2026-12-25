/** Those who only pass by, and what flies out of a tree that is pressed. All of it is drawn in one go, and nothing at all while none of them is about. */
import * as THREE from "three";
import { shade } from "../drawing/colors.ts";
import { clamp, lerp, noise, smooth } from "../drawing/geometry.ts";
import { CRITTERS, LOOP, MOLE_STAYS, STAR_FALLS, type Critter, type Sighting } from "../src/critters.ts";
import { whenDrawn } from "./ambience.ts";
import type { Carving, Pair, Triple } from "./carving.ts";
import { BRASS, DARK_LEAF, DARK_WOOD, IRON, LEAF, LIGHT_LEAF } from "./houses.ts";
import { onMap } from "./map.ts";
import { FLIGHT_LASTS, type Flight } from "./pokes.ts";
import { discard } from "./solids.ts";
import { touchable, type Touchable } from "./touch.ts";
import { createWorkshop, type Piece, type Workshop } from "./workshop.ts";

const SIDES = [-1, 1] as const;
const TAU = Math.PI * 2;
const [CREAM, RED, TEAL, YELLOW, PINK, ORANGE, SOIL, WHITE] = ["#fff6e2", "#e8604f", "#3f9c9a", "#f4c03a", "#f3a0b6", "#f0883a", "#7a5038", "#fffdf6"] as const;

interface Moment {
  /** Seconds since it turned up, and until it is gone. */ readonly since: number; readonly left: number;
  /** The same as `since`, but at rest for whoever wants nothing to move. */ readonly t: number;
  /** Metres it has gone, which is what legs move by, and from 0 to 1 whether it is on its way just now. */ readonly far: number; readonly goes: number;
  readonly y: number; /** Which way it goes, as a yaw. */ readonly heading: number;
}
interface Model {
  /** What can be pressed. Small ones get more than they are. */ readonly size: Triple; /** Hangs in the air, so its middle is where it is. */ readonly isAfloat?: boolean;
  readonly move: (now: Moment) => void;
}
/** Everything is built facing the front, with its feet on y = 0. */
type Make = (shop: Workshop, body: THREE.Object3D) => Model;

export const eyes = (to: Carving, [x, y, z]: Triple, size: number) => { for (const side of SIDES) to.ball(IRON, [size, size * 1.25, size * 0.7], [side * x, y, z], { sides: 6, bare: true }).ball(WHITE, [size * 0.4, size * 0.4, size * 0.3], [side * x + size * 0.18, y + size * 0.3, z + size * 0.32], { sides: 4, bare: true }); };
/** One leg of two, or of two pairs: how far it is to the front, and how far off the ground. */
export const strideOf = (leg: Piece, at: number, long: number, high: number) => { leg.position.z = Math.sin(at) * long; leg.position.y = Math.max(0, Math.cos(at)) * high; };
/** For whoever stays upright and round about the same: turned to those who watch, and only a little to where it goes. */
const facing = (body: THREE.Object3D, heading: number, towards: number) => { body.rotation.y = Math.sin(heading) * towards - heading; };
/** For whoever has a front and a back: a little of the face can still be seen from the side. */
const glancing = (body: THREE.Object3D, heading: number, by: number) => { body.rotation.y = -Math.sin(heading) * by; };
const popped = (k: number) => (k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2);
/** From 0 to 1 and back within `of`, once every `every` seconds. */
const hop = (time: number, every: number, of: number) => { const k = (time % every) / of; return k < 1 ? Math.sin(k * Math.PI) : 0; };

const ducks: Make = (shop, body) => {
  const duck = (to: Carving, color: string, beak: string) => {
    to.ball(color, [0.44, 0.38, 0.62], [0, 0.34, 0], { sides: 11 }).cone(color, [0.13, 0.3, 6], [0, 0.44, -0.32], { turn: [-0.95, 0, 0] }).ball(color, [0.36, 0.35, 0.35], [0, 0.72, 0.2], { sides: 10 }).ball(beak, [0.2, 0.08, 0.22], [0, 0.69, 0.42], { sides: 7 });
    for (const side of SIDES) to.ball(shade(color, 0.9), [0.1, 0.24, 0.4], [side * 0.21, 0.38, -0.04], { sides: 7, turn: [0.25, 0, 0] });
    eyes(to, [0.1, 0.78, 0.345], 0.065);
  };
  const mother = shop.one(body, (to) => { duck(to, "#fffaf0", ORANGE); to.tube(TEAL, [0.21, 0.23, 0.05], [0, 0.88, 0.17], { sides: 12, turn: [-0.15, 0, 0] }).turned(TEAL, [[0.14, 0], [0.13, 0.12], [0, 0.14]], [0, 0.89, 0.165], { sides: 10 }).ball(RED, [0.1, 0.1, 0.1], [0.12, 0.95, 0.24], { sides: 6 }); });
  const young = shop.several(body, 3, (to) => duck(to, "#ffd84d", ORANGE));
  /** Still wears part of the egg. */
  const last = shop.one(body, (to) => { duck(to, "#ffe680", ORANGE); to.turned(WHITE, [[0.19, 0], [0.17, 0.1], [0.1, 0.17], [0, 0.19]], [0, 0.83, 0.19], { sides: 7 }); });
  const all = [mother, ...young, last];
  const feet = shop.several(body, all.length * 2, (to) => { to.ball(ORANGE, [0.15, 0.06, 0.24], [0, 0.03, 0.05], { sides: 6 }).tube(ORANGE, [0.025, 0.025, 0.2], [0, 0.12, 0], { sides: 5, bare: true }); });
  return {
    size: [1.5, 1.4, 4.2],
    move: ({ t, far }) => all.forEach((one, i) => {
      const isLast = i === all.length - 1;
      const [size, runs] = [i === 0 ? 1.15 : isLast ? 0.62 : 0.8 - i * 0.02, isLast ? Math.sin(t * 0.9) * 0.45 : 0];
      const at = far * 9 + i * 1.7 + runs * 11;
      const z = 1.5 - i * 0.72 - (isLast ? 0.5 : 0) + runs;
      const x = isLast ? Math.sin(t * 1.7) * 0.12 : 0;
      one.position.set(x, 0.06 * size + Math.abs(Math.sin(at)) * 0.05, z);
      one.rotation.set(0, Math.sin(at) * 0.07, Math.sin(at) * 0.13);
      one.scale.setScalar(size);
      for (const [k, side] of SIDES.entries()) { const foot = feet[i * 2 + k]!; strideOf(foot, at + k * Math.PI, 0.12 * size, 0.09 * size); foot.position.x = x + side * 0.11 * size; foot.position.z += z; foot.scale.setScalar(size); }
    }),
  };
};

const snail: Make = (shop, body) => {
  const slug = shop.one(body, (to) => {
    const skin = "#e6b98a";
    to.put(new THREE.CapsuleGeometry(0.17, 0.9, 3, 9).rotateX(Math.PI / 2), skin, [0, 0.12, 0], { size: [1.15, 0.8, 1] }).ball(skin, [0.34, 0.42, 0.34], [0, 0.32, 0.55], { sides: 10 }).cone(skin, [0.12, 0.36, 6], [0, 0.08, -0.72], { turn: [-Math.PI / 2, 0, 0] });
    for (const side of SIDES) to.bent(skin, [[side * 0.09, 0.45, 0.56], [side * 0.16, 0.66, 0.62 + side * 0.03], [side * 0.21, 0.8, 0.68 + side * 0.05]], 0.032, { segments: 4, sides: 5 }).ball(WHITE, [0.21, 0.21, 0.21], [side * 0.21, 0.86, 0.69 + side * 0.05], { sides: 8 }).ball(IRON, [0.1, 0.12, 0.06], [side * 0.2, 0.87, 0.78 + side * 0.05], { sides: 6, bare: true });
    to.bent("#a8623c", [[-0.07, 0.3, 0.71], [0, 0.27, 0.735], [0.07, 0.3, 0.71]], 0.014, { segments: 4, sides: 4, bare: true });
  });
  const house = shop.one(body, (to) => {
    const shell = "#d9705a";
    to.put(new THREE.TorusGeometry(0.24, 0.19, 8, 16), shell, [0, 0.46, 0], { turn: [0, Math.PI / 2, 0] }).ball(shell, [0.34, 0.42, 0.42], [0, 0.46, 0], { sides: 9 });
    for (const side of SIDES) to.within([side * 0.19, 0.46, 0], [0, (side * Math.PI) / 2, 0]).ring("#f7d9a8", [0.21, 0.03, 4.9], [0, 0, 0], { sides: 14, bare: true }).ring("#f7d9a8", [0.09, 0.028, 4.4], [0.01, 0, -0.015], { sides: 9, turn: [0, 0, 1.4], bare: true });
    const parcel = to.within([0, 1.06, -0.02], [0.08, 0.3, 0.06]);
    parcel.crate("#c99a5a", [0.46, 0.32, 0.4], [0, 0, 0]).slab(RED, [0.475, 0.335, 0.05], [0, 0, 0], { bare: true }).slab(RED, [0.05, 0.335, 0.415], [0, 0, 0], { bare: true }).slab(WHITE, [0.15, 0.1, 0.01], [0.13, -0.05, 0.202], { bare: true });
    for (const side of SIDES) parcel.ball(RED, [0.16, 0.07, 0.09], [side * 0.08, 0.19, 0], { sides: 6, turn: [0, 0, side * 0.5] });
  });
  return {
    size: [1.5, 1.7, 1.7],
    move: ({ t, heading }) => {
      glancing(body, heading, 0.4);
      const pull = Math.sin(t * 2.2);
      slug.scale.set(1 - pull * 0.05, 1 - pull * 0.05, 1 + pull * 0.1);
      house.position.z = -0.06 - pull * 0.05;
      house.rotation.set(pull * 0.04, 0, Math.sin(t * 1.1) * 0.05);
    },
  };
};

const cat: Make = (shop, body) => {
  const [coat, pale] = ["#ec9a45", "#fff0d6"];
  const trunk = shop.one(body, (to) => {
    to.put(new THREE.CapsuleGeometry(0.15, 0.42, 3, 9).rotateX(Math.PI / 2), coat, [0, 0.42, -0.02]).ball(pale, [0.2, 0.2, 0.2], [0, 0.4, 0.25], { sides: 7, bare: true });
    for (const z of [-0.18, -0.04, 0.1]) to.ring(shade(coat, 0.72), [0.152, 0.016, Math.PI], [0, 0.42, z], { sides: 9, bare: true });
    to.ball(coat, [0.36, 0.31, 0.3], [0, 0.66, 0.36], { sides: 10 }).ball(pale, [0.17, 0.11, 0.1], [0, 0.6, 0.48], { sides: 7, bare: true }).ball(PINK, [0.05, 0.035, 0.03], [0, 0.635, 0.53], { sides: 5, bare: true });
    for (const side of SIDES) to.cone(coat, [0.085, 0.17, 4], [side * 0.11, 0.84, 0.35]);
    eyes(to, [0.085, 0.69, 0.49], 0.055);
  });
  const legs = shop.several(body, 4, (to) => { to.tube(coat, [0.05, 0.045, 0.32], [0, 0.18, 0], { sides: 6 }).ball(pale, [0.11, 0.08, 0.14], [0, 0.04, 0.02], { sides: 6 }); });
  /** Held up by the tail, for balance. */
  const tail = shop.one(body, (to) => {
    to.bent(coat, [[0, 0, 0], [0, 0.14, -0.2], [0, 0.42, -0.22], [0, 0.6, -0.12]], 0.045, { segments: 8, sides: 6 }).tube(DARK_WOOD, [0.014, 0.014, 0.62], [0, 0.8, -0.13], { sides: 4, bare: true });
    for (let i = 0; i < 6; i++) to.put(new THREE.ConeGeometry(0.42, 0.22, 1, 1, false, (i / 6) * TAU, TAU / 6), i % 2 ? CREAM : RED, [0, 1.16, -0.13]);
    to.ball(BRASS, [0.06, 0.06, 0.06], [0, 1.29, -0.13], { sides: 5 });
  }, [0, 0.5, -0.28]);
  return {
    size: [1.7, 2.1, 1.7],
    move: ({ t, far }) => {
      const at = far * 11;
      trunk.position.y = Math.abs(Math.sin(at)) * 0.025; trunk.rotation.z = Math.sin(t * 1.6) * 0.05;
      tail.rotation.set(Math.sin(t * 1.2) * 0.08, 0, -Math.sin(t * 1.6) * 0.24);
      legs.forEach((leg, i) => { const [front, side] = [i < 2 ? 1 : -1, i % 2 ? 1 : -1]; strideOf(leg, at + (front * side > 0 ? 0 : Math.PI), 0.09, 0.06); leg.position.x = side * 0.07; leg.position.z += front * 0.19; });
    },
  };
};

const hat: Make = (shop, body) => {
  const bowler = shop.one(body, (to) => { to.turned("#6a4a6e", [[0.55, 0.05], [0.6, 0.1], [0.55, 0.12], [0.34, 0.06], [0.33, 0.3], [0.24, 0.48], [0, 0.53]], [0, -0.25, 0], { sides: 18 }).turned("#3f2c45", [[0, 0.03], [0.34, 0.03], [0.55, 0.05]], [0, -0.25, 0], { sides: 18, bare: true }).turned(YELLOW, [[0.35, 0.06], [0.345, 0.18]], [0, -0.25, 0], { sides: 18, bare: true }).sawn(RED, [[-0.03, 0], [0.05, 0], [0.14, 0.4], [0.06, 0.52], [-0.05, 0.36]], 0.03, [0.33, -0.16, 0.06], { turn: [0, 0.4, -0.25] }); }, [0, 0.42, 0]);
  return { size: [1.8, 1.6, 1.8], move: ({ t, far }) => { bowler.rotation.set(far * 1.5, 0, Math.sin(t * 2.1) * 0.5, "ZXY"); } };
};

const balloon: Make = (shop, body) => {
  const bag = shop.one(body, (to) => {
    to.ball("#e8505b", [0.86, 1.02, 0.86], [0, 1.4, 0], { sides: 16 }).ball("#ffb3b0", [0.16, 0.26, 0.06], [-0.2, 1.62, 0.37], { sides: 6, turn: [-0.35, -0.5, 0.3], bare: true }).cone("#c93f4c", [0.09, 0.12, 6], [0, 0.86, 0]);
    to.bent(CREAM, [[0, 0.82, 0], [0.1, 0.55, 0.03], [-0.08, 0.28, 0], [0.05, 0, 0.02]], 0.02, { segments: 10, sides: 4 }).crate(YELLOW, [0.26, 0.17, 0.03], [0.09, -0.05, 0.02], { turn: [0, 0, -0.3] });
  });
  return { size: [1.6, 2.2, 1.6], move: ({ t }) => { bag.rotation.set(Math.sin(t * 1.1) * 0.1, Math.sin(t * 0.5) * 0.6, Math.sin(t * 1.5) * 0.16); } };
};

const plane: Make = (shop, body) => {
  const paper = shop.one(body, (all) => {
    const to = all.within([0, 0, 0], [0, 0, 0], [1.3, 1.3, 1.3]);
    for (const side of SIDES) {
      const wing = to.within([0, 0.05, 0], [0, 0, side * 0.2]);
      wing.sawn(WHITE, side > 0 ? [[0, 0.75], [0, -0.6], [0.5, -0.6]] : [[0, 0.75], [-0.5, -0.6], [0, -0.6]], 0.025, [0, 0, 0], { turn: [Math.PI / 2, 0, 0] }).slab(side > 0 ? RED : "#5a8fd0", [0.44, 0.032, 0.13], [side * 0.24, 0, -0.53], { bare: true });
      for (let i = 0; i < 3; i++) wing.slab("#b9b4c4", [0.08 + i * 0.07, 0.012, 0.045], [side * (0.1 + i * 0.045), 0.018, 0.12 - i * 0.2], { bare: true });
    }
    to.sawn("#e9e2d6", [[-0.75, 0.05], [0.6, 0.05], [0.6, -0.2]], 0.03, [0, 0, 0], { turn: [0, Math.PI / 2, 0] });
  });
  let height = 0;
  return {
    size: [1.9, 1.5, 1.9], isAfloat: true,
    move: ({ t, since, left, y, heading }) => {
      const share = clamp((since / (since + left) - LOOP.from) / LOOP.takes);
      const falls = Math.min(0.5, Math.max(-0.5, (height - y) * 6));
      height = y;
      paper.rotation.set(share > 0 && share < 1 ? -share * TAU : t ? falls : 0, 0, Math.sin(heading) * 0.5 + Math.sin(t * 1.3) * 0.22);
    },
  };
};

const hedgehog: Make = (shop, body) => {
  const small = shop.one(body, (to) => {
    const [spikes, face] = ["#94705a", "#f7d9ae"];
    to.ball(spikes, [0.62, 0.56, 0.78], [0, 0.32, -0.04], { sides: 11 }).ball(face, [0.42, 0.38, 0.4], [0, 0.27, 0.3], { sides: 9 }).cone(face, [0.11, 0.24, 7], [0, 0.25, 0.54], { turn: [Math.PI / 2, 0, 0] }).ball(IRON, [0.1, 0.1, 0.09], [0, 0.26, 0.67], { sides: 6, bare: true });
    for (const side of SIDES) to.ball(face, [0.13, 0.14, 0.07], [side * 0.19, 0.47, 0.27], { sides: 6 });
    eyes(to, [0.1, 0.34, 0.46], 0.065);
    for (let ring = 0; ring < 4; ring++) for (let i = 0; i < 7; i++) {
      const [angle, back] = [((i + (ring % 2) / 2) / 7 - 0.5) * 2.7, 0.55 + ring * 0.62];
      const out = new THREE.Vector3(Math.sin(angle) * Math.sin(back), Math.cos(angle) * Math.sin(back), Math.cos(back));
      const turn = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), out.clone().add(new THREE.Vector3(0, 0.1, -0.7)).normalize()));
      to.cone(ring % 2 ? shade(spikes, 0.75) : spikes, [0.065, 0.24, 4], [out.x * 0.31, 0.32 + out.y * 0.28, -0.04 + out.z * 0.39], { turn: [turn.x, turn.y, turn.z] });
    }
    to.ball(RED, [0.3, 0.28, 0.3], [0.02, 0.74, -0.08], { sides: 9, lit: true }).slab(DARK_WOOD, [0.025, 0.1, 0.025], [0.02, 0.91, -0.08], { bare: true }).ball(LEAF, [0.13, 0.03, 0.07], [0.09, 0.92, -0.08], { sides: 5, turn: [0, 0, 0.4] });
  });
  shop.glow(body, 1.1, [0, 0.07, 0]).tint.set("#ffb0a0").multiplyScalar(0.8);
  const feet = shop.several(body, 4, (to) => { to.ball("#d9a878", [0.13, 0.1, 0.17], [0, 0.05, 0.02], { sides: 6 }); });
  return {
    size: [1.6, 1.3, 1.6],
    move: ({ t, far, goes, heading }) => {
      glancing(body, heading, 0.4);
      const at = far * 26;
      small.position.y = 0.04 * goes + Math.abs(Math.sin(at)) * 0.03;
      small.rotation.set((1 - goes) * (0.12 + Math.sin(t * 5) * 0.05), (1 - goes) * Math.sin(t * 1.1) * 0.5, Math.sin(at) * 0.07);
      feet.forEach((foot, i) => { const [front, side] = [i < 2 ? 1 : -1, i % 2 ? 1 : -1]; strideOf(foot, at + (front * side > 0 ? 0 : Math.PI), 0.08, 0.06); foot.position.x = side * 0.17; foot.position.z += front * 0.18; });
    },
  };
};

const elephant: Make = (shop, body) => {
  const [grey, inside] = ["#9fb0cc", "#f3b6c2"];
  const torso = shop.one(body, (to) => {
    to.ball(grey, [0.86, 0.8, 1.06], [0, 0.72, -0.12], { sides: 13 }).ball(grey, [0.66, 0.66, 0.6], [0, 0.98, 0.42], { sides: 12 }).bent(grey, [[0, 0.8, -0.62], [0, 0.66, -0.74], [0, 0.5, -0.72]], 0.03, { segments: 4, sides: 5 });
    to.ball(RED, [0.88, 0.5, 0.56], [0, 0.89, -0.14], { sides: 12 }).ball(BRASS, [0.1, 0.1, 0.1], [0.4, 0.74, -0.14], { sides: 6 }).ball(BRASS, [0.1, 0.1, 0.1], [-0.4, 0.74, -0.14], { sides: 6 });
    for (const side of SIDES) to.cone(WHITE, [0.05, 0.2, 6], [side * 0.14, 0.75, 0.66], { turn: [2.2, 0, 0] }).ball(inside, [0.1, 0.07, 0.04], [side * 0.22, 0.9, 0.66], { sides: 5, bare: true });
    eyes(to, [0.15, 1.06, 0.685], 0.08);
    to.cone(YELLOW, [0.13, 0.3, 9], [0, 1.42, 0.38]).ball(WHITE, [0.1, 0.1, 0.1], [0, 1.58, 0.38], { sides: 6 });
  });
  const ears = shop.several(torso, 2, (to) => { to.ball(grey, [0.56, 0.62, 0.1], [0.27, 0, 0], { sides: 10 }).ball(inside, [0.4, 0.45, 0.06], [0.27, 0, 0.035], { sides: 9, bare: true }); });
  const trunk = shop.one(torso, (to) => {
    to.bent(grey, [[0, 0, 0], [0, -0.2, 0.18], [0, -0.26, 0.4], [0, -0.06, 0.55], [0, 0.1, 0.54]], 0.085, { segments: 12, sides: 8 }).slab(DARK_LEAF, [0.03, 0.4, 0.03], [0, 0.24, 0.53], { bare: true });
    for (let i = 0; i < 5; i++) { const angle = (i / 5) * TAU; to.ball(PINK, [0.1, 0.19, 0.19], [0, 0.5 + Math.cos(angle) * 0.14, 0.53 + Math.sin(angle) * 0.14], { sides: 6 }); }
    to.ball(YELLOW, [0.16, 0.14, 0.14], [0, 0.5, 0.53], { sides: 6, bare: true });
  }, [0, 0.93, 0.66]);
  const legs = shop.several(body, 4, (to) => { to.tube(shade(grey, 0.95), [0.14, 0.16, 0.44], [0, 0.23, 0], { sides: 9 }); for (const x of [-0.07, 0, 0.07]) to.ball(CREAM, [0.06, 0.06, 0.04], [x, 0.05, 0.145], { sides: 5, bare: true }); });
  return {
    size: [1.7, 1.9, 1.9],
    move: ({ t, far, heading }) => {
      glancing(body, heading, 0.4);
      const at = far * 6;
      torso.position.y = Math.abs(Math.sin(at)) * 0.05; torso.rotation.z = Math.sin(at) * 0.05;
      ears.forEach((ear, i) => { const side = i ? 1 : -1; ear.position.set(side * 0.27, 1.04, 0.36); ear.rotation.y = side * (0.45 + Math.sin(t * 3.2) * 0.3) + (i ? 0 : Math.PI); });
      trunk.rotation.set(Math.sin(t * 1.7) * 0.12, Math.sin(t * 1.1) * 0.22, 0);
      legs.forEach((leg, i) => { const [front, side] = [i < 2 ? 1 : -1, i % 2 ? 1 : -1]; strideOf(leg, at + (front * side > 0 ? 0 : Math.PI), 0.12, 0.09); leg.position.x = side * 0.24; leg.position.z += front * 0.3 - 0.12; });
    },
  };
};

const mole: Make = (shop, body) => {
  shop.one(body, (to) => { to.turned(SOIL, [[0.78, 0], [0.66, 0.12], [0.46, 0.27], [0.36, 0.25], [0.32, 0.02]], [0, 0, 0], { sides: 11 }).tube("#4a2f22", [0.36, 0.36, 0.02], [0, 0.1, 0], { sides: 11, bare: true }); for (const [x, z, size] of [[-0.72, 0.3, 0.2], [0.66, 0.42, 0.15], [0.2, 0.74, 0.17], [-0.3, 0.62, 0.12]] as const) to.ball(shade(SOIL, 1.12), [size, size * 0.8, size], [x, size * 0.35, z], { sides: 5 }); });
  const digger = shop.one(body, (to) => {
    const fur = "#5d5470";
    to.put(new THREE.CapsuleGeometry(0.29, 0.5, 4, 12), fur, [0, 0.2, 0]).ball("#a79bb8", [0.4, 0.5, 0.2], [0, 0.14, 0.2], { sides: 8, bare: true }).ball("#f1c6b0", [0.24, 0.17, 0.26], [0, 0.42, 0.3], { sides: 8 }).ball("#f0708a", [0.15, 0.13, 0.12], [0, 0.46, 0.43], { sides: 7 });
    /** Dressed for the seaside. */
    for (const side of SIDES) to.tube(IRON, [0.13, 0.13, 0.05], [side * 0.14, 0.6, 0.25], { sides: 10, turn: [Math.PI / 2 - 0.1, 0, 0] }).tube("#6fc7d8", [0.095, 0.095, 0.02], [side * 0.14, 0.603, 0.28], { sides: 9, turn: [Math.PI / 2 - 0.1, 0, 0], bare: true }).ball("#f1c6b0", [0.2, 0.1, 0.24], [side * 0.36, 0.22, 0.16], { sides: 7, turn: [0.2, 0, side * -0.3] });
    to.bent(ORANGE, [[0.32, 0.5, 0.1], [0.36, 0.75, 0.04], [0.33, 0.98, 0]], 0.04, { segments: 5, sides: 6 }).tube(CREAM, [0.045, 0.045, 0.08], [0.33, 1, 0], { sides: 6 });
  });
  const float = shop.one(digger, (to) => { for (let i = 0; i < 8; i++) to.ring(i % 2 ? CREAM : RED, [0.36, 0.1, TAU / 8], [0, 0, 0], { turn: [Math.PI / 2, 0, (i / 8) * TAU], sides: 4 }); }, [0, 0.04, 0]);
  return {
    size: [1.8, 1.6, 1.7],
    move: ({ since, t }) => {
      const into = since % MOLE_STAYS;
      const up = popped((into - 0.7) / 0.35) * (1 - smooth((into - MOLE_STAYS + 1) / 0.4));
      digger.visible = up > 0.02;
      digger.position.y = lerp(-0.95, 0.24, up);
      digger.rotation.set(0, Math.sin(t * 1.4) * 0.75, Math.sin(t * 2.8) * 0.05);
      float.scale.set(1, 1 + Math.sin(t * 2.8) * 0.08, 1);
    },
  };
};

const bush: Make = (shop, body) => {
  const leaves = shop.one(body, (to) => {
    for (const [x, y, z, size, color] of [[0, 0.62, 0, 1.12, LEAF], [-0.42, 0.45, 0.06, 0.74, DARK_LEAF], [0.42, 0.47, 0.02, 0.76, DARK_LEAF], [-0.2, 1.02, -0.04, 0.68, LIGHT_LEAF], [0.24, 1, 0, 0.62, LEAF], [0.02, 0.4, 0.28, 0.6, LEAF]] as const) to.ball(color, [size, size * 0.86, size * 0.92], [x, y, z], { sides: 9 });
    for (const [x, y, z] of [[-0.5, 0.72, 0.32], [0.42, 1.12, 0.26], [0.56, 0.44, 0.33], [-0.18, 1.3, 0.2], [-0.08, 0.36, 0.56]] as const) to.ball("#fbfaf6", [0.17, 0.15, 0.15], [x, y, z], { sides: 6 }).ball(YELLOW, [0.07, 0.07, 0.07], [x, y + 0.02, z + 0.07], { sides: 5, bare: true });
  });
  const looks = shop.one(leaves, (to) => { to.ball("#3f5a34", [0.56, 0.26, 0.12], [0, 0, -0.03], { sides: 9, bare: true }); for (const side of SIDES) to.ball(WHITE, [0.22, 0.22, 0.1], [side * 0.13, 0, 0.03], { sides: 9 }); }, [0, 0.8, 0.52]);
  const pupils = shop.one(looks, (to) => { for (const side of SIDES) to.ball(IRON, [0.1, 0.12, 0.05], [side * 0.13, 0, 0], { sides: 7, bare: true }); }, [0, 0, 0.08]);
  const shoes = shop.several(body, 2, (to) => { to.ball(RED, [0.22, 0.17, 0.4], [0, 0.09, 0.07], { sides: 9 }).slab(CREAM, [0.22, 0.05, 0.4], [0, 0.025, 0.07], { bare: true }).tube("#f1c6a4", [0.05, 0.05, 0.3], [0, 0.27, -0.02], { sides: 6 }); });
  return {
    size: [1.8, 1.8, 1.6],
    move: ({ t, far, goes, heading }) => {
      glancing(body, heading, 0.75);
      const at = far * 9;
      leaves.position.y = -0.12 + goes * (0.36 + Math.abs(Math.sin(at)) * 0.06); leaves.rotation.z = Math.sin(at) * 0.07 * goes;
      looks.scale.set(1, clamp(goes * 1.4 + 0.02 + hop(t, 3.7, 1.2) * 0.45, 0.04, 1), 1);
      pupils.position.x = Math.sin(t * 2.3) * 0.045;
      shoes.forEach((shoe, i) => { shoe.visible = goes > 0.15; strideOf(shoe, at + i * Math.PI, 0.2, 0.13); shoe.position.x = i ? 0.17 : -0.17; });
    },
  };
};

const ghost: Make = (shop, body) => {
  const pale = "#eef0ff";
  const sheet = shop.one(body, (to) => {
    to.turned(pale, [[0.5, 0], [0.46, 0.3], [0.4, 0.75], [0.34, 1.1], [0.2, 1.33], [0, 1.4]], [0, 0.12, 0], { sides: 16, lit: true });
    for (let i = 0; i < 8; i++) { const angle = (i / 8) * TAU; to.ball(pale, [0.36, 0.3, 0.36], [Math.sin(angle) * 0.36, 0.14, Math.cos(angle) * 0.36], { sides: 7, lit: true }); }
    for (const side of SIDES) to.ball("#2b1f46", [0.13, 0.2, 0.06], [side * 0.13, 1.1, 0.33], { sides: 8, bare: true, lit: true }).ball("#f7b2cf", [0.12, 0.07, 0.04], [side * 0.24, 0.95, 0.34], { sides: 6, bare: true, lit: true });
    to.ball("#2b1f46", [0.11, 0.13, 0.05], [0, 0.88, 0.385], { sides: 8, bare: true, lit: true }).cone("#e8604f", [0.13, 0.17, 4], [-0.09, 0.72, 0.42], { turn: [0, 0, -Math.PI / 2], lit: true }).cone("#e8604f", [0.13, 0.17, 4], [0.09, 0.72, 0.42], { turn: [0, 0, Math.PI / 2], lit: true });
    to.ball(pale, [0.2, 0.2, 0.42], [-0.46, 0.7, 0.12], { sides: 8, turn: [0.5, -0.5, 0], lit: true });
  });
  const arm = shop.one(sheet, (to) => { to.ball(pale, [0.2, 0.2, 0.46], [0, 0, 0.14], { sides: 8, lit: true }).bent(BRASS, [[0, -0.05, 0.3], [0.02, -0.16, 0.33], [0, -0.24, 0.34]], 0.012, { segments: 3, sides: 4, bare: true, lit: true }).tube("#ffcf5a", [0.15, 0.15, 0.06], [0, -0.38, 0.34], { sides: 12, turn: [Math.PI / 2, 0, 0], lit: true }).tube(WHITE, [0.11, 0.11, 0.02], [0, -0.38, 0.375], { sides: 11, turn: [Math.PI / 2, 0, 0], bare: true, lit: true }).slab(IRON, [0.02, 0.09, 0.01], [0, -0.35, 0.39], { bare: true, lit: true }).slab(IRON, [0.07, 0.02, 0.01], [0.025, -0.38, 0.39], { bare: true, lit: true }); }, [0.42, 0.74, 0.16]);
  const glow = shop.glow(body, 1.9, [0, 0, 0]);
  glow.tint.set("#9fb4ff");
  return {
    size: [1.7, 2, 1.7],
    move: ({ t, y, heading }) => {
      facing(body, heading, 0.65);
      glow.position.y = 0.07 - y;
      sheet.rotation.set(0.12, Math.sin(t * 0.8) * 0.25, Math.sin(t * 1.4) * 0.07);
      sheet.scale.set(1 + Math.sin(t * 2.6) * 0.025, 1 - Math.sin(t * 2.6) * 0.025, 1);
      /** Another look at the time. */
      arm.rotation.set(-0.35 - Math.max(0, Math.sin(t * 0.9)) * 0.8, 0.2, 0);
    },
  };
};

const LAMPS_ROUND = 8;
const saucer: Make = (shop, body) => {
  const dish = shop.one(body, (to) => {
    to.turned("#c9d2e4", [[0, -0.34], [0.7, -0.3], [1.55, -0.02], [1.6, 0.06], [1.5, 0.12], [0.75, 0.34], [0.66, 0.34], [0.6, 0.2], [0, 0.2]], [0, 0, 0], { sides: 22 }).turned("#8d7cd0", [[0.78, 0.335], [0.74, 0.43], [0.62, 0.4]], [0, 0, 0], { sides: 18 }).turned(YELLOW, [[0, -0.36], [0.4, -0.35], [0.45, -0.3]], [0, -0.04, 0], { sides: 14 });
  });
  const pilot = shop.one(dish, (to) => {
    const green = "#a6e05a";
    to.ball(green, [0.36, 0.5, 0.3], [0, 0.4, 0], { sides: 9, lit: true }).ball(green, [0.74, 0.62, 0.6], [0, 0.88, 0], { sides: 12, lit: true });
    for (const side of SIDES) to.ball("#241a3a", [0.2, 0.28, 0.1], [side * 0.17, 0.9, 0.265], { sides: 8, turn: [0, side * 0.3, side * -0.35], bare: true, lit: true }).ball(WHITE, [0.06, 0.07, 0.04], [side * 0.14, 0.97, 0.32], { sides: 5, bare: true, lit: true }).bent(green, [[side * 0.14, 1.12, 0], [side * 0.22, 1.3, 0], [side * 0.3, 1.4, 0.04]], 0.026, { segments: 4, sides: 5, lit: true }).ball("#ffd84d", [0.13, 0.13, 0.13], [side * 0.31, 1.44, 0.04], { sides: 7, lit: true });
    to.bent("#3f6a2a", [[-0.08, 0.7, 0.29], [0, 0.67, 0.3], [0.08, 0.7, 0.29]], 0.015, { segments: 3, sides: 4, bare: true, lit: true });
  });
  const arm = shop.one(dish, (to) => { to.bent("#a6e05a", [[0, 0, 0], [0.18, 0.14, 0.03], [0.24, 0.36, 0.03]], 0.05, { segments: 5, sides: 6, lit: true }).ball("#a6e05a", [0.17, 0.19, 0.12], [0.25, 0.44, 0.03], { sides: 7, lit: true }); }, [0.2, 0.44, 0.1]);
  const lamps = shop.several(dish, LAMPS_ROUND, (to) => { to.ball("#ffffff", [0.24, 0.2, 0.24], [0, 0, 1.56], { sides: 7, lit: true }); }, [0, 0.03, 0]);
  lamps.forEach((lamp, i) => { lamp.rotation.y = (i / LAMPS_ROUND) * TAU; });
  const beam = shop.glow(body, 3.4, [0, 0, 0]);
  beam.tint.set("#8fffb0").multiplyScalar(1.5);
  const [WARM, COOL] = [new THREE.Color("#ffd84d"), new THREE.Color("#ff7dc4")];
  return {
    size: [3.6, 2.6, 3.2],
    move: ({ t, y, heading }) => {
      facing(body, heading, 0.4);
      beam.position.y = 0.08 - y;
      beam.visible = y < 7;
      dish.position.y = 0.4;
      dish.rotation.set(0.24 + Math.sin(t * 1.3) * 0.05, 0, Math.sin(t * 0.9) * 0.09);
      pilot.rotation.set(0, Math.sin(t * 0.8) * 0.3, Math.sin(t * 2) * 0.05);
      arm.rotation.z = Math.sin(t * 7) * 0.35;
      lamps.forEach((lamp, i) => lamp.tint.copy((i + Math.floor(t * 3)) % 2 ? WARM : COOL));
    },
  };
};

const DROPS = 9;
const whale: Make = (shop, body) => {
  const [navy, belly] = ["#4d72a8", "#eaf1f2"];
  const back = shop.one(body, (to) => {
    to.ball(navy, [4.4, 3.8, 8.4], [0, 0, 0], { sides: 18 }).ball(belly, [4.1, 3, 7.4], [0, -0.62, 0.42], { sides: 16, bare: true }).ball(shade(navy, 0.85), [0.8, 0.16, 0.8], [0, 1.86, 0.9], { sides: 8, bare: true });
    for (const side of SIDES) to.ball(WHITE, [0.36, 0.72, 0.72], [side * 2, 0.42, 2.2], { sides: 9 }).ball(IRON, [0.2, 0.46, 0.44], [side * 2.14, 0.42, 2.3], { sides: 8, bare: true }).ball(navy, [2.2, 0.28, 1.2], [side * 2.5, -0.6, 0.9], { sides: 8, turn: [0, side * -0.4, side * -0.5] });
    to.bent(shade(navy, 0.7), [[-1.75, -0.35, 2.95], [-1.1, -0.62, 3.75], [0, -0.55, 4.2], [1.1, -0.62, 3.75], [1.75, -0.35, 2.95]], 0.07, { segments: 10, sides: 5, bare: true });
  });
  const tail = shop.one(body, (to) => { to.cone(navy, [1.35, 3.6, 10], [0, 0, -1.6], { turn: [-Math.PI / 2, 0, 0] }); for (const side of SIDES) to.ball(navy, [2.5, 0.34, 1.3], [side * 1.05, 0.1, -3.4], { sides: 9, turn: [0, side * 0.5, side * 0.15] }); }, [0, 0.1, -3]);
  const drops = shop.several(body, DROPS, (to) => { to.ball("#e6fbff", [0.75, 0.85, 0.75], [0, 0, 0], { sides: 7, lit: true }); });
  const foam = shop.several(body, 2, (to) => { to.put(new THREE.TorusGeometry(1, 0.075, 5, 22).rotateX(Math.PI / 2), "#f4ffff", [0, 0, 0], { bare: true, lit: true }); });
  /** Up once, down again, and a second time for those who missed it. */
  const [EVERY, UP] = [35, 27];
  return {
    size: [11, 9, 11],
    move: ({ since, t }) => {
      const into = since % EVERY;
      const up = smooth(into / 4) * (1 - smooth((into - UP) / 5));
      const dives = smooth((into - UP + 1.5) / 3.5);
      back.position.y = lerp(-6.6, -2.9 + Math.sin(t * 1.1) * 0.2, up);
      back.rotation.set(-0.16 * up + dives * 0.6, 0, Math.sin(t * 0.8) * 0.05);
      tail.position.y = lerp(-6.2, -2.7, up) + dives * 3.4; tail.position.z = -3 + dives * 1.4;
      tail.rotation.x = Math.sin(t * 1.3) * 0.2 + dives * 1.15;
      const spouts = into > 5 && into < UP - 1;
      drops.forEach((drop, i) => {
        const k = (t * 0.6 + i / DROPS) % 1;
        drop.visible = spouts;
        const angle = i * 2.4;
        drop.position.set(Math.sin(angle) * k * 2.1, back.position.y + 1.9 + Math.sin(k * 2.5) * 4, 0.9 + Math.cos(angle) * k * 1.5);
        drop.scale.setScalar(0.45 + k * 0.75 - Math.max(0, k - 0.8) * 4);
      });
      foam.forEach((ring, i) => { const k = (t * 0.25 + i / 2) % 1; ring.visible = up > 0.35; ring.position.y = SEA; ring.scale.set((2.4 + k * 1.6) * up + 0.01, 1 - k * 0.8, (4.4 + k * 1.8) * up + 0.01); });
    },
  };
};
/** The water, from where people stand. */
const SEA = -2.92;

const star: Make = (shop, body) => {
  const points = (long: number, inner: number) => Array.from({ length: 10 }, (_, i): Pair => { const [angle, out] = [(i / 10) * TAU, i % 2 ? inner : long]; return [Math.sin(angle) * out, Math.cos(angle) * out]; });
  const core = shop.one(body, (to) => {
    to.sawn("#ffcf3a", points(0.78, 0.42), 0.26, [0, 0, 0], { lit: true }).sawn("#ffe88a", points(0.6, 0.33), 0.3, [0, 0, 0], { lit: true, bare: true });
    for (const side of SIDES) to.ball(IRON, [0.1, 0.16, 0.05], [side * 0.13, 0.08, 0.155], { sides: 7, bare: true, lit: true }).ball("#ff9f8a", [0.13, 0.08, 0.04], [side * 0.25, -0.06, 0.15], { sides: 6, bare: true, lit: true });
    to.bent(IRON, [[-0.07, -0.05, 0.16], [0, -0.1, 0.165], [0.07, -0.05, 0.16]], 0.016, { segments: 4, sides: 4, bare: true, lit: true });
  });
  const trail = shop.one(body, (to) => { for (const [i, color] of ["#fff1b0", "#ff9fc0", "#8fd8f0"].entries()) to.cone(color, [0.2, 4.4 - Math.abs(i - 1) * 1.1, 5], [(i - 1) * 0.36, 2.6 - Math.abs(i - 1) * 0.4, -0.1], { lit: true, bare: true }); });
  const glow = shop.glow(body, 2, [0, 0, 0]);
  glow.tint.set("#ffd86a");
  return {
    size: [1.9, 1.9, 1.7],
    move: ({ since, t, y, heading }) => {
      facing(body, heading, 0);
      const falls = clamp(1 - since / STAR_FALLS);
      const lies = since - STAR_FALLS;
      core.position.y = trail.position.y = 0.62;
      core.rotation.z = falls > 0 ? falls * -14 : Math.sin(t * 2.4) * 0.12;
      const squash = lies > 0 ? Math.exp(-lies * 3.5) * Math.cos(lies * 16) * 0.3 : 0;
      core.scale.set(1 + squash, 1 - squash, 1);
      trail.visible = falls > 0;
      /** Towards where it comes from. */
      trail.rotation.z = Math.sin(heading) * 0.95;
      trail.scale.set(1, Math.min(1, falls * 3), 1);
      glow.position.y = 0.07 - y; glow.visible = y < 3;
    },
  };
};

const crab: Make = (shop, body) => {
  const [red, dark] = ["#f0604a", "#c9402f"];
  const shell = shop.one(body, (to) => {
    to.ball(red, [0.98, 0.5, 0.7], [0, 0.38, 0], { sides: 12 }).ball("#ffd9b8", [0.76, 0.3, 0.3], [0, 0.29, 0.22], { sides: 9, bare: true }).bent(IRON, [[-0.1, 0.32, 0.38], [0, 0.27, 0.39], [0.1, 0.32, 0.38]], 0.014, { segments: 4, sides: 4, bare: true });
    for (const side of SIDES) to.tube(dark, [0.03, 0.035, 0.22], [side * 0.16, 0.66, 0.16], { sides: 5 }).ball(WHITE, [0.2, 0.22, 0.2], [side * 0.16, 0.82, 0.18], { sides: 8 }).ball(IRON, [0.09, 0.12, 0.05], [side * 0.15, 0.83, 0.27], { sides: 6, bare: true });
  });
  const legs = shop.several(body, 2, (to) => { for (const side of SIDES) for (let i = 0; i < 3; i++) to.bent(dark, [[side * 0.38, 0.32, 0.14 - i * 0.16], [side * 0.62, 0.36, 0.18 - i * 0.2], [side * 0.72, 0.02, 0.2 - i * 0.22]], 0.036, { segments: 5, sides: 5 }); });
  const claws = shop.several(shell, 2, (to) => { to.bent(red, [[0, 0, 0], [0.24, 0.24, 0], [0.16, 0.6, 0]], 0.06, { segments: 5, sides: 6 }); for (const side of SIDES) to.ball(red, [0.17, 0.36, 0.17], [0.12 + side * 0.08, 0.8, 0], { sides: 7, turn: [0, 0, side * -0.32] }); });
  const sandwich = shop.one(shell, (to) => {
    const half = (grow: number): readonly Pair[] => [[-0.52 - grow, -0.24 - grow], [0.52 + grow, -0.24 - grow], [0, 0.42 + grow]];
    const slice = (color: string, y: number, thick: number, grow: number) => to.sawn(color, half(grow), thick, [0, y, 0], { turn: [-Math.PI / 2, 0, 0] });
    slice("#f3d9a0", 0, 0.12, 0); slice("#8dcf55", 0.09, 0.05, 0.05); slice("#f7c534", 0.145, 0.05, 0.02); slice("#e8604f", 0.195, 0.05, -0.04); slice("#f3d9a0", 0.28, 0.12, 0);
  }, [0, 1.42, 0]);
  return {
    size: [1.8, 1.9, 1.5],
    move: ({ t, far, goes }) => {
      /** With its side to where it goes, and its face to the front. */
      body.rotation.y = -Math.PI / 2;
      const at = far * 14;
      shell.position.y = Math.abs(Math.sin(at)) * 0.07; shell.rotation.z = Math.sin(at) * 0.06;
      legs.forEach((some, i) => { some.position.y = Math.max(0, Math.sin(at + i * Math.PI)) * 0.09; some.position.x = Math.cos(at + i * Math.PI) * 0.06; });
      claws.forEach((claw, i) => { const side = i ? 1 : -1; claw.position.set(side * 0.34, 0.42, 0.1); claw.rotation.set(0, i ? 0 : Math.PI, Math.sin(t * 9 + i) * 0.05 * (1 - goes) - 0.05); });
      sandwich.position.y = 1.4 + Math.abs(Math.sin(at)) * 0.05 + hop(t, 2.4, 0.3) * (1 - goes) * 0.2;
      sandwich.rotation.set(0.35, 0, Math.sin(at) * 0.06);
    },
  };
};

const FLIES = 7;
const fireflies: Make = (shop, body) => {
  const flies = shop.several(body, FLIES, (to) => { to.ball("#ffffff", [0.2, 0.2, 0.24], [0, 0, -0.07], { sides: 8, bare: true, lit: true }).ball("#4b3a5e", [0.12, 0.12, 0.13], [0, 0.03, 0.1], { sides: 6, bare: true, lit: true }); for (const side of SIDES) to.ball("#cfd6ff", [0.19, 0.02, 0.1], [side * 0.12, 0.12, 0.02], { sides: 5, turn: [0, side * 0.4, side * 0.5], bare: true, lit: true }); });
  /** Their light stands upright, for those who look from the front. */
  const halos = flies.map(() => { const halo = shop.glow(body, 0.42, [0, 0, 0]); halo.rotation.x = Math.PI / 2 - 0.25; return halo; });
  const pool = shop.glow(body, 2.6, [0, 0, 0]);
  const [BRIGHT, DIM, LIGHT] = [new THREE.Color("#fff27a"), new THREE.Color("#a09a48"), new THREE.Color("#fff07a")];
  return {
    size: [3, 2.2, 2.4],
    move: ({ t, y, heading }) => {
      facing(body, heading, 0);
      pool.position.y = 0.07 - y;
      pool.tint.copy(LIGHT).multiplyScalar(0.6 + Math.sin(t * 1.9) * 0.15);
      flies.forEach((fly, i) => {
        const [slow, wide] = [0.35 + noise(i * 3.3) * 0.4, 0.5 + noise(i * 1.9) * 0.8];
        const at = t * slow + i * 2.1;
        fly.position.set(Math.sin(at) * wide, 0.9 + Math.sin(at * 1.7 + i) * 0.55, Math.cos(at * 1.3) * wide * 0.7);
        fly.rotation.y = at + Math.PI / 2;
        const glows = smooth(0.5 + Math.sin(t * 2.2 + i * 1.3) * 0.9);
        fly.tint.copy(DIM).lerp(BRIGHT, glows);
        halos[i]!.position.copy(fly.position); halos[i]!.tint.copy(LIGHT).multiplyScalar(0.1 + glows * 0.75);
      });
    },
  };
};

const vacuum: Make = (shop, body) => {
  const disc = shop.one(body, (to) => {
    to.turned("#3f4f86", [[0.66, 0.05], [0.74, 0.12], [0.74, 0.28]], [0, 0, 0], { sides: 20 }).turned("#fbf7ee", [[0.74, 0.28], [0.69, 0.39], [0, 0.44]], [0, 0, 0], { sides: 20 }).tube("#3f4f86", [0.07, 0.09, 0.16], [0, 0.48, 0], { sides: 8 });
    /** A tie, because this is work. */
    to.sawn(RED, [[-0.06, 0], [0.06, 0], [0.1, -0.17], [0, -0.25], [-0.1, -0.17]], 0.04, [0, 0.3, 0.75]).ball(RED, [0.13, 0.1, 0.08], [0, 0.32, 0.75], { sides: 6 });
  });
  const face = shop.one(disc, (to) => {
    to.crate("#fbf7ee", [0.74, 0.5, 0.2], [0, 0.25, 0], { bevel: 0.07 }).crate(IRON, [0.62, 0.37, 0.05], [0, 0.25, 0.09]);
    for (const side of SIDES) to.ball("#7ff0d8", [0.13, 0.19, 0.03], [side * 0.15, 0.29, 0.12], { sides: 8, bare: true, lit: true });
    to.bent("#7ff0d8", [[-0.1, 0.16, 0.12], [0, 0.12, 0.125], [0.1, 0.16, 0.12]], 0.017, { segments: 5, sides: 4, bare: true, lit: true });
  }, [0, 0.54, 0]);
  const flag = shop.one(disc, (to) => { to.tube(BRASS, [0.018, 0.018, 0.9], [0, 0.45, 0], { sides: 5 }).sawn(YELLOW, [[0, 0], [0.4, -0.12], [0, -0.27]], 0.025, [0.01, 0.88, 0]); }, [-0.5, 0.36, -0.2]);
  const brush = shop.one(body, (to) => { for (let i = 0; i < 5; i++) to.slab(YELLOW, [0.06, 0.04, 0.2], [Math.sin((i * TAU) / 5) * 0.12, 0.03, Math.cos((i * TAU) / 5) * 0.12], { turn: [0, (i * TAU) / 5, 0] }); }, [0.56, 0, 0.5]);
  return {
    size: [1.8, 1.6, 1.8],
    move: ({ t, heading }) => {
      facing(body, heading, 0.35);
      disc.position.y = Math.abs(Math.sin(t * 17)) * 0.012;
      face.rotation.set(-0.12, Math.sin(t * 0.9) * 0.4, Math.sin(t * 1.7) * 0.06);
      flag.rotation.set(Math.sin(t * 5) * 0.08, Math.sin(t * 2.1) * 0.5, Math.sin(t * 7) * 0.08);
      brush.rotation.y = -t * 6;
    },
  };
};

const SOCKS = [["#e8505b", CREAM], ["#5aa9a8", YELLOW], ["#f4c03a", "#e8604f"], ["#8d7cd0", "#ffd0e0"], ["#fbf3e0", "#5a8fae"]] as const;
const socks: Make = (shop, body) => {
  /** Toes to the front, with a face on the side that people see. */
  const outline: readonly Pair[] = [[-0.17, 0.95], [-0.19, 0.34], [-0.2, 0.12], [-0.1, 0], [0.34, 0], [0.47, 0.08], [0.46, 0.24], [0.32, 0.32], [0.17, 0.4], [0.16, 0.95]];
  const all = SOCKS.map(([color, other], i) => shop.one(body, (to) => {
    const knitted = to.within([0, 0, 0], [0, -Math.PI / 2, 0]);
    knitted.sawn(color, outline, 0.24).crate(other, [0.4, 0.17, 0.3], [-0.01, 0.94, 0], { bevel: 0.04 }).ball(other, [0.3, 0.3, 0.3], [0.37, 0.15, 0], { sides: 8 });
    if (i % 2 === 0) for (const y of [0.4, 0.78]) knitted.slab(other, [0.362, 0.07, 0.25], [-0.012, y, 0], { bare: true });
    else for (const [x, y] of [[-0.09, 0.42], [0.08, 0.8], [0.12, 0.16], [-0.08, 0.14]] as const) knitted.tube(other, [0.05, 0.05, 0.252], [x, y, 0], { turn: [Math.PI / 2, 0, 0], sides: 8, bare: true });
    for (const face of SIDES) for (const x of [-0.05, 0.1]) knitted.ball(WHITE, [0.13, 0.15, 0.04], [x, 0.62, face * 0.125], { sides: 7 }).ball(IRON, [0.065, 0.085, 0.03], [x + 0.02, 0.61, face * 0.147], { sides: 6, bare: true });
  }));
  return {
    size: [1.4, 1.6, 4.2],
    move: ({ t }) => all.forEach((one, i) => {
      const k = (t * 1.5 + 5 - i * 0.14) % 1;
      const up = Math.sin(Math.min(1, k / 0.6) * Math.PI);
      const lands = k > 0.6 ? Math.sin(((k - 0.6) / 0.4) * Math.PI) : 0;
      const size = [0.95, 0.8, 1.05, 0.7, 0.86][i]!;
      one.position.set(0, t ? up * 0.34 : 0, 1.6 - i * 0.82);
      one.rotation.x = t ? 0.16 - k * 0.32 : 0;
      one.scale.set(size * (1 + lands * 0.12), size * (1 - lands * 0.2 + up * 0.06), size * (1 + lands * 0.08));
    }),
  };
};

const MAKES: Readonly<Record<string, Make>> = {
  "meet-ducks": ducks, "meet-snail": snail, "meet-cat": cat, "meet-hat": hat, "meet-balloon": balloon, "meet-plane": plane, "meet-hedgehog": hedgehog, "meet-elephant": elephant, "meet-mole": mole, "meet-bush": bush,
  "meet-ghost": ghost, "meet-saucer": saucer, "meet-whale": whale, "meet-star": star, "meet-crab": crab, "meet-fireflies": fireflies, "meet-vacuum": vacuum, "meet-socks": socks,
};

const LEAVES = 7;
/** What comes out of a tree. There is one of each, so whoever presses two trees at once sees the later one. */
const flying = (shop: Workshop, root: THREE.Object3D): Readonly<Record<Flight["what"], (flight: Flight | undefined) => void>> => {
  const leaves = [LEAF, LIGHT_LEAF].flatMap((color, i) => shop.several(root, i ? 3 : LEAVES - 3, (to) => { to.sawn(color, [[0, -0.16], [0.1, -0.04], [0.09, 0.08], [0, 0.18], [-0.09, 0.08], [-0.1, -0.04]], 0.03); }));
  const acorn = shop.one(root, (to) => { to.ball("#d9a05a", [0.24, 0.32, 0.24], [0, 0, 0], { sides: 9 }).turned("#8a5a36", [[0.15, 0.04], [0.14, 0.12], [0, 0.17]], [0, 0, 0], { sides: 9 }).slab("#6b4430", [0.03, 0.09, 0.03], [0, 0.2, 0]); });
  const bird = shop.one(root, (to) => { const blue = "#5fa8dc"; to.ball(blue, [0.32, 0.3, 0.46], [0, 0, 0], { sides: 9 }).ball("#fbe3c0", [0.24, 0.2, 0.32], [0, -0.06, 0.06], { sides: 7, bare: true }).ball(blue, [0.27, 0.26, 0.26], [0, 0.17, 0.2], { sides: 9 }).cone(YELLOW, [0.045, 0.14, 5], [0, 0.16, 0.37], { turn: [Math.PI / 2, 0, 0] }).slab(shade(blue, 0.8), [0.16, 0.03, 0.26], [0, 0.03, -0.3], { turn: [0.25, 0, 0] }); eyes(to, [0.07, 0.21, 0.31], 0.05); });
  const wings = shop.several(bird, 2, (to) => { to.sawn("#4688c0", [[0, -0.13], [0.3, -0.1], [0.44, 0], [0.3, 0.1], [0, 0.13]], 0.03, [0, 0, 0], { turn: [-Math.PI / 2, 0, 0] }); });
  return {
    leaves: (flight) => leaves.forEach((leaf, i) => {
      leaf.visible = flight !== undefined;
      if (!flight) return;
      const { at: [x, y, z], since } = flight;
      const [angle, k] = [(i / LEAVES) * TAU + x, since / FLIGHT_LASTS.leaves];
      const out = 0.7 + (1 - Math.exp(-since * 3)) * 0.9;
      const top = 2.7 + noise(i + x) * 0.8;
      leaf.position.set(x + Math.sin(angle) * out + Math.sin(since * 4 + i) * 0.18, y + Math.max(0.04, top + since * 0.9 - since * since * 0.95), z + Math.cos(angle) * out * 0.6 + 0.9);
      leaf.rotation.set(since * (2 + (i % 3)), since * 1.6 + i, Math.sin(since * 5 + i) * 0.9);
      leaf.scale.setScalar(popped(since / 0.15) * (1 - smooth((k - 0.85) / 0.15)) + 1e-3);
    }),
    acorn: (flight) => {
      acorn.visible = flight !== undefined;
      if (!flight) return;
      const { at: [x, y, z], since } = flight;
      const falls = 0.72;
      const after = since - falls;
      const height = after < 0 ? 2.9 * (1 - (since / falls) ** 2) : Math.abs(Math.sin(after * 6)) * 0.9 * Math.exp(-after * 2.6);
      acorn.position.set(x + 0.55 + Math.max(0, after) * 0.5, y + 0.14 + height, z + 1.3 + Math.max(0, after) * 0.35);
      acorn.rotation.set(since * 5, 0, -since * 6 * Math.exp(-Math.max(0, after)));
      acorn.scale.setScalar(1 - smooth((since - FLIGHT_LASTS.acorn + 0.3) / 0.3) + 1e-3);
    },
    bird: (flight) => {
      bird.visible = flight !== undefined;
      if (!flight) return;
      const { at: [x, y, z], since } = flight;
      const way = noise(x) < 0.5 ? -1 : 1;
      bird.position.set(x + way * since * (1.2 + since * 1.6), y + 3 + since * 1.5 + Math.sin(since * 5) * 0.12, z + 0.9 + since * 0.7);
      bird.rotation.set(-0.3, way * 1.15, 0, "YXZ");
      bird.scale.setScalar(popped(since / 0.2) * (1 - smooth((since - FLIGHT_LASTS.bird + 0.3) / 0.3)) + 1e-3);
      wings.forEach((wing, i) => { const side = i ? 1 : -1; wing.position.set(side * 0.12, 0.05, 0); wing.rotation.set(0, i ? 0 : Math.PI, Math.sin(since * 26) * 0.85); });
    },
  };
};

interface Passing { readonly critter: Critter; readonly model: Model; readonly touch: Touchable; readonly body: THREE.Object3D; far: number; goes: number; isAbout: boolean; wasPicked: boolean }
/** Thumbs are larger than snails. */
const EASIER_ON_SMALL = 1.3;
/** Seconds to swell up when it comes and to shrink when it goes. */
const COMES = 0.45;
/** Whoever wants nothing to move sees them stand somewhere, and somewhere else after so many seconds. */
const STANDS_FOR = 4;
const FASTEST = 6;
/** On a small screen only what is this large throws a shadow, in metres from its middle. */
const [CASTS_FROM, CASTS_FROM_ON_SMALL] = [0.2, 0.5];
export const createCritters = ({ isSmall = false }: { readonly isSmall?: boolean } = {}) => {
  const [root, street, shop] = [new THREE.Group(), new THREE.Group(), createWorkshop()];
  const all = CRITTERS.map((critter): Passing => {
    const [stand, body] = [new THREE.Object3D(), new THREE.Object3D()];
    /** Whoever has not turned up yet has no spot, and would be drawn in the middle of the town. */
    stand.visible = false;
    stand.add(body);
    const model = MAKES[critter.id]!(shop, body);
    const [w, h, d] = model.size.map((metres) => metres * (isSmall ? EASIER_ON_SMALL : 1)) as [number, number, number];
    const touch = touchable("critter", critter.id, stand, [w, h, d], critter);
    if (model.isAfloat) touch.box.position.y = 0;
    return { critter, model, touch, body, far: 0, goes: 0, isAbout: false, wasPicked: false };
  });
  const flights = flying(shop, street);
  const made = shop.finish({ castsFrom: isSmall ? CASTS_FROM_ON_SMALL : CASTS_FROM });
  /** What is drawn comes after the street, so that everybody has moved by then. */
  root.add(street, made.root);
  root.visible = false;
  whenDrawn(made.root, () => { if (root.visible) made.settle(); });
  let about: readonly Touchable[] = [];

  const show = (one: Passing, { x, z, y, heading, since, left }: Sighting, passed: number, still: boolean) => {
    const { touch, body, model } = one;
    const at = onMap(x, z);
    const went = one.isAbout ? Math.hypot(at.x - touch.root.position.x, at.z - touch.root.position.z) : 0;
    const isOnItsWay = went > passed * 0.01 && went < passed * FASTEST;
    if (isOnItsWay && !still) one.far += went;
    one.goes += (Number(isOnItsWay) - one.goes) * Math.min(1, passed * 9);
    touch.root.position.set(at.x, y, at.z);
    touch.root.rotation.y = heading + (at.turned ? Math.PI : 0);
    touch.restsAt = y;
    body.scale.setScalar(still ? 1 : popped(Math.min(since, left) / COMES) + 1e-3);
    model.move({ since, left, t: still ? 0 : since, far: one.far, goes: one.goes, y, heading });
  };
  return {
    root,
    /** Only those who are about just now. */
    touchables: (): readonly Touchable[] => about,
    /** `time` is the town's, and `passed` the seconds since the picture before. */
    update: (passed: number, time: number, still: boolean, flown: readonly Flight[] = []) => {
      let hasChanged = false;
      for (const one of all) {
        const now = one.critter.at(time);
        const seen = still && now ? one.critter.at(time - (now.since % STANDS_FOR)) : now;
        if (seen) show(one, seen, passed, still);
        if (one.isAbout !== (seen !== undefined)) {
          hasChanged = true;
          one.isAbout = seen !== undefined;
          if (one.isAbout) street.add(one.touch.root); else one.touch.root.removeFromParent();
          Object.assign(one.touch, { isPicked: false, lift: 0, duck: 0 });
          one.touch.root.visible = one.isAbout;
        }
        if (one.wasPicked !== one.touch.isPicked) made.pick(one.touch.root, (one.wasPicked = one.touch.isPicked));
      }
      if (hasChanged) about = all.filter(({ isAbout }) => isAbout).map(({ touch }) => touch);
      for (const what of Object.keys(flights) as Flight["what"][]) flights[what](flown.findLast((flight) => flight.what === what));
      root.visible = about.length > 0 || flown.length > 0;
    },
    close: () => { made.close(); for (const { touch } of all) discard(touch.root); discard(root); },
  };
};
