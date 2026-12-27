/** What has been left standing off the ends of Main Street. Each of these is an ordinary thing with one thing wrong. */
import * as THREE from "three";
import { shade } from "../drawing/colors.ts";
import { clamp, lerp, noise, smooth } from "../drawing/geometry.ts";
import { chanceFor } from "../src/chance.ts";
import { LENGTH, LOTS } from "../src/street.ts";
import { bulb, CREAM, hop, lit, NAVY, PINK, popped, RED, SIDES, TAU, TEAL, TREAD, YELLOW, type Feet, type Make } from "./amusement.ts";
import { dusk, roundsOf } from "./ambience.ts";
import type { Carving, Pair, Triple } from "./carving.ts";
import { BRASS, DARK_LEAF, DARK_WOOD, IRON, LEAF, LIGHT_LEAF, STONE, WOOD } from "./houses.ts";
import { SOCK_OUTLINE } from "./hidden-socks.ts";
import { GLOVE, layDark, layFlower, layGhost, layTinyGlove } from "./keepsakes.ts";
import type { Piece } from "./workshop.ts";

const HALF_TURN = Math.PI;
const PLUM = "#7f64a8";
const WARM = new THREE.Color("#ffc890");
/** A thing shrunk to nothing would still leave a dot of ink. */
const showAt = (piece: Piece, size: number) => { piece.visible = size > 0.04; piece.scale.setScalar(Math.max(size, 0.04)); };
/** The shorter way round from one yaw to another. */
const turnTo = (from: number, to: number) => { const by = (to - from) % TAU; return by > HALF_TURN ? by - TAU : by < -HALF_TURN ? by + TAU : by; };
const nearestOf = (feet: readonly Feet[], x: number, z: number) => { let best: Feet | undefined; for (const one of feet) if (!best || Math.hypot(one.x - x, one.z - z) < Math.hypot(best.x - x, best.z - z)) best = one; return best; };

const glove = (color: string) => (to: Carving) => { to.sawn(color, GLOVE, 0.08).crate(CREAM, [0.21, 0.08, 0.13], [0, 0.03, 0]); };
/** What is written on the shelves, for want of a better word. */
const LABELS: readonly (readonly Pair[])[] = [
  Array.from({ length: 10 }, (_, i): Pair => [Math.cos((i / 10) * TAU) * 0.055, Math.sin((i / 10) * TAU) * 0.055]), [[-0.065, -0.05], [0.065, -0.05], [0, 0.065]], [[-0.05, -0.05], [0.05, -0.05], [0.05, 0.05], [-0.05, 0.05]], [[0, -0.07], [0.05, 0], [0, 0.07], [-0.05, 0]],
  [[-0.1, -0.02], [0.1, -0.02], [0.1, 0.02], [-0.1, 0.02]], [[-0.02, -0.06], [0.02, -0.06], [0.02, -0.02], [0.06, -0.02], [0.06, 0.02], [0.02, 0.02], [0.02, 0.06], [-0.02, 0.06], [-0.02, 0.02], [-0.06, 0.02], [-0.06, -0.02], [-0.02, -0.02]], [[-0.07, -0.05], [0.07, -0.05], [0.07, 0.05], [0, -0.01], [-0.07, 0.05]], [[-0.08, 0.04], [0, -0.06], [0.08, 0.04], [0.04, 0.04], [0, -0.01], [-0.04, 0.04]],
];
export const lostProperty: Make = (shop, root) => {
  const [WALL, SHELVES] = ["#b9a0d8", [1.02, 1.56]] as const;
  shop.one(root, (to) => {
    to.crate(PLUM, [3.5, 0.92, 0.5], [0, 0.46, 0.42]).crate(CREAM, [3.72, 0.1, 0.72], [0, 0.97, 0.44]).slab(shade(PLUM, 0.62), [3.4, 2.3, 0.1], [0, 1.2, -0.66]);
    for (const x of SIDES) to.crate(WALL, [0.14, 2.4, 1.3], [x * 1.7, 1.2, -0.06]);
    for (const x of [-1.15, 0, 1.15]) to.crate(WALL, [0.92, 0.56, 0.06], [x, 0.46, 0.68], { bare: true });
    for (const [row, y] of SHELVES.entries()) {
      to.crate(CREAM, [3.26, 0.16, 0.42], [0, y, -0.4]);
      for (let i = 0; i < 4; i++) to.sawn(IRON, LABELS[row * 4 + i]!, 0.02, [(i - 1.5) * 0.8, y, -0.18], { bare: true });
    }
    for (const x of [-0.8, 0, 0.8]) to.slab(WALL, [0.07, 1.2, 0.36], [x, 1.62, -0.44], { bare: true });
    to.crate(YELLOW, [4, 0.14, 1.9], [0, 2.5, 0.04], { turn: [-0.1, 0, 0] });
    for (let i = 0; i < 8; i++) to.put(new THREE.CylinderGeometry(0.25, 0.25, 0.06, 7, 1, false, -HALF_TURN / 2, HALF_TURN), i % 2 ? CREAM : YELLOW, [(i - 3.5) * 0.5, 2.55, 1], { turn: [HALF_TURN / 2, 0, 0] });
    to.bent(CREAM, [[-1.62, 2.24, 0.5], [0, 2.08, 0.5], [1.62, 2.24, 0.5]], 0.014, { segments: 8, sides: 3, bare: true });
    to.turned(TEAL, [[0.15, 0], [0.19, 0.3], [0.15, 0.3], [0, 0.24]], [-1.4, 1.02, 0.5], { sides: 9 });
  });
  const colors = [RED, YELLOW, TEAL, PINK, NAVY] as const;
  /** On the shelves, on the counter, and hung up by their fingers. */
  const places: readonly (readonly [at: Triple, hangs: boolean])[] = [
    ...SHELVES.flatMap((y) => [-1.5, -0.5, 0.5, 1.5].map((i) => [[i * 0.8 + noise(i * 3 + y) * 0.1, y + 0.08, -0.36], false] as const)),
    ...[-0.72, -0.2, 0.52, 1.16].map((x, i) => [[x, 1.02, 0.42 + (i % 2) * 0.14], false] as const),
    ...[-1.05, -0.45, 0.2, 0.8, 1.35].map((x) => [[x, 2.24 - 0.155 * (1 - (x / 1.62) ** 2), 0.5], true] as const),
  ];
  const gloves = colors.flatMap((color, i) => {
    const own = places.filter((_, nth) => nth % colors.length === i);
    return shop.several(root, own.length, glove(color)).map((piece, k) => ({ piece, hangs: own[k]![1], seed: i * 1.7 + k * 2.9, at: piece.position.set(...own[k]![0]) }));
  });
  const largest = shop.one(root, (to) => { to.sawn(RED, GLOVE.map(([x, y]) => [x * 3.7, y * 3.7]), 0.3).crate(CREAM, [0.8, 0.3, 0.5], [0, 0.12, 0]); }, [1, 2.55, 0]);
  const umbrella = shop.one(root, (to) => { to.tube(DARK_WOOD, [0.022, 0.022, 1.2], [0, 0.5, 0], { sides: 5 }).cone(BRASS, [0.03, 0.12, 5], [0, 1.16, 0]); }, [-1.4, 1.1, 0.5]);
  const canopy = shop.one(umbrella, (to) => {
    for (let i = 0; i < 8; i++) to.put(new THREE.LatheGeometry([[0.72, -0.02], [0.5, 0.26], [0, 0.42]].map(([x, y]) => new THREE.Vector2(x, y)), 1, (i / 8) * TAU, TAU / 8), i % 2 ? NAVY : TEAL).put(new THREE.LatheGeometry([[0, 0.4], [0.72, -0.02]].map(([x, y]) => new THREE.Vector2(x, y)), 1, (i / 8) * TAU, TAU / 8), shade(TEAL, 0.7), [0, 0, 0], { bare: true });
  }, [0, 0.72, 0]);
  const lamps = shop.one(root, (to) => { for (const x of [-0.9, 0.9]) bulb(to, [x, 2.32, 0.1], 0.2); });
  shop.glow(root, 3, [0, 0.07, 1.2]).tint.copy(WARM).multiplyScalar(0.8);
  /** It works here since somebody helped it. */
  const ghost = shop.one(root, layGhost, [0.18, 0.72, 0.02]);
  const arm = shop.one(ghost, (to) => { to.ball("#fbfcff", [0.15, 0.34, 0.14], [0, 0.14, 0], { sides: 8 }); }, [0.24, 0.42, 0.06]);
  const label = shop.one(ghost, (to) => { to.crate(CREAM, [0.26, 0.15, 0.02], [0, 0, 0], { bevel: 0.008, bare: true }).slab(NAVY, [0.17, 0.02, 0.012], [0, 0.02, 0.012], { bare: true }).slab(NAVY, [0.11, 0.02, 0.012], [-0.02, -0.025, 0.012], { bare: true }); }, [-0.1, 0.24, 0.29]);
  let opened = 0;
  return {
    size: [3.9, 3.2, 1.7],
    move: ({ t, used, flying, eased, helped }) => {
      lit(lamps);
      for (const one of [ghost, arm]) one.visible = helped !== undefined;
      label.visible = helped === 0;
      ghost.position.y = 0.72 + Math.sin(t * roundsOf(3)) * 0.06;
      ghost.rotation.set(0, Math.sin(t * roundsOf(7)) * 0.35, Math.sin(t * roundsOf(3.7)) * 0.05);
      arm.rotation.z = -0.9 + hop(t, 5, 1.8) * (0.9 + Math.sin(t * 11) * 0.35);
      const cheers = flying === undefined ? 0 : smooth(flying / 0.6);
      for (const { piece, hangs, seed } of gloves) piece.rotation.z = (hangs ? HALF_TURN : 0) + Math.sin(t * roundsOf(2.6) + seed) * 0.1 + cheers * Math.sin(t * 7 + seed) * 0.28;
      largest.rotation.z = -0.12 + Math.sin(t * roundsOf(3.4)) * 0.16 + cheers * Math.sin(t * 6) * 0.2;
      opened += (Math.max(used === undefined ? 0 : 1, hop(t, 13, 1.6)) - opened) * eased * 0.6;
      canopy.scale.set(lerp(0.16, 1, opened), lerp(1.7, 1, opened), lerp(0.16, 1, opened));
      canopy.position.y = lerp(0.4, 0.72, opened);
      umbrella.rotation.set(0, t * roundsOf(9), 0.12);
    },
  };
};

