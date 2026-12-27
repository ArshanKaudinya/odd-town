/** What there is to use on the Late Riser, from the foot of the bed to the end of its nightcap. */
import * as THREE from "three";
import { shade } from "../drawing/colors.ts";
import { lerp, smooth } from "../drawing/geometry.ts";
import { mountainHeight } from "../src/mountain.ts";
import { CREAM, hop, NAVY, PINK, RED, SIDES, TAU, TEAL, YELLOW, type Make } from "./amusement.ts";
import { roundsOf } from "./ambience.ts";
import type { Pair, Triple } from "./carving.ts";
import { BRASS, DARK_LEAF, DARK_WOOD, IRON, LEAF, LIGHT_LEAF, WOOD } from "./houses.ts";
import { laySheep } from "./keepsakes.ts";
import { BREATHES, CAP, CAP_ENDS, SHEET, SHEET_FOLD, SKIN, WOOL } from "./mountain.ts";

const HALF_TURN = Math.PI;
const SOLE = "#e2b7a2";
/** From the big one to the little one: where it is, and how large. */
const TOES: readonly (readonly [x: number, y: number, size: number])[] = [[-0.92, 3.3, 1], [-0.22, 3.52, 0.68], [0.33, 3.4, 0.6], [0.8, 3.14, 0.53], [1.18, 2.78, 0.47]];
/** Who stays once it is asleep: the first of them always, the others if they sing to it. */
const CHOIR: readonly Triple[] = [[-1.65, 1.15, 0.5], [-2.25, 0.45, 0.8], [1.75, 0.75, -0.6]];
/** The one that is not under the covers. */
export const bigToe: Make = (shop, root) => {
  shop.one(root, (to) => {
    to.ball("#b48db0", [3.6, 3.1, 4.2], [0.05, 0.75, -2.3], { sides: 14 }).ball(SHEET, [3.05, 2.9, 0.9], [0.05, 0.8, -0.85], { sides: 14 }).ball(SHEET_FOLD, [2.6, 2.4, 0.9], [0.05, 0.85, -0.66], { sides: 12, bare: true });
  });
  const foot = new THREE.Object3D();
  root.add(foot);
  shop.one(foot, (to) => {
    to.ball(SKIN, [1.55, 1.5, 1.5], [0.08, 0.72, -0.25], { sides: 14 }).ball(SKIN, [1.75, 2.6, 1.05], [0.12, 1.6, -0.1], { sides: 14 }).ball(SKIN, [2.55, 1.5, 1.1], [0.05, 2.45, 0], { sides: 14 });
    for (const [size, at] of [[[1, 0.95, 0.3], [0.08, 0.68, 0.42]], [[1.05, 0.95, 0.3], [-0.55, 2.45, 0.46]], [[0.95, 0.75, 0.26], [0.55, 2.35, 0.44]]] as const) to.ball(SOLE, size, at, { sides: 12, bare: true });
  });
  const toes = shop.several(foot, TOES.length, (to) => { to.ball(SKIN, [0.86, 1.02, 0.9], [0, 0.1, 0], { sides: 12 }).ball(SOLE, [0.56, 0.62, 0.3], [0, 0.12, 0.34], { sides: 10, bare: true }); });
  toes.forEach((toe, i) => { const [x, y, size] = TOES[i]!; toe.position.set(x, y, 0); toe.scale.setScalar(size); });
  shop.one(toes[0]!, (to) => { for (const turn of [0.7, -0.7]) to.slab("#f3c9a0", [0.5, 0.15, 0.05], [0.05, 0.22, 0.47], { turn: [-0.15, 0, turn] }); });
  const blanket = shop.one(foot, (to) => {
    to.ball(TEAL, [2.2, 2.2, 1.5], [0.08, 1.05, 0.02], { sides: 14 }).ball(CREAM, [2.3, 0.34, 1.56], [0.08, 1.9, 0.02], { sides: 14 });
    for (const [x, y] of [[-0.45, 1.3], [0.35, 1.5], [0.5, 0.75], [-0.2, 0.7]] as const) to.ball(YELLOW, [0.26, 0.26, 0.12], [x, y, 0.72 - (y - 1.05) ** 2 * 0.3], { sides: 7, bare: true });
  });
  const flock = shop.several(root, CHOIR.length, laySheep);
  flock.forEach((one, i) => { const [x, z, yaw] = CHOIR[i]!; one.position.set(x, -0.12, z); one.rotation.y = yaw; });
  return {
    size: [3, 4, 2.6],
    move: ({ t, flying, helped }) => {
      blanket.visible = helped === 0;
      flock.forEach((one, i) => { one.visible = helped !== undefined && (i === 0 || helped === 1); one.rotation.z = Math.sin(t * roundsOf(3) + i * 2) * 0.06; one.scale.y = 1 + Math.sin(t * roundsOf(4) + i) * 0.03; });
      const wide = helped === undefined ? 1 : 0.25;
      const tickled = flying === undefined ? 0 : smooth(flying) * (0.55 + 0.45 * Math.sin(flying * 1.7));
      foot.rotation.set(0, Math.sin(t * roundsOf(6)) * 0.03 + Math.sin(t * 17) * 0.09 * tickled, Math.sin(t * roundsOf(9)) * 0.02 + Math.sin(t * 13) * 0.07 * tickled);
      toes.forEach((toe, i) => { toe.rotation.set(hop(t + 8 - i * 0.09, 8, 0.7) * 0.4 * wide + tickled * (0.35 + 0.35 * Math.sin(t * 15 - i * 0.9)), 0, -(i - 1.2) * (0.06 + tickled * 0.12)); });
    },
  };
};

