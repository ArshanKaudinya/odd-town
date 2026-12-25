/** What tells people apart: ears and snouts, tails, hair, hats, and what they wear. */
import * as THREE from "three";
import type { Character } from "../../render/src/story-spec.ts";
import { CREAM, INK, type Solids } from "./solids.ts";

const SIDES = [-1, 1] as const;
const [WHITE, SNOW, PINK, YELLOW, GOLD, STEEL, LEATHER, IRON] = ["#ffffff", "#fbfaf6", "#f3a0b6", "#f4b93c", "#f4c62f", "#c9ccd2", "#8a5a36", "#4a4f5c"];
export const HEAD = 0.37;
const mixed = (a: string, b: string, k: number) => `#${new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString()}`;
export const darker = (color: string, k = 0.25) => mixed(color, INK, k);
export const lighter = (color: string, k = 0.45) => mixed(color, "#fff4e0", k);
const [ACROSS, BARE] = [Math.PI / 2, { bare: true }];

const snout = (s: Solids, color: string, nose: string, size = 1) => s.ball(color, [0.3 * size, 0.2 * size, 0.18 * size], [0, 0.22, 0.3], BARE).ball(nose, [0.1 * size, 0.07 * size, 0.07], [0, 0.28, 0.3 + 0.09 * size], BARE);
type Kind = Exclude<Character["species"], "thing">;
export const HEADS: Record<Kind, (s: Solids, skin: string) => void> = {
  person: (s, skin) => SIDES.forEach((k) => s.ball(skin, [0.13, 0.17, 0.1], [k * 0.36, 0.34, 0])),
  cat: (s, skin) => { SIDES.forEach((k) => s.cone(skin, [0.13, 0.26, 4], [k * 0.23, 0.72, 0], { turn: [0, 0.78, -k * 0.3] })); snout(s, CREAM, PINK); },
  fox: (s, skin) => { SIDES.forEach((k) => s.cone(skin, [0.14, 0.34, 4], [k * 0.24, 0.74, 0], { turn: [0, 0.78, -k * 0.28] })); s.ball(CREAM, [0.36, 0.24, 0.3], [0, 0.2, 0.26], BARE).ball(INK, [0.1, 0.08, 0.08], [0, 0.25, 0.42], BARE); },
  dog: (s, skin) => { SIDES.forEach((k) => s.ball(darker(skin, 0.35), [0.14, 0.4, 0.22], [k * 0.38, 0.36, 0], { turn: [0, 0, k * 0.25] })); snout(s, lighter(skin), INK, 1.2); },
  rabbit: (s, skin) => { SIDES.forEach((k) => s.pill(skin, [0.09, 0.4], [k * 0.15, 0.95, -0.03], { turn: [0, 0, -k * 0.14] }).pill(PINK, [0.045, 0.34], [k * 0.15, 0.95, 0.05], { turn: [0, 0, -k * 0.14], ...BARE })); snout(s, CREAM, PINK); },
  bear: (s, skin) => { SIDES.forEach((k) => s.ball(skin, [0.22, 0.22, 0.14], [k * 0.29, 0.66, 0]).ball(lighter(skin), [0.12, 0.12, 0.06], [k * 0.29, 0.66, 0.06], BARE)); snout(s, lighter(skin), INK, 1.25); },
  mouse: (s, skin) => { SIDES.forEach((k) => s.ball(skin, [0.38, 0.38, 0.1], [k * 0.36, 0.7, -0.02]).ball(PINK, [0.25, 0.25, 0.06], [k * 0.36, 0.7, 0.04], BARE)); snout(s, lighter(skin), PINK, 0.85); },
  pig: (s, skin) => { SIDES.forEach((k) => s.cone(darker(skin, 0.12), [0.12, 0.2, 4], [k * 0.24, 0.7, 0.06], { turn: [0.4, 0.78, -k * 0.3] }).ball(INK, [0.045, 0.07, 0.03], [k * 0.05, 0.28, 0.44], BARE)); s.tube(darker(skin, 0.1), [0.13, 0.14, 0.12], [0, 0.28, 0.37], { turn: [ACROSS, 0, 0] }); },
  cow: (s, skin) => { SIDES.forEach((k) => s.cone(CREAM, [0.06, 0.2, 10], [k * 0.2, 0.74, 0], { turn: [0, 0, -k * 0.5] }).ball(skin, [0.26, 0.13, 0.08], [k * 0.43, 0.5, 0], { turn: [0, 0, -k * 0.3] }).ball(INK, [0.05, 0.06, 0.03], [k * 0.09, 0.22, 0.4], BARE)); s.ball("#f6bf94", [0.44, 0.25, 0.28], [0, 0.2, 0.26]); },
  monkey: (s, skin) => { SIDES.forEach((k) => s.ball(lighter(skin), [0.22, 0.24, 0.09], [k * 0.39, 0.38, 0])); s.ball(lighter(skin), [0.58, 0.5, 0.3], [0, 0.3, 0.2], BARE); },
  bird: (s, skin) => { s.cone(YELLOW, [0.12, 0.32, 4], [0, 0.28, 0.46], { turn: [ACROSS, 0.78, 0] }); [-0.09, 0, 0.09].forEach((x) => s.pill(skin, [0.035, 0.16], [x, x ? 0.78 : 0.82, -0.05], { turn: [0, 0, -x * 4] })); },
  frog: (s, skin) => { SIDES.forEach((k) => s.ball(skin, [0.27, 0.27, 0.25], [k * 0.19, 0.63, 0.1])); s.ball(lighter(skin), [0.6, 0.28, 0.3], [0, 0.14, 0.2], BARE); },
  shark: (s, skin) => { s.cone(skin, [0.2, 0.42, 4], [0, 0.8, -0.08], { turn: [-0.35, 0, 0], size: [0.35, 1, 1] }).ball(CREAM, [0.62, 0.26, 0.34], [0, 0.14, 0.16], BARE); [-0.12, -0.04, 0.04, 0.12].forEach((x) => s.cone(WHITE, [0.035, 0.07, 4], [x, 0.17, 0.345], { turn: [Math.PI, 0, 0], ...BARE })); },
  dinosaur: (s, skin) => { s.ball(skin, [0.5, 0.3, 0.46], [0, 0.2, 0.26]); [0, 1, 2].forEach((i) => s.cone(YELLOW, [0.08, 0.18, 4], [0, 0.74 - i * 0.19, -0.12 - i * 0.12], { turn: [-0.5 - i * 0.45, 0.78, 0] })); SIDES.forEach((k) => s.ball(INK, [0.04, 0.04, 0.03], [k * 0.08, 0.27, 0.47], BARE)); },
  robot: (s) => { s.tube(IRON, [0.02, 0.02, 0.2], [0, 0.78, 0]).ball("#cf3f34", [0.12, 0.12, 0.12], [0, 0.92, 0]); SIDES.forEach((k) => s.tube(IRON, [0.07, 0.07, 0.08], [k * 0.4, 0.36, 0], { turn: [0, 0, ACROSS] })); },
  alien: (s, skin) => SIDES.forEach((k) => s.tube(skin, [0.02, 0.025, 0.26], [k * 0.2, 0.84, 0], { turn: [0, 0, -k * 0.35] }).ball(darker(skin, 0.2), [0.12, 0.12, 0.12], [k * 0.25, 0.98, 0])),
  monster: (s, skin) => { SIDES.forEach((k) => s.cone(CREAM, [0.09, 0.28, 10], [k * 0.26, 0.72, 0], { turn: [0, 0, -k * 0.55] }).cone(WHITE, [0.035, 0.09, 5], [k * 0.09, 0.19, 0.36], BARE)); [-0.2, 0, 0.2].forEach((x) => s.ball(darker(skin, 0.2), [0.12, 0.08, 0.06], [x, 0.62, 0.2], BARE)); },
};
export const TAILS: Partial<Record<Kind, (s: Solids, skin: string) => void>> = {
  fox: (s, skin) => s.ball(skin, [0.24, 0.24, 0.6], [0, 0.72, -0.42], { turn: [0.6, 0, 0] }).ball(CREAM, [0.17, 0.17, 0.22], [0, 0.9, -0.64], BARE),
  cat: (s, skin) => s.ring(skin, [0.2, 0.04, 3.4], [0, 0.82, -0.34], { turn: [0, ACROSS, 0] }),
  dog: (s, skin) => s.pill(skin, [0.045, 0.24], [0, 0.86, -0.24], { turn: [-0.7, 0, 0] }),
  rabbit: (s) => s.ball(CREAM, [0.2, 0.2, 0.2], [0, 0.76, -0.22]),
  bear: (s, skin) => s.ball(skin, [0.14, 0.14, 0.14], [0, 0.76, -0.2]),
  monkey: (s, skin) => s.ring(skin, [0.22, 0.035, 4.4], [0, 0.8, -0.38], { turn: [0, ACROSS, 0] }),
  mouse: (s) => s.ring(PINK, [0.24, 0.022, 3], [0, 0.74, -0.4], { turn: [0, ACROSS, 0] }),
  pig: (s, skin) => s.ring(skin, [0.07, 0.022, 5], [0, 0.82, -0.24], { turn: [0, 0.8, 0] }),
  cow: (s, skin) => s.tube(skin, [0.02, 0.02, 0.4], [0, 0.72, -0.24], { turn: [0.3, 0, 0] }).ball(INK, [0.09, 0.12, 0.09], [0, 0.52, -0.3]),
  dinosaur: (s, skin) => s.cone(skin, [0.17, 0.8, 12], [0, 0.68, -0.46], { turn: [-1.9, 0, 0] }),
  shark: (s, skin) => s.cone(skin, [0.2, 0.4, 4], [0, 0.8, -0.4], { turn: [-1.2, 0, 0], size: [0.35, 1, 1] }),
  bird: (s, skin) => s.box(skin, [0.2, 0.05, 0.34], [0, 0.76, -0.3], { turn: [0.5, 0, 0] }),
};