const NIGHT_LIGHT: Triple = [-1.3, 0, 3.6];
/** The island has the lighthouse. This is the small one it keeps by the door, so that it is not alone at night. */
export const nightLight: Make = (shop, root) => {
  const small = shop.one(root, (to) => {
    to.tube(STONE, [0.24, 0.28, 0.1], [0, 0.05, 0], { sides: 10 });
    for (let i = 0; i < 4; i++) to.tube(i % 2 ? RED : CREAM, [0.165 - i * 0.012, 0.177 - i * 0.012, 0.15], [0, 0.175 + i * 0.15, 0], { sides: 10 });
    to.tube(IRON, [0.17, 0.13, 0.05], [0, 0.72, 0], { sides: 10 }).turned(RED, [[0.13, 0], [0, 0.14]], [0, 0.9, 0], { sides: 10 });
  }, NIGHT_LIGHT);
  const lamp = shop.one(small, (to) => { to.tube("#ffffff", [0.09, 0.09, 0.17], [0, 0.82, 0], { sides: 8, lit: true }); });
  const light = shop.glow(root, 1.9, [NIGHT_LIGHT[0], 0.07, NIGHT_LIGHT[2]]);
  /** Whoever it was afraid of sits next to it now, and somebody may have stayed with them. */
  const dark = shop.one(root, layDark, [NIGHT_LIGHT[0] + 0.72, 0, NIGHT_LIGHT[2] + 0.12]);
  const firefly = shop.one(root, (to) => { to.ball(NAVY, [0.14, 0.14, 0.14], [0, 0.07, 0.02], { sides: 8 }).ball("#dcf94e", [0.16, 0.18, 0.16], [0, -0.07, 0], { sides: 9, lit: true }); });
  return {
    size: [6.6, 13.4, 6.6],
    move: ({ t, helped }) => {
      const breath = 1 + Math.sin(t * roundsOf(4)) * 0.12;
      lit(lamp, breath);
      light.tint.copy(WARM).multiplyScalar(helped === undefined ? breath * 0.45 : breath * 1.15);
      light.scale.setScalar(helped === undefined ? 0.7 : 1.45);
      /** They lean on each other. */
      small.rotation.z = Math.sin(t * roundsOf(5)) * 0.02 - (helped === undefined ? 0 : 0.07);
      dark.visible = helped !== undefined;
      dark.rotation.set(0, Math.sin(t * roundsOf(9)) * 0.3, 0.06 + Math.sin(t * roundsOf(5)) * 0.03);
      dark.scale.setScalar(1).setY(1 + Math.sin(t * roundsOf(2.8)) * 0.04);
      firefly.visible = helped === 1;
      firefly.position.set(NIGHT_LIGHT[0] + 0.36 + Math.sin(t * 1.3) * 0.55, 1.25 + Math.sin(t * 2.1) * 0.14, NIGHT_LIGHT[2] + Math.cos(t * 1.3) * 0.35);
    },
  };
};

