/** What stands about in town and can be used: each thing is a few pieces, and moves with whoever uses it. */
import * as THREE from "three";
import { shade } from "../../render/src/colors.ts";
import { clamp, lerp, noise, smooth } from "../../render/src/geometry.ts";
import { chanceFor } from "../src/chance.ts";
import { type Place, PLACES, type PlaceId } from "../src/places.ts";
import { AN_HOUR, dusk, roundsOf, seconds, whenDrawn } from "./ambience.ts";
import { type Carving, type Pair, type Triple } from "./carving.ts";
import { blob } from "./flats.ts";
import { barrel, bench, cat } from "./furniture.ts";
import { BRASS, DARK_LEAF, DARK_WOOD, IRON, LEAF, LIGHT_LEAF, STONE, WOOD } from "./houses.ts";
import { discard } from "./solids.ts";
import { touchablePlace, type Touchable } from "./touch.ts";
import { createWorkshop, type Piece, type Workshop } from "./workshop.ts";

const SIDES = [-1, 1] as const;
const TAU = Math.PI * 2;
const [CREAM, RED, TEAL, YELLOW, PINK, NAVY] = ["#fff6e2", "#e8604f", "#3f9c9a", "#f4c03a", "#e889a8", "#3f4f86"] as const;
/** What steps are covered with. */
const TREAD = "#e2bd86";
/** The lawn and the edge of the road, which are the island's. */
const [LAWN, VERGE] = ["#a3c566", "#bba27a"] as const;
/** Where the road ends and the lawn begins. */
const ROADSIDE = 5.9;

/** Somebody's feet, from the middle of the place. */
interface Feet { readonly x: number; readonly y: number; readonly z: number }
interface Moment {
  /** Fine enough to move by, and at rest for whoever wants nothing to move. */ readonly t: number;
  /** Seconds since somebody started to use it. */ readonly used?: number; /** The same as long as things may fly about. */ readonly flying?: number;
  /** How far something gets in this moment that comes to rest by itself. */ readonly eased: number;
  readonly feet: readonly Feet[];
}
interface Amusement {
  /** What can be pressed. */ readonly size: Triple;
  readonly move?: (now: Moment) => void; /** How far the ground gives way there. */ readonly givesAt?: (x: number, z: number) => number;
}
type Make = (shop: Workshop, root: THREE.Object3D, place: Place) => Amusement;

const [GLOWS_BY_DAY, GLOWS_BY_NIGHT] = [new THREE.Color("#c9bf9a"), new THREE.Color("#ffd98a")];
/** The colour of a lamp at this hour. */
const lit = (piece: Piece, strength = 1) => piece.tint.copy(GLOWS_BY_DAY).lerp(GLOWS_BY_NIGHT, smooth(dusk.value)).multiplyScalar(strength);
const [POSTER_BY_DAY, POSTER_BY_NIGHT] = [new THREE.Color("#fffaf0"), new THREE.Color("#8d80b8")];
/** What is painted gets darker with everything round it. */
const unlit = (piece: Piece) => piece.tint.copy(POSTER_BY_DAY).lerp(POSTER_BY_NIGHT, dusk.value);
/** From 0 to 1 and back within `of`, once every `every` seconds. */
const hop = (time: number, every: number, of: number) => { const k = (time % every) / of; return k < 1 ? Math.sin(k * Math.PI) : 0; };
const popped = (k: number) => (k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2);
/** Part of the lawn that reaches into the road, so that nothing stands half on the one and half on the other. */
const layLawn = (to: Carving, { x, z }: Place["at"], { wide, deep }: NonNullable<Place["lawn"]>) => {
  const outline = (rim: number) => blob(x, z, deep + rim, 26, 0.07, (wide + rim) / (deep + rim));
  const lie = (color: string, points: readonly Pair[], y: number) => to.put(new THREE.ShapeGeometry(new THREE.Shape(points.map(([px, pz]) => new THREE.Vector2(px, -pz)))).rotateX(-Math.PI / 2), color, [0, y, 0], { bare: true });
  lie(VERGE, outline(0.2).map(([px, pz]) => [px, Math.min(pz, ROADSIDE)]), 0.018);
  lie(LAWN, outline(0), 0.024);
};
const bulb = (to: Carving, at: Triple, size = 0.13) => to.ball("#ffffff", [size, size, size], at, { sides: 5, lit: true, bare: true });

const NOTES = 6;
const cashMachine: Make = (shop, root) => {
  const box = shop.one(root, (to) => {
    to.sawn(CREAM, [[-0.56, 0], [0.56, 0], [0.56, 1.42], [0.46, 1.66], [0.24, 1.78], [-0.24, 1.78], [-0.46, 1.66], [-0.56, 1.42]], 0.5, [0, 0.08, -0.05])
      .sawn(TEAL, [[-0.47, 0], [0.47, 0], [0.47, 1.36], [0.38, 1.56], [0.2, 1.66], [-0.2, 1.66], [-0.38, 1.56], [-0.47, 1.36]], 0.64, [0, 0.1, 0])
      .crate(IRON, [1.24, 0.14, 0.78], [0, 0.07, 0]).slab(IRON, [0.74, 0.5, 0.06], [0, 1.32, 0.33])
      .crate(YELLOW, [0.82, 0.08, 0.2], [0, 1.62, 0.38], { turn: [0.16, 0, 0] })
      .crate("#4fb0ac", [0.76, 0.1, 0.3], [0, 0.96, 0.42], { turn: [0.42, 0, 0] })
      .slab(IRON, [0.56, 0.1, 0.05], [0, 0.66, 0.32], { bare: true }).crate(BRASS, [0.64, 0.06, 0.16], [0, 0.57, 0.38]);
    const keys = to.within([0, 0.96, 0.42], [0.42, 0, 0]);
    for (let i = 0; i < 9; i++) keys.slab(CREAM, [0.09, 0.03, 0.05], [-0.22 + (i % 3) * 0.12, 0.06, -0.08 + Math.floor(i / 3) * 0.08], { bare: true });
    for (const [i, color] of ["#6fbf5a", RED].entries()) keys.slab(color, [0.14, 0.03, 0.09], [0.24, 0.06, -0.06 + i * 0.12], { bare: true });
    for (const x of SIDES) to.slab("#4fb0ac", [0.05, 0.3, 0.02], [x * 0.36, 0.32, 0.33], { bare: true });
    to.slab("#4fb0ac", [0.72, 0.05, 0.02], [0, 0.32, 0.33], { bare: true });
  });
  const screens = (["awake", "blinking", "counting", "thanking"] as const).map((name) => shop.poster(box, name, [0.64, 0.4], [0, 1.32, 0.365]));
  /** A coin that turns on top of it, so that it can be found from afar. */
  const coin = shop.one(box, (to) => { to.tube(BRASS, [0.21, 0.21, 0.07], [0, 0, 0], { turn: [Math.PI / 2, 0, 0], sides: 16 }); for (const z of SIDES) to.tube("#ffdf7e", [0.15, 0.15, 0.01], [0, 0, z * 0.038], { turn: [Math.PI / 2, 0, 0], sides: 14, bare: true }).slab(BRASS, [0.05, 0.17, 0.01], [0, 0, z * 0.046], { bare: true }); }, [0, 2.1, -0.05]);
  const notes = shop.several(root, NOTES, (to) => { to.slab("#8ccf8a", [0.36, 0.024, 0.19], [0, 0, 0]); for (const y of SIDES) to.slab("#e4f6d4", [0.28, 0.006, 0.12], [0, y * 0.014, 0], { bare: true }).tube("#5fa862", [0.04, 0.04, 0.006], [0, y * 0.018, 0], { sides: 8, bare: true }); });
  const light = shop.glow(root, 1.5, [0, 0.07, 0.7]);
  light.tint.set("#7fe0c0").multiplyScalar(0.7);
  /** Out of the slot, up, and down to the ground, where they lie for a while. */
  const [EVERY, FIRST, SLIDES, LANDS] = [6, 1, 0.16, 1.12];
  return {
    size: [1.3, 2.35, 0.95],
    move: ({ t, used, flying }) => {
      const into = (used ?? 0) % EVERY;
      const shown = used === undefined ? (hop(t, 4.3, 0.16) > 0 ? 1 : 0) : into < FIRST ? (Math.floor(into * 6) % 2 ? 1 : 2) : into < 2.6 ? 2 : 3;
      screens.forEach((one, i) => { one.visible = i === shown; one.tint.setScalar(lerp(0.96, 1.15, dusk.value)); });
      coin.rotation.y = t * roundsOf(flying === undefined ? 5 : 1);
      const shaking = flying !== undefined && into > FIRST - 0.4 && into < 2.2 ? Math.sin(t * 52) : 0;
      box.rotation.z = shaking * 0.012;
      box.scale.y = 1 + shaking * 0.012;
      notes.forEach((note, i) => {
        const since = flying === undefined ? -1 : into - FIRST - i * 0.17;
        note.visible = since > 0;
        const [out, up] = [clamp(since / SLIDES), clamp(since - SLIDES, 0, LANDS)];
        const side = noise(i * 3.1) * 2 - 1;
        const down = up >= LANDS ? 0 : 1;
        note.position.set(side * up * 0.75, Math.max(0.03 + i * 0.012, 0.66 + up * 1.75 - up * up * 2.1), 0.3 + out * 0.16 + up * lerp(0.35, 0.85, noise(i * 1.7)));
        note.rotation.set(down * up * (4 + i), side * up * 2.4, down * Math.sin(up * 7 + i) * 0.6);
        note.scale.setScalar(since > EVERY - FIRST - 1.4 - i * 0.1 ? 1e-3 : 1);
      });
    },
  };
};