/** It is always about to go off. The hands stand at so many minutes to seven, and get there in so many seconds. */
const [MINUTES_LEFT, GETS_THERE] = [9, 54];
const [RINGS_FOR, AN_HOUR_HAND] = [1.3, HALF_TURN / 360];
const DIAL = 1.75;
export const alarmClock: Make = (shop, root) => {
  const clock = new THREE.Object3D();
  clock.rotation.y = 0.45;
  root.add(clock);
  const facing: Triple = [HALF_TURN / 2, 0, 0];
  shop.one(clock, (to) => {
    to.tube(TEAL, [1.32, 1.32, 0.95], [0, DIAL, 0], { turn: facing, sides: 26 }).ring(BRASS, [1.24, 0.1], [0, DIAL, 0.48], { sides: 26 }).tube(CREAM, [1.16, 1.16, 0.06], [0, DIAL, 0.47], { turn: facing, sides: 26, bare: true });
    for (let hour = 0; hour < 12; hour++) { const angle = (hour / 12) * TAU; to.slab(hour === 7 ? RED : IRON, hour % 3 && hour !== 7 ? [0.06, 0.13, 0.03] : [0.11, 0.24, 0.03], [Math.sin(angle) * 0.95, DIAL + Math.cos(angle) * 0.95, 0.51], { turn: [0, 0, -angle], bare: true }); }
    for (const x of SIDES) to.tube(BRASS, [0.13, 0.09, 0.75], [x * 0.88, 0.36, 0], { turn: [0, 0, x * 0.5], sides: 8 }).ball(BRASS, [0.26, 0.2, 0.26], [x * 1.05, 0.1, 0], { sides: 8 }).tube(BRASS, [0.07, 0.07, 0.4], [x * 0.68, DIAL + 1.32, 0], { turn: [0, 0, -x * 0.45], sides: 6 });
    to.tube(BRASS, [0.2, 0.24, 0.3], [0, DIAL + 1.36, 0], { sides: 10 });
  });
  const bells = SIDES.map((x) => { const bell = shop.one(clock, (to) => { to.turned(BRASS, [[0.56, 0], [0.55, 0.14], [0.43, 0.36], [0.2, 0.5], [0, 0.53]], [0, 0, 0], { sides: 14 }).ball(RED, [0.2, 0.2, 0.2], [0, 0.56, 0], { sides: 8 }); }, [x * 0.8, DIAL + 1.42, 0]); bell.rotation.z = -x * 0.5; return bell; });
  const button = shop.one(clock, (to) => { to.turned(RED, [[0.44, 0], [0.46, 0.14], [0.36, 0.28], [0, 0.34]], [0, 0, 0], { sides: 14 }); }, [0, DIAL + 1.5, 0]);
  const [minutes, hours] = ([[0.78, 0.085], [0.52, 0.12]] as const).map(([long, wide]) => shop.one(clock, (to) => { to.slab(NAVY, [wide, long, 0.04], [0, long / 2 - 0.08, 0], { bare: true }); }, [0, DIAL, 0.54]));
  shop.one(clock, (to) => { to.ball(BRASS, [0.18, 0.18, 0.1], [0, DIAL, 0.57], { sides: 9, bare: true }); });
  return {
    size: [2.9, 3.9, 1.6],
    move: ({ t, used, flying }) => {
      const pressed = used === undefined ? undefined : used - RINGS_FOR;
      const rings = flying !== undefined && flying < RINGS_FOR ? 1 : 0;
      const minute = pressed === undefined ? 60 - MINUTES_LEFT * (1 - (t % GETS_THERE) / GETS_THERE) : 60 - MINUTES_LEFT * smooth(pressed * 3);
      minutes!.rotation.z = -(minute / 60) * TAU;
      hours!.rotation.z = -((6 * 60 + minute) * AN_HOUR_HAND);
      clock.rotation.z = Math.sin(t * 55) * 0.035 * rings;
      clock.position.y = Math.abs(Math.sin(t * 27)) * 0.09 * rings;
      bells.forEach((bell, i) => { bell.rotation.z = -SIDES[i]! * 0.5 + Math.sin(t * 60 + i * 2) * 0.16 * rings; });
      button.position.y = DIAL + 1.5 - (pressed === undefined ? 0 : hop(Math.max(0, pressed), 1e3, 0.7) * 0.24);
    },
  };
};