const [MOON, SINKS_IN] = [1.5, 0.2];
/** What is dark on it, how far to the side and up, and how wide. */
const CRATERS = [[-1.05, 0.5, 0.62], [0.95, 0.72, 0.5], [0.2, 1.02, 0.36], [1.15, -0.12, 0.7], [-1.35, -0.2, 0.42], [2.5, 0.3, 0.8], [-2.4, 0.5, 0.6], [0.72, -0.62, 0.36]] as const;
/** It works nights: from this much dusk on. */
const AT_WORK_FROM = 0.35;
export const spareMoon: Make = (shop, root) => {
  const [middle, eyes, pitch] = [MOON - SINKS_IN, 0.36, 0.1];
  shop.one(root, (to) => { to.turned("#86ab55", [[1.72, 0.01], [1.42, 0.13], [1.15, 0.2], [0.9, 0.04]], [0, 0, 0], { sides: 22, bare: true }); });
  const moon = new THREE.Object3D();
  moon.rotation.y = -0.42;
  root.add(moon);
  const at = (to: Carving, yaw: number, up: number) => to.within([0, middle, 0], [-up, yaw, 0]);
  const lay = (to: Carving, [face, dark]: readonly [string, string], by: number, isLit: boolean) => { to.ball(face, [MOON * 2 + by, MOON * 2 + by, MOON * 2 + by], [0, middle, 0], { sides: 24, lit: isLit, bare: isLit }); for (const [yaw, up, wide] of CRATERS) at(to, yaw, up).ball(dark, [wide, wide, 0.1], [0, 0, MOON - 0.01 + by / 2], { sides: 10, lit: isLit, bare: true }); };
  shop.one(moon, (to) => lay(to, ["#f6ecc8", "#dccb9c"], 0, false));
  const shining = shop.one(moon, (to) => lay(to, ["#fff4cc", "#f3dfa6"], 0.02, true));
  const ink = "#4b3f63";
  shop.one(moon, (to) => { for (const side of SIDES) at(to, side * 0.62, -0.14).ball("#f0a8a0", [0.34, 0.22, 0.06], [0, 0, MOON], { sides: 9, bare: true }); });
  const asleep = SIDES.map((side) => shop.one(moon, (to) => { const lid = at(to, side * eyes, pitch); lid.ring(ink, [0.19, 0.032, HALF_TURN], [0, 0.03, MOON + 0.02], { turn: [0, 0, HALF_TURN], sides: 9, bare: true }); for (const i of [-1, 0, 1]) lid.slab(ink, [0.026, 0.1, 0.03], [i * 0.13, -0.2 + Math.abs(i) * 0.05, MOON + 0.02], { turn: [0, 0, i * 0.5], bare: true }); }));
  const awake = shop.one(moon, (to) => { at(to, -eyes, pitch).ball("#fffdf6", [0.36, 0.38, 0.1], [0, 0, MOON], { sides: 12 }).ball(ink, [0.19, 0.21, 0.08], [-0.05, -0.02, MOON + 0.04], { sides: 9, bare: true }); });
  const mouth = shop.one(moon, (to) => { to.ball(ink, [0.2, 0.2, 0.06], [0, 0, 0], { sides: 9, bare: true }); }, [0, middle - 0.32, MOON - 0.02]);
  /** It came down without its slippers. */
  const laySole = (side: number, color: string, isLit: boolean) => (to: Carving) => { const by = isLit ? 0.012 : 0; to.ball(color, [0.36 + by, 0.42 + by, 0.24 + by], [0, 0.2, 0], { sides: 9, lit: isLit, bare: isLit }); for (let i = 0; i < 4; i++) to.ball(color, [0.11 - i * 0.012 + by, 0.11 + by, 0.12 + by], [side * (0.13 - i * 0.09), 0.42 - i * 0.025, 0.02], { sides: 6, lit: isLit, bare: isLit }); };
  const soles = SIDES.map((side) => shop.one(moon, laySole(side, "#f6ecc8", false), [side * 0.42, 0, MOON - 0.12]));
  const alight = [shining, ...SIDES.map((side, i) => shop.one(soles[i]!, laySole(side, "#fff4cc", true)))];
  const light = shop.glow(root, 6.4, [0, 0.07, 0.4]);
  /** For its lie-in. */
  const nightcap = shop.one(moon, (to) => { to.turned(RED, [[0.92, 0], [0.96, 0.1], [0.62, 0.5], [0.26, 0.95], [0, 1.12]], [0, 0, 0], { sides: 18 }).ring(CREAM, [0.9, 0.12], [0, 0.04, 0], { turn: [HALF_TURN / 2, 0, 0], sides: 20 }).ball(CREAM, [0.36, 0.36, 0.36], [0, 1.16, 0], { sides: 9 }); }, [0.42, middle + MOON - 0.52, 0.05]);
  nightcap.rotation.z = -0.36;
  let up = 0;
  light.tint.set("#fff0b8").multiplyScalar(0.95);
  return {
    size: [3, 2.9, 3],
    move: ({ t, used, flying, eased, helped }) => {
      const breath = Math.sin(t * roundsOf(5.2));
      nightcap.visible = helped === 0;
      /** One metre, and four centimetres now and then. */
      up += (Number(helped === 1) - up) * eased * 0.15;
      moon.position.y = up * (1 + breath * 0.04);
      moon.rotation.z = up * Math.sin(t * roundsOf(8)) * 0.05;
      light.scale.setScalar(1 - up * 0.2);
      moon.scale.set(1 - breath * 0.012, 1 + breath * 0.02, 1 - breath * 0.012);
      const peeps = used !== undefined && (flying === undefined || flying % 5 > 0.8);
      for (const one of alight) { one.visible = dusk.value > AT_WORK_FROM; one.tint.setScalar(0.96 + breath * 0.04); }
      awake.visible = peeps;
      asleep[0]!.visible = !peeps;
      mouth.scale.set(0.75 - breath * 0.2, peeps ? 0.35 : 0.75 + breath * 0.3, 1);
      soles.forEach((sole, i) => { sole.rotation.z = SIDES[i]! * (-0.16 + hop(t + i * 0.25, 4.7, 0.5) * 0.35); });
    },
  };
};

/** Every one of them says what the one before has said: when, how high up and how large. */
const HORNS = [{ after: 0.9, y: 1.95, size: 1 }, { after: 2.3, y: 3.28, size: 0.52 }, { after: 3.4, y: 3.98, size: 0.27 }] as const;
const [SAYS_AGAIN, RINGS, RING_LASTS] = [6.5, 3, 1.5];
export const echoHorn: Make = (shop, root) => {
  shop.one(root, (to) => {
    to.tube(STONE, [0.8, 0.88, 0.16], [0, 0.08, 0], { sides: 12 }).tube(shade(STONE, 1.08), [0.52, 0.58, 0.14], [0, 0.22, 0], { sides: 12 }).turned(NAVY, [[0.24, 0.28], [0.12, 0.5], [0.09, 1.5], [0.07, 4.1], [0, 4.15]], [0, 0, 0], { sides: 9 });
    for (const { y, size } of HORNS) to.crate(NAVY, [0.34 * size + 0.08, 0.2 * size + 0.06, 0.34 * size + 0.08], [0, y - 0.2 * size, 0]);
  });
  const horns = HORNS.map(({ y }) => {
    const horn = shop.one(root, (to) => {
      const along: Triple = [HALF_TURN / 2, 0, 0];
      to.turned(BRASS, [[0.2, -1.4], [0.22, -1.32], [0.11, -1.2], [0.13, -0.6], [0.21, 0], [0.4, 0.6], [0.76, 1.02], [1.16, 1.22], [1.22, 1.3], [1.12, 1.31]], [0, 0, 0], { turn: along, sides: 20 }).turned("#8a5426", [[1.14, 1.3], [0.7, 1.05], [0.32, 0.6], [0, 0.35]], [0, 0, 0], { turn: along, sides: 20, bare: true })
        .ring("#ffdf7e", [0.42, 0.04], [0, 0, 0.6], { sides: 16, bare: true }).tube(IRON, [0.16, 0.2, 0.02], [0, 0, -1.4], { turn: along, sides: 10, bare: true });
    }, [0, y, 0]);
    horn.rotation.set(-0.14, 1.95, 0, "YXZ");
    return { horn, rings: shop.several(horn, RINGS, (to) => { to.ring("#fff6d8", [1, 0.045], [0, 0, 0], { sides: 22, lit: true, bare: true }); }) };
  });
  /** Hung out to be said. */
  const sock = shop.one(root, (to) => { to.within([0, 0, 0], [0, 0, 0], [0.75, 0.75, 0.75]).sawn(PINK, SOCK_OUTLINE.map(([x, y]): Pair => [x, y - 0.85]), 0.16).crate(CREAM, [0.38, 0.14, 0.22], [-0.01, -0.06, 0], { bevel: 0.03 }); }, [0.5, 1.12, 0.92]);
  return {
    size: [2.6, 3.2, 2.6],
    move: ({ t, flying, helped }) => {
      sock.visible = helped !== undefined;
      sock.rotation.set(0, 0.5, Math.sin(t * roundsOf(3)) * 0.18 + (flying === undefined ? 0 : Math.sin(t * 9) * 0.3));
      horns.forEach(({ horn, rings }, i) => {
        const { after, size } = HORNS[i]!;
        const since = flying === undefined ? -1 : (flying % SAYS_AGAIN) - after;
        const swell = since > 0 && since < 0.7 ? Math.sin((since / 0.7) * HALF_TURN) : 0;
        horn.scale.set(1 + swell * 0.14, 1 + swell * 0.14, 1 - swell * 0.1).multiplyScalar(size);
        horn.rotation.y = 1.95 + Math.sin(t * roundsOf(7) - i * 0.7) * 0.05;
        rings.forEach((ring, nth) => {
          const k = (since - nth * 0.28) / RING_LASTS;
          ring.visible = k > 0 && k < 1;
          if (!ring.visible) return;
          ring.position.z = 1.35 + k * 3.1;
          ring.scale.setScalar(0.75 + k * 0.7).setZ(1 - k * 0.7);
          ring.tint.setScalar(lerp(1.05, 0.8, k));
        });
      });
    },
  };
};