const ENVELOPES = 2;
const letterBox: Make = (shop, root) => {
  const post = "#e0483c";
  const body = shop.one(root, (to) => {
    to.turned(IRON, [[0.4, 0], [0.4, 0.13], [0.34, 0.18]], [0, 0, 0], { sides: 14 }).turned(post, [[0.33, 0.16], [0.33, 1.24], [0, 1.24]], [0, 0, 0], { sides: 16 }).ring(shade(post, 0.82), [0.335, 0.022], [0, 0.42, 0], { turn: [Math.PI / 2, 0, 0], sides: 16, bare: true })
      .crate(shade(post, 0.86), [0.46, 0.1, 0.12], [0, 1.13, 0.3]).slab(IRON, [0.36, 0.07, 0.06], [0, 1.04, 0.32], { bare: true }).slab(CREAM, [0.34, 0.27, 0.03], [0, 0.76, 0.325]).ball(BRASS, [0.06, 0.06, 0.06], [0.2, 0.5, 0.29], { sides: 6, bare: true });
  });
  const poster = shop.poster(body, "collection", [0.31, 0.24], [0, 0.76, 0.343]);
  const lid = shop.one(body, (to) => { to.turned(post, [[0.35, -0.02], [0.42, 0.02], [0.42, 0.1], [0.34, 0.19], [0.16, 0.27], [0, 0.29]], [0, 0, 0], { sides: 16 }); }, [0, 1.25, 0]);
  /** It lives there, and answers for nothing. */
  const robin = shop.one(lid, (to) => {
    to.ball("#8a6a4a", [0.19, 0.19, 0.25], [0, 0.12, 0], { sides: 8 }).ball(RED, [0.15, 0.15, 0.12], [0, 0.11, 0.08], { sides: 7, bare: true }).cone(YELLOW, [0.025, 0.08, 4], [0, 0.17, 0.16], { turn: [Math.PI / 2, 0, 0], bare: true }).slab("#6d5238", [0.08, 0.03, 0.18], [0, 0.14, -0.17], { turn: [0.5, 0, 0] });
    for (const x of SIDES) to.ball(IRON, [0.03, 0.035, 0.03], [x * 0.055, 0.19, 0.1], { sides: 4, bare: true }).slab(IRON, [0.012, 0.08, 0.012], [x * 0.04, 0.02, 0.01], { bare: true });
  }, [0, 0.27, 0]);
  const envelopes = shop.several(root, ENVELOPES, (to) => { to.slab(CREAM, [0.32, 0.21, 0.025], [0, 0, 0]).sawn("#e9d6b0", [[-0.15, 0.1], [0.15, 0.1], [0, -0.03]], 0.006, [0, 0, 0.015], { bare: true }).ball(RED, [0.05, 0.05, 0.02], [0, -0.01, 0.02], { sides: 6, bare: true }); });
  const [EVERY, FLIES] = [2.6, 0.75];
  return {
    size: [0.95, 1.75, 0.95],
    move: ({ t, flying }) => {
      unlit(poster);
      /** When the last one went in. */
      const since = flying === undefined || flying < FLIES ? 99 : (flying - FLIES) % (EVERY / ENVELOPES);
      const gulp = Math.exp(-since * 5) * Math.cos(since * 17);
      body.scale.set(1 + gulp * 0.09, 1 - gulp * 0.11, 1 + gulp * 0.09);
      lid.position.y = 1.25 + Math.max(0, gulp) * 0.13;
      const looks = Math.floor(t / 1.7);
      robin.position.y = 0.27 + hop(t, 5.1, 0.3) * 0.12 + Math.max(0, gulp) * 0.2;
      robin.rotation.set(hop(t + 2, 3.4, 0.35) * 0.7, (noise(looks) - 0.5) * 2.2, 0);
      envelopes.forEach((one, i) => {
        const k = flying === undefined ? -1 : ((flying + EVERY - (i * EVERY) / ENVELOPES) % EVERY) / FLIES;
        one.visible = k >= 0 && k < 1 && (flying ?? 0) >= (i * EVERY) / ENVELOPES;
        one.position.set(lerp(0.35, 0, k), lerp(0.9, 1.04, k) + Math.sin(k * Math.PI) * 0.6, lerp(1.05, 0.34, k));
        one.rotation.set(lerp(0, -Math.PI / 2, smooth(k)), 0, (1 - k) * 5);
      });
    },
  };
};

const BLOOMS = ["#e8505b", "#f4c62f", "#f3a0b6", "#fbfaf6", "#9a6fd0", "#f0883a", "#f3a0b6"] as const;
const BUTTERFLIES = 2;
const flowerStall: Make = (shop, root) => {
  shop.one(root, (to) => {
    const green = "#8fbf9a";
    to.crate(green, [2.1, 0.4, 0.86], [0, 0.55, 0.08]).crate(CREAM, [2.2, 0.07, 0.96], [0, 0.77, 0.08]).crate(green, [2.1, 0.34, 0.36], [0, 0.95, -0.24]).crate(CREAM, [2.2, 0.07, 0.44], [0, 1.14, -0.24]);
    for (const x of SIDES) {
      to.ring(DARK_WOOD, [0.36, 0.045], [x * 0.86, 0.38, 0.56], { sides: 14 }).ball(BRASS, [0.13, 0.13, 0.1], [x * 0.86, 0.38, 0.58], { sides: 6, bare: true });
      for (let i = 0; i < 3; i++) to.slab(DARK_WOOD, [0.68, 0.045, 0.04], [x * 0.86, 0.38, 0.56], { turn: [0, 0, (i * Math.PI) / 3 + 0.3], bare: true });
      to.slab(DARK_WOOD, [0.1, 0.42, 0.1], [x * 0.9, 0.2, -0.24]);
    }
    to.tube(PINK, [0.045, 0.045, 1.6], [0, 1.9, -0.24], { sides: 7 });
  });
  const prices = shop.poster(shop.one(root, (to) => { to.slab("#b98242", [0.86, 0.4, 0.04], [0, 0, 0]); }, [0, 0.56, 0.54]), "prices", [0.84, 0.38], [0, 0, 0.025]);
  const bunches = BLOOMS.map((color, i) => shop.one(root, (to) => {
    const chance = chanceFor("bunch", i);
    to.turned(i % 2 ? "#d9dfe2" : "#f0b7a4", [[0.13, 0], [0.18, 0.26], [0.14, 0.26], [0, 0.2]], [0, 0, 0], { sides: 9 }).ball(i % 2 ? LEAF : LIGHT_LEAF, [0.4, 0.26, 0.36], [0, 0.34, 0], { sides: 7 });
    for (let k = 0; k < 6; k++) { const [angle, out] = [(k / 5) * TAU, k === 5 ? 0 : 0.13]; to.ball(k === 5 ? shade(color, 1.08) : color, [0.17, 0.14, 0.17], [Math.cos(angle) * out, 0.46 + (k === 5 ? 0.07 : chance.between(-0.03, 0.04)), Math.sin(angle) * out], { sides: 5, bare: k < 5 }); }
  }, i < 4 ? [(i - 1.5) * 0.5, 0.8, 0.24] : [(i - 5) * 0.62, 1.17, -0.24]));
  const parasol = shop.one(root, (to) => {
    for (let i = 0; i < 8; i++) {
      const [from, until] = [(i / 8) * TAU, TAU / 8];
      const color = i % 2 ? CREAM : PINK;
      to.put(new THREE.LatheGeometry([[1.38, -0.14], [1.42, 0], [0.85, 0.34], [0, 0.56]].map(([x, y]) => new THREE.Vector2(x, y)), 2, from, until), color).put(new THREE.LatheGeometry([[0, 0.5], [1.38, -0.14]].map(([x, y]) => new THREE.Vector2(x, y)), 2, from, until), shade(color, 0.86), [0, 0, 0], { bare: true });
    }
    to.ball(BRASS, [0.15, 0.17, 0.15], [0, 0.62, 0], { sides: 7 });
  }, [0, 2.46, -0.1]);
  const lights = shop.one(parasol, (to) => { for (let i = 0; i < 8; i++) { const angle = (i / 8) * TAU; bulb(to, [Math.sin(angle) * 1.38, -0.2, Math.cos(angle) * 1.38]); } });
  const glow = shop.glow(root, 2.6, [0, 0.07, 0.5]);
  glow.tint.set("#ffc890").multiplyScalar(0.7);
  const wings = Array.from({ length: BUTTERFLIES }, (_, i) => {
    const middle = new THREE.Object3D();
    root.add(middle);
    return { middle, pair: shop.several(middle, 2, (to) => { to.sawn(i ? "#f4c03a" : "#7fb8e8", [[0, -0.02], [0.1, -0.09], [0.14, 0.01], [0.17, 0.1], [0.08, 0.13], [0, 0.03]], 0.012, [0, 0, 0], { turn: [-Math.PI / 2, 0, 0], bare: true }); }) };
  });
  return {
    size: [2.4, 2.9, 1.3],
    move: ({ t, flying }) => {
      unlit(prices); lit(lights);
      parasol.rotation.set(Math.sin(t * roundsOf(4.1)) * 0.02, 0.2, Math.sin(t * roundsOf(5.3)) * 0.03);
      bunches.forEach((one, i) => {
        const jump = flying === undefined ? 0 : hop(flying + 1.4 - i * 0.2, 1.4, 0.45);
        one.position.y = (i < 4 ? 0.8 : 1.17) + jump * 0.2;
        one.rotation.z = Math.sin(t * roundsOf(3.1) + i * 1.3) * 0.045 + jump * (i % 2 ? 0.25 : -0.25);
      });
      wings.forEach(({ middle, pair }, i) => {
        const at = t * roundsOf(9 + i * 2.6) + i * 2.4;
        middle.position.set(Math.sin(at) * 1.15, 1.5 + Math.sin(at * 3) * 0.22 + i * 0.12, 0.42 + Math.cos(at * 2) * 0.3);
        middle.rotation.y = Math.atan2(Math.cos(at) * 1.15, -Math.sin(at * 2) * 0.6);
        pair.forEach((wing, side) => { wing.scale.x = side ? -1 : 1; wing.rotation.z = (side ? -1 : 1) * (0.25 + Math.abs(Math.sin(t * 11 + i)) * 0.95); });
      });
    },
  };
};

