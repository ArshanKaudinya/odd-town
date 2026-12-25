/** What children of any age play with at the side of Main Street: the swings, the sandpit, the seesaw and the hopscotch. */
import * as THREE from "three";
import { clamp, lerp, noise, smooth } from "../../render/src/geometry.ts";
import { CREAM, hop, NAVY, PINK, RED, SIDES, stopwatch, TAU, TEAL, unlit, YELLOW, type Make } from "./amusement.ts";
import { roundsOf } from "./ambience.ts";
import type { Carving, Pair, Triple } from "./carving.ts";
import { BRASS, DARK_WOOD, IRON, LEAF, LIGHT_LEAF, WOOD } from "./houses.ts";
import type { Poster } from "./posters.ts";

const [BEAM, SEAT, APART] = [2.24, 0.5, 0.8];
const ROPE = BEAM - SEAT;
const layBear = (to: Carving) => {
  const [fur, pale] = ["#b57a45", "#ecc995"];
  to.ball(fur, [0.42, 0.46, 0.36], [0, 0.25, 0], { sides: 9 }).ball(pale, [0.27, 0.3, 0.12], [0, 0.24, 0.14], { sides: 7, bare: true }).ball(fur, [0.42, 0.38, 0.37], [0, 0.62, 0.02], { sides: 10 }).ball(pale, [0.2, 0.15, 0.13], [0, 0.56, 0.18], { sides: 7, bare: true }).ball(IRON, [0.08, 0.06, 0.05], [0, 0.6, 0.245], { sides: 5, bare: true });
  for (const x of SIDES) {
    to.ball(fur, [0.16, 0.16, 0.1], [x * 0.17, 0.8, 0], { sides: 7 }).ball(IRON, [0.045, 0.055, 0.03], [x * 0.09, 0.67, 0.18], { sides: 5, bare: true }).ball(fur, [0.17, 0.17, 0.34], [x * 0.13, 0.1, 0.24], { sides: 7 }).ball(pale, [0.12, 0.12, 0.04], [x * 0.13, 0.1, 0.405], { sides: 6, bare: true });
    to.bent(fur, [[x * 0.17, 0.4, 0.02], [x * 0.27, 0.5, 0.04], [x * 0.29, 0.62, 0.02]], 0.055, { segments: 4, sides: 6 });
  }
  to.sawn(RED, [[0, 0], [0.14, 0.08], [0.14, -0.08]], 0.05, [0, 0.43, 0.18]).sawn(RED, [[0, 0], [-0.14, 0.08], [-0.14, -0.08]], 0.05, [0, 0.43, 0.18]);
};
/** Two seats. Whoever sits on the free one takes it along, and the bear on the other goes higher than anybody. */
export const swings: Make = (shop, root) => {
  shop.one(root, (to) => {
    for (const x of SIDES) {
      for (const z of SIDES) {
        const [foot, top] = [new THREE.Vector3(x * 1.62, 0, z * 0.62), new THREE.Vector3(x * 1.45, BEAM + 0.05, 0)];
        const lean = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), top.clone().sub(foot).normalize()));
        const along = (from: number, until: number): Triple => foot.clone().lerp(top, (from + until) / 2).toArray();
        for (let i = 0; i < 4; i++) to.tube(i % 2 ? CREAM : RED, [0.058, 0.058, foot.distanceTo(top) / 4], along(i / 4, (i + 1) / 4), { turn: [lean.x, lean.y, lean.z], sides: 7 });
      }
      to.tube(CREAM, [0.035, 0.035, 0.72], [x * 1.55, 0.92, 0], { turn: [Math.PI / 2, 0, 0], sides: 6, bare: true }).ball(YELLOW, [0.24, 0.24, 0.24], [x * 1.5, BEAM + 0.06, 0], { sides: 9 });
    }
    to.tube(RED, [0.075, 0.075, 3], [0, BEAM, 0], { turn: [0, 0, Math.PI / 2], sides: 8 });
    for (const x of SIDES) to.put(new THREE.CircleGeometry(0.42, 12).rotateX(-Math.PI / 2), "#cdb27c", [x * APART, 0.034, 0], { size: [1, 1, 1.35], bare: true });
  });
  const seats = [TEAL, YELLOW].map((color, i) => shop.one(root, (to) => {
    for (const x of SIDES) to.tube("#e9d6b0", [0.02, 0.02, ROPE], [x * 0.31, -ROPE / 2, 0], { sides: 5 }).ball(BRASS, [0.09, 0.09, 0.09], [x * 0.31, -0.02, 0], { sides: 6, bare: true });
    to.crate(color, [0.74, 0.07, 0.32], [0, -ROPE - 0.03, 0]);
  }, [i ? APART : -APART, BEAM, 0]));
  shop.one(seats[0]!, layBear, [0, -ROPE, 0]);
  shop.glow(root, 2.4, [0, 0.07, 0.2]).tint.set("#ffc890").multiplyScalar(0.6);
  /** Now and then the bear goes all the way round, and says nothing about it. */
  const [EVERY, GOES_ROUND_AT, FOR] = [8.4, 4.6, 1.5];
  const passes = stopwatch();
  let [high, phase, given] = [0.1, 0, 0];
  return {
    size: [3.4, 2.5, 1.2],
    move: ({ t, used, flying, eased, feet }) => {
      phase += passes(t) * (TAU / 2.3);
      high += ((used === undefined ? 0.1 : 0.95) - high) * eased * 0.12;
      const round = flying === undefined ? 0 : smooth(clamp(((flying % EVERY) - GOES_ROUND_AT) / FOR));
      seats[0]!.rotation.x = Math.sin(phase) * high - round * TAU;
      const rider = used === undefined ? undefined : feet.find(({ x, z }) => Math.abs(x - APART) < 0.5 && Math.abs(z) < 1.3);
      given += ((rider ? -Math.atan2(rider.z, ROPE) : Math.sin(phase * 0.8 + 1) * 0.05) - given) * (rider ? 1 : eased * 0.4);
      seats[1]!.rotation.x = given;
    },
  };
};

