/** What stands in the corners of the square: the lucky wheel, the cannon, the weather machine, the empty pedestal and the town bell. */
import * as THREE from "three";
import { shade } from "../drawing/colors.ts";
import { clamp, lerp, noise, smooth } from "../drawing/geometry.ts";
import { bulb, CREAM, hop, lit, NAVY, PINK, popped, RED, SIDES, stopwatch, TAU, TEAL, unlit, YELLOW, type Make } from "./amusement.ts";
import { roundsOf } from "./ambience.ts";
import type { Pair } from "./carving.ts";
import { BRASS, IRON, STONE, WOOD } from "./houses.ts";
import { layFlower } from "./keepsakes.ts";

const [SLICES, RADIUS, HUB] = [8, 0.82, 1.42];
/** It slows down for as long as anybody can bear, and stops on MAYBE like every time. */
export const luckyWheel: Make = (shop, root) => {
  shop.one(root, (to) => {
    for (const x of SIDES) to.crate(RED, [0.13, 2.3, 0.13], [x * 0.42, 1.1, -0.2], { turn: [0, 0, x * 0.22] }).crate(NAVY, [0.2, 0.14, 0.95], [x * 0.66, 0.07, -0.14]);
    to.crate(NAVY, [1.3, 0.1, 0.12], [0, 0.42, -0.2]).crate(YELLOW, [2.02, 0.44, 0.1], [0, 2.62, -0.1]).tube(BRASS, [0.09, 0.09, 0.36], [0, HUB, -0.08], { turn: [Math.PI / 2, 0, 0], sides: 8 });
    for (const x of SIDES) to.crate(RED, [0.1, 0.5, 0.08], [x * 0.17, 2.3, -0.16]);
  });
  const sign = shop.poster(root, "maybe", [1.86, 0.345], [0, 2.62, -0.04]);
  const colors = [RED, CREAM, TEAL, YELLOW, PINK, CREAM, NAVY, YELLOW];
  const wheel = shop.one(root, (to) => {
    to.tube(BRASS, [RADIUS + 0.07, RADIUS + 0.07, 0.1], [0, 0, -0.03], { turn: [Math.PI / 2, 0, 0], sides: 20 });
    for (const [i, color] of colors.entries()) {
      const middle = ((i + 0.5) / SLICES) * TAU;
      to.put(new THREE.CircleGeometry(RADIUS, 3, (i / SLICES) * TAU, TAU / SLICES), color, [0, 0, 0.03], { bare: true }).ball(BRASS, [0.09, 0.09, 0.1], [Math.cos((i / SLICES) * TAU) * RADIUS, Math.sin((i / SLICES) * TAU) * RADIUS, 0.05], { sides: 5, bare: true });
      to.put(new THREE.CircleGeometry(0.1, 5), i % 2 ? RED : "#fffaf0", [Math.cos(middle) * 0.55, Math.sin(middle) * 0.55, 0.04], { bare: true });
    }
    to.ball(YELLOW, [0.26, 0.26, 0.16], [0, 0, 0.06], { sides: 9 });
  }, [0, HUB, 0.05]);
  const pointer = shop.one(root, (to) => { to.sawn(RED, [[-0.12, 0.14], [0.12, 0.14], [0, -0.2]], 0.08); }, [0, HUB + RADIUS + 0.12, 0.17]);
  const bulbs = shop.several(root, 7, (to) => bulb(to, [0, 0, 0], 0.11));
  bulbs.forEach((one, i) => one.position.set((i - 3) * 0.3, 2.88, -0.08));
  const halo = shop.glow(root, 2.2, [0, 0.07, 0.5]);
  const [SETS_OFF, SLOWS_FOR, ROUNDS] = [1.5, 4, 5];
  let [angle, from] = [0, 0];
  return {
    size: [2, 2.9, 1.1],
    move: ({ t, used, flying, eased }) => {
      unlit(sign);
      const k = flying === undefined ? 0 : clamp((flying - SETS_OFF) / SLOWS_FOR);
      if (k === 0) { from = angle; angle += (Math.sin(t * roundsOf(7)) * 0.05 - (angle % TAU)) * eased * (used === undefined ? 0.02 : 0); }
      else angle = from - (1 - (1 - k) ** 2.6) * (ROUNDS + 1 / 16) * TAU;
      wheel.rotation.z = angle;
      const speed = k > 0 && k < 1 ? (1 - k) ** 1.6 : 0;
      pointer.rotation.z = speed ? 0.45 * Math.abs(Math.sin(angle * SLICES / 2)) : pointer.rotation.z * (1 - eased * 0.5);
      const isWon = k === 1 && used !== undefined;
      bulbs.forEach((one, i) => lit(one, (isWon ? Math.floor(t * 6 + i) % 2 : Math.floor(t * (used === undefined ? 1.6 : 7)) % 7 === i) ? 1.35 : 0.55));
      lit(halo, 0.5);
    },
  };
};