const RING_HALF = 2.12;
const boxingRing: Make = (shop, root, place) => {
  const { height } = place.up!;
  shop.one(root, (to) => {
    to.crate(NAVY, [4.6, height - 0.1, 4.6], [0, (height - 0.1) / 2, 0]).crate("#f6e6c6", [4.76, 0.12, 4.76], [0, height - 0.06, 0], { bevel: 0.03 });
    to.put(new THREE.RingGeometry(0.86, 1.04, 28).rotateX(-Math.PI / 2), RED, [0, height + 0.004, 0], { bare: true });
    for (let i = 0; i < 9; i++) for (const side of [0, 1, 3]) to.within([0, 0, 0], [0, (side * Math.PI) / 2, 0]).slab(i % 2 ? CREAM : RED, [0.5, 0.09, 0.02], [(i - 4) * 0.5, 0.06, 2.31], { bare: true });
    for (const x of SIDES) for (const z of SIDES) {
      const color = x * z > 0 ? RED : "#4f8fc4";
      to.tube(IRON, [0.07, 0.07, 1.16], [x * RING_HALF, height + 0.56, z * RING_HALF], { sides: 7 }).crate(color, [0.22, 0.92, 0.22], [x * (RING_HALF - 0.07), height + 0.66, z * (RING_HALF - 0.07)], { turn: [0, Math.PI / 4, 0] });
    }
    for (const [y, color] of [[0.42, "#4f8fc4"], [0.72, CREAM], [1.02, RED]] as const) for (let side = 0; side < 4; side++) to.within([0, height + y, 0], [0, (side * Math.PI) / 2, 0]).tube(color, [0.028, 0.028, RING_HALF * 2], [0, 0, RING_HALF], { turn: [0, 0, Math.PI / 2], sides: 5 });
    for (const [i, x] of [2.62, 2.98].entries()) to.crate(WOOD, [0.38, 0.34 - i * 0.17, 1], [x, 0.17 - i * 0.085, -0.6]).slab(TREAD, [0.42, 0.04, 1.08], [x, 0.36 - i * 0.17, -0.6]);
    const corner = to.within([-1.6, height, -1.6]);
    corner.tube(RED, [0.2, 0.2, 0.07], [0, 0.36, 0], { sides: 10 });
    for (let i = 0; i < 3; i++) corner.slab(IRON, [0.04, 0.36, 0.04], [Math.sin(i * 2.1) * 0.12, 0.17, Math.cos(i * 2.1) * 0.12], { bare: true });
    to.turned("#c9ced4", [[0.12, 0], [0.17, 0.26], [0.13, 0.26], [0, 0.18]], [1.66, height, -1.66], { sides: 9 });
    to.bent(IRON, [[-RING_HALF, height + 0.98, RING_HALF], [-RING_HALF - 0.2, height + 1.06, RING_HALF + 0.1], [-RING_HALF - 0.38, height + 1, RING_HALF + 0.18]], 0.03, { segments: 5, sides: 5 });
  });
  const bout = shop.poster(root, "bout", [2.9, 0.3], [0, height - 0.26, 2.325]);
  const lamps = shop.one(root, (to) => { for (const x of SIDES) for (const z of SIDES) to.ball("#ffffff", [0.24, 0.24, 0.24], [x * RING_HALF, height + 1.24, z * RING_HALF], { sides: 9, lit: true }); });
  shop.glow(root, 2.3, [0, height + 0.02, 0]).tint.set("#ffc890").multiplyScalar(0.5);
  shop.glow(root, 4.6, [0, 0.07, 0]).tint.set("#ffc890").multiplyScalar(0.7);
  const bell = shop.one(root, (to) => { to.turned(BRASS, [[0.2, -0.26], [0.17, -0.2], [0.13, -0.07], [0.06, 0], [0, 0.01]], [0, 0, 0], { sides: 12 }).tube(shade(BRASS, 0.6), [0.17, 0.17, 0.01], [0, -0.24, 0], { sides: 10, bare: true }).ball(IRON, [0.09, 0.09, 0.09], [0, -0.28, 0], { sides: 6, bare: true }); }, [-RING_HALF - 0.38, height + 0.98, RING_HALF + 0.18]);
  /** The bell rings at the start of every round. */
  const ROUND = 12;
  return {
    size: [5, 1.9, 5],
    move: ({ t, flying }) => {
      unlit(bout); lit(lamps);
      const since = flying === undefined ? undefined : flying % ROUND;
      bell.rotation.z = since === undefined ? Math.sin(t * roundsOf(3.3)) * 0.05 : Math.sin(since * 14) * Math.exp(-since * 0.75) * 0.8;
      bell.scale.setScalar(since === undefined ? 1 : 1 + Math.max(0, Math.sin(since * 28)) * Math.exp(-since * 1.4) * 0.22);
    },
  };
};

const [MAT, GIVES] = [1.2, 0.17];
const trampoline: Make = (shop, root, place) => {
  const { height, reach } = place.up!;
  shop.one(root, (to) => {
    for (let i = 0; i < 8; i++) to.within([0, height, 0], [0, (i / 8) * TAU, 0]).put(new THREE.TorusGeometry(MAT + 0.12, 0.13, 6, 4, TAU / 8), ["#5fb4d8", CREAM][i % 2]!, [0, 0, 0], { turn: [Math.PI / 2, 0, 0], size: [1, 1, 0.55] });
    for (let i = 0; i < 6; i++) { const angle = (i / 6) * TAU + 0.3; const [x, z] = [Math.cos(angle), Math.sin(angle)]; to.bent(IRON, [[x * 1.3, height - 0.04, z * 1.3], [x * 1.42, 0.3, z * 1.42], [x * 1.4, 0.03, z * 1.4]], 0.045, { segments: 4, sides: 5 }).ball(RED, [0.13, 0.09, 0.13], [x * 1.4, 0.04, z * 1.4], { sides: 6, bare: true }); }
    const steps = to.within([1.62, 0, -0.5], [0, -0.3, 0]);
    steps.crate(WOOD, [0.32, 0.18, 0.62], [0.24, 0.09, 0]).slab(TREAD, [0.36, 0.04, 0.7], [0.24, 0.2, 0]).crate(WOOD, [0.32, 0.38, 0.62], [-0.08, 0.19, 0]).slab(TREAD, [0.36, 0.04, 0.7], [-0.08, 0.4, 0]);
  });
  /** One metre deep, and then pressed flat. */
  const mat = shop.one(root, (to) => {
    const deep = (out: number) => -(1 - (out / MAT) ** 2);
    const rows = [1, 0.8, 0.56, 0.3, 0].map((share): Pair => [share * MAT, deep(share * MAT)]);
    to.turned("#4b4a7c", rows.slice(0, 3), [0, 0, 0], { sides: 24, bare: true }).turned("#6f6cb0", rows.slice(2, 4), [0, 0, 0], { sides: 24, bare: true }).turned(YELLOW, rows.slice(3), [0, 0, 0], { sides: 24, bare: true });
  }, [0, height, 0]);
  const lights = shop.one(root, (to) => { for (let i = 0; i < 8; i++) { const angle = ((i + 0.5) / 8) * TAU; bulb(to, [Math.sin(angle) * (MAT + 0.27), height, Math.cos(angle) * (MAT + 0.27)], 0.12); } });
  shop.glow(root, 2.6, [0, 0.07, 0]).tint.set("#ffc890").multiplyScalar(0.6);
  let given = 0;
  return {
    size: [3, 0.85, 3],
    move: ({ eased, feet }) => {
      lit(lights);
      const load = feet.reduce((most, { x, y, z }) => (Math.hypot(x, z) < reach + 0.2 ? Math.max(most, 1 - clamp((y - height) / 0.16)) : most), 0);
      given += (load * GIVES - given) * Math.min(1, eased * 3);
      mat.scale.y = Math.max(0.01, given);
    },
    givesAt: (x, z) => given * Math.max(0, 1 - Math.hypot(x, z) ** 2 / MAT ** 2),
  };
};

