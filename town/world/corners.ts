/** What stands between two houses or at the kerb and has a mind of its own: the bendy mirror, the telephone box and the street piano. */
import * as THREE from "three";
import { shade } from "../../render/src/colors.ts";
import { clamp, lerp, noise, smooth } from "../../render/src/geometry.ts";
import { bulb, CREAM, lit, PINK, RED, SIDES, TAU, TEAL, unlit, YELLOW, type Make } from "./amusement.ts";
import { roundsOf } from "./ambience.ts";
import type { Pair, Triple } from "./carving.ts";
import { BRASS, IRON, WOOD } from "./houses.ts";

const oval = (wide: number, high: number, corners = 20): THREE.Shape => new THREE.Shape(Array.from({ length: corners }, (_, i) => new THREE.Vector2(Math.cos((i / corners) * TAU) * wide, Math.sin((i / corners) * TAU) * high)));
/** Whoever looks in it sees somebody. When nobody does, that somebody looks out. */
export const bendyMirror: Make = (shop, root) => {
  const [WIDE, HIGH, MIDDLE] = [0.52, 0.94, 1.18];
  /** Where the feet of the one in there would be. */
  const FLOOR = 0.5;
  shop.one(root, (to) => {
    to.put(new THREE.ShapeGeometry(oval(WIDE, HIGH)), "#bfe0ea", [0, MIDDLE, 0.02], { bare: true }).sawn(BRASS, oval(WIDE + 0.12, HIGH + 0.12), 0.1, [0, MIDDLE, -0.05]);
    for (const x of SIDES) to.crate(WOOD, [0.1, 0.5, 0.36], [x * 0.42, 0.24, 0]).ball(BRASS, [0.16, 0.16, 0.16], [x * (WIDE + 0.12), MIDDLE, 0], { sides: 7 });
    to.crate(WOOD, [1.1, 0.12, 0.18], [0, 0.3, 0]).sawn(RED, [[-0.3, 0], [0.3, 0], [0.18, 0.2], [0, 0.3], [-0.18, 0.2]], 0.1, [0, MIDDLE + HIGH + 0.08, -0.02]).ball(YELLOW, [0.14, 0.14, 0.08], [0, MIDDLE + HIGH + 0.2, 0.05], { sides: 7 });
  });
  /** Shines that run down it like something wet. */
  const shines = shop.several(root, 3, (to) => { to.bent("#e9f8fb", [[-0.2, 0.1, 0], [-0.06, 0.16, 0], [0.08, 0.05, 0], [0.22, 0.1, 0]], 0.02, { segments: 6, sides: 4, bare: true }); });
  const body = shop.one(root, (to) => { to.put(new THREE.ShapeGeometry(new THREE.Shape([[-0.2, 0], [0.2, 0], [0.19, 0.44], [0.26, 0.16], [0.33, 0.2], [0.24, 0.6], [0.1, 0.68], [-0.1, 0.68], [-0.24, 0.6], [-0.33, 0.2], [-0.26, 0.16], [-0.19, 0.44]].map(([x, y]) => new THREE.Vector2(x, y)))), "#6f93b8", [0, 0, 0], { bare: true }); }, [0, FLOOR, 0.05]);
  const head = shop.one(root, (to) => {
    to.ball("#93b5d3", [0.44, 0.44, 0.04], [0, 0, 0], { sides: 14, bare: true });
    for (const x of SIDES) to.ball("#fffaf0", [0.1, 0.12, 0.03], [x * 0.09, 0.03, 0.02], { sides: 8, bare: true }).ball(IRON, [0.045, 0.06, 0.02], [x * 0.085, 0.025, 0.036], { sides: 6, bare: true });
    to.bent(IRON, [[-0.08, -0.08, 0.025], [0, -0.115, 0.025], [0.08, -0.08, 0.025]], 0.012, { segments: 5, sides: 4, bare: true });
  }, [0, 1.2, 0.05]);
  const halo = shop.glow(root, 1.7, [0, 0.07, 0.5]);
  let there = 0;
  return {
    size: [1.4, 2.4, 0.7],
    move: ({ t, used, eased, feet }) => {
      lit(halo, 0.5);
      const peeks = used === undefined && !feet.some(({ x, z }) => Math.abs(x) < 1.4 && z < 1.8);
      const wanted = peeks ? smooth(clamp(((t % 9) - 4) / 0.5)) * (1 - smooth(clamp(((t % 9) - 7.4) / 0.4))) : 1;
      there += (wanted - there) * (peeks ? 1 : eased * 0.5);
      const [wave, bend] = [Math.sin(t * roundsOf(2.7)), Math.sin(t * roundsOf(3.9) + 1)];
      const sway = peeks ? lerp(-0.4, -0.12, there) : Math.sin(t * roundsOf(5)) * 0.04;
      /** Tall and thin at one moment, short and wide at the next, but never both ends alike. */
      const tall = lerp(0.6, 1 + wave * 0.24, there);
      body.visible = head.visible = there > 0.05;
      body.position.x = sway;
      body.scale.set((0.95 - wave * 0.3) * there + 1e-3, tall, 1);
      head.position.set(sway + bend * 0.03, FLOOR + 0.68 * tall + 0.17 * (1 + bend * 0.3), 0.07);
      head.scale.set((1 - bend * 0.36) * there + 1e-3, 1 + bend * 0.36, 1);
      head.rotation.z = wave * 0.16;
      shines.forEach((one, i) => {
        const k = (t / 7 + i / 3) % 1;
        const y = lerp(HIGH * 0.8, -HIGH * 0.8, k);
        one.position.set(0, MIDDLE + y, 0.035);
        one.scale.set(Math.sqrt(1 - (y / HIGH) ** 2) * 1.5, 1 + Math.sin(t * 2 + i) * 0.5, 1);
      });
    },
  };
};