/** Points straight up, so whoever goes in comes out where they were. */
export const cannon: Make = (shop, root) => {
  shop.one(root, (to) => {
    to.crate(WOOD, [1.36, 0.2, 1.1], [0, 0.22, 0]).crate("#d9b98a", [0.62, 0.16, 0.36], [0, 0.08, 0.78]);
    for (const x of SIDES) {
      to.crate(WOOD, [0.13, 0.66, 0.62], [x * 0.66, 0.52, 0]);
      to.tube(RED, [0.4, 0.4, 0.12], [x * 0.82, 0.4, 0], { turn: [0, 0, Math.PI / 2], sides: 14 }).tube(CREAM, [0.28, 0.28, 0.13], [x * 0.825, 0.4, 0], { turn: [0, 0, Math.PI / 2], sides: 12, bare: true }).tube(YELLOW, [0.1, 0.1, 0.18], [x * 0.83, 0.4, 0], { turn: [0, 0, Math.PI / 2], sides: 8 });
      for (const turn of [0, Math.PI / 2]) to.slab(RED, [0.14, 0.56, 0.07], [x * 0.825, 0.4, 0], { turn: [turn + Math.PI / 4, 0, 0], bare: true });
    }
  });
  const barrel = shop.one(root, (to) => {
    to.turned(NAVY, [[0, 0], [0.42, 0.04], [0.58, 0.26], [0.56, 0.5], [0.5, 0.9], [0.52, 1.02], [0.6, 1.06], [0.6, 1.2], [0.47, 1.2], [0.42, 0.9], [0.42, 0.42]], [0, 0, 0], { sides: 16 });
    to.ring(YELLOW, [0.55, 0.045], [0, 0.5, 0], { turn: [Math.PI / 2, 0, 0], sides: 16 }).put(new THREE.CircleGeometry(0.42, 14).rotateX(-Math.PI / 2), "#231f38", [0, 0.44, 0], { bare: true });
    for (const [x, y, size] of [[-0.24, 0.76, 0.1], [0.02, 0.68, 0.14], [0.26, 0.8, 0.09]] as const) to.sawn(YELLOW, [[0, size], [size * 0.32, size * 0.3], [size, 0], [size * 0.32, -size * 0.3], [0, -size], [-size * 0.32, -size * 0.3], [-size, 0], [-size * 0.32, size * 0.3]], 0.03, [x, y, Math.sqrt(0.54 ** 2 - x * x)], { turn: [0.06, x * 1.9, 0], bare: true });
  }, [0, 0.16, 0]);
  const fuse = shop.one(barrel, (to) => { to.bent("#e9d6b0", [[0.5, 0.3, 0.2], [0.72, 0.42, 0.28], [0.74, 0.6, 0.3], [0.86, 0.68, 0.32]], 0.024, { segments: 6, sides: 5 }); });
  const spark = shop.one(barrel, (to) => bulb(to, [0, 0, 0], 0.17));
  const halo = shop.glow(root, 2, [0, 0.07, 0.4]);
  const puffs = shop.several(root, 3, (to) => { to.ball("#fffaf0", [0.3, 0.28, 0.3], [0, 0, 0], { sides: 7 }); });
  /** Whoever is higher than this has been fired. */
  const FIRED = 1;
  let [kick, highest] = [0, 0];
  const passes = stopwatch();
  return {
    size: [1.9, 1.5, 1.5],
    move: ({ t, used, flying, feet }) => {
      const high = feet.reduce((most, { x, y, z }) => (Math.abs(x) < 0.5 && Math.abs(z) < 0.5 ? Math.max(most, y) : most), 0);
      if (flying !== undefined && high > FIRED && highest <= FIRED) kick = 1;
      highest = high;
      kick = Math.max(0, kick - passes(t) * 1.6);
      const shakes = used !== undefined && flying !== undefined && high < FIRED ? 0.02 : 0;
      barrel.scale.set(1 + kick * 0.2, 1 - kick ** 2 * 0.36 + hop(t, 8.3, 0.4) * 0.05 * Number(used === undefined), 1 + kick * 0.2);
      barrel.position.x = Math.sin(t * 55) * shakes;
      fuse.visible = high < FIRED;
      spark.visible = fuse.visible && used !== undefined;
      spark.position.set(0.86, 0.68, 0.32);
      spark.scale.setScalar(0.8 + noise(Math.floor(t * 20)) * 0.9);
      lit(spark, 1.5);
      lit(halo, 0.5 + kick * 1.2);
      puffs.forEach((one, i) => {
        const [since, side] = [(t / 2.6 + i / 3) % 1, noise(i * 3.1) - 0.5];
        one.visible = used === undefined;
        one.position.set(side * 0.3 + Math.sin(since * 4 + i) * 0.08, 1.2 + since * 1.1, 0);
        one.scale.setScalar(Math.sin(since * Math.PI) * 0.8 + 1e-3);
      });
    },
  };
};

