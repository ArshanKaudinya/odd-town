/** Hats, sculpted to sit on the skull at the height where a hat would. */
import { COLORS as C, shade } from "../../colors.ts";
import type { Hat } from "../../story-spec.ts";
import { HEAD } from "./proportions.ts";
import { ball, rod, slab, spike, where, type Cell, type Volume } from "./volume.ts";

/** Where hats begin, above the chin. */
const BRIM = 18;
/** Hair above this is under the hat. */
const HAIRLINE = 18;
const RIM = HEAD.width / 2 + 1.6;

const disc = (radius: number, depth: number, y: number, thick: number) => ({ from: [-Math.ceil(radius), y, -Math.ceil(depth)] as Cell, to: [Math.ceil(radius), y + thick, Math.ceil(depth)] as Cell, inside: (x: number, _: number, z: number) => (x / radius) ** 2 + (z / depth) ** 2 <= 1 });
/** The upper part of a ball that fits over the skull. */
const dome = (high: number, from = BRIM, wider = 0) => where(ball([0, 14, -0.4], [RIM + wider, high - 14, RIM - 0.6 + wider], 2.6), (_, y) => y > from);
const ring = (radius: number, wall: number, y: number, thick: number) => where(disc(radius, radius * 0.96, y, thick), (x, _, z) => (x / (radius - wall)) ** 2 + (z / (radius * 0.96 - wall)) ** 2 > 1);
const pompom = (hat: Volume, at: Cell, color: string) => hat.add(ball(at, [3.6, 3.4, 3.6]), (x, y, z) => (Math.floor(x + y + z) % 3 ? color : shade(color, 0.92)));

/** A white skull above two bones, seen from the front. */
const EMBLEM = [".###.", "#####", "#.#.#", "#####", ".###.", "#...#", ".###.", "#...#"];
const emblem = (hat: Volume, left: number, top: number, z: number) => EMBLEM.forEach((row, r) => [...row].forEach((dot, c) => { if (dot === "#") hat.add(slab([left + c, top - r, z], [left + c + 1, top - r + 1, z + 1]), C.white); }));