const [TILES, TILE] = [5, 0.92];
const TILE_COLORS = ["#ff6f91", "#ffc93c", "#4fd0c4", "#9b7bff", "#ff9a4a", "#6fc7ff"].map((one) => new THREE.Color(one));
/** Which colour a tile has on a beat, and whether it is lit. */
const PATTERNS: readonly ((x: number, z: number, beat: number) => readonly [color: number, isLit: boolean])[] = [
  (x, z, beat) => [beat + ((x + z) % 2) * 2, (x + z + beat) % 2 === 0],
  (x, z, beat) => { const ring = Math.max(Math.abs(x - 2), Math.abs(z - 2)); return [ring + beat, (ring + beat) % 3 > 0]; },
  (x, z, beat) => [x + beat, (x + z * 2 + beat) % 4 < 2],
  (x, z, beat) => [Math.floor(noise(x * 7.3 + z * 3.1 + beat * 1.9) * 6), noise(x * 2.7 + z * 9.1 + beat * 5.3) > 0.45],
];
const [BEAT, BEATS_A_PATTERN, MELODY] = [0.46, 16, 3];
const danceFloor: Make = (shop, root, place) => {
  const { height } = place.up!;
  shop.one(root, (to) => {
    to.crate("#4a3f73", [TILE * TILES + 0.34, 0.05, TILE * TILES + 0.34], [0, 0.025, 0]);
  });
  const tiles = shop.several(root, TILES * TILES, (to) => { to.slab("#ffffff", [TILE - 0.07, height, TILE - 0.07], [0, height / 2, 0], { lit: true, bare: true }); });
  tiles.forEach((tile, i) => tile.position.set(((i % TILES) - 2) * TILE, 0, (Math.floor(i / TILES) - 2) * TILE));
  /** Every other bulb is on at a time. */
  const rim = [0, 1].map((odd) => shop.one(root, (to) => { for (let i = odd; i < 10; i += 2) for (const side of SIDES) { const along = (i - 4.5) * 0.49; bulb(to, [along, 0.06, side * 2.4], 0.1); bulb(to, [side * 2.4, 0.06, along], 0.1); } }));
  const jukebox = shop.one(root, (to) => {
    const wood = "#b5493c";
    to.sawn(YELLOW, [[-0.52, 0], [0.52, 0], [0.52, 0.86], [0.4, 1.2], [0.18, 1.38], [-0.18, 1.38], [-0.4, 1.2], [-0.52, 0.86]], 0.42, [0, 0.05, -0.05]).sawn(wood, [[-0.42, 0], [0.42, 0], [0.42, 0.82], [0.32, 1.1], [0.14, 1.26], [-0.14, 1.26], [-0.32, 1.1], [-0.42, 0.82]], 0.54, [0, 0.08, 0])
      .crate(IRON, [1.12, 0.12, 0.64], [0, 0.06, 0]).slab(IRON, [0.6, 0.3, 0.03], [0, 0.32, 0.275], { bare: true });
    for (let i = 0; i < 5; i++) to.slab(BRASS, [0.025, 0.3, 0.03], [(i - 2) * 0.12, 0.32, 0.29], { bare: true });
  }, [-2.95, 0, -1.7]);
  jukebox.rotation.y = 0.6;
  const window = shop.one(jukebox, (to) => { to.sawn("#ffffff", [[-0.31, 0], [0.31, 0], [0.31, 0.24], [0.22, 0.46], [0.1, 0.56], [-0.1, 0.56], [-0.22, 0.46], [-0.31, 0.24]], 0.02, [0, 0.6, 0.275], { lit: true, bare: true }); });
  const record = shop.one(jukebox, (to) => { to.tube("#33304a", [0.19, 0.19, 0.02], [0, 0, 0], { turn: [Math.PI / 2, 0, 0], sides: 16, bare: true }).tube(RED, [0.07, 0.07, 0.022], [0, 0, 0.002], { turn: [Math.PI / 2, 0, 0], sides: 10, bare: true }).slab(CREAM, [0.1, 0.012, 0.004], [0.12, 0, 0.013], { bare: true }); }, [0, 0.86, 0.295]);
  const melody = shop.several(root, MELODY, (to) => { to.ball("#ffffff", [0.2, 0.15, 0.1], [0, 0, 0], { sides: 8, turn: [0, 0, 0.4], lit: true }).slab("#ffffff", [0.045, 0.38, 0.045], [0.08, 0.19, 0], { lit: true }).slab("#ffffff", [0.17, 0.09, 0.045], [0.15, 0.34, 0], { turn: [0, 0, -0.4], lit: true }); });
  const glow = shop.glow(root, 5, [0, 0.054, 0]);
  const mixed = new THREE.Color();
  return {
    size: [5, 0.4, 5],
    move: ({ t, used, flying, feet }) => {
      const beat = Math.floor((flying === undefined ? t * 0.4 : t) / BEAT);
      const pattern = PATTERNS[Math.floor(beat / BEATS_A_PATTERN) % PATTERNS.length]!;
      const night = dusk.value;
      const fades = 1 - (((flying === undefined ? t * 0.4 : t) / BEAT) % 1) * 0.35;
      tiles.forEach((tile, i) => {
        const [x, z] = [i % TILES, Math.floor(i / TILES)];
        const [color, isLit] = pattern(x, z, beat);
        const isTrodden = feet.some((one) => one.y < 0.3 && Math.abs(one.x - tile.position.x) < TILE / 2 && Math.abs(one.z - tile.position.z) < TILE / 2);
        if (used === undefined) tile.tint.copy(TILE_COLORS[(x + z) % 6]!).lerp(mixed.set("#fff6e2"), isLit ? 0.12 : 0.5).multiplyScalar(lerp(0.94, isLit ? 0.72 : 0.42, night));
        else if (isLit) tile.tint.copy(TILE_COLORS[color % 6]!).multiplyScalar(1.12 * fades);
        else tile.tint.copy(TILE_COLORS[(x + z) % 6]!).lerp(mixed.set("#5f50a0"), 0.62).multiplyScalar(lerp(1, 0.8, night));
        if (isTrodden) tile.tint.lerp(mixed.set("#fffbe8"), 0.7);
      });
      rim.forEach((one, i) => lit(one, (beat + i) % 2 ? 1 : 0.62));
      const pulse = flying === undefined ? 0 : 1 - ((t / BEAT) % 1);
      jukebox.scale.set(1 + pulse * 0.05, 1 - pulse * 0.07, 1 + pulse * 0.05);
      window.tint.copy(TILE_COLORS[Math.floor(beat / 2) % 6]!).lerp(mixed.set("#fff6e2"), 0.45).multiplyScalar(lerp(0.85, 1.05, night));
      record.rotation.z = -t * roundsOf(flying === undefined ? 6 : 1.4);
      glow.tint.copy(TILE_COLORS[beat % 6]!).multiplyScalar(used === undefined ? 0.45 : 1.3);
      melody.forEach((one, i) => {
        const k = flying === undefined ? 1 : ((flying / 1.9 + i / MELODY) % 1);
        one.visible = flying !== undefined;
        one.tint.copy(TILE_COLORS[i * 2]!);
        one.position.set(-2.8 + Math.sin(k * 7 + i * 2) * 0.2 + k * 0.5, 1.5 + k * 1.15, -1.6 + i * 0.1);
        one.rotation.z = Math.sin(k * 9 + i) * 0.3;
        one.scale.setScalar(Math.max(1e-3, popped(k / 0.15) * (1 - smooth((k - 0.75) / 0.25))));
      });
    },
  };
};