/** One metre of the town is so much of the smaller one, and houses are made a little taller than they are, as on every model. */
const [SMALLER, TALLER, TABLE] = [0.052, 1.35, 0.86];
const inModel = (x: number) => (x - LENGTH / 2) * SMALLER;
/** Where the smaller one stands in the smaller one, and in front of it whoever looks at the smaller one. */
const [SMALLEST, ONLOOKERS]: readonly [Pair, number] = [[1.94, -0.28], 3];
/** How many of those they helped have met in it, and where. */
const [MET, MEETS]: readonly [number, Pair] = [8, [0.35, 0.5]];
export const modelTown: Make = (shop, root) => {
  shop.one(root, (to) => { for (const x of SIDES) for (const z of SIDES) to.crate(WOOD, [0.2, TABLE - 0.02 - z * 0.12, 0.2], [x * 1.9, (TABLE - z * 0.12) / 2, z * 0.8]); to.crate(DARK_WOOD, [3.7, 0.12, 0.1], [0, 0.42, 0.8]); });
  const top = new THREE.Object3D();
  top.position.y = TABLE;
  top.rotation.x = 0.15;
  root.add(top);
  shop.one(top, (to) => {
    const [ground, road] = [0.09, 0.1];
    const lie = (color: string, [w, d]: Pair, [x, y, z]: Triple) => to.slab(color, [w, 0.02, d], [x, y, z], { bare: true });
    to.crate(WOOD, [4.5, 0.16, 2.16], [0, 0, 0]);
    lie("#a3c566", [4.3, 1.4], [0, ground, -0.28]); lie("#f0dcaa", [4.3, 0.24], [0, ground, 0.52]); lie("#4fb0c4", [4.3, 0.36], [0, ground, 0.82]);
    lie("#dcc8a0", [3.66, 0.3], [-0.02, road, 0.08]);
    to.tube("#ece0c6", [0.24, 0.24, 0.02], [-1.94, road, 0.02], { sides: 14, bare: true }).tube("#8fd0e0", [0.08, 0.1, 0.05], [-1.94, 0.13, 0.02], { sides: 9 });
    for (const { x, width, height, wall, roof } of LOTS) {
      const [w, h] = [width * SMALLER * 0.98, height * SMALLER * TALLER];
      to.slab(wall, [w, h, 0.2], [inModel(x), 0.1 + h / 2, -0.24]).sawn(roof, [[-w * 0.6, 0], [w * 0.6, 0], [0, w * 0.55]], 0.25, [inModel(x), 0.1 + h, -0.24]);
      to.slab(DARK_WOOD, [0.045, 0.08, 0.01], [inModel(x) + w * 0.24, 0.14, -0.135], { bare: true });
    }
    for (const [x, z, size] of [[-1.5, -0.74, 0.62], [-0.5, -0.8, 0.8], [0.7, -0.76, 0.7], [1.6, -0.8, 0.5]] as const) to.put(new THREE.SphereGeometry(0.5, 10, 4, 0, TAU, 0, HALF_TURN / 2), "#86ab55", [x, 0.09, z], { size: [size, size * 0.66, 0.42] });
    for (const x of [-1.1, -0.15, 0.32, 1.1]) to.cone(DARK_LEAF, [0.07, 0.24, 6], [x, 0.21, -0.56]);
    to.slab(WOOD, [0.09, 0.03, 0.36], [inModel(49), 0.12, 0.66]);
    for (let i = 0; i < 4; i++) to.tube(i % 2 ? RED : CREAM, [0.062 - i * 0.006, 0.068 - i * 0.006, 0.1], [2.02, 0.15 + i * 0.1, 0.22], { sides: 8 });
    to.cone(RED, [0.07, 0.08, 8], [2.02, 0.59, 0.22]);
    const smallest = to.within([SMALLEST[0], 0.1, SMALLEST[1]]);
    smallest.slab(WOOD, [0.3, 0.05, 0.16], [0, 0.07, 0]).slab("#a3c566", [0.27, 0.012, 0.13], [0, 0.1, 0], { bare: true });
    for (const [i, { wall }] of LOTS.slice(0, 5).entries()) smallest.slab(wall, [0.035, 0.04, 0.035], [(i - 2) * 0.05, 0.125, -0.02], { bare: true });
    for (const x of SIDES) smallest.slab(DARK_WOOD, [0.02, 0.06, 0.02], [x * 0.12, 0.03, 0.05], { bare: true });
  });
  const windows = shop.one(top, (to) => { for (const { x, width, height } of LOTS) for (const side of SIDES) to.slab("#ffffff", [0.034, 0.042, 0.01], [inModel(x) + side * width * SMALLER * 0.24, 0.1 + height * SMALLER * TALLER * 0.7, -0.136], { lit: true, bare: true }); to.tube("#ffffff", [0.035, 0.035, 0.06], [2.02, 0.52, 0.22], { sides: 7, lit: true, bare: true }); });
  shop.glow(root, 2.6, [0, 0.07, 1]).tint.copy(WARM).multiplyScalar(0.55);
  const onlookers = shop.several(top, ONLOOKERS, (to) => { to.cone(YELLOW, [0.042, 0.12, 7], [0, 0.06, 0]).ball("#f3c9a5", [0.066, 0.066, 0.066], [0, 0.135, 0], { sides: 7 }); });
  const cloud = shop.one(top, (to) => { to.ball("#fffdf6", [0.34, 0.15, 0.18], [0, 0, 0], { sides: 8 }).ball("#fffdf6", [0.2, 0.18, 0.16], [0.03, 0.06, 0], { sides: 7 }); });
  /** Where they all met. */
  const met = Array.from({ length: MET }, (_, i) => { const angle = (i / MET) * TAU; const color = [RED, YELLOW, TEAL, PINK, NAVY][i % 5]!; return shop.one(top, (to) => { to.ball(color, [0.075, 0.1, 0.075], [0, 0.05, 0], { sides: 7 }); }, [MEETS[0] + Math.sin(angle) * 0.17, 0.12, MEETS[1] + Math.cos(angle) * 0.12]); });
  const glove = shop.one(top, layTinyGlove, [MEETS[0] + 0.4, 0.1, MEETS[1]]);
  return {
    size: [4.5, 1.5, 2.2],
    move: ({ t, used, feet, helped }) => {
      met.forEach((one, i) => { one.visible = helped !== undefined; one.position.y = 0.12 + hop(t + i * 0.21, 1.7, 0.5) * 0.07; });
      glove.visible = helped !== undefined;
      glove.rotation.z = Math.sin(t * roundsOf(2)) * 0.25;
      lit(windows);
      const across = (t / 60) % 1;
      cloud.position.set(lerp(-2.1, 2.1, across), 0.86 + Math.sin(t * roundsOf(6)) * 0.02, -0.25);
      showAt(cloud, smooth(across / 0.06) * smooth((1 - across) / 0.06));
      onlookers.forEach((one, i) => {
        const somebody = feet[i];
        one.visible = somebody !== undefined;
        if (!somebody) return;
        one.position.set(clamp(SMALLEST[0] + somebody.x * SMALLER, -2.1, 2.14), 0.1 + somebody.y * SMALLER + (used === undefined ? 0 : hop(t + i * 0.2, 1.1, 0.3) * 0.04), clamp(SMALLEST[1] + somebody.z * SMALLER, -0.9, 0.9));
      });
    },
  };
};