const DROPS = 5;
/** A boiler with a cloud of its own. What it does and what the hand on the dial says have never been the same thing. */
const FLOWERS = 5;
export const weatherMachine: Make = (shop, root) => {
  const boiler = shop.one(root, (to) => {
    to.turned(TEAL, [[0.5, 0], [0.62, 0.12], [0.66, 0.7], [0.6, 1.16], [0.4, 1.42], [0, 1.5]], [0, 0.26, 0], { sides: 14 });
    for (const y of [0.42, 1.2]) to.ring(BRASS, [y > 1 ? 0.65 : 0.64, 0.045], [0, y, 0], { turn: [Math.PI / 2, 0, 0], sides: 16 });
    for (const [x, z] of [[-0.42, 0.36], [0.42, 0.36], [0, -0.5]] as const) to.crate(IRON, [0.16, 0.36, 0.16], [x, 0.15, z]);
    to.bent(BRASS, [[-0.5, 1, 0], [-0.95, 1, 0], [-0.98, 1.4, 0], [-0.96, 1.72, 0]], 0.1, { segments: 9, sides: 8 }).turned(YELLOW, [[0.1, 0], [0.14, 0.12], [0.34, 0.5], [0.3, 0.5], [0.1, 0.12]], [-0.96, 1.66, 0], { sides: 12 });
    to.crate(BRASS, [0.2, 0.22, 0.26], [0.68, 0.72, 0.1]).tube(CREAM, [0.4, 0.4, 0.09], [0, 0.95, 0.6], { turn: [Math.PI / 2, 0, 0], sides: 18 });
    for (const [i, color] of [RED, YELLOW, PINK].entries()) to.ball(color, [0.11, 0.11, 0.08], [(i - 1) * 0.2, 0.44, 0.63 - Math.abs(i - 1) * 0.03], { sides: 6 });
    to.tube(IRON, [0.035, 0.035, 0.5], [0.12, 1.9, -0.05], { sides: 6 });
  });
  const dial = shop.poster(boiler, "dial", [0.62, 0.62], [0, 0.64, 0.655], Array.from({ length: 18 }, (_, i): Pair => [Math.cos((i / 18) * TAU) * 0.29, 0.31 + Math.sin((i / 18) * TAU) * 0.29]));
  const hand = shop.one(boiler, (to) => { to.sawn(IRON, [[-0.035, -0.06], [0.035, -0.06], [0, 0.27]], 0.03).ball(RED, [0.09, 0.09, 0.05], [0, 0, 0.015], { sides: 7, bare: true }); }, [0, 0.95, 0.68]);
  const lever = shop.one(boiler, (to) => { to.tube(IRON, [0.035, 0.035, 0.62], [0, 0.31, 0], { sides: 6 }).ball(RED, [0.2, 0.2, 0.2], [0, 0.66, 0], { sides: 9 }); }, [0.8, 0.76, 0.1]);
  const cloud = shop.one(root, (to) => { for (const [x, y, size] of [[-0.3, 0, 0.44], [0.02, 0.12, 0.58], [0.34, 0.01, 0.42]] as const) to.ball("#fffaf0", [size * 1.15, size, size], [x, y, 0], { sides: 8 }); }, [0.12, 2.4, -0.05]);
  const drops = shop.several(root, DROPS, (to) => { to.ball("#7cc4ea", [0.06, 0.13, 0.06], [0, 0, 0], { sides: 5, bare: true }); });
  const puffs = shop.several(root, 4, (to) => { to.ball("#fffaf0", [0.34, 0.32, 0.34], [0, 0, 0], { sides: 7 }); });
  const halo = shop.glow(root, 2.1, [0, 0.07, 0.5]);
  /** Since the small one had to go. */
  const flowers = shop.several(root, FLOWERS, (to) => layFlower(to));
  flowers.forEach((one, i) => one.position.set((i / (FLOWERS - 1) - 0.5) * 2.1, 0, 0.86 + noise(i * 3.1) * 0.24));
  const PULLED = 1.4;
  let [down, needle] = [0, 0];
  return {
    size: [2.4, 2.8, 1.5],
    move: ({ t, used, flying, eased, helped }) => {
      flowers.forEach((one, i) => { one.visible = helped !== undefined; one.rotation.z = Math.sin(t * roundsOf(3.4) + i) * 0.1; });
      const isOn = used !== undefined && used > PULLED;
      unlit(dial);
      lit(halo, isOn ? 1.1 : 0.55);
      down += (Number(isOn) - down) * eased * 0.6;
      lever.rotation.set(0, 0, lerp(0.35, -1.5, down));
      needle += ((flying !== undefined && isOn ? needle + 1.6 : Math.floor(t / 3.1) * 2.3 % TAU) - needle) * (flying !== undefined && isOn ? 0.3 : eased * 0.5);
      hand.rotation.z = -needle;
      const hums = flying !== undefined && isOn ? 1 : 0;
      boiler.rotation.z = Math.sin(t * 38) * 0.018 * hums;
      boiler.scale.set(1 + Math.sin(t * 17) * 0.035 * hums, 1 - Math.sin(t * 17) * 0.045 * hums - hop(t, 4.3, 0.6) * 0.025, 1 + Math.sin(t * 17) * 0.035 * hums);
      cloud.position.y = 2.4 + Math.sin(t * roundsOf(4)) * 0.05 + hums * 0.12;
      cloud.scale.setScalar(1 + hums * (0.18 + Math.sin(t * 9) * 0.06));
      cloud.tint.set("#ffffff");
      drops.forEach((one, i) => { const k = (t * 0.9 + noise(i * 4.7)) % 1; one.visible = t > 0; one.position.set(0.12 + (i / (DROPS - 1) - 0.5) * 0.74, lerp(2.2, 1.72, k), 0.1); one.scale.setScalar(k > 0.9 ? 0.3 : 1); });
      puffs.forEach((one, i) => {
        const k = (t / (hums ? 0.9 : 3.6) + i / 4) % 1;
        one.visible = Boolean(hums) || i === 0;
        one.position.set(-0.96 + Math.sin(k * 5 + i * 2) * 0.12, 2.1 + k * (hums ? 1.5 : 0.7), 0);
        one.scale.setScalar((0.35 + k) * (1 - k ** 3) * (hums ? 1.2 : 0.8) + 1e-3);
      });
    },
  };
};