const [SPARKS, PUFFS] = [9, 3];
const campfire: Make = (shop, root) => {
  shop.one(root, (to) => {
    const chance = chanceFor("campfire");
    to.put(new THREE.CircleGeometry(0.78, 16).rotateX(-Math.PI / 2), "#6e5a4c", [0, 0.034, 0], { bare: true });
    for (let i = 0; i < 10; i++) { const angle = (i / 10) * TAU; const size = chance.between(0.27, 0.35); to.ball(i % 3 ? "#bfb19c" : "#a99a88", [size, size * 0.78, size], [Math.cos(angle) * 0.68, 0.08, Math.sin(angle) * 0.68], { sides: 6, turn: [0, angle, 0] }); }
    for (let i = 0; i < 4; i++) to.within([0, 0.2, 0], [0, (i / 4) * TAU + 0.4, 0]).tube(i % 2 ? WOOD : "#8d6242", [0.07, 0.085, 0.78], [0, 0, 0.18], { turn: [Math.PI / 2 - 0.42, 0, 0], sides: 6 });
    for (const x of SIDES) {
      const log = to.within([x * 1.75, 0.2, 0.05], [0, x * 0.3, 0]);
      log.tube("#8d6242", [0.2, 0.2, 1.3], [0, 0, 0], { turn: [Math.PI / 2, 0, 0], sides: 9 });
      for (const z of SIDES) log.tube("#e2bd86", [0.15, 0.15, 0.02], [0, 0, z * 0.65], { turn: [Math.PI / 2, 0, 0], sides: 9, bare: true }).tube("#c99a62", [0.07, 0.07, 0.03], [0, 0, z * 0.65], { turn: [Math.PI / 2, 0, 0], sides: 7, bare: true });
    }
    for (const [x, z, lean] of [[-0.95, 0.42, -0.86], [1, 0.3, 0.9]] as const) to.within([x, 0.02, z], [0, -Math.atan2(z * 0.8, -x), 0]).tube(DARK_WOOD, [0.016, 0.022, 0.95], [Math.abs(Math.sin(lean)) * 0.42, 0.3, 0], { turn: [0, 0, -0.95], sides: 4 }).tube("#fffaf0", [0.07, 0.07, 0.13], [Math.abs(Math.sin(lean)) * 0.42 + 0.38, 0.57, 0], { turn: [0, 0, -0.95], sides: 8 });
  });
  const embers = shop.one(root, (to) => { to.ball("#ff7a34", [0.62, 0.16, 0.62], [0, 0.12, 0], { sides: 8, lit: true, bare: true }); });
  const flame = (to: Carving) => { to.turned("#ffe58a", [[0, 0], [0.17, 0.06], [0.23, 0.22]], [0, 0, 0], { sides: 7, lit: true }).turned("#ffb640", [[0.23, 0.22], [0.2, 0.42], [0.14, 0.6]], [0, 0, 0], { sides: 7, lit: true }).turned("#f4703a", [[0.14, 0.6], [0.07, 0.8], [0, 0.98]], [0, 0, 0], { sides: 7, lit: true }); };
  const flames = shop.several(root, 4, flame);
  const sparks = shop.several(root, SPARKS, (to) => { to.put(new THREE.OctahedronGeometry(0.04, 0), "#ffcf6a", [0, 0, 0], { lit: true, bare: true }); });
  const puffs = shop.several(root, PUFFS, (to) => { to.ball("#ffffff", [0.34, 0.3, 0.34], [0, 0, 0], { sides: 7, lit: true, bare: true }); });
  const glow = shop.glow(root, 4.6, [0, 0.07, 0]);
  const smoke = new THREE.Color();
  const [BY_DAY, BY_NIGHT] = [new THREE.Color("#efe9e2"), new THREE.Color("#5d5480")];
  let roars = 0;
  return {
    size: [2.2, 1.1, 1.9],
    move: ({ t, used, eased }) => {
      const night = dusk.value;
      roars += ((used === undefined ? 0 : 1) - roars) * eased * 0.25;
      const size = lerp(0.62, 0.95, night) + roars * 0.25;
      flames.forEach((one, i) => {
        const [angle, out] = [i * 2.1, i ? 0.2 : 0];
        one.position.set(Math.cos(angle) * out, 0.12, Math.sin(angle) * out);
        const lick = Math.sin(t * (6.3 + i * 1.7) + i * 2) * 0.12 + Math.sin(t * (11.1 - i * 1.3)) * 0.07;
        one.scale.set(size * (i ? 0.72 : 1.05) * (1 - lick * 0.5), size * (i ? 0.62 + (i % 2) * 0.16 : 1.05) * (1 + lick), size * (i ? 0.72 : 1.05) * (1 - lick * 0.5));
        one.rotation.set(Math.sin(t * 4.1 + i) * 0.09 + Math.sin(angle) * out * 0.7, t * 0.7 + i, Math.cos(t * 5.3 + i * 2) * 0.09 - Math.cos(angle) * out * 0.7);
      });
      embers.tint.setScalar(0.85 + Math.sin(t * 3.7) * 0.12);
      sparks.forEach((one, i) => {
        const life = (t * (0.42 + noise(i) * 0.25) + noise(i * 2.3)) % 1;
        one.visible = i < lerp(2, 6, night) + roars * 6;
        one.position.set((noise(i * 5.1) - 0.5) * 0.4 + Math.sin(life * 8 + i) * 0.16 * life, 0.5 + life * (1.3 + roars), (noise(i * 3.7) - 0.5) * 0.4 + Math.cos(life * 6 + i) * 0.12);
        one.scale.setScalar(Math.max(1e-3, 1.25 * (1 - life)));
      });
      puffs.forEach((one, i) => {
        const life = (t / 4.2 + i / PUFFS) % 1;
        one.position.set(Math.sin(life * 5 + i) * 0.08 - life * 1.1, 0.75 + size * 0.7 + life * 1.3, -life * 0.4);
        one.scale.setScalar(Math.max(1e-3, (0.6 + life) * smooth(life / 0.2) * (1 - smooth((life - 0.6) / 0.4))));
        one.tint.copy(smoke.copy(BY_DAY).lerp(BY_NIGHT, night));
      });
      glow.tint.set("#ff9a4a").multiplyScalar(0.8 + roars * 0.25 + Math.sin(t * 7.3) * 0.07 + Math.sin(t * 12.1) * 0.05);
    },
  };
};