const [DOOR_WIDE, DOOR_HIGH] = [1.14, 2.14];
export const loneDoor: Make = (shop, root) => {
  shop.one(root, (to) => {
    to.crate(STONE, [1.9, 0.14, 1.24], [0, 0.07, 0]).crate("#b0674a", [0.86, 0.04, 0.3], [0, 0.16, 0.42]);
    for (const x of SIDES) to.crate(CREAM, [0.2, 2.4, 0.44], [x * 0.68, 1.3, 0]);
    to.crate(CREAM, [1.72, 0.2, 0.5], [0, 2.44, 0]).sawn(NAVY, [[-1.16, 0], [1.16, 0], [0, 0.72]], 0.78, [0, 2.54, 0]).sawn(CREAM, [[-0.72, 0], [0.72, 0], [0, 0.45]], 0.84, [0, 2.6, 0], { bare: true });
    for (const z of SIDES) to.within([0, 2.74, z * 0.43], [0, z > 0 ? 0 : HALF_TURN, 0]).tube(BRASS, [0.09, 0.09, 0.04], [0, 0, 0], { turn: [HALF_TURN / 2, 0, 0], sides: 10, bare: true });
    /** Delivered every morning. Nobody can say by whom. */
    for (const x of [0.62, 0.78]) to.turned("#fffdf6", [[0.055, 0], [0.055, 0.16], [0.028, 0.22], [0.032, 0.27], [0, 0.27]], [x, 0.14, 0.44], { sides: 8 });
  });
  /** There is light behind it, and nothing else, and then the other door. */
  const inside = shop.one(root, (to) => { to.slab("#fff0bf", [DOOR_WIDE + 0.06, DOOR_HIGH, 0.03], [0, 0.14 + DOOR_HIGH / 2, 0], { lit: true, bare: true }); });
  const doors = ([[RED, 1], [TEAL, -1]] as const).map(([color, side]) => {
    const wall = new THREE.Object3D();
    wall.rotation.y = side > 0 ? 0 : HALF_TURN;
    root.add(wall);
    return shop.one(wall, (to) => {
      const middle = DOOR_WIDE / 2;
      to.crate(color, [DOOR_WIDE, DOOR_HIGH, 0.09], [middle, DOOR_HIGH / 2, 0]);
      for (const y of [0.5, 1.56]) for (const x of SIDES) to.crate(shade(color, 0.84), [0.38, y > 1 ? 0.76 : 0.56, 0.04], [middle + x * 0.25, y, 0.04], { bare: true });
      to.crate(BRASS, [0.46, 0.12, 0.05], [middle, 0.98, 0.06]).slab(IRON, [0.34, 0.035, 0.02], [middle, 0.98, 0.09], { bare: true }).ball(BRASS, [0.13, 0.13, 0.13], [DOOR_WIDE - 0.12, 1.02, 0.11], { sides: 8 }).ring(BRASS, [0.085, 0.022], [middle, 1.52, 0.09], { sides: 10 });
    }, [-DOOR_WIDE / 2, 0.15, 0.13]);
  });
  const lamp = shop.one(root, (to) => bulb(to, [0, 2.3, 0.3], 0.18));
  const light = shop.glow(root, 2.8, [0, 0.16, 0.9]);
  const letter = shop.one(doors[0]!, (to) => { to.slab(CREAM, [0.28, 0.02, 0.2], [0, 0, 0]).ball(RED, [0.05, 0.02, 0.05], [0, 0.012, 0.04], { sides: 6, bare: true }); }, [DOOR_WIDE / 2, 0.98, 0]);
  const doorbell = shop.one(root, (to) => { to.crate(TEAL, [0.17, 0.26, 0.07], [0, 0, 0], { bevel: 0.025 }).ball(RED, [0.1, 0.1, 0.07], [0, -0.03, 0.05], { sides: 9 }).ball(BRASS, [0.04, 0.04, 0.03], [0, 0.085, 0.035], { sides: 6, bare: true }); }, [0.69, 1.32, 0.26]);
  const rings = shop.several(root, 2, (to) => { to.ring(YELLOW, [0.17, 0.02, 1.4], [0, 0, 0], { sides: 7, turn: [0, 0, -0.7] }); });
  const [OPENS, ANSWERS] = [11, 4.6];
  return {
    size: [1.9, 3.1, 1.3],
    move: ({ t, flying, helped }) => {
      doorbell.visible = helped !== undefined;
      /** Now it is rung before anybody opens. */
      const ringing = helped === undefined ? 0 : flying === undefined ? hop(t + 1.2, OPENS, 1.1) : hop(flying, ANSWERS, 1.3);
      doorbell.rotation.z = Math.sin(t * 44) * 0.16 * Math.min(1, ringing * 3);
      rings.forEach((ring, i) => { showAt(ring, ringing * 1.3); ring.position.set(0.69 + SIDES[i]! * 0.12, 1.36, 0.3); ring.rotation.y = i ? 0 : HALF_TURN; });
      lit(lamp);
      /** Somebody comes to the front, and leaves at the back. */
      const cracks = flying === undefined ? [hop(t, OPENS, 2.6), hop(t + OPENS - 3.4, OPENS, 2.2)] : [flying > 1.3 ? hop(flying - 1.3, ANSWERS, 2.4) * 1.5 : 0, flying > 4 ? hop(flying - 4, ANSWERS, 1.4) : 0];
      const knocked = flying === undefined || flying % ANSWERS > 1.1 ? 0 : Math.max(0, Math.sin(flying * 19)) * 0.035;
      doors.forEach((door, i) => { door.rotation.y = -cracks[i]! * 0.42 - (i ? 0 : knocked); });
      const pokes = hop(t + 6, OPENS, 1.8);
      letter.visible = pokes > 0;
      letter.position.z = lerp(-0.08, 0.16, pokes);
      inside.tint.setScalar(lerp(0.95, 1.05, dusk.value));
      light.tint.copy(WARM).multiplyScalar(0.6 + cracks[0]! * 0.7);
    },
  };
};