/** Rings until somebody gives in. */
export const phoneBox: Make = (shop, root) => {
  const [WIDE, DEEP, HIGH] = [0.98, 0.74, 2.16];
  const box = shop.one(root, (to) => {
    to.crate(RED, [WIDE + 0.08, 0.14, DEEP + 0.06], [0, 0.07, 0]).slab(shade(RED, 0.74), [WIDE - 0.08, HIGH - 0.1, 0.06], [0, HIGH / 2 + 0.08, -DEEP / 2 + 0.06]);
    for (const x of SIDES) {
      for (const z of SIDES) to.crate(RED, [0.11, HIGH, 0.11], [x * (WIDE / 2 - 0.055), HIGH / 2 + 0.1, z * (DEEP / 2 - 0.055)]);
      for (const y of [0.2, 0.86, 1.5]) to.slab(RED, [0.05, 0.07, DEEP - 0.12], [x * (WIDE / 2 - 0.055), y, 0], { bare: true });
    }
    to.crate(RED, [WIDE + 0.1, 0.34, DEEP + 0.08], [0, HIGH + 0.16, 0]).put(new THREE.SphereGeometry(0.62, 12, 4, 0, TAU, 0, Math.PI / 2), RED, [0, HIGH + 0.32, 0], { size: [0.86, 0.36, 0.66] });
    to.crate("#4b4356", [0.4, 0.56, 0.16], [0.08, 1.3, -DEEP / 2 + 0.16]).tube(CREAM, [0.13, 0.13, 0.03], [0.14, 1.26, -DEEP / 2 + 0.25], { turn: [Math.PI / 2, 0, 0], sides: 12, bare: true }).tube("#4b4356", [0.06, 0.06, 0.035], [0.14, 1.26, -DEEP / 2 + 0.255], { turn: [Math.PI / 2, 0, 0], sides: 8, bare: true }).crate(WOOD, [0.7, 0.07, 0.24], [0, 0.94, -DEEP / 2 + 0.2]).crate(YELLOW, [0.22, 0.05, 0.16], [-0.18, 1, -DEEP / 2 + 0.2]);
  });
  const sign = shop.poster(box, "telephone", [0.96, 0.205], [0, HIGH + 0.16, DEEP / 2 + 0.046]);
  const receiver = shop.one(box, (to) => { to.crate(CREAM, [0.09, 0.4, 0.09], [0, 0, 0]); for (const y of SIDES) to.ball(CREAM, [0.15, 0.14, 0.17], [0, y * 0.19, 0.05], { sides: 7 }); }, [-0.12, 1.32, -DEEP / 2 + 0.3]);
  const lamp = shop.one(box, (to) => bulb(to, [0, 0, 0], 0.18), [0, HIGH + 0.6, 0]);
  const rings = shop.several(root, 4, (to) => { to.slab(YELLOW, [0.06, 0.26, 0.05], [0, 0, 0]); });
  const halo = shop.glow(root, 2.2, [0, 0.07, 0.5]);
  const [EVERY, RINGS_FOR, ANSWERED] = [8.8, 2.6, 1.4];
  return {
    size: [1.2, 2.8, 0.9],
    move: ({ t, used, flying }) => {
      unlit(sign);
      const since = flying ?? t % EVERY;
      /** Twice, a little rest, and twice again. */
      const isRinging = t > 0 && since < (used === undefined ? RINGS_FOR : ANSWERED) && since % 1.3 < 0.8;
      box.rotation.z = isRinging ? Math.sin(t * 46) * 0.022 : 0;
      box.scale.y = isRinging ? 1 + Math.sin(t * 23) * 0.012 : 1;
      receiver.visible = used === undefined || used < ANSWERED;
      receiver.position.y = 1.32 + (isRinging ? Math.abs(Math.sin(t * 24)) * 0.09 : 0);
      receiver.rotation.z = isRinging ? Math.sin(t * 31) * 0.24 : 0;
      lit(lamp, isRinging ? (Math.floor(t * 10) % 2 ? 1.5 : 0.6) : 0.8);
      lit(halo, 0.65);
      rings.forEach((one, i) => {
        const [side, up] = [i % 2 ? 1 : -1, i < 2 ? 0 : 1];
        one.visible = isRinging;
        one.position.set(side * (0.78 + up * -0.14 + Math.sin(t * 20) * 0.04), HIGH + 0.24 + up * 0.38, 0.1);
        one.rotation.z = -side * (1.25 - up * 0.6);
      });
    },
  };
};