type Sculpt = (hat: Volume, color: string) => void;
export const HATS: Record<Hat, Sculpt> = {
  none: () => {},
  cap: (hat, color) => {
    hat.add(dome(28), color);
    hat.add({ from: [-12, BRIM - 3, 9], to: [12, BRIM + 1, 23], inside: (x, y, z) => (x / 11.5) ** 2 + (z / 22.5) ** 2 < 1 && Math.abs(y - BRIM + (z - 9) * 0.13) < 1 }, shade(color, 0.74)).add(slab([-1, 27, -1], [1, 29, 1]), shade(color, 0.78));
  },
  beanie: (hat, color) => {
    hat.add(dome(28), (x) => (Math.floor(x + 60) % 4 < 2 ? color : shade(color, 0.92))).add(dome(26, BRIM - 1, 1), shade(color, 0.76));
    hat.carve({ from: [-20, BRIM + 3, -20], to: [20, BRIM + 4, 20], inside: (x, _, z) => (x / RIM) ** 2 + (z / RIM) ** 2 > 0.99 });
    hat.add(dome(28, BRIM + 3), (x) => (Math.floor(x + 60) % 4 < 2 ? color : shade(color, 0.92)));
    pompom(hat, [0, 30, 0], C.white);
  },
  chef: (hat) => {
    hat.add(disc(RIM, RIM, BRIM, 7), C.white);
    for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; hat.add(ball([Math.sin(a) * 9, 29, Math.cos(a) * 9], [7, 6.4, 7]), i % 2 ? C.white : "#f1eee4"); }
    hat.add(ball([0, 32, 0], [10, 6, 10]), C.white).recolor(disc(RIM, RIM, BRIM + 6, 1), "#e2ded0");
  },
  "top-hat": (hat, color) => { hat.add(disc(19, 17, BRIM, 2), color).add(disc(12.6, 12, BRIM + 2, 17), color).recolor(disc(13, 12.4, BRIM + 2, 4), C.gold).add(disc(13.6, 13, BRIM + 18, 2), shade(color, 1.12)); },
  crown: (hat) => {
    hat.add(ring(RIM, 2, BRIM, 6), C.gold, 0.08).recolor(ring(RIM + 0.1, 2, BRIM, 1), "#b9862a");
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const [x, z] = [Math.sin(a) * (RIM - 1), Math.cos(a) * (RIM - 1.4)];
      hat.add(spike([x, BRIM + 6, z], [2.8, 6, 2.8]), C.gold, 0.08).add(ball([x, BRIM + 12, z], [1.5, 1.5, 1.5]), "#ffe08a", 0.2);
      if (i % 2 === 0) hat.add(ball([x * 1.06, BRIM + 3, z * 1.06], [1.6, 1.6, 1.6]), i % 4 ? C.blue : C.red, 0.15);
    }
  },
  pirate: (hat, color) => {
    const cocked = (height: (across: number) => number) => ({ from: [-19, BRIM - 1, 8] as Cell, to: [19, 40, 15] as Cell, inside: (x: number, y: number, z: number) => Math.abs(z - 13.4 + (x / 19) ** 2 * 5) < 1.2 && y < height(Math.abs(x) / 19) });
    const top = (k: number) => 33 - 4 * Math.sin(k * 3.1) - 6 * k ** 3;
    hat.add(dome(29), shade(color, 1.25)).add(disc(18, 13, BRIM, 2), color).add(cocked(top), color);
    hat.recolor(where(cocked(top), (x, y) => y > top(Math.abs(x) / 19) - 1.4), C.gold).add(where(ball([0, 20, -8], [16, 9, 6]), (_, y) => y > BRIM), color);
    emblem(hat, -2, 29, 15);
  },
  wizard: (hat, color) => {
    hat.add(disc(20, 18, BRIM, 2), color).add(rod([0, BRIM + 2, 0], [0, 32, -1], 12.4, 6.5), color).add(rod([0, 32, -1], [4, 42, -4], 6.5, 3), color).add(rod([4, 42, -4], [10, 45, -5], 3, 1), color);
    hat.carve({ from: [-14, 0, -14], to: [14, BRIM, 14], inside: (x, y, z) => y < BRIM && !((x / 12) ** 2 + (z / 11) ** 2 < 1) });
    hat.recolor(disc(14, 14, BRIM + 2, 3), C.gold).recolor({ from: [-16, 22, -16], to: [16, 44, 16], inside: (x, y, z) => (Math.floor(x) * 7 + Math.floor(y) * 13 + Math.floor(z) * 5) % 47 === 0 }, "#ffe48a", 0.6);
  },
  cowboy: (hat, color) => {
    const lift = (x: number) => BRIM + (Math.abs(x) / 21) ** 2.4 * 7;
    hat.add({ from: [-21, BRIM, -17], to: [21, BRIM + 10, 17], inside: (x, y, z) => (x / 21) ** 2 + (z / 17) ** 2 <= 1 && y >= lift(x) && y < lift(x) + 2 }, color);
    hat.add(dome(32, BRIM), color).carve(rod([0, 33, -9], [0, 32, 9], 3.4)).recolor(disc(16, 16, BRIM + 1, 3), shade(color, 0.55));
  },
  "hard-hat": (hat, color) => {
    hat.add(dome(28), color).add(disc(15.5, 17, BRIM, 2), color).add(where(ball([0, 14, -0.4], [2.6, 16, 15], 2.6), (_, y) => y > BRIM), shade(color, 1.12));
  },
  party: (hat, color) => {
    hat.add(spike([0, 21, 0], [8.5, 21, 8.5]), (x, y, z) => (Math.floor((y + x * 0.6 + 40) / 4) % 2 ? color : z > 0 && Math.floor(x + y) % 7 === 0 ? C.yellow : C.cream));
    pompom(hat, [0, 41, 0], C.yellow);
  },
  halo: (hat) => { hat.add({ from: [-12, 24, -12], to: [12, 36, 12], inside: (x, y, z) => { const far = Math.hypot(x, z); return far > 8 && far < 11.4 && Math.abs(y - 30 + z * 0.42) < 1.2; } }, "#ffe48a", 0.75); },
  headphones: (hat, color) => {
    hat.add({ from: [-16, 10, -2], to: [16, 28, 2], inside: (x, y) => { const far = Math.hypot(x / 1.04, y - 11); return y > 11 && far > 13.4 && far < 15.6; } }, color);
    for (const side of [-1, 1]) hat.add(rod([side * 12, 10.5, -0.5], [side * 15.4, 10.5, -0.5], 5.4), shade(color, 0.62)).add(rod([side * 15, 10.5, -0.5], [side * 16.4, 10.5, -0.5], 4), color);
  },
  nightcap: (hat, color) => {
    const striped = (x: number, y: number) => (Math.floor((y - x * 0.4 + 60) / 4) % 2 ? color : shade(color, 1.28));
    hat.add(dome(28), striped).add(rod([2, 25, -1], [12, 30, -1], 8, 5), striped).add(rod([12, 30, -1], [18, 22, 0], 5, 2.6), striped).add(dome(25, BRIM - 1, 1), C.white);
    hat.carve({ from: [-18, BRIM + 2, -18], to: [18, BRIM + 3, 18], inside: (x, _, z) => (x / (RIM + 0.4)) ** 2 + (z / RIM) ** 2 > 1 }).add(dome(28, BRIM + 2), striped);
    pompom(hat, [18, 19, 0], C.white);
  },
  "space-helmet": (hat, color) => {
    const shell = ball([0, 11, -0.6], [16, 15, 15.4], 2.8);
    const open = (x: number, y: number, z: number) => z > 3 && (x / 12.4) ** 4 + ((y - 10.5) / 11.4) ** 4 < 1;
    hat.carve(where({ from: hat.from, to: hat.to, inside: (_, y) => y > 0 }, (x, y, z) => !ball([0, 11, -0.6], [14.4, 13.4, 14], 2.8).inside(x, y, z) && !open(x, y, z)));
    hat.tuck(where(shell, (x, y, z) => !open(x, y, z)), C.white);
    hat.recolor(where(shell, (x, y, z) => z > 3 && !open(x, y, z) && (x / 13.6) ** 4 + ((y - 10.5) / 12.6) ** 4 < 1), color);
    hat.add(disc(13, 12, -3, 3), "#c9d0da");
    for (const side of [-1, 1]) hat.add(rod([side * 15, 10, -1], [side * 17.4, 10, -1], 4.4), color);
    hat.add(rod([12, 22, -4], [14, 31, -4], 0.8), "#c9d0da").add(ball([14, 32, -4], [1.8, 1.8, 1.8]), C.red, 0.5);
  },
};

/** These leave the hair as it is. */
const OPEN: ReadonlySet<Hat> = new Set(["none", "halo", "headphones", "space-helmet", "party", "crown"]);
/** Flattens the hair that would not fit under a hat. */
export const pressHair = (head: Volume, hat: Hat) => { if (!OPEN.has(hat)) head.carve(where({ from: head.from, to: head.to, inside: (_, y) => y > HAIRLINE }, (x, y, z) => (x / 12) ** 2 + ((y - 11) / 11) ** 2 + (z / 11) ** 2 > 1)); };