const CLODS = 7;
/** Everybody digs at the cross, and so did whoever put it there. */
export const sandpit: Make = (shop, root, place) => {
  const SAND = place.up!.height;
  const CROSS: Pair = [0.3, 0.22];
  shop.one(root, (to) => {
    for (let i = 0; i < 6; i++) to.within([0, 0, 0], [0, (i / 6) * TAU, 0]).crate(i % 2 ? "#5fb4d8" : CREAM, [1.18, 0.24, 0.15], [0, 0.12, 0.96]).ball(YELLOW, [0.2, 0.14, 0.2], [0.58, 0.26, 0.98], { sides: 7 });
    to.turned("#f2d79a", [[1.02, SAND - 0.03], [0.62, SAND + 0.02], [0, SAND + 0.04]], [0, 0, 0], { sides: 12 }).ball("#eac983", [0.7, 0.24, 0.5], [0.55, SAND, -0.42], { sides: 8 });
    to.slab(DARK_WOOD, [0.07, 0.7, 0.06], [0.62, 0.46, -0.46], { turn: [0, 0, -0.08] }).crate(WOOD, [0.68, 0.42, 0.06], [0.64, 0.8, -0.44], { turn: [0, 0, -0.08] });
    to.turned(RED, [[0.12, 0], [0.17, 0.26], [0.14, 0.26], [0, 0.05]], [-0.72, SAND, -0.12], { sides: 9 }).bent(CREAM, [[-0.88, SAND + 0.24, -0.12], [-0.72, SAND + 0.42, -0.12], [-0.56, SAND + 0.24, -0.12]], 0.018, { segments: 6, sides: 4, bare: true });
  });
  const sign = shop.poster(root, "no-digging", [0.62, 0.36], [0.64, 0.8, -0.405]);
  sign.rotation.z = -0.08;
  const cross = shop.one(root, (to) => { for (const side of SIDES) to.crate(RED, [0.72, 0.05, 0.17], [0, 0, 0], { turn: [0, side * (Math.PI / 4), 0] }); }, [CROSS[0], SAND + 0.07, CROSS[1]]);
  const hole = shop.one(root, (to) => { to.put(new THREE.CircleGeometry(0.36, 14).rotateX(-Math.PI / 2), "#a5814f", [0, 0, 0], { bare: true }).put(new THREE.CircleGeometry(0.25, 12).rotateX(-Math.PI / 2), "#6e5236", [0, 0.004, 0], { bare: true }); }, [CROSS[0], SAND + 0.075, CROSS[1]]);
  const castle = shop.one(root, (to) => {
    const sand = "#e6bf74";
    to.crate(sand, [0.36, 0.2, 0.26], [0, 0.1, 0]);
    for (const x of SIDES) to.turned(sand, [[0.13, 0], [0.1, 0.32], [0.13, 0.32], [0.13, 0.39], [0, 0.39]], [x * 0.2, 0, 0.02], { sides: 8 });
    to.slab(DARK_WOOD, [0.02, 0.3, 0.02], [0.2, 0.5, 0.02], { bare: true }).sawn(PINK, [[0, 0], [0.18, -0.06], [0, -0.13]], 0.02, [0.21, 0.65, 0.02], { bare: true }).sawn("#a5814f", [[-0.05, 0], [0.05, 0], [0.05, 0.08], [0, 0.12], [-0.05, 0.08]], 0.01, [0, 0.01, 0.135], { bare: true });
  }, [-0.42, SAND, 0.5]);
  /** Something under the sand keeps an eye on the street. */
  const periscope = shop.one(root, (to) => { to.tube(TEAL, [0.055, 0.055, 0.5], [0, 0.05, 0], { sides: 8 }).tube(TEAL, [0.075, 0.075, 0.2], [0, 0.32, 0.05], { turn: [Math.PI / 2, 0, 0], sides: 9 }).tube("#d6f3f7", [0.055, 0.055, 0.02], [0, 0.32, 0.155], { turn: [Math.PI / 2, 0, 0], sides: 9, lit: true, bare: true }); }, [0.22, 0, 0.66]);
  const clods = shop.several(root, CLODS, (to) => { to.ball("#eac983", [0.15, 0.12, 0.14], [0, 0, 0], { sides: 5 }); });
  shop.glow(root, 1.8, [0, SAND + 0.05, 0]).tint.set("#ffc890").multiplyScalar(0.55);
  /** One spadeful, as long as a dig takes. */
  const [SPADEFUL, IN_THE_AIR, DUG_AFTER] = [1.5, 0.95, 5.2];
  let deep = 0;
  return {
    size: [2.2, 1.1, 2.1],
    move: ({ t, used, flying, eased }) => {
      unlit(sign);
      deep += ((used === undefined ? 0 : 1) - deep) * eased * 0.14;
      hole.visible = deep > 0.02;
      hole.scale.setScalar(Math.max(1e-3, deep));
      cross.scale.setScalar(Math.max(1e-3, 1 - deep * 1.6));
      cross.visible = deep < 0.6;
      const looks = used === undefined ? smooth(clamp(((t % 13) - 7) / 0.5)) * (1 - smooth(clamp(((t % 13) - 11.4) / 0.4))) : 0;
      periscope.visible = looks > 0.01;
      periscope.position.y = lerp(-0.42, SAND, looks);
      periscope.rotation.y = Math.sin(t * roundsOf(3.2)) * 1.5;
      castle.scale.y = 1 + (flying === undefined ? 0 : Math.max(0, Math.sin((flying / SPADEFUL) * TAU)) * 0.1);
      clods.forEach((one, i) => {
        const k = flying === undefined || flying > DUG_AFTER ? -1 : ((flying - 1.6 - i * 0.045) % SPADEFUL) / IN_THE_AIR;
        one.visible = k > 0 && k < 1;
        const [across, along] = [lerp(-0.9, 0.5, noise(i * 2.7)), lerp(-0.7, 0.2, noise(i * 5.3))];
        one.position.set(CROSS[0] + across * k, SAND + 0.1 + Math.sin(k * Math.PI) * lerp(0.9, 1.5, noise(i)) - k * 0.1, CROSS[1] + along * k);
        one.rotation.set(k * 6, i, k * 4);
      });
    },
  };
};