const [KEYS, NOTES] = [11, 5];
/** Practises when it thinks nobody listens. */
export const streetPiano: Make = (shop, root, place) => {
  const stand = new THREE.Object3D();
  stand.rotation.y = place.faces - Math.PI;
  root.add(stand);
  const [WIDE, wood] = [1.3, "#3f9c9a"];
  const piano = shop.one(stand, (to) => {
    to.crate(wood, [WIDE, 1.06, 0.42], [0, 0.63, -0.14]).crate(YELLOW, [WIDE + 0.1, 0.08, 0.52], [0, 1.19, -0.12]).crate(wood, [WIDE, 0.12, 0.34], [0, 0.66, 0.2]).slab(CREAM, [WIDE - 0.18, 0.04, 0.03], [0, 0.74, 0.35], { bare: true });
    for (const x of SIDES) to.crate(wood, [0.09, 0.62, 0.34], [x * (WIDE / 2 - 0.045), 0.35, 0.2]).crate(YELLOW, [0.1, 0.16, 0.34], [x * (WIDE / 2 - 0.045), 0.78, 0.2]).ball(IRON, [0.12, 0.12, 0.12], [x * 0.55, 0.06, -0.18], { sides: 7 }).ball(IRON, [0.12, 0.12, 0.12], [x * 0.55, 0.06, 0.28], { sides: 7 });
    for (const [x, y, color] of [[-0.42, 0.98, PINK], [0.44, 0.94, YELLOW], [0.02, 0.36, RED]] as const) { for (let i = 0; i < 5; i++) to.ball(color, [0.1, 0.1, 0.02], [x + Math.sin((i / 5) * TAU) * 0.075, y + Math.cos((i / 5) * TAU) * 0.075, 0.075], { sides: 6, bare: true }); to.ball(CREAM, [0.08, 0.08, 0.03], [x, y, 0.08], { sides: 6, bare: true }); }
    to.slab(CREAM, [0.4, 0.28, 0.02], [0, 1, 0.12], { turn: [-0.2, 0, 0] });
    for (const y of [0.93, 1, 1.07]) to.slab(IRON, [0.3, 0.014, 0.01], [0, y, 0.135 - (y - 1) * 0.2], { turn: [-0.2, 0, 0], bare: true });
    /** On the lid: what every piano has. */
    to.turned(TEAL, [[0.07, 0], [0.1, 0.1], [0.06, 0.2], [0.08, 0.24]], [0.44, 1.23, -0.12], { sides: 8 }).ball(RED, [0.15, 0.13, 0.15], [0.44, 1.52, -0.12], { sides: 7 });
  });
  const keys = shop.several(piano, KEYS, (to) => { to.slab("#fffaf0", [0.09, 0.05, 0.27], [0, 0, 0.135]); });
  keys.forEach((key, i) => key.position.set((i - (KEYS - 1) / 2) * 0.098, 0.75, 0.07));
  shop.one(piano, (to) => { for (const i of [0, 1, 3, 4, 5, 7, 8]) to.slab(IRON, [0.055, 0.05, 0.16], [(i - (KEYS - 1) / 2 + 0.5) * 0.098, 0.795, 0.15], { bare: true }); });
  const notes = shop.several(root, NOTES, (to) => { to.ball(IRON, [0.15, 0.12, 0.08], [0, 0, 0], { sides: 7, turn: [0, 0, 0.4] }).slab(IRON, [0.03, 0.32, 0.03], [0.06, 0.16, 0]).sawn(IRON, [[0, 0], [0.15, -0.1], [0.13, -0.17], [0, -0.08]], 0.03, [0.06, 0.32, 0]); });
  shop.glow(root, 2, [0, 0.07, 0.2]).tint.set("#ffc890").multiplyScalar(0.6);
  return {
    size: [1.6, 1.7, 1.3],
    move: ({ t, used, flying }) => {
      /** A few bars, then it remembers itself. */
      const isPlaying = flying !== undefined || (used === undefined && t % 11 > 6.2);
      const beat = Math.floor(t * 6);
      keys.forEach((key, i) => { const isDown = isPlaying && noise(beat * 1.7 + i * 5.1) > (flying === undefined ? 0.86 : 0.7); key.rotation.x += ((isDown ? 0.2 : 0) - key.rotation.x) * 0.5; });
      const bounces = isPlaying ? Math.abs(Math.sin(t * Math.PI * 1.5)) * (flying === undefined ? 0.015 : 0.05) : 0;
      piano.scale.set(1 - bounces * 0.5, 1 + bounces, 1);
      piano.rotation.z = flying === undefined ? 0 : Math.sin(t * Math.PI * 1.5) * 0.025;
      notes.forEach((note, i) => {
        const k = (t / 2.4 + i / NOTES) % 1;
        const [side, out]: Pair = [noise(i * 3.3) * 1.1 - 0.4, 0.15];
        const at: Triple = [side + Math.sin(k * 6 + i) * 0.14, 1.35 + k * 1.3, out];
        note.visible = isPlaying && (flying !== undefined || i < 2);
        note.position.set(...at);
        note.rotation.z = Math.sin(k * 7 + i) * 0.3;
        note.scale.setScalar(Math.sin(k ** 0.6 * Math.PI) + 1e-3);
      });
    },
  };
};