/** For a statue that has gone out. A pigeon looks after it. */
export const pedestal: Make = (shop, root, place) => {
  const top = place.up!.height;
  shop.one(root, (to) => {
    to.crate(STONE, [1.7, 0.18, 1.5], [0, 0.09, 0]).crate(shade(STONE, 1.06), [1.4, 0.14, 1.2], [0, 0.25, 0]).crate(CREAM, [1.06, 0.5, 0.88], [0, 0.55, 0]).crate(shade(STONE, 1.06), [1.26, 0.12, 1.08], [0, top - 0.06, 0]);
    /** Where the last one stood. */
    for (const x of SIDES) to.put(new THREE.CircleGeometry(0.1, 8).rotateX(-Math.PI / 2), "#a59a88", [x * 0.13, top + 0.004, 0.06], { size: [1, 1, 1.7], bare: true });
    for (const x of SIDES) to.tube(BRASS, [0.045, 0.06, 0.66], [x * 0.98, 0.33, 0.72], { sides: 7 }).ball(BRASS, [0.14, 0.14, 0.14], [x * 0.98, 0.7, 0.72], { sides: 7 });
    to.bent(RED, [[-0.98, 0.62, 0.72], [-0.5, 0.42, 0.76], [0, 0.36, 0.78], [0.5, 0.42, 0.76], [0.98, 0.62, 0.72]], 0.035, { segments: 10, sides: 5 });
  });
  const plaque = shop.poster(root, "plaque", [0.86, 0.3], [0, 0.57, 0.45]);
  const pigeon = shop.one(root, (to) => {
    to.ball("#a9b2c4", [0.24, 0.24, 0.38], [0, 0.17, 0], { sides: 8 }).cone("#8791a6", [0.09, 0.24, 5], [0, 0.17, -0.25], { turn: [-1.6, 0, 0] }).ball("#7f9c9a", [0.17, 0.16, 0.17], [0, 0.29, 0.12], { sides: 7 }).ball("#a9b2c4", [0.18, 0.18, 0.18], [0, 0.39, 0.15], { sides: 8 }).cone(YELLOW, [0.035, 0.09, 5], [0, 0.38, 0.27], { turn: [Math.PI / 2, 0, 0], bare: true });
    for (const x of SIDES) to.ball(IRON, [0.035, 0.04, 0.03], [x * 0.075, 0.42, 0.19], { sides: 5, bare: true }).tube("#e2826a", [0.014, 0.014, 0.09], [x * 0.05, 0.04, 0.02], { sides: 4, bare: true });
  });
  const wings = SIDES.map((side) => shop.one(pigeon, (to) => { to.ball("#8791a6", [0.24, 0.05, 0.26], [side * 0.11, 0, 0], { sides: 7 }); }, [side * 0.1, 0.22, 0]));
  shop.glow(root, 2, [0, 0.07, 0.4]).tint.set("#ffc890").multiplyScalar(0.55);
  let away = 0;
  return {
    size: [2.1, 1.4, 1.6],
    move: ({ t, eased, feet }) => {
      unlit(plaque);
      const isTaken = feet.some(({ x, y, z }) => y > 0.4 && Math.hypot(x, z) < 0.7);
      away += (Number(isTaken) - away) * eased * 0.16;
      const [k, flaps] = [smooth(away), away > 0.02 && away < 0.96];
      const struts = hop(t, 3.7, 0.7);
      /** While somebody is up there it waits on the post next to them. */
      pigeon.position.set(lerp(0.08, 0.98, k), lerp(top, 0.76, k) + Math.sin(k * Math.PI) * 0.9 + struts * 0.03, lerp(0.05, 0.72, k));
      pigeon.rotation.set(struts * 0.16, lerp(0.7, -0.7, k) + Math.sin(t * roundsOf(5.2)) * 0.7, 0);
      wings.forEach((wing, i) => { wing.rotation.z = (i ? 1 : -1) * (flaps ? Math.sin(t * 40) * 0.9 : -1.2 + hop(t, 6.1, 0.5) * 0.9); });
    },
  };
};