const [POND_WIDE, POND_DEEP, RIPPLES] = [2.45, 1.45, 6];
const waterFor = (ripples: readonly THREE.Vector3[]) => new THREE.ShaderMaterial({
  fog: true, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), seconds, dusk, ripples: { value: ripples } },
  vertexShader: `attribute float rim; varying vec2 vAt; varying float vRim;
#include <fog_pars_vertex>
void main() { vAt = position.xz; vRim = rim; vec4 mvPosition = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * mvPosition;
#include <fog_vertex>
}`,
  fragmentShader: `uniform float seconds, dusk; uniform vec3 ripples[${RIPPLES}]; varying vec2 vAt; varying float vRim;
#include <fog_pars_fragment>
void main() {
  float wobble = sin(vAt.x * 5. + seconds * 1.1) * .012 + sin(vAt.y * 7. - seconds * .9) * .012;
  vec3 color = mix(vec3(.13, .43, .55), vec3(.22, .56, .64), step(.62, vRim + wobble * 2.));
  color = mix(color, vec3(.36, .7, .72), step(.85, vRim + wobble));
  float wave = fract(vAt.y * 1.3 + vAt.x * .22 + sin(vAt.x * 2.3) * .16 + seconds * .05), dash = sin(vAt.x * 2.9 + floor(vAt.y * 1.3 + vAt.x * .22 + sin(vAt.x * 2.3) * .16 + seconds * .05) * 2.4);
  color = mix(color, vec3(.55, .82, .84), .6 * step(.95, wave) * step(.5, dash) * step(vRim, .8));
  for (int i = 0; i < ${RIPPLES}; i++) { float age = ripples[i].z, far = length((vAt - ripples[i].xy) * vec2(1., 1.15)); color = mix(color, vec3(.74, .93, .92), step(abs(far - .12 - age * .5), .05 * (1. - age * .5)) * step(age, 2.) * step(.01, age) * (1. - age * .35)); }
  color = mix(color, vec3(.88, .97, .94), step(.962 + wobble, vRim));
  color *= mix(vec3(1.), vec3(.42, .4, .74), dusk);
  vec2 moon = vAt - vec2(1.05, .42); moon.x += sin(moon.y * 26. + seconds * 1.7) * .05;
  color = mix(color, vec3(1., .95, .78), dusk * step(length(moon * vec2(1., 1.25)), .27) * step(.2, fract(moon.y * 7. + .1)));
  gl_FragColor = vec4(color, 1.);
#include <colorspace_fragment>
#include <fog_fragment>
}`,
});
const layDuck = (to: Carving, isGrown: boolean) => {
  const [feathers, bill] = [isGrown ? "#fffaf0" : "#ffd95a", "#f0883a"];
  to.ball(feathers, [0.36, 0.3, 0.56], [0, 0.1, 0], { sides: 10 }).cone(feathers, [0.12, 0.26, 6], [0, 0.2, -0.3], { turn: [-1, 0, 0] }).ball(feathers, [0.26, 0.26, 0.27], [0, 0.42, 0.2], { sides: 9 }).tube(feathers, [0.075, 0.11, 0.2], [0, 0.28, 0.18], { sides: 7 }).ball(bill, [0.13, 0.05, 0.18], [0, 0.4, 0.37], { sides: 6 });
  for (const x of SIDES) { to.ball(IRON, [0.04, 0.05, 0.04], [x * 0.09, 0.46, 0.3], { sides: 5, bare: true }); if (isGrown) to.ball("#ece2d0", [0.08, 0.2, 0.38], [x * 0.17, 0.14, -0.04], { sides: 7, turn: [0.2, 0, 0] }); }
  if (isGrown) to.tube(NAVY, [0.14, 0.12, 0.06], [0, 0.55, 0.19], { sides: 10 }).tube("#fffaf0", [0.17, 0.14, 0.06], [0, 0.61, 0.18], { sides: 10 }).ball(BRASS, [0.05, 0.05, 0.03], [0, 0.56, 0.32], { sides: 5, bare: true });
};
/** The round the duck makes, and how long it takes for it. */
const ROUNDS = 38;
const duckAt = (t: number): Pair => { const at = t * roundsOf(ROUNDS); return [Math.cos(at) * 1.5, Math.sin(at) * 0.78 + Math.sin(at * 2) * 0.1]; };
const FLOAT: Pair = [-0.15, -0.1];
const pond: Make = (shop, root, place) => {
  const { x, z } = place.at;
  const shore = blob(x, z, POND_DEEP, 30, 0.09, POND_WIDE / POND_DEEP).map(([px, pz]): Pair => [px - x, pz - z]);
  shop.one(root, (to) => {
    const chance = chanceFor("pond");
    to.put(new THREE.ShapeGeometry(new THREE.Shape(shore.map(([px, pz]) => new THREE.Vector2(px * 1.07, -pz * 1.11)))).rotateX(-Math.PI / 2), "#cdb27c", [0, 0.032, 0], { bare: true });
    shore.forEach(([px, pz], i) => { if (i % 3 === 1 || chance.roll() < 0.25) return; const size = chance.between(0.24, 0.42); to.ball(chance.pick(["#bfb19c", "#a99a88", "#d3c6ae"]), [size, size * 0.6, size * 0.86], [px * 1.05, 0.06, pz * 1.08], { sides: 6, turn: [0, chance.between(0, 3), 0] }); });
    for (const [rx, rz, count] of [[-2.2, -0.75, 5], [2.05, 0.85, 4]] as const) for (let i = 0; i < count; i++) {
      const [dx, dz, tall] = [chance.between(-0.28, 0.28), chance.between(-0.16, 0.16), chance.between(0.65, 1.05)];
      to.cone(i % 2 ? LEAF : DARK_LEAF, [0.05, tall, 4], [rx + dx, tall / 2, rz + dz], { turn: [0, 0, -dx * 0.5] });
      if (i % 2 === 0) to.tube("#8a5a3a", [0.055, 0.055, 0.24], [rx + dx + 0.1, tall + 0.05, rz + dz], { sides: 6 }).slab(DARK_LEAF, [0.02, tall, 0.02], [rx + dx + 0.1, tall / 2, rz + dz], { bare: true });
    }
    for (const px of SIDES) to.slab(DARK_WOOD, [0.07, 0.62, 0.07], [-1.72 + px * 0.34, 0.31, 1.52]);
    to.crate(WOOD, [0.98, 0.52, 0.06], [-1.72, 0.62, 1.56]);
  });
  const rules = shop.poster(root, "rules", [0.9, 0.46], [-1.72, 0.62, 1.595]);
  const pads = [[1.35, -0.62, 0.3], [1.72, -0.3, 0.22], [-1.5, 0.62, 0.32], [-1.05, 0.85, 0.2]] as const;
  const lilies = pads.map(([px, pz, size], i) => shop.one(root, (to) => { to.put(new THREE.CylinderGeometry(size, size, 0.02, 12, 1, false, i, TAU - 0.55), LEAF, [0, 0, 0]); }, [px, 0.055, pz]));
  const blooms = shop.one(root, (to) => { for (const i of [0, 2]) { const [px, pz] = pads[i]!; for (let k = 0; k < 6; k++) to.within([px, 0.07, pz], [0, (k / 6) * TAU, 0]).cone(k % 2 ? "#ffd9e6" : "#ffb3cd", [0.055, 0.19, 4], [0, 0.07, 0.06], { turn: [0.65, 0, 0], lit: true, bare: true }); to.ball("#ffe27a", [0.09, 0.09, 0.09], [px, 0.12, pz], { sides: 6, lit: true, bare: true }); } });
  const [duck] = [shop.one(root, (to) => layDuck(to, true))];
  const ducklings = shop.several(root, 2, (to) => layDuck(to.within([0, 0, 0], [0, 0, 0], [0.55, 0.55, 0.55]), false));
  const float = shop.one(root, (to) => { to.ball(RED, [0.17, 0.17, 0.17], [0, 0.04, 0], { sides: 8 }).tube(CREAM, [0.088, 0.088, 0.03], [0, 0.04, 0], { sides: 9, bare: true }).tube(CREAM, [0.018, 0.018, 0.2], [0, 0.18, 0], { sides: 5 }); });
  const fish = shop.one(root, (to) => { to.ball("#f08a3a", [0.13, 0.2, 0.38], [0, 0, 0], { sides: 8 }).cone("#f4b03a", [0.13, 0.18, 4], [0, 0, -0.24], { turn: [Math.PI / 2, 0, 0], size: [0.35, 1, 1] }); for (const px of SIDES) to.ball(IRON, [0.03, 0.04, 0.04], [px * 0.055, 0.03, 0.12], { sides: 4, bare: true }); });
  const ripples = Array.from({ length: RIPPLES }, () => new THREE.Vector3(0, 0, 9));
  const surface = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0, ...shore.flatMap(([px, pz]) => [px, 0, pz])], 3)).setAttribute("rim", new THREE.Float32BufferAttribute([0, ...shore.map(() => 1)], 1)).setIndex(shore.flatMap((_, i) => [0, ((i + 1) % shore.length) + 1, i + 1]));
  const water = new THREE.Mesh(surface, waterFor(ripples));
  water.position.y = 0.045;
  root.add(water);
  const [WAKE, BITES, LEAPS, IN_THE_AIR] = [1.7, 4.4, 9, 0.95];
  const [RISES, FALLS]: readonly [Pair, Pair] = [[-0.95, 0.35], [0.2, 0.62]];
  return {
    size: [5.2, 0.7, 3.4],
    move: ({ t, used, flying }) => {
      unlit(rules);
      blooms.tint.copy(lit(blooms)).lerp(new THREE.Color(1, 1, 1), 0.55);
      const swim = (one: Piece, behind: number, bob: number) => {
        const [px, pz] = duckAt(t - behind);
        const [nx, nz] = duckAt(t - behind + 0.2);
        one.position.set(px, 0.045 + Math.sin(t * 2.6 + behind) * bob, pz);
        one.rotation.set(Math.sin(t * 2.6 + behind + 0.8) * 0.05, Math.atan2(nx - px, nz - pz), Math.sin(t * 1.9 + behind) * 0.05);
      };
      swim(duck, 0, 0.022);
      /** Now and then there is something down there. */
      duck.rotation.x += hop(t, 11, 1.5) * 1.15;
      ducklings.forEach((one, i) => swim(one, 2.7 + i * 1.7, 0.016));
      lilies.forEach((one, i) => { one.position.y = 0.055 + Math.sin(t * 1.3 + i * 2) * 0.006; one.rotation.y = Math.sin(t * 0.4 + i) * 0.14; });
      for (let i = 0; i < 3; i++) { const age = ((t / WAKE + i / 3) % 1) * WAKE; const [px, pz] = duckAt(t - age); ripples[i]!.set(px, pz, age); }
      const bite = flying === undefined ? 0 : hop(flying + 1.2, BITES, 0.7);
      float.visible = used !== undefined;
      float.position.set(FLOAT[0], 0.05 + Math.sin(t * 3.1) * 0.02 - bite * 0.24, FLOAT[1]);
      float.rotation.set(Math.sin(t * 2.1) * 0.16, 0, 0.2 + Math.cos(t * 2.7) * 0.14 + bite * 0.5);
      ripples[3]!.set(...FLOAT, used === undefined ? 9 : bite > 0 ? 0.25 + (1 - bite) * 0.6 : (t % 1.6) + 0.02);
      /** One leaps out of the water, more often while somebody tries to catch it. */
      const since = (flying ?? t) % (flying === undefined ? 24 : LEAPS) - (flying === undefined ? 20 : 5.6);
      const k = clamp(since / IN_THE_AIR);
      fish.visible = k > 0 && k < 1;
      fish.position.set(lerp(RISES[0], FALLS[0], k), Math.sin(k * Math.PI) * 0.95 - 0.08, lerp(RISES[1], FALLS[1], k));
      fish.rotation.set(lerp(-1.25, 1.25, k), Math.atan2(FALLS[0] - RISES[0], FALLS[1] - RISES[1]), 0, "YXZ");
      ripples[4]!.set(...RISES, since > 0 ? since + 0.01 : 9);
      ripples[5]!.set(...FALLS, since > IN_THE_AIR ? since - IN_THE_AIR + 0.01 : 9);
    },
  };
};