const [BLADES, PUFFS] = [9, 3];
/** The mouth it snores with, under a moustache of grass. */
export const snore: Make = (shop, root) => {
  const [middle, mouth] = [1.25, new THREE.Object3D()];
  mouth.position.set(0, middle, 0.05);
  mouth.rotation.x = -0.16;
  root.add(mouth);
  const [wide, tall]: Pair = [1.5, 0.95];
  const lips = shop.one(mouth, (to) => {
    const round = (out: number): Triple[] => Array.from({ length: 19 }, (_, i) => { const angle = (i / 17 - 0.02) * TAU; return [Math.cos(angle) * wide * out, Math.sin(angle) * tall * out, 0.1]; });
    to.ball("#3d2836", [wide * 2, tall * 2, 0.5], [0, 0, -0.06], { sides: 18, bare: true }).ball("#c9707c", [1.5, 0.72, 0.4], [0.1, -0.58, 0.02], { sides: 12, bare: true }).bent(shade(SKIN, 0.9), round(1.02), 0.24, { segments: 30, sides: 7 });
    for (const x of [-0.36, 0.32]) to.crate(WOOL, [0.5, 0.42, 0.16], [x, 0.72, 0.16]);
  });
  const blades = Array.from({ length: BLADES }, (_, i) => {
    const across = (i / (BLADES - 1)) * 2 - 1;
    const blade = shop.one(root, (to) => { to.sawn([LEAF, DARK_LEAF, LIGHT_LEAF][i % 3]!, [[-0.24, 0.1], [across * 0.3, -1.05 + Math.abs(across) * 0.2], [0.24, 0.1]], 0.14); }, [across * 1.45, middle + 1.2 - across * across * 0.32, 0.42]);
    blade.rotation.z = across * 0.5;
    return blade;
  });
  const puffs = shop.several(root, PUFFS, (to) => { to.ball(WOOL, [0.8, 0.66, 0.66], [0, 0, 0], { sides: 9 }).ball(WOOL, [0.6, 0.5, 0.5], [0.42, -0.08, 0.05], { sides: 8 }).ball(WOOL, [0.55, 0.46, 0.5], [-0.42, -0.1, 0], { sides: 8 }); });
  return {
    size: [3.6, 3, 1.4],
    move: ({ t, flying }) => {
      const breath = Math.sin(t * roundsOf(BREATHES));
      const [out, gust] = [Math.max(0, breath), flying === undefined ? 1 : 1.7];
      lips.scale.set(1 - breath * 0.07, 0.86 + breath * 0.2, 1);
      blades.forEach((blade, i) => { blade.rotation.x = -out * 0.75 * gust - Math.sin(t * 21 + i * 1.3) * 0.1 * out * gust + Math.max(0, -breath) * 0.2; });
      puffs.forEach((puff, i) => {
        const k = ((((t * roundsOf(BREATHES)) / TAU) % 1) - i * 0.09) / 0.42;
        puff.visible = k > 0 && k < 1;
        if (!puff.visible) return;
        puff.position.set((i - 1) * k * 0.7, middle + k * 0.5, 0.5 + k * 2.6 * gust);
        puff.scale.setScalar(0.4 + k * 0.7).multiplyScalar(smooth((1 - k) * 3) + 0.02);
      });
    },
  };
};