const [MEMBERS, TABLED_AT] = [18, 2.25];
/** Radians from the front. */
const LATE = [-0.42, -0.14, 0.14, 0.42] as const;
const MEETING_COLORS = ["#d9604f", "#e2a04a", "#a884c4", "#f2e6cc"] as const;
const mushroom = (to: Carving, color: string) => {
  to.turned("#f6ead0", [[0.17, 0], [0.12, 0.2], [0.11, 0.6]], [0, 0, 0], { sides: 7 }).turned("#e0cfae", [[0.1, 0.56], [0.33, 0.54]], [0, 0, 0], { sides: 9, bare: true }).turned(color, [[0.34, 0.52], [0.36, 0.6], [0.27, 0.8], [0.12, 0.92], [0, 0.95]], [0, 0, 0], { sides: 9 });
  for (const [yaw, y, out] of [[0.5, 0.74, 0.31], [-0.7, 0.8, 0.26], [2.2, 0.72, 0.32], [3.7, 0.8, 0.26]] as const) to.ball(color === MEETING_COLORS[3] ? "#d9604f" : "#fffaf0", [0.11, 0.08, 0.11], [Math.sin(yaw) * out, y, Math.cos(yaw) * out], { sides: 5, bare: true });
  for (const x of SIDES) to.ball(IRON, [0.035, 0.055, 0.03], [x * 0.05, 0.4, 0.115], { sides: 5, bare: true });
};
export const mushroomRing: Make = (shop, root) => {
  shop.one(root, (to) => {
    to.put(new THREE.RingGeometry(TABLED_AT - 0.42, TABLED_AT + 0.42, 30).rotateX(-HALF_TURN / 2), "#7fa07a", [0, 0.014, 0], { bare: true });
    const easel = to.within([-0.86, 0, -1.5], [-0.12, 0.35, 0]);
    for (const x of SIDES) easel.slab(DARK_WOOD, [0.035, 0.74, 0.035], [x * 0.14, 0.36, 0], { turn: [0, 0, -x * 0.12] });
    easel.crate(CREAM, [0.4, 0.5, 0.03], [0, 0.56, 0.03]).slab(RED, [0.2, 0.045, 0.01], [-0.05, 0.72, 0.05], { bare: true });
    for (let i = 0; i < 4; i++) easel.slab("#c9b994", [i % 2 ? 0.2 : 0.27, 0.02, 0.01], [i % 2 ? -0.045 : -0.01, 0.62 - i * 0.065, 0.05], { bare: true });
    to.crate(DARK_WOOD, [0.8, 0.12, 0.66], [0, 0.06, -TABLED_AT]);
  });
  const chair = shop.one(root, (to) => {
    const larger = to.within([0, 0, 0], [0, 0, 0], [1.4, 1.45, 1.4]);
    mushroom(larger, "#5f78b8");
    for (const x of SIDES) larger.ring(BRASS, [0.05, 0.01], [x * 0.055, 0.4, 0.14], { sides: 9, bare: true });
    larger.ring(BRASS, [0.14, 0.018], [0, 0.24, 0.01], { turn: [HALF_TURN / 2 - 0.25, 0, 0], sides: 10, bare: true }).tube(BRASS, [0.045, 0.045, 0.02], [0, 0.2, 0.165], { turn: [HALF_TURN / 2, 0, 0], sides: 8 });
  }, [0, 0.12, -TABLED_AT]);
  const chance = chanceFor("meeting");
  /** There is a gap at the front, for whoever comes late. */
  const seats = Array.from({ length: MEMBERS }, (_, i) => { const side = i % 2 ? 1 : -1; const angle = side * (0.46 + (Math.floor(i / 2) / (MEMBERS / 2 - 1)) * 2.2); const out = TABLED_AT + chance.between(-0.14, 0.2); return { x: Math.sin(angle) * out, z: Math.cos(angle) * out, size: chance.between(0.48, 0.98) }; });
  const members = MEETING_COLORS.flatMap((color, i) => {
    const own = seats.filter((_, nth) => nth % MEETING_COLORS.length === i);
    return shop.several(root, own.length, (to) => mushroom(to, color)).map((piece, k) => { const { x, z, size } = own[k]!; piece.position.set(x, 0, z); piece.rotation.y = Math.atan2(-x, -TABLED_AT - z); return { piece, size, seed: i * 2.3 + k * 1.1 }; });
  });
  /** The four who had excuses. The gap at the front is no longer needed. */
  const latecomers = LATE.map((angle, i) => { const [x, z] = [Math.sin(angle) * TABLED_AT, Math.cos(angle) * TABLED_AT]; const piece = shop.one(root, (to) => mushroom(to, "#cf3f34"), [x, 0, z]); piece.rotation.y = angle + HALF_TURN; return { piece, seed: i * 1.3 }; });
  shop.glow(root, 3.4, [0, 0.07, 0]).tint.set("#b8e8c0").multiplyScalar(0.7);
  const turns = (piece: Piece, feet: readonly Feet[], idle: number, by: number) => {
    const { x, z } = piece.position;
    const near = nearestOf(feet, x, z);
    piece.rotation.y += turnTo(piece.rotation.y, near ? Math.atan2(near.x - x, near.z - z) : idle) * by;
  };
  return {
    size: [5.2, 1, 5.2],
    move: ({ t, used, eased, feet, helped }) => {
      /** They have done away with meetings, or fallen asleep in this one. */
      const [dances, sleeps] = [helped === 0 ? 1 : 0, helped === 1 ? 1 : 0];
      for (const { piece, seed } of latecomers) {
        piece.visible = helped !== undefined;
        turns(piece, feet, piece.rotation.y, eased * 0.3);
        piece.position.y = dances * hop(t + seed, 1.2, 0.5) * 0.24;
        piece.rotation.set(sleeps * (0.3 + Math.sin(t * roundsOf(3) + seed) * 0.08), piece.rotation.y, dances * Math.sin(t * 5 + seed) * 0.14);
        piece.scale.setScalar(0.78);
      }
      for (const { piece, size, seed } of members) {
        const { x, z } = piece.position;
        turns(piece, feet, Math.atan2(-x, -TABLED_AT - z), eased * 0.35);
        const nods = hop(t + seed * 3, 6.5, 0.5) + (used === undefined ? 0 : hop(t + seed, 1.9, 0.6) * 0.6);
        piece.rotation.x = nods * 0.22;
        piece.scale.set(size, size * (1 + Math.sin(t * roundsOf(3.2) + seed) * 0.02 - nods * 0.05), size);
      }
      turns(chair, feet, 0, eased * 0.12);
      chair.rotation.z = Math.sin(t * roundsOf(6)) * 0.03;
    },
  };
};