/** Hair or cloth that covers the top of the head. */
const cover = (s: Solids, color: string, y = 0.4, width = 1.09) => s.add(new THREE.SphereGeometry(HEAD * width, 20, 10, 0, Math.PI * 2, 0, 1.45), color, [0, y - 0.02, -0.025]);
const TUFTS = [[-0.2, 0.72, 0.12, 0.5], [0.02, 0.8, 0.1, 0], [0.22, 0.72, 0.1, -0.5], [-0.3, 0.56, -0.05, 1], [0.3, 0.58, -0.05, -1], [0, 0.7, -0.22, 0.2]] as const;
export const HAIRS: Partial<Record<Character["hair"], (s: Solids, color: string) => void>> = {
  short: (s, color) => cover(s, color),
  messy: (s, color) => { cover(s, color, 0.42); TUFTS.forEach(([x, y, z, tilt]) => s.cone(color, [0.12, 0.26, 6], [x, y, z], { turn: [0.2, 0, tilt] })); },
  ponytail: (s, color) => cover(s, color).ball(color, [0.2, 0.5, 0.2], [0, 0.38, -0.46], { turn: [0.35, 0, 0] }),
  long: (s, color) => cover(s, color).box(color, [0.72, 0.74, 0.26], [0, 0.16, -0.2], { radius: 0.12 }),
  bob: (s, color) => cover(s, color, 0.4, 1.12).box(color, [0.8, 0.4, 0.36], [0, 0.26, -0.14], { radius: 0.15 }),
  bun: (s, color) => cover(s, color).ball(color, [0.28, 0.26, 0.28], [0, 0.83, -0.08]),
  curly: (s, color) => {
    for (let i = 0; i < 15; i++) {
      const [angle, y] = [i * 2.4, 0.3 + (i / 15) * 0.48];
      const out = Math.sqrt(Math.max(0, 0.17 - (y - 0.36) ** 2));
      const isOverFace = Math.sin(angle) * out >= 0.2 && y <= 0.56;
      if (!isOverFace) s.ball(color, [0.27, 0.27, 0.27], [Math.cos(angle) * out, y, Math.sin(angle) * out - 0.03], { sides: 10 });
    }
  },
  mohawk: (s, color) => [0, 1, 2, 3, 4].forEach((i) => s.ball(color, [0.1, 0.32, 0.2], [0, 0.8 - Math.abs(i - 1.4) * 0.06, 0.2 - i * 0.13], { turn: [0.5 - i * 0.3, 0, 0] })),
};
export const HATS: Partial<Record<Character["hat"], (s: Solids, accent: string) => void>> = {
  cap: (s, accent) => cover(s, accent, 0.46, 1.1).ball(accent, [0.5, 0.06, 0.42], [0, 0.52, 0.34]),
  beanie: (s, accent) => cover(s, accent, 0.46, 1.13).ring(darker(accent), [HEAD * 1.02, 0.055], [0, 0.52, -0.02], { turn: [ACROSS, 0, 0] }).ball(CREAM, [0.16, 0.16, 0.16], [0, 0.9, -0.02]),
  chef: (s) => { s.tube(SNOW, [0.3, 0.28, 0.24], [0, 0.76, 0]); [[-0.16, 0], [0.16, 0], [0, 0.14], [0, -0.14]].forEach(([x, z]) => s.ball(SNOW, [0.38, 0.32, 0.38], [x!, 0.98, z!])); },
  "top-hat": (s, accent) => s.tube(INK, [0.42, 0.42, 0.05], [0, 0.66, 0]).tube(accent, [0.29, 0.26, 0.44], [0, 0.88, 0]).tube(INK, [0.275, 0.27, 0.08], [0, 0.73, 0], BARE),
  crown: (s) => { s.tube(GOLD, [0.29, 0.27, 0.18], [0, 0.74, 0]); for (let i = 0; i < 6; i++) s.cone(GOLD, [0.08, 0.18, 4], [Math.cos(i * 1.047) * 0.25, 0.9, Math.sin(i * 1.047) * 0.25]); },
  pirate: (s) => cover(s, INK, 0.5, 1.05).ball(INK, [1.02, 0.3, 0.34], [0, 0.68, 0.06]).ball(SNOW, [0.16, 0.14, 0.05], [0, 0.72, 0.23], BARE),
  wizard: (s, accent) => s.tube(accent, [0.48, 0.48, 0.05], [0, 0.6, 0]).cone(accent, [0.3, 0.8, 16], [0.03, 1, -0.04], { turn: [-0.12, 0, -0.08] }).ball(GOLD, [0.1, 0.1, 0.04], [0.02, 0.86, 0.24], BARE),
  cowboy: (s) => s.ball(LEATHER, [1.1, 0.1, 0.8], [0, 0.62, 0]).ball(LEATHER, [0.52, 0.44, 0.5], [0, 0.74, 0]).ring("#523425", [0.25, 0.03], [0, 0.67, 0], { turn: [ACROSS, 0, 0], ...BARE }),
  "hard-hat": (s) => cover(s, GOLD, 0.46, 1.14).ball(GOLD, [0.92, 0.07, 0.98], [0, 0.52, 0.05]).box(GOLD, [0.1, 0.1, 0.6], [0, 0.87, 0]),
  party: (s, accent) => s.cone(accent, [0.2, 0.5, 16], [0, 0.92, 0]).ball(SNOW, [0.14, 0.14, 0.14], [0, 1.18, 0]),
  halo: (s) => s.ring(GOLD, [0.26, 0.04], [0, 1, 0], { turn: [1.45, 0, 0] }),
  headphones: (s, accent) => { s.ring(INK, [0.42, 0.035, Math.PI], [0, 0.38, 0]); SIDES.forEach((k) => s.tube(accent, [0.13, 0.13, 0.12], [k * 0.41, 0.36, 0], { turn: [0, 0, ACROSS] })); },
  nightcap: (s, accent) => cover(s, accent, 0.46, 1.1).cone(accent, [0.24, 0.6, 14], [0.2, 0.86, -0.1], { turn: [0, 0, -0.9] }).ball(SNOW, [0.15, 0.15, 0.15], [0.45, 0.98, -0.1]),
  "space-helmet": (s) => s.ring(SNOW, [0.4, 0.07], [0, 0.03, 0], { turn: [ACROSS, 0, 0] }).ring(SNOW, [0.5, 0.05], [0, 0.4, -0.02]),
};
/** These sit so close that only long hair still shows. */
const CLOSE_HATS: ReadonlySet<Character["hat"]> = new Set(["beanie", "cap", "space-helmet", "hard-hat", "nightcap", "pirate"]);
const LONG_HAIR: ReadonlySet<Character["hair"]> = new Set(["long", "ponytail", "bob"]);
export const showsHair = ({ hat, hair }: Character) => !CLOSE_HATS.has(hat) || LONG_HAIR.has(hair);