/** Bells hang where one can reach them, or nobody would be to blame. */
export const townBell: Make = (shop, root) => {
  const [BEAM_UP, ROPE_ENDS] = [2.6, 0.98];
  shop.one(root, (to) => {
    for (const x of SIDES) to.crate(WOOD, [0.15, 2.7, 0.15], [x * 0.78, 1.35, 0]).crate(STONE, [0.36, 0.24, 0.5], [x * 0.78, 0.12, 0]).crate(WOOD, [0.1, 0.62, 0.1], [x * 0.58, BEAM_UP - 0.2, 0], { turn: [0, 0, x * 0.8] });
    to.crate(WOOD, [1.8, 0.15, 0.17], [0, BEAM_UP, 0]).sawn("#4b6a8c", [[-1.14, 0], [1.14, 0], [0, 0.62]], 0.84, [0, BEAM_UP + 0.14, 0]).crate(CREAM, [2.34, 0.09, 0.94], [0, BEAM_UP + 0.13, 0]).ball(BRASS, [0.17, 0.17, 0.17], [0, BEAM_UP + 0.8, 0], { sides: 8 });
  });
  const bell = shop.one(root, (to) => {
    to.tube(IRON, [0.05, 0.05, 0.22], [0, -0.08, 0], { sides: 6 }).turned(BRASS, [[0, -0.5], [0.26, -0.6], [0.4, -0.76], [0.46, -0.74], [0.36, -0.62], [0.28, -0.42], [0.24, -0.14], [0.14, -0.02], [0, 0]], [0, -0.14, 0], { sides: 14 }).ring(RED, [0.285, 0.03], [0, -0.55, 0], { turn: [Math.PI / 2, 0, 0], sides: 14, bare: true });
  }, [0, BEAM_UP, 0]);
  const clapper = shop.one(bell, (to) => { to.tube(IRON, [0.025, 0.025, 0.3], [0, -0.15, 0], { sides: 5 }).ball(IRON, [0.17, 0.17, 0.17], [0, -0.34, 0], { sides: 8 }); }, [0, -0.62, 0]);
  const KNOT = BEAM_UP - 1.05;
  const LONG = KNOT - ROPE_ENDS;
  const rope = shop.one(root, (to) => { to.tube("#e9d6b0", [0.028, 0.028, LONG], [0, -LONG / 2, 0], { sides: 5 }).tube(RED, [0.05, 0.05, 0.34], [0, -LONG + 0.26, 0], { sides: 7 }).ball("#e9d6b0", [0.13, 0.15, 0.13], [0, -LONG, 0], { sides: 6 }).cone("#e9d6b0", [0.08, 0.18, 6], [0, -LONG - 0.13, 0]); }, [0, KNOT, 0]);
  const strokes = shop.several(root, 6, (to) => { to.slab(YELLOW, [0.34, 0.07, 0.05], [0, 0, 0]); });
  shop.glow(root, 2, [0, 0.07, 0.3]).tint.set("#ffc890").multiplyScalar(0.7);
  /** As long as somebody takes for one pull. */
  const [PULL, RINGS_FOR] = [1.3, 5.2];
  let swing = 0;
  return {
    size: [2.2, 3.4, 1.3],
    move: ({ t, used, flying, eased }) => {
      const isRung = flying !== undefined && flying > 1 && flying < 1 + RINGS_FOR;
      swing += ((isRung ? 0.62 : used === undefined ? 0.05 : 0.12) - swing) * eased * 0.2;
      const beat = isRung ? ((flying - 1) / PULL) * TAU : t * roundsOf(2.6);
      bell.rotation.z = Math.sin(beat) * swing;
      clapper.rotation.z = -Math.sin(beat - 0.7) * swing * 1.5;
      rope.rotation.z = Math.sin(beat - 0.4) * swing * 0.12;
      rope.position.y = KNOT - (isRung ? Math.max(0, Math.sin(beat)) * 0.16 : 0);
      /** Comes out at both sides with every stroke. */
      const k = isRung ? ((flying - 1) / (PULL / 2)) % 1 : 1;
      strokes.forEach((one, i) => {
        const [side, angle] = [i % 2 ? 1 : -1, (Math.floor(i / 2) - 1) * 0.42];
        const out = 1.02 + popped(k) * 0.32;
        one.visible = k < 0.8;
        one.position.set(side * Math.cos(angle) * out, BEAM_UP - 0.5 + Math.sin(angle) * out, 0.3);
        one.rotation.z = side * angle;
        one.scale.set(1 - k * 0.7, 1, 1);
      });
    },
  };
};