const [ROOTS, FALLS_UP, BLOSSOMS] = [7, 4, 7];
/** A pipe that gets thinner towards its end. */
const tapering = (through: readonly Triple[], thickness: number, sides: number) => {
  const [line, segments] = [new THREE.CatmullRomCurve3(through.map((one) => new THREE.Vector3(...one))), 7];
  const pipe = new THREE.TubeGeometry(line, segments, thickness, sides);
  const [points, corner] = [pipe.getAttribute("position"), new THREE.Vector3()];
  for (let i = 0; i < points.count; i++) { const along = Math.floor(i / (sides + 1)) / segments; const middle = line.getPointAt(along); corner.fromBufferAttribute(points, i).sub(middle).multiplyScalar(1 - along * 0.85).add(middle); points.setXYZ(i, corner.x, corner.y, corner.z); }
  return pipe;
};
export const wrongTree: Make = (shop, root) => {
  const [bark, soil, top] = ["#a5764c", "#6e4b38", 3.3];
  shop.one(root, (to) => {
    for (const [at, size, color] of [[[0, 1.02, 0], 2.2, LEAF], [[-0.72, 1.1, 0.34], 1.35, DARK_LEAF], [[0.76, 1.02, 0.22], 1.4, LEAF], [[0.1, 0.36, 0.1], 1.5, LIGHT_LEAF]] as const) to.ball(color, [size, size * 0.86, size], at, { sides: 9 });
    to.turned(bark, [[0.17, 1.6], [0.19, 2.3], [0.26, 2.9], [0.46, top], [0.3, top + 0.2], [0, top + 0.26]], [0, 0, 0], { sides: 8 });
    const chance = chanceFor("roots");
    for (let i = 0; i < ROOTS; i++) {
      const [yaw, long, high] = [(i / ROOTS) * TAU + 0.2, chance.between(1.25, 1.75), chance.between(0.45, 1.05)];
      const out = (far: number, y: number, aside = 0): Triple => [Math.sin(yaw + aside) * far, top + y, Math.cos(yaw + aside) * far];
      to.put(tapering([out(0.2, -0.06), out(long * 0.4, high * 0.5, 0.2), out(long * 0.7, high * 0.45, -0.16), out(long, high, 0.14), out(long * 1.12, high * 1.5, -0.05)], 0.17, 6), bark).put(tapering([out(long * 0.45, high * 0.48, 0.16), out(long * 0.75, high * 0.1, 0.42), out(long * 1.05, -0.12, 0.34)], 0.08, 5), bark);
    }
    to.ball(soil, [0.95, 0.44, 0.95], [0, top + 0.24, 0], { sides: 8 }).bent(PINK, [[0.1, top + 0.36, 0.2], [0.14, top + 0.7, 0.26], [0.28, top + 0.8, 0.3], [0.36, top + 0.64, 0.36]], 0.05, { segments: 6, sides: 5 });
  });
  /** To the bird nothing is the matter. */
  const bird = shop.one(root, (to) => {
    to.ball("#4f9fc4", [0.27, 0.25, 0.36], [0, 0.16, 0], { sides: 8 }).ball("#f4c03a", [0.2, 0.18, 0.16], [0, 0.13, 0.11], { sides: 7, bare: true }).cone(YELLOW, [0.035, 0.11, 4], [0, 0.23, 0.23], { turn: [HALF_TURN / 2, 0, 0] }).slab("#3f7fa4", [0.11, 0.035, 0.24], [0, 0.2, -0.24], { turn: [0.4, 0, 0] });
    for (const x of SIDES) to.ball(IRON, [0.035, 0.045, 0.035], [x * 0.08, 0.26, 0.15], { sides: 5, bare: true }).slab(IRON, [0.016, 0.1, 0.016], [x * 0.05, 0.02, 0], { bare: true });
  }, [0.56, top + 0.06, 0.62]);
  const leaves = shop.several(root, FALLS_UP, (to) => { to.sawn(LIGHT_LEAF, [[0, -0.12], [0.09, 0], [0, 0.14], [-0.09, 0]], 0.02); });
  const apple = shop.one(root, (to) => { to.ball(RED, [0.24, 0.23, 0.24], [0, 0, 0], { sides: 8 }).slab(DARK_WOOD, [0.02, 0.09, 0.02], [0, -0.13, 0], { bare: true }); }, [0.68, 1.3, 0.72]);
  const arrow = shop.one(root, (to) => { to.crate(CREAM, [0.62, 0.78, 0.05], [0, 0, 0], { bevel: 0.02 }).sawn(RED, [[-0.07, 0.26], [0.07, 0.26], [0.07, -0.02], [0.2, -0.02], [0, -0.28], [-0.2, -0.02], [-0.07, -0.02]], 0.03, [0, 0, 0.02], { bare: true }); }, [0, 2.36, 0.36]);
  const blossoms = Array.from({ length: BLOSSOMS }, (_, i) => { const angle = (i / BLOSSOMS) * TAU + 0.4; const flower = shop.one(root, (to) => layFlower(to, ["#ea6f92", "#f6b4c6"]), [Math.sin(angle) * 0.85, top + 0.34 + (i % 2) * 0.22, Math.cos(angle) * 0.85]); flower.rotation.set(0, Math.sin(angle) * 0.5, Math.sin(angle) * -0.4); return flower; });
  const [DROPS, RISES_FOR] = [9, 2.2];
  return {
    size: [2.4, 4.6, 2.4],
    move: ({ t, used, flying, helped }) => {
      /** Somebody told it which way up it is. */
      arrow.visible = helped === 0;
      arrow.rotation.z = Math.sin(t * roundsOf(4)) * 0.07;
      blossoms.forEach((one, i) => { one.visible = helped === 1; one.scale.setScalar(1.25).setY(1.25 + Math.sin(t * roundsOf(3) + i) * 0.1); });
      const looks = Math.floor(t / 1.9);
      bird.rotation.set(0, (noise(looks) - 0.5) * 1.6 + 0.4, HALF_TURN + hop(t, 7, 0.4) * 0.25);
      leaves.forEach((leaf, i) => {
        const k = (t / 7 + i / FALLS_UP) % 1;
        const angle = i * 1.7 + 0.4;
        leaf.position.set(Math.sin(angle) * 1.15 + Math.sin(k * 9 + i) * 0.22, 1.5 + k * 3.6, Math.cos(angle) * 1.15);
        leaf.rotation.set(k * 7, k * 4 + i, Math.sin(k * 11) * 0.8);
        showAt(leaf, smooth(k / 0.1) * smooth((1 - k) / 0.15));
      });
      /** Apples fall as well. */
      const k = clamp((((flying ?? t) % (used === undefined ? DROPS : 4)) - 1) / RISES_FOR);
      apple.position.y = 1.3 + k * k * 6;
      apple.visible = k <= 0.9;
    },
  };
};

const [STEPS, RISE, GOING, FIRST_STEP] = [12, 0.19, 0.27, 1.02];
export const stairsToNothing: Make = (shop, root) => {
  const [carpet, turned] = ["#c4506a", new THREE.Object3D()];
  turned.rotation.y = HALF_TURN / 4;
  root.add(turned);
  const at = (nth: number): Triple => [0, (nth + 1) * RISE, FIRST_STEP - nth * GOING];
  shop.one(turned, (to) => {
    const last = STEPS - 2;
    const side: Pair[] = [[-FIRST_STEP - 0.12, 0], [-FIRST_STEP + 0.3, 0], [last * GOING - FIRST_STEP + 0.1, last * RISE - 0.12], [last * GOING - FIRST_STEP + 0.1, last * RISE + 0.1], [-FIRST_STEP - 0.12, 0.1]];
    for (const x of SIDES) to.sawn(WOOD, side, 0.09, [x * 0.68, 0, 0], { turn: [0, HALF_TURN / 2, 0] });
    for (let i = 0; i <= last; i += 2) { const [, y, z] = at(i); to.tube(CREAM, [0.035, 0.035, 0.86], [0.66, y + 0.43, z], { sides: 6 }); }
    const [[, fromY, fromZ], [, untilY, untilZ]] = [at(0), at(last)];
    to.bent(DARK_WOOD, [[0.66, fromY + 0.78, fromZ + 0.24], [0.66, fromY + 0.9, fromZ], [0.66, untilY + 0.9, untilZ], [0.66, untilY + 0.98, untilZ - 0.3], [0.66, untilY + 0.8, untilZ - 0.4]], 0.05, { segments: 12, sides: 6 }).crate(CREAM, [0.16, 1.16, 0.16], [0.66, 0.58, fromZ + 0.1]).ball(BRASS, [0.2, 0.2, 0.2], [0.66, 1.24, fromZ + 0.1], { sides: 8 });
  });
  const steps = shop.several(turned, STEPS, (to) => { to.crate(TREAD, [1.5, 0.09, GOING + 0.07], [0, -0.045, 0]).slab(carpet, [0.84, 0.02, GOING + 0.09], [0, 0.008, 0], { bare: true }).slab(shade(carpet, 0.82), [0.84, RISE - 0.08, 0.02], [0, -0.14, GOING / 2 - 0.01], { bare: true }).slab(WOOD, [1.34, RISE - 0.08, 0.03], [0, -0.14, GOING / 2 - 0.04], { bare: true }); });
  const last = steps.at(-1)!;
  /** Whoever lived there takes their shoes off. */
  shop.one(last, (to) => {
    to.crate("#7a8f5a", [0.92, 0.05, 0.36], [0, 0.03, -0.02]).slab("#c9d08a", [0.78, 0.01, 0.24], [0, 0.06, -0.02], { bare: true });
    for (const x of SIDES) to.ball(NAVY, [0.12, 0.1, 0.26], [x * 0.09 + 0.12, 0.11, -0.02], { sides: 7 }).tube(NAVY, [0.055, 0.06, 0.09], [x * 0.09 + 0.12, 0.17, -0.09], { sides: 7 });
  });
  const ceiling = shop.one(turned, (to) => { to.tube(IRON, [0.012, 0.012, 0.9], [0, 0.72, 0], { sides: 4 }).turned(TEAL, [[0.32, 0], [0.24, 0.16], [0.07, 0.26], [0, 0.28]], [0, 0, 0], { sides: 11 }).turned(CREAM, [[0, 0.2], [0.31, 0.005]], [0, 0, 0], { sides: 11, bare: true }); }, [-0.1, 4.05, -1.5]);
  const lamp = shop.one(ceiling, (to) => bulb(to, [0, 0.02, 0], 0.2));
  shop.glow(root, 3.2, [0.3, 0.07, 0.6]).tint.copy(WARM).multiplyScalar(0.75);
  const [WALKS_UP, PACE] = [14, 0.34];
  return {
    size: [2.6, 2.5, 2.6],
    move: ({ t, flying }) => {
      lit(lamp);
      ceiling.rotation.z = Math.sin(t * roundsOf(4.4)) * 0.07;
      /** Now and then somebody goes up who is not there. */
      const foot = ((flying ?? t) % (flying === undefined ? WALKS_UP : STEPS * PACE + 1)) / PACE;
      steps.forEach((step, i) => {
        const [x, y, z] = at(i);
        const trodden = clamp(1 - Math.abs(foot - i - 0.5) * 1.4);
        step.position.set(x, y - trodden * 0.06, z);
      });
      /** The last one is not always there. */
      const gone = hop(t + 2, 5.6, 1.5);
      const [, y, z] = at(STEPS - 1);
      last.position.set(0, y + 0.1 + Math.sin(t * roundsOf(3.6)) * 0.035, z - 0.1);
      showAt(last, 1 - popped(gone * 1.1));
    },
  };
};