const telescope: Make = (shop, root, place) => {
  shop.one(root, (to) => {
    to.tube(STONE, [0.78, 0.84, 0.12], [0, 0.07, 0], { sides: 14 }).tube(shade(STONE, 1.07), [0.52, 0.58, 0.11], [0, 0.18, 0], { sides: 14 }).turned("#3f6a8a", [[0.24, 0.23], [0.2, 0.32], [0.09, 0.44], [0.08, 1.24], [0.14, 1.32], [0.14, 1.38], [0, 1.38]], [0, 0, 0], { sides: 12 });
  });
  const head = new THREE.Object3D();
  head.position.y = 1.6;
  root.add(head);
  shop.one(head, (to) => {
    for (const x of SIDES) to.slab("#3f6a8a", [0.06, 0.36, 0.14], [x * 0.24, -0.08, 0]).ball(BRASS, [0.12, 0.14, 0.14], [x * 0.28, 0, 0], { sides: 7 });
    to.crate("#3f6a8a", [0.54, 0.08, 0.18], [0, -0.24, 0]);
  });
  const barrelPiece = shop.one(head, (to) => {
    const along: Triple = [Math.PI / 2, 0, 0];
    to.tube(BRASS, [0.17, 0.13, 0.76], [0, 0, 0.26], { turn: along, sides: 14 }).tube(shade(BRASS, 1.12), [0.215, 0.2, 0.13], [0, 0, 0.68], { turn: along, sides: 14 }).tube("#3f6a8a", [0.145, 0.145, 0.1], [0, 0, 0.02], { turn: along, sides: 14 }).tube(BRASS, [0.1, 0.085, 0.34], [0, 0, -0.28], { turn: along, sides: 10 }).tube(IRON, [0.075, 0.11, 0.09], [0, 0, -0.48], { turn: along, sides: 10 });
  });
  const lens = shop.one(barrelPiece, (to) => { to.tube("#bfeaf4", [0.165, 0.165, 0.02], [0, 0, 0.75], { turn: [Math.PI / 2, 0, 0], sides: 14, lit: true, bare: true }).slab("#ffffff", [0.05, 0.2, 0.01], [-0.04, 0, 0.765], { turn: [0, 0, -0.6], lit: true, bare: true }); });
  shop.one(root, (to) => { to.crate(RED, [0.3, 0.36, 0.2], [0, 0.92, 0.13]).slab(IRON, [0.1, 0.02, 0.02], [0, 1.03, 0.235], { bare: true }); });
  const coin = shop.poster(root, "coin", [0.24, 0.17], [0, 0.89, 0.236]);
  const lamp = shop.one(root, (to) => { for (const x of SIDES) bulb(to, [x * 0.62, 0.2, 0.32], 0.17); });
  shop.glow(root, 2, [0, 0.14, 0]).tint.set("#ffc890").multiplyScalar(0.7);
  const glint = shop.one(barrelPiece, (to) => { to.sawn("#fffbe0", Array.from({ length: 8 }, (_, i): Pair => { const [angle, out] = [(i / 8) * TAU, i % 2 ? 0.05 : 0.24]; return [Math.sin(angle) * out, Math.cos(angle) * out]; }), 0.01, [0, 0, 0], { lit: true, bare: true }); }, [0.09, 0.09, 0.8]);
  /** Away from whoever looks through it. */
  const fromEye = Math.atan2(place.at.x - place.spot.x, place.at.z - place.spot.z);
  let [pitch, yaw] = [0.06, 0];
  return {
    size: [1.5, 1.95, 1.5],
    move: ({ t, used, flying, eased }) => {
      unlit(coin); lit(lamp);
      const goal = used === undefined ? [0.06, Math.sin(t * roundsOf(23)) * 0.7] : [-0.4 + Math.sin(t * roundsOf(5.7)) * 0.05, fromEye + Math.sin(t * roundsOf(8.3)) * 0.08];
      pitch += (goal[0]! - pitch) * eased * 0.4;
      yaw += (goal[1]! - yaw) * eased * 0.4;
      head.rotation.y = yaw;
      barrelPiece.rotation.x = pitch;
      lens.tint.setScalar(lerp(1, 0.75, dusk.value));
      const shine = flying === undefined ? hop(t, 7, 0.5) * 0.7 : hop(flying, 1.9, 0.7);
      glint.visible = shine > 0.02;
      glint.scale.setScalar(Math.max(1e-3, shine));
      glint.rotation.z = shine * 1.2;
    },
  };
};

const SQUARE_WIDE = 0.105;
type Move = readonly [piece: number, x: number, z: number];
/** Where they stand at first: kings, then pawns. Even ones are white. */
const OPENING: readonly Pair[] = [[4, 7], [4, 0], [3, 5], [3, 2], [5, 6], [6, 1], [1, 6], [1, 2], [7, 5], [4, 3]];
const GAME: readonly Move[] = [[4, 5, 5], [5, 6, 3], [0, 3, 6], [9, 4, 4], [6, 1, 4], [1, 5, 1], [8, 7, 4], [7, 1, 3], [2, 3, 4], [3, 2, 3]];
/** After the last move they take them all back, and nobody says a word. */
const boardAfter = (moves: number) => { const turn = moves % (GAME.length * 2); const played = GAME.slice(0, turn <= GAME.length ? turn : GAME.length * 2 - turn); return OPENING.map((at, piece): Pair => { const last = played.findLast(([one]) => one === piece); return last ? [last[1], last[2]] : at; }); };
const chessTable: Make = (shop, root) => {
  const TOP = 0.8;
  shop.one(root, (to) => {
    to.turned(STONE, [[0.42, 0.02], [0.4, 0.1], [0.16, 0.2], [0.12, 0.6], [0.3, 0.72]], [0, 0, 0], { sides: 12 }).tube(STONE, [0.68, 0.66, 0.08], [0, TOP - 0.06, 0], { sides: 18 }).crate(DARK_WOOD, [0.94, 0.05, 0.94], [0, TOP - 0.005, 0]);
    for (const [x, color] of [[-1.18, CREAM], [1.18, "#4b4356"]] as const) to.within([x, 0, 0]).turned(WOOD, [[0.24, 0.02], [0.2, 0.08], [0.09, 0.16], [0.09, 0.4], [0.24, 0.46]], [0, 0, 0], { sides: 10 }).tube(color, [0.28, 0.27, 0.1], [0, 0.5, 0], { sides: 12 });
    const cup = to.within([0.56, TOP - 0.02, 0.18]);
    cup.tube(CREAM, [0.1, 0.1, 0.015], [0, 0.01, 0], { sides: 10 }).turned("#5fb4d8", [[0.04, 0.02], [0.065, 0.1], [0.055, 0.1], [0, 0.08]], [0, 0, 0], { sides: 9 });
  });
  const squares = shop.poster(root, "squares", [SQUARE_WIDE * 8, SQUARE_WIDE * 8], [0, TOP + 0.024, 0]);
  squares.rotation.x = -Math.PI / 2;
  const [king, pawn]: readonly (readonly Pair[])[] = [[[0.05, 0], [0.05, 0.03], [0.024, 0.07], [0.022, 0.15], [0.046, 0.19], [0.03, 0.215], [0, 0.22]], [[0.044, 0], [0.044, 0.025], [0.02, 0.055], [0.018, 0.085], [0.036, 0.115], [0, 0.155]]];
  const pieces = OPENING.map((_, i) => i).map((i) => ({ i, kind: Number(i > 1) * 2 + (i % 2) }));
  const made = [0, 1, 2, 3].map((kind) => { const own = pieces.filter((one) => one.kind === kind); return shop.several(root, own.length, (to) => { const color = kind % 2 ? "#4b4356" : "#fffaf0"; to.turned(color, kind < 2 ? king! : pawn!, [0, 0, 0], { sides: 8 }); if (kind < 2) to.slab(color, [0.05, 0.016, 0.016], [0, 0.25, 0]).slab(color, [0.016, 0.06, 0.016], [0, 0.245, 0], { bare: true }); }); });
  const men = pieces.map(({ i, kind }) => made[kind]![pieces.filter((one) => one.kind === kind).findIndex((one) => one.i === i)]!);
  const lantern = shop.one(root, (to) => { to.tube("#ffffff", [0.055, 0.06, 0.14], [-0.56, TOP + 0.09, -0.12], { sides: 8, lit: true }); });
  shop.one(root, (to) => { to.tube(IRON, [0.085, 0.085, 0.03], [-0.56, TOP + 0.005, -0.12], { sides: 8 }).cone(IRON, [0.09, 0.07, 8], [-0.56, TOP + 0.2, -0.12]); });
  shop.glow(root, 2, [0, 0.07, 0]).tint.set("#ffc890").multiplyScalar(0.85);
  const [THINKS, THINKS_ALONE, LIFTS] = [1.7, 21, 0.6];
  return {
    size: [2.9, 1.15, 1.3],
    move: ({ t, flying }) => {
      unlit(squares); lit(lantern, 1 + Math.sin(t * 9.7) * 0.03);
      const [clock, thinks] = flying === undefined ? [t, THINKS_ALONE] : [flying, THINKS];
      const [moves, k] = [Math.floor(clock / thinks), smooth(clamp((clock % thinks - thinks + LIFTS) / LIFTS))];
      const [before, after] = [boardAfter(moves), boardAfter(moves + 1)];
      men.forEach((man, i) => {
        const [[ax, az], [bx, bz]] = [before[i]!, after[i]!];
        const isMoving = ax !== bx || az !== bz;
        man.position.set((lerp(ax, bx, k) - 3.5) * SQUARE_WIDE, TOP + 0.026 + (isMoving ? Math.sin(k * Math.PI) * 0.14 : 0), (lerp(az, bz, k) - 3.5) * SQUARE_WIDE);
        man.rotation.z = isMoving ? Math.sin(k * Math.PI * 2) * 0.25 : 0;
      });
    },
  };
};