export const FACES: Partial<Record<Character["face"], (s: Solids, hairColor: string) => void>> = {
  glasses: (s) => { SIDES.forEach((k) => s.ring(INK, [0.115, 0.022], [k * 0.15, 0.4, 0.375], BARE)); s.box(INK, [0.09, 0.03, 0.03], [0, 0.41, 0.39], BARE); },
  sunglasses: (s) => { SIDES.forEach((k) => s.box(INK, [0.25, 0.17, 0.06], [k * 0.15, 0.4, 0.37], { radius: 0.05, ...BARE })); s.box(INK, [0.1, 0.03, 0.04], [0, 0.43, 0.38], BARE); },
  eyepatch: (s) => s.ball(INK, [0.2, 0.2, 0.08], [0.15, 0.4, 0.35], BARE).ring(INK, [0.385, 0.014], [0, 0.43, -0.01], { turn: [ACROSS, 0.3, 0], ...BARE }),
  beard: (s, color) => s.ball(color, [0.62, 0.44, 0.4], [0, 0.08, 0.14]),
  moustache: (s, color) => SIDES.forEach((k) => s.ball(color, [0.24, 0.1, 0.1], [k * 0.11, 0.235, 0.37], { turn: [0, 0, -k * 0.35] })),
  mask: (s) => s.box(SNOW, [0.44, 0.24, 0.1], [0, 0.17, 0.33], { radius: 0.05 }),
};
export const OUTFITS: Partial<Record<Character["outfit"], (s: Solids, accent: string, top: string) => void>> = {
  apron: (s, accent) => s.box(accent, [0.4, 0.62, 0.05], [0, 0.9, 0.215]).box(lighter(accent, 0.3), [0.18, 0.13, 0.03], [0, 0.84, 0.25], BARE),
  tie: (s, accent) => s.box(accent, [0.1, 0.34, 0.04], [0, 1.04, 0.225], { radius: 0.012 }).box(darker(accent), [0.11, 0.07, 0.05], [0, 1.23, 0.215]),
  suit: (s, accent, top) => { s.box(SNOW, [0.16, 0.36, 0.03], [0, 1.08, 0.21], BARE).box(accent, [0.07, 0.26, 0.04], [0, 1.08, 0.24]); SIDES.forEach((k) => s.box(darker(top), [0.12, 0.4, 0.05], [k * 0.12, 1.08, 0.215], { turn: [0, 0, k * 0.25] })); },
  coat: (s, accent, top) => s.tube(top, [0.24, 0.33, 0.7], [0, 0.76, 0]).box(darker(top, 0.3), [0.03, 0.6, 0.03], [0, 0.8, 0.29], BARE).box(accent, [0.4, 0.1, 0.32], [0, 1.24, 0], { radius: 0.05 }),
  dress: (s, accent, top) => s.tube(top, [0.2, 0.42, 0.56], [0, 0.7, 0]).ring(accent, [0.235, 0.03], [0, 0.94, 0], { turn: [ACROSS, 0, 0] }),
  stripes: (s, accent) => [0.86, 1, 1.14].forEach((y, i) => s.ring(accent, [0.235 - i * 0.012, 0.034], [0, y, 0], { turn: [ACROSS, 0, 0], size: [1, 0.84, 1], ...BARE })),
  overalls: (s, accent) => { s.box(accent, [0.38, 0.3, 0.05], [0, 0.98, 0.215]).box(accent, [0.5, 0.22, 0.42], [0, 0.8, 0], { radius: 0.08 }); SIDES.forEach((k) => s.box(accent, [0.07, 0.34, 0.46], [k * 0.14, 1.15, 0])); },
  belt: (s) => s.ring(INK, [0.245, 0.045], [0, 0.84, 0], { turn: [ACROSS, 0, 0], size: [1, 0.86, 1], ...BARE }).box("#d9a430", [0.13, 0.1, 0.05], [0, 0.84, 0.235]),
  sash: (s, accent) => s.ring(accent, [0.27, 0.045], [0, 1.04, 0], { turn: [ACROSS, 0.75, 0] }),
  cape: (s, accent) => s.add(new THREE.CylinderGeometry(0.24, 0.5, 0.95, 18, 1, false, ACROSS, Math.PI), accent, [0, 0.8, -0.08]).ring(accent, [0.2, 0.05], [0, 1.27, 0], { turn: [ACROSS, 0, 0] }).ball(GOLD, [0.1, 0.1, 0.06], [0, 1.24, 0.22]),
  backpack: (s, accent) => { s.box(accent, [0.42, 0.46, 0.24], [0, 1.04, -0.3], { radius: 0.1 }); SIDES.forEach((k) => s.box(darker(accent), [0.06, 0.4, 0.44], [k * 0.15, 1.08, 0])); },
  armour: (s) => { s.box(STEEL, [0.5, 0.44, 0.44], [0, 1.06, 0], { radius: 0.12 }).ring("#8b909b", [0.24, 0.04], [0, 0.84, 0], { turn: [ACROSS, 0, 0] }); SIDES.forEach((k) => s.ball(STEEL, [0.26, 0.22, 0.28], [k * 0.27, 1.24, 0])); },
};