const [GOODS_ACROSS, GOODS_DOWN] = [3, 3];
export const vendingMachine: Make = (shop, root) => {
  const [paint, dark] = ["#e0527c", "#3a3560"];
  const leaning = new THREE.Object3D();
  leaning.rotation.set(-0.05, 0.42, 0.13, "YXZ");
  root.add(leaning);
  shop.one(root, (to) => { for (const [x, z, size] of [[-0.62, 0.5, 0.42], [0.72, 0.3, 0.5], [0.2, 0.72, 0.3], [-0.72, -0.2, 0.4]] as const) to.ball(DARK_LEAF, [size, size * 0.6, size], [x, 0.05, z], { sides: 6 }); });
  shop.one(leaning, (to) => {
    to.crate(paint, [1.36, 2.3, 0.86], [0, 1.13, 0], { bevel: 0.09 }).slab(dark, [0.92, 1.3, 0.04], [-0.14, 1.28, 0.43], { bare: true }).crate(dark, [0.84, 0.24, 0.06], [-0.14, 0.36, 0.43]).slab(shade(paint, 0.7), [0.22, 1.2, 0.03], [0.5, 1.26, 0.43], { bare: true });
    for (let i = 0; i < 8; i++) to.tube(i === 5 ? YELLOW : CREAM, [0.036, 0.036, 0.04], [0.455 + (i % 2) * 0.09, 1.66 - Math.floor(i / 2) * 0.13, 0.46], { turn: [HALF_TURN / 2, 0, 0], sides: 7, bare: true });
    to.slab(BRASS, [0.09, 0.14, 0.03], [0.5, 1.02, 0.45], { bare: true }).slab(IRON, [0.02, 0.08, 0.02], [0.5, 1.02, 0.47], { bare: true });
    /** It has stood there for a while. */
    to.ball("#6f9a6a", [1, 0.26, 0.74], [-0.16, 2.28, -0.02], { sides: 8 }).ball("#86ae78", [0.5, 0.24, 0.44], [0.42, 2.27, 0.1], { sides: 7 });
    const guest = to.within([-0.36, 2.36, 0.08], [0, 0, 0.16]);
    guest.tube("#f6ead0", [0.04, 0.05, 0.2], [0, 0.08, 0], { sides: 6 }).turned("#e2a04a", [[0.15, 0.16], [0.11, 0.25], [0, 0.29]], [0, 0, 0], { sides: 8 });
  });
  const window = shop.one(leaning, (to) => { to.slab("#fff3c8", [0.82, 1.2, 0.02], [-0.14, 1.28, 0.455], { lit: true, bare: true }).crate("#ffffff", [1.1, 0.2, 0.06], [0, 2.08, 0.43], { lit: true, bare: true }); });
  shop.one(leaning, (to) => {
    for (let row = 0; row < GOODS_DOWN; row++) {
      const y = 0.76 + row * 0.38;
      to.slab(dark, [0.82, 0.03, 0.08], [-0.14, y, 0.49], { bare: true });
      for (let i = 0; i < GOODS_ACROSS; i++) {
        const [x, z, kind] = [-0.4 + i * 0.26, 0.5, (row * 2 + i) % 5];
        if (kind === 0) to.ball("#fffaf0", [0.15, 0.2, 0.08], [x, y + 0.11, z], { sides: 8, bare: true });
        else if (kind === 1) to.ball(LEAF, [0.12, 0.2, 0.08], [x, y + 0.15, z], { sides: 7, bare: true }).slab("#b5654a", [0.13, 0.08, 0.07], [x, y + 0.05, z], { bare: true });
        else if (kind === 2) to.sawn(YELLOW, [[-0.09, 0], [0.09, 0], [0.09, 0.14]], 0.07, [x, y + 0.015, z], { bare: true });
        else if (kind === 3) to.ball("#8fd0e8", [0.17, 0.17, 0.08], [x, y + 0.13, z], { sides: 9, bare: true }).slab(NAVY, [0.14, 0.05, 0.08], [x, y + 0.04, z], { bare: true });
        else to.slab(RED, [0.12, 0.2, 0.07], [x, y + 0.115, z], { bare: true });
      }
    }
  });
  const won = shop.one(leaning, (to) => { to.ball("#fffaf0", [0.19, 0.24, 0.19], [0, 0, 0], { sides: 9 }); });
  const light = shop.glow(root, 4.4, [0.5, 0.07, 1]);
  const [EVERY, THINKS, FALLS] = [4.4, 1.2, 0.3];
  return {
    size: [1.8, 2.7, 1.4],
    move: ({ t, flying }) => {
      const into = flying === undefined ? undefined : flying % EVERY;
      const isThinking = into !== undefined && into < THINKS;
      const flickers = t > 0 && noise(Math.floor(t * 11)) > (isThinking ? 0.5 : 0.94) ? 0.62 : 1;
      window.tint.setScalar(flickers * lerp(0.96, 1.06, dusk.value));
      light.tint.set("#ffe2b0").multiplyScalar(flickers * 1.05);
      leaning.rotation.z = 0.13 + (isThinking ? Math.sin(t * 47) * 0.014 : 0);
      leaning.scale.y = 1 + (into === undefined ? 0 : hop(Math.max(0, into - THINKS), EVERY, 0.35) * -0.05);
      const k = into === undefined ? 0 : clamp((into - THINKS) / FALLS);
      won.visible = k > 0;
      won.position.set(-0.14, lerp(0.7, 0.38, k * k), lerp(0.5, 0.56, k));
      won.rotation.z = k * 1.5;
    },
  };
};