const [HALF, MIDDLE, TIPS] = [0.98, 0.52, 0.42];
const layGoose = (to: Carving) => {
  const [feathers, orange] = ["#fffaf0", "#f0883a"];
  to.ball(feathers, [0.46, 0.42, 0.66], [0, 0.25, -0.04], { sides: 10 }).cone(feathers, [0.13, 0.28, 6], [0, 0.34, -0.38], { turn: [-1.05, 0, 0] }).bent(feathers, [[0, 0.32, 0.16], [0, 0.56, 0.27], [0, 0.78, 0.22]], 0.085, { segments: 6, sides: 8 }).ball(feathers, [0.25, 0.24, 0.28], [0, 0.86, 0.23], { sides: 9 }).cone(orange, [0.075, 0.24, 6], [0, 0.84, 0.43], { turn: [Math.PI / 2, 0, 0] })
    .ring("#8a5a43", [0.115, 0.03], [0, 0.9, 0.23], { turn: [0.25, 0, 0], sides: 12 }).bent(RED, [[0.09, 0.62, 0.2], [0, 0.58, 0.36], [-0.09, 0.62, 0.2], [0, 0.65, 0.12], [0.09, 0.62, 0.2]], 0.045, { segments: 10, sides: 5 });
  for (const x of SIDES) to.tube("#bfe6f2", [0.06, 0.06, 0.05], [x * 0.075, 0.9, 0.335], { turn: [Math.PI / 2, 0, 0], sides: 9 }).ball(IRON, [0.04, 0.05, 0.02], [x * 0.075, 0.9, 0.365], { sides: 5, bare: true }).ball(orange, [0.13, 0.05, 0.2], [x * 0.11, 0.03, 0.12], { sides: 6 });
};
/** The goose is heavier than it looks, until it takes off. */
export const seesaw: Make = (shop, root) => {
  shop.one(root, (to) => {
    to.sawn(NAVY, [[-0.34, 0], [0.34, 0], [0.09, MIDDLE - 0.05], [-0.09, MIDDLE - 0.05]], 0.34, [0, 0.02, 0]).tube(YELLOW, [0.085, 0.085, 0.5], [0, MIDDLE - 0.06, 0], { turn: [Math.PI / 2, 0, 0], sides: 9 });
    for (const x of SIDES) to.ring("#4b4356", [0.17, 0.06], [x * (HALF + 0.04), 0.05, 0], { turn: [Math.PI / 2, 0, 0], sides: 10 });
  });
  const plank = shop.one(root, (to) => {
    for (let i = 0; i < 6; i++) to.crate(i % 2 ? CREAM : RED, [0.405, 0.08, 0.32], [(i - 2.5) * 0.4, 0, 0]);
    for (const x of SIDES) to.tube(IRON, [0.022, 0.022, 0.44], [x * (HALF - 0.36), 0.23, 0], { turn: [Math.PI / 2, 0, 0], sides: 5, bare: true }).slab(IRON, [0.035, 0.24, 0.035], [x * (HALF - 0.36), 0.13, 0]).tube(YELLOW, [0.19, 0.19, 0.05], [x * HALF, 0.06, 0], { sides: 12 });
  }, [0, MIDDLE, 0]);
  const goose = shop.one(root, layGoose);
  const wings = SIDES.map((side) => shop.one(goose, (to) => { to.ball("#ece2d0", [0.34, 0.09, 0.42], [side * 0.15, 0, -0.03], { sides: 8 }); }, [side * 0.19, 0.34, -0.02]));
  shop.glow(root, 1.9, [0, 0.07, 0.1]).tint.set("#ffc890").multiplyScalar(0.6);
  /** It goes up, has a look round, and comes down on the end it left. */
  const [EVERY, TAKES_OFF, ALOFT, HIGH] = [4.4, 1.9, 1.45, 2.3];
  let [tilt, speed] = [-TIPS, 0];
  const passes = stopwatch();
  return {
    size: [2.6, 1.7, 0.9],
    move: ({ t, used, flying, eased }) => {
      const k = flying === undefined ? 0 : clamp(((flying % EVERY) - TAKES_OFF) / ALOFT);
      const isAloft = k > 0 && k < 1;
      const goal = used !== undefined && isAloft ? TIPS : -TIPS;
      const passed = passes(t);
      if (used === undefined && Math.abs(tilt - goal) < 0.01) tilt += (goal - tilt) * eased;
      else { speed += ((goal - tilt) * 90 - speed * 9) * passed; tilt = clamp(tilt + speed * passed, -TIPS, TIPS); if (Math.abs(tilt) >= TIPS) speed *= -0.25; }
      plank.rotation.z = tilt;
      const fidgets = used === undefined ? hop(t, 5.7, 0.5) : 0;
      const seat: Pair = [HALF * Math.cos(tilt), MIDDLE + 0.07 + HALF * Math.sin(tilt)];
      const up = Math.sin(k * Math.PI);
      goose.position.set(seat[0], isAloft ? Math.max(seat[1], MIDDLE - HALF * Math.sin(TIPS) + 0.07 + up ** 0.75 * HIGH) : seat[1] + fidgets * 0.07, 0);
      goose.rotation.set(isAloft ? -up * 0.25 : 0, -0.55 + Math.sin(t * roundsOf(6.1)) * 0.3, fidgets * 0.14 + (isAloft ? Math.sin(k * TAU * 2) * 0.16 : 0));
      wings.forEach((wing, i) => { wing.rotation.z = (i ? 1 : -1) * (isAloft ? 0.25 + Math.sin(t * 34) * 0.85 : -1.15 + fidgets * 0.8); });
    },
    /** From where the free end is when the goose has the other one. */
    givesAt: (x, z) => (Math.abs(x + HALF) < 0.45 && Math.abs(z) < 0.45 ? HALF * (Math.sin(TIPS) + Math.sin(tilt)) : 0),
  };
};