/** Metres of string between the end of the nightcap and its middle, and how far that is from the snow. */
const OVER_THE_SNOW = 1.55;
export const bobble: Make = (shop, root, { at, spot }) => {
  const hangs = CAP_ENDS[1] - mountainHeight(at);
  const long = hangs - OVER_THE_SNOW;
  const [dx, dz] = [at.x - spot.x, at.z - spot.z];
  /** What it swings round when it is pushed. */
  const away = new THREE.Vector3(dz, 0, -dx).normalize();
  const swing = shop.one(root, (to) => {
    to.tube(CAP, [0.07, 0.07, long], [0, -long / 2, 0], { sides: 6 }).ball(WOOL, [1.7, 1.7, 1.7], [0, -long, 0], { sides: 14 });
    const tufts = 22;
    for (let i = 0; i < tufts; i++) { const y = 1 - (2 * i + 1) / tufts; const [out, angle] = [Math.sqrt(1 - y * y), i * 2.4]; to.ball(i % 4 ? WOOL : RED, [0.62, 0.62, 0.62], [Math.cos(angle) * out * 0.72, -long + y * 0.72, Math.sin(angle) * out * 0.72], { sides: 7 }); }
  }, [CAP_ENDS[0] - at.x, hangs, CAP_ENDS[2] - at.z]);
  return {
    size: [2.2, 2.8, 2.2],
    move: ({ t, flying }) => { swing.quaternion.setFromAxisAngle(away, -(flying === undefined ? 0 : Math.sin(flying * 1.55) * 0.42 * Math.exp(-flying * 0.28)) + Math.sin(t * roundsOf(5.5)) * 0.022); },
  };
};

const COVERS: readonly (readonly [string, string])[] = [[CREAM, TEAL], [PINK, CREAM], [YELLOW, CREAM], [TEAL, CREAM], [CREAM, RED], [NAVY, YELLOW]];
/** For the way down. */
export const pillowRack: Make = (shop, root) => {
  const rack = new THREE.Object3D();
  rack.rotation.y = 0.5;
  root.add(rack);
  shop.one(rack, (to) => {
    for (const x of SIDES) to.crate(DARK_WOOD, [0.13, 1.9, 0.62], [x * 1.12, 0.95, 0]);
    for (const y of [0.42, 1.14]) to.crate(WOOD, [2.2, 0.09, 0.66], [0, y, 0]);
    to.crate(WOOD, [2.62, 0.12, 0.86], [0, 1.94, 0]).ball(WOOL, [2.5, 0.36, 0.86], [0, 2.02, 0], { sides: 10 });
  });
  const pillows = COVERS.map(([color, stripe], i) => shop.one(rack, (to) => {
    to.ball(color, [0.72, 0.36, 0.62], [0, 0.17, 0], { sides: 10 });
    for (const x of SIDES) { for (const z of SIDES) to.ball(color, [0.16, 0.13, 0.16], [x * 0.28, 0.16, z * 0.22], { sides: 6, bare: true }); to.slab(stripe, [0.06, 0.3, 0.54], [x * 0.12, 0.18, 0], { bare: true }); }
  }, [((i % 3) - 1) * 0.7, i < 3 ? 0.47 : 1.19, 0.06]));
  return {
    size: [2.8, 2.2, 1.2],
    move: ({ t, flying }) => {
      pillows.forEach((pillow, i) => {
        const settles = 1 + Math.sin(t * roundsOf(4.6) + i * 1.9) * 0.035;
        const plumped = flying === undefined ? 0 : hop(flying + 5 - i * 0.22, 5, 0.5);
        pillow.scale.set(1 + plumped * 0.12, lerp(settles, 1.35, plumped), 1);
        pillow.position.y = (i < 3 ? 0.47 : 1.19) + plumped * 0.12;
      });
    },
  };
};