/** The top of the board goes up where shoulders are. */
const [BOARD_WIDE, BOARD_HIGH, SHOULDERS] = [2.9, 1.24, 0.94];
const boardOutline = (): readonly Pair[] => [[-BOARD_WIDE / 2, 0], [BOARD_WIDE / 2, 0], ...[1, 0, -1].flatMap((person) => { const middle = person * BOARD_WIDE * 0.315; const half = BOARD_WIDE * (person ? 0.185 : 0.13); return Array.from({ length: 9 }, (_, i): Pair => { const angle = (i / 8) * Math.PI; return [middle + Math.cos(angle) * half, SHOULDERS + Math.sin(angle) ** 0.7 * (BOARD_HIGH - SHOULDERS)]; }); })];
const photoBoard: Make = (shop, root) => {
  const FROM_GROUND = 0.12;
  const outline = boardOutline();
  shop.one(root, (to) => {
    to.sawn(YELLOW, outline.map(([x, y]) => [x * 1.035, y * 1.03]), 0.07, [0, FROM_GROUND - 0.02, -0.02]);
    for (const x of SIDES) to.slab(DARK_WOOD, [0.12, 0.8, 0.08], [x * 1.1, 0.4, -0.1]).crate(DARK_WOOD, [0.14, 0.1, 0.7], [x * 1.1, 0.06, -0.05]);
  });
  const painting = shop.poster(root, "seaside", [BOARD_WIDE, BOARD_HIGH], [0, FROM_GROUND, 0.018], outline);
  const lights = shop.several(root, 2, (to) => { for (let i = 0; i < 12; i++) bulb(to, [(i - 5.5) * 0.26, FROM_GROUND - 0.01, 0.03], 0.1); });
  lights[1]!.position.x = 0.13; lights[1]!.scale.x = 0.96;
  const camera = shop.one(root, (to) => {
    for (let i = 0; i < 3; i++) { const angle = (i / 3) * TAU; to.tube(WOOD, [0.022, 0.026, 0.92], [Math.sin(angle) * 0.15, 0.42, Math.cos(angle) * 0.15], { turn: [-Math.cos(angle) * 0.34, 0, Math.sin(angle) * 0.34], sides: 5 }); }
    to.crate(WOOD, [0.36, 0.32, 0.22], [0, 1.02, 0.12]).crate("#4b4356", [0.28, 0.25, 0.18], [0, 1.02, -0.06]).crate(WOOD, [0.32, 0.29, 0.06], [0, 1.02, -0.17]).tube(BRASS, [0.09, 0.08, 0.12], [0, 1.02, -0.25], { turn: [Math.PI / 2, 0, 0], sides: 10 }).slab(IRON, [0.03, 0.3, 0.03], [0.24, 1.18, 0]).crate("#d9dfe2", [0.26, 0.05, 0.12], [0.24, 1.34, 0]);
    to.put(new THREE.SphereGeometry(0.26, 8, 5, 0, TAU, 0, Math.PI / 2), "#4b4356", [0, 0.9, 0.24], { size: [0.86, 1.15, 0.6] });
  }, [1.95, 0, 1.35]);
  camera.rotation.y = 0.75;
  const flash = shop.one(camera, (to) => { to.sawn("#ffffff", Array.from({ length: 16 }, (_, i): Pair => { const [angle, out] = [(i / 16) * TAU, i % 2 ? 0.19 : 0.44]; return [Math.sin(angle) * out, Math.cos(angle) * out]; }), 0.02, [0, 0, 0], { lit: true, bare: true }); }, [0.24, 1.5, 0]);
  const light = shop.glow(root, 3, [0, 0.07, 0.5]);
  const [EVERY, FLASHES] = [3.2, 0.24];
  return {
    size: [3, 1.45, 0.7],
    move: ({ t, used, flying }) => {
      unlit(painting);
      const chases = Math.floor(t / (used === undefined ? 0.9 : 0.25));
      lights.forEach((one, i) => lit(one, (chases + i) % 2 ? 1 : 0.55));
      const since = flying === undefined ? -1 : (flying % EVERY) - EVERY + 1;
      const k = since < 0 ? 0 : clamp(1 - since / FLASHES);
      flash.visible = k > 0;
      flash.scale.setScalar(Math.max(1e-3, 0.6 + k));
      flash.rotation.z = k * 0.8;
      camera.scale.y = 1 - hop(flying === undefined ? 0 : flying + EVERY - 2, EVERY, 0.4) * 0.07;
      painting.tint.lerp(new THREE.Color(1.25, 1.25, 1.25), k);
      light.tint.set("#ffd9a0").multiplyScalar(0.7 + k * 0.7);
    },
  };
};

const benchPlace: Make = (shop, root) => {
  shop.one(root, (to) => { to.slab(STONE, [2.1, 0.06, 0.86], [0, 0.03, 0]); bench(to, [0, 0.03, 0]); barrel(to, 1.32, -0.05, "#f3a0b6"); });
  const words = shop.poster(root, "dedication", [1.02, 0.118], [0.22, 0.875, -0.17]);
  words.rotation.x = -0.16;
  const sleeper = shop.one(root, (to) => cat(to, [0, 0, 0], "#e8a052", 0), [-0.58, 0.51, 0]);
  /** Comes nearer as soon as there might be crumbs. */
  const pigeon = shop.one(root, (to) => {
    const grey = "#9aa3b8";
    to.ball(grey, [0.2, 0.2, 0.32], [0, 0.17, 0], { sides: 8 }).ball("#6f7fa6", [0.14, 0.15, 0.15], [0, 0.31, 0.12], { sides: 7 }).cone(YELLOW, [0.025, 0.08, 4], [0, 0.3, 0.22], { turn: [Math.PI / 2, 0, 0], bare: true }).slab("#7d879e", [0.12, 0.03, 0.2], [0, 0.17, -0.2], { turn: [0.25, 0, 0] });
    for (const x of SIDES) to.ball(IRON, [0.03, 0.03, 0.03], [x * 0.06, 0.33, 0.16], { sides: 4, bare: true }).slab(RED, [0.015, 0.1, 0.015], [x * 0.045, 0.05, 0.01], { bare: true });
  });
  const lamp = shop.one(root, (to) => { bulb(to, [-1.18, 1.02, 0.12], 0.2); });
  shop.one(root, (to) => { to.bent(IRON, [[-1.18, 0, -0.12], [-1.18, 1.1, -0.12], [-1.18, 1.28, 0], [-1.18, 1.16, 0.12]], 0.03, { segments: 8, sides: 5 }).cone(IRON, [0.13, 0.1, 8], [-1.18, 1.14, 0.12]); });
  shop.glow(root, 2.2, [-0.3, 0.07, 0.3]).tint.set("#ffc890").multiplyScalar(0.85);
  let near = 0;
  return {
    size: [2.1, 1.1, 0.9],
    move: ({ t, used, eased }) => {
      unlit(words); lit(lamp);
      sleeper.scale.y = 1 + Math.sin(t * 1.9) * 0.02;
      near += ((used === undefined ? 0 : 1) - near) * eased * 0.2;
      const step = Math.floor(t / 1.4);
      const spot = (nth: number): Pair => [lerp(1.75, 0.55, near) + (noise(nth * 1.7) - 0.5) * 0.7, lerp(1.15, 0.85, near) + (noise(nth * 2.9) - 0.5) * 0.4];
      const [[ax, az], [bx, bz], k] = [spot(step), spot(step + 1), smooth(clamp((t % 1.4) / 0.35))];
      pigeon.position.set(lerp(ax, bx, k), 0.02 + Math.sin(k * Math.PI) * 0.09, lerp(az, bz, k));
      pigeon.rotation.set(hop(t % 1.4 - 0.5 < 0 ? 0 : t % 1.4 - 0.5, 0.42, 0.42) * 0.75, Math.atan2(bx - ax, bz - az), 0, "YXZ");
    },
  };
};

const MAKES: Readonly<Partial<Record<PlaceId, Make>>> = {
  "cash-machine": cashMachine, "letter-box": letterBox, flowers: flowerStall, ring: boxingRing, trampoline, "dance-floor": danceFloor, campfire, pond, telescope, chess: chessTable, "photo-board": photoBoard, bench: benchPlace,
};
/** What is further from the middle of a place than this has nothing to do with it. */
const AROUND = 4;
/** On a small screen only what is this large throws a shadow, in metres from its middle. */
const [CASTS_FROM, CASTS_FROM_ON_SMALL] = [0.2, 0.5];
export const createAmusements = ({ isSmall = false }: { readonly isSmall?: boolean } = {}) => {
  const [root, shop] = [new THREE.Group(), createWorkshop()];
  const all = PLACES.flatMap((place) => {
    const make = MAKES[place.id];
    if (!make) return [];
    const stand = new THREE.Object3D();
    stand.position.set(place.at.x, 0, place.at.z);
    root.add(stand);
    const amusement = make(shop, stand, place);
    return [{ ...amusement, place, touch: touchablePlace(place, stand, amusement.size), wasPicked: false }];
  });
  shop.one(root, (to) => { for (const { at, lawn } of PLACES) if (lawn) layLawn(to, at, lawn); });
  const made = shop.finish({ castsFrom: isSmall ? CASTS_FROM_ON_SMALL : CASTS_FROM });
  root.add(made.root);
  /** Comes after all that hangs on the stands has moved with them. */
  whenDrawn(made.root, made.settle);
  return {
    root,
    touchables: all.map(({ touch }): Touchable => touch),
    /** `activity` holds for every place in use how many seconds ago that began, and `people` where everybody has their feet. `time` is the town's. */
    update: (passed: number, time: number, still: boolean, activity: ReadonlyMap<PlaceId, number>, people: readonly Feet[] = []) => {
      const t = still ? 0 : time % AN_HOUR;
      const eased = still ? 1 : Math.min(1, passed * 10);
      for (const one of all) {
        const { place: { id, at }, touch, move } = one;
        const used = activity.get(id);
        const feet = people.flatMap(({ x, y, z }) => (Math.abs(x - at.x) < AROUND && Math.abs(z - at.z) < AROUND ? [{ x: x - at.x, y, z: z - at.z }] : []));
        move?.({ t, used, flying: still ? undefined : used, eased, feet });
        if (one.wasPicked !== touch.isPicked) made.pick(touch.root, (one.wasPicked = touch.isPicked));
      }
    },
    /** How far whoever stands there sinks in. */
    givesAt: (x: number, z: number) => all.reduce((most, { place: { at }, givesAt }) => Math.max(most, givesAt?.(x - at.x, z - at.z) ?? 0), 0),
    close: () => { made.close(); discard(root); },
  };
};