const BRIGHT = new THREE.Color("#fffbe8");
const [SQUARES, WIDE, DEEP] = [8, 1.5, 1.4];
const HOPS = ["hop-1", "hop-2", "hop-3", "hop-4", "hop-5", "hop-6", "hop-7", "hop-8"] as const satisfies readonly Poster[];
const squareAt = (i: number): Pair => { const angle = (i / SQUARES) * TAU; return [Math.sin(angle) * WIDE, -Math.cos(angle) * DEEP]; };
/** In a ring, so that the eight is next to the one again. A frog has been at it since spring, and whoever joins in is behind by then. */
export const hopscotch: Make = (shop, root) => {
  shop.one(root, (to) => {
    to.put(new THREE.RingGeometry(0.34, 0.4, 20).rotateX(-Math.PI / 2), CREAM, [0, 0.02, 0], { bare: true }).put(new THREE.CircleGeometry(0.16, 5).rotateX(-Math.PI / 2), YELLOW, [0, 0.02, 0], { bare: true });
    for (let i = 0; i < 5; i++) { const angle = (i / 5) * TAU; to.slab(YELLOW, [0.045, 0.005, 0.13], [Math.sin(angle) * 0.25, 0.02, Math.cos(angle) * 0.25], { turn: [0, angle, 0], bare: true }); }
    for (const [x, z, color] of [[-0.72, 0.5, PINK], [-0.62, 0.6, "#5fb4d8"], [0.7, -0.42, CREAM]] as const) to.tube(color, [0.03, 0.035, 0.2], [x, 0.04, z], { turn: [Math.PI / 2, 0, x * 3], sides: 6 });
  });
  const squares = HOPS.map((name, i) => {
    const [x, z] = squareAt(i);
    const square = shop.one(root, (to) => { to.slab(CREAM, [0.74, 0.012, 0.74], [0, 0, 0], { bare: true }); }, [x, 0.022, z]);
    const picture = shop.poster(square, name, [0.68, 0.68], [0, 0.012, 0]);
    picture.rotation.x = -Math.PI / 2;
    return { square, picture, x, z, glows: 0 };
  });
  const frog = shop.one(root, (to) => {
    to.ball(LEAF, [0.32, 0.22, 0.34], [0, 0.12, 0], { sides: 9 }).ball(LIGHT_LEAF, [0.24, 0.12, 0.2], [0, 0.09, 0.09], { sides: 7, bare: true }).slab(IRON, [0.16, 0.012, 0.01], [0, 0.14, 0.175], { bare: true });
    for (const x of SIDES) to.ball(LEAF, [0.12, 0.12, 0.12], [x * 0.09, 0.24, 0.07], { sides: 7 }).ball(CREAM, [0.075, 0.075, 0.04], [x * 0.09, 0.25, 0.12], { sides: 6, bare: true }).ball(IRON, [0.04, 0.05, 0.02], [x * 0.09, 0.25, 0.142], { sides: 5, bare: true }).ball(LEAF, [0.12, 0.13, 0.24], [x * 0.17, 0.07, -0.04], { sides: 7 });
  });
  shop.glow(root, 2.3, [0, 0.07, 0]).tint.set("#ffc890").multiplyScalar(0.5);
  /** Seconds from one square to the next, by itself and against somebody. Each leap takes less. */
  const [STROLLS, RACES, LEAP] = [1.9, 0.5, 0.42];
  return {
    size: [3.7, 0.3, 3.5],
    move: ({ t, used, eased, feet }) => {
      const every = used === undefined ? STROLLS : RACES;
      const [nth, k] = [Math.floor(t / every), smooth(clamp((t % every) / LEAP))];
      const [[ax, az], [bx, bz]] = [squareAt(nth % SQUARES), squareAt((nth + 1) % SQUARES)];
      const up = Math.sin(k * Math.PI);
      frog.position.set(lerp(ax, bx, k), 0.03 + up * 0.42, lerp(az, bz, k));
      frog.rotation.y = Math.atan2(bx - ax, bz - az);
      frog.scale.set(1 - up * 0.14, 1 + up * 0.24, 1 - up * 0.14);
      for (const one of squares) {
        const isTrodden = feet.some(({ x, y, z }) => y < 0.35 && Math.abs(x - one.x) < 0.42 && Math.abs(z - one.z) < 0.42) || (up < 0.2 && Math.hypot(frog.position.x - one.x, frog.position.z - one.z) < 0.3);
        one.glows += (Number(isTrodden) - one.glows) * Math.min(1, eased * (isTrodden ? 4 : 0.25));
        unlit(one.picture).lerp(BRIGHT, one.glows).multiplyScalar(1 + one.glows * 0.3);
        one.square.scale.set(1 + one.glows * 0.1, 1, 1 + one.glows * 0.1);
        one.square.position.y = 0.022 + one.glows * 0.02;
      }
    },
  };
};
