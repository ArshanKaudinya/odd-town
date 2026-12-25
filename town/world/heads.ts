/** What makes a cat a cat: ears, snouts, crests and tails. */
import type { Vec3 } from "../../render/src/geometry.ts";
import type { Species } from "../src/look.ts";
import { frontOf, onSkull, skullcap, type Anatomy } from "./anatomy.ts";
import { SIDES, type Wearer } from "./body.ts";
import type { Joint, Motion } from "./puppet.ts";
import { cord, sheet } from "./sheets.ts";
import { INK, type Solids } from "./solids.ts";
import { darker, IRON, lighter, PINK, RED, WHITE, YELLOW } from "./tints.ts";

type Animal = Exclude<Species, "thing">;
/** What is on top of a head: nothing, something that covers it like a cap, or something that stands on it like a crown. */
export type Covering = "nothing" | "cover" | "stand";
const BARE = { bare: true } as const;
const ACROSS = Math.PI / 2;
/** For balls that are flat from front to back. */
const LEAF = { sides: 6, rows: 6 } as const;

interface Ear {
  /** Its root, on the left of the head. */ readonly at: Vec3;
  /** Tipped outwards and forward, in radians. */ readonly tip: number; readonly forward?: number;
  /** Where it goes when a hat needs its place. */ readonly aside?: { readonly at: Vec3; readonly tip: number };
  /** How loose it is. */ readonly loose: number;
  readonly draw: (s: Solids, side: -1 | 1) => void;
}
/** An ear that is a hollow leaf: `wide` and `high`, round or pointed, with an inside of another colour. */
const leaf = (s: Solids, color: string, inside: string, wide: number, high: number, { pointed = 1, thick = 0.05, cup = 0.05 } = {}) => {
  const outline = (v: number) => (pointed ? (1 - v) ** 0.72 * (1 - 0.12 * (1 - v)) : Math.sqrt(Math.max(0, 1 - ((v - 0.42) / 0.58) ** 2)));
  const shape = (scale: number, lift: number, deep: number) => sheet((u, v) => {
    const side = (u - 0.5) * 2;
    return [side * wide * outline(1 - v) * scale, high * (1 - v) * scale + lift, deep - cup * (1 - side * side) * outline(1 - v)];
  }, { across: 4, down: 5, thick: deep ? 0 : thick, isLined: !deep });
  s.add(shape(1, 0, 0), color, [0, 0, 0]).add(shape(0.68, high * 0.05, 0.008), inside, [0, 0, 0], BARE);
};
const earsOf = (species: Animal, skin: string, inside: string): Ear | undefined => {
  switch (species) {
    case "cat": return { at: [0.235, 0.6, 0], tip: 0.36, loose: 0.5, aside: { at: [0.34, 0.5, 0.02], tip: 0.95 }, draw: (s) => leaf(s, skin, inside, 0.145, 0.27) };
    case "fox": return { at: [0.225, 0.59, 0], tip: 0.3, loose: 0.55, aside: { at: [0.325, 0.49, 0], tip: 0.9 }, draw: (s) => { leaf(s, skin, inside, 0.155, 0.36); s.cone(darker(skin, 0.75), [0.055, 0.12], [0, 0.315, -0.022], { size: [1, 1, 0.75] }); } };
    case "dog": return { at: [0.29, 0.6, 0.02], tip: 2.55, loose: 1.6, aside: { at: [0.345, 0.49, 0.02], tip: 2.75 }, draw: (s) => s.ball(darker(skin, 0.35), [0.2, 0.44, 0.1], [0, 0.19, 0], LEAF) };
    case "rabbit": return { at: [0.14, 0.66, -0.03], tip: 0.16, loose: 1.5, aside: { at: [0.31, 0.5, -0.02], tip: 2.35 }, draw: (s) => s.ball(skin, [0.19, 0.6, 0.11], [0, 0.25, 0], LEAF).ball(inside, [0.1, 0.46, 0.06], [0, 0.25, 0.035], { ...LEAF, ...BARE }) };
    case "bear": return { at: [0.29, 0.62, 0], tip: 0.55, loose: 0.35, aside: { at: [0.37, 0.5, 0], tip: 1.2 }, draw: (s) => s.ball(skin, [0.24, 0.24, 0.14], [0, 0.06, 0], LEAF).lens(inside, [0.14, 0.14, 0.06], [0, 0.065, 0.055]) };
    case "mouse": return { at: [0.28, 0.58, -0.02], tip: 0.6, loose: 0.7, aside: { at: [0.345, 0.46, -0.03], tip: 1.1 }, draw: (s) => s.ball(skin, [0.4, 0.4, 0.09], [0, 0.16, 0], { sides: 6, rows: 8 }).lens(inside, [0.27, 0.28, 0.06], [0, 0.16, 0.026]) };
    case "pig": return { at: [0.245, 0.61, 0.04], tip: 0.42, forward: 0.75, loose: 1, aside: { at: [0.345, 0.49, 0.05], tip: 1.15 }, draw: (s) => leaf(s, darker(skin, 0.1), darker(inside, 0.12), 0.125, 0.23, { thick: 0.045 }) };
    case "cow": return { at: [0.345, 0.5, -0.01], tip: 1.75, loose: 1, draw: (s) => { s.ball(skin, [0.15, 0.29, 0.09], [0, 0.12, 0], LEAF).lens(inside, [0.085, 0.19, 0.05], [0, 0.125, 0.026]); } };
    case "monkey": return { at: [0.35, 0.37, 0], tip: 1.45, loose: 0.3, draw: (s) => s.ball(skin, [0.27, 0.25, 0.09], [0, 0.07, 0], LEAF).lens(inside, [0.18, 0.16, 0.06], [0, 0.075, 0.026]) };
    case "person": return { at: [0.36, 0.34, 0], tip: 1.4, loose: 0, draw: (s) => s.ball(skin, [0.18, 0.13, 0.09], [0, 0.02, 0], { sides: 6, rows: 4 }).lens(darker(skin, 0.18), [0.09, 0.06, 0.05], [0, 0.03, 0.028]) };
    case "alien": return { at: [0.2, 0.79, 0], tip: 0.35, loose: 1.6, aside: { at: [0.335, 0.7, 0], tip: 0.8 }, draw: (s) => s.tube(skin, [0.02, 0.028, 0.24], [0, 0.1, 0]).ball(darker(skin, 0.2), [0.13, 0.13, 0.13], [0, 0.26, 0]) };
    case "monster": return { at: [0.25, 0.62, 0], tip: 0.5, loose: 0, aside: { at: [0.36, 0.47, 0], tip: 1.1 }, draw: (s) => s.add(cord((v) => [-0.07 * v * v, 0.27 * v, 0], (v) => 0.075 * (1 - v * 0.86)), "#fbeed8", [0, 0, 0]) };
    default: return undefined;
  }
};
/** How high ears, horns and crests reach above the chin. */
const TALL_CRESTS: Partial<Record<Animal, number>> = { rabbit: 1.21, fox: 0.95, cat: 0.86, mouse: 0.93, bear: 0.82, pig: 0.82, cow: 0.93, monster: 0.88, alien: 1.13, robot: 0.99, bird: 0.92, shark: 0.99, dinosaur: 0.86, frog: 0.83 };
const TOP_OF_SKULL = 0.73;
export const topOfEars = (species: Animal, covering: Covering, ears: number) => { const tall = covering === "nothing" ? TALL_CRESTS[species] ?? 0 : 0; return tall && TOP_OF_SKULL + (tall - TOP_OF_SKULL) * ears; };
const drawEars = (wearer: Wearer, species: Animal, covering: Covering) => {
  const { puppet, head, anatomy: { ears, muzzle, hasPaintedMuzzle }, look: { paint: { skin } }, seed } = wearer;
  const inside = hasPaintedMuzzle || !(["rabbit", "mouse", "cat", "pig"] as Animal[]).includes(species) ? muzzle : PINK;
  const ear = earsOf(species, skin, inside);
  if (!ear) return;
  const { at: [x, y, z], tip } = covering !== "nothing" && ear.aside ? ear.aside : ear;
  SIDES.forEach((side) => {
    const root = puppet.joint(head, [side * x, y, z]);
    root.scale.setScalar(ears);
    ear.draw(puppet.on(root), side);
    puppet.moves(({ drag: [left, up], twist: [nod, , roll], time }) => {
      /** Now and then an ear twitches. */
      const twitch = Math.max(0, Math.sin(time * 0.9 + seed * 3 + side * 1.4) - 0.965) * 6 * Math.sin(time * 34);
      const hanging = Math.sin(tip);
      root.rotation.set((ear.forward ?? 0) + nod * ear.loose * 0.7, 0, -side * tip + ear.loose * (side * up * 1.5 * (0.35 + hanging) + roll * 0.7 - left * 0.9 * Math.cos(tip)) - side * twitch * Math.min(1, ear.loose) * 0.35);
    });
  });
};

const nose = (s: Solids, color: string, [x, y, z]: Vec3, [w, h]: readonly [number, number] = [0.11, 0.075]) => s.ball(color, [w, h, 0.075], [x, y, z], BARE).ball(WHITE, [0.028, 0.016, 0.016], [x - 0.02, y + h * 0.26, z + 0.032], BARE);
const whiskers = (s: Solids) => SIDES.forEach((k) => [-0.1, 0.12, 0.34].forEach((slope, i) => s.pill(INK, [0.0055, 0.15], [k * 0.25, 0.215 + i * 0.032, 0.32], { turn: [0, -k * 0.5, ACROSS + k * (slope - 0.1)], ...BARE })));
const FEATURES: Record<Animal, (s: Solids, anatomy: Anatomy, skin: string) => void> = {
  person: (s, { skull }, skin) => { s.ball(darker(skin, 0.1), [0.075, 0.06, 0.07], [0, 0.285, frontOf(skull, 0, 0.285) + 0.012], BARE); },
  cat: (s, { muzzle }) => { SIDES.forEach((k) => s.ball(muzzle, [0.19, 0.15, 0.13], [k * 0.07, 0.205, 0.325], BARE)); nose(s, PINK, [0, 0.275, 0.4], [0.085, 0.06]); whiskers(s); },
  fox: (s, { muzzle }) => { SIDES.forEach((k) => s.ball(muzzle, [0.34, 0.26, 0.24], [k * 0.17, 0.17, 0.215], { turn: [0, 0, k * 0.5], ...BARE })); s.ball(muzzle, [0.21, 0.18, 0.28], [0, 0.205, 0.31], BARE); nose(s, INK, [0, 0.265, 0.445]); },
  dog: (s, { muzzle }) => { s.ball(muzzle, [0.36, 0.25, 0.23], [0, 0.205, 0.305], BARE); nose(s, INK, [0, 0.29, 0.41], [0.13, 0.09]); },
  rabbit: (s, { muzzle }) => { SIDES.forEach((k) => s.ball(muzzle, [0.18, 0.15, 0.13], [k * 0.066, 0.21, 0.325], BARE).box(WHITE, [0.042, 0.075, 0.025], [k * 0.0225, 0.115, 0.365], { radius: 0.01, ...BARE })); nose(s, PINK, [0, 0.28, 0.4], [0.08, 0.055]); },
  bear: (s, { muzzle }) => { s.ball(muzzle, [0.36, 0.26, 0.22], [0, 0.205, 0.31], BARE); nose(s, INK, [0, 0.285, 0.41], [0.14, 0.09]); },
  mouse: (s, { muzzle }) => { s.ball(muzzle, [0.24, 0.18, 0.2], [0, 0.21, 0.325], BARE); SIDES.forEach((k) => s.box(WHITE, [0.036, 0.06, 0.025], [k * 0.0195, 0.115, 0.38], { radius: 0.01, ...BARE })); nose(s, PINK, [0, 0.265, 0.425], [0.1, 0.085]); whiskers(s); },
  pig: (s, _, skin) => { s.tube(darker(skin, 0.12), [0.125, 0.145, 0.12], [0, 0.275, 0.375], { turn: [ACROSS, 0, 0] }); SIDES.forEach((k) => s.ball(darker(skin, 0.7), [0.045, 0.075, 0.03], [k * 0.048, 0.275, 0.435], BARE).ball(darker(skin, 0.14), [0.13, 0.09, 0.05], [k * 0.265, 0.235, 0.262], { turn: [0, k * 0.75, 0], ...BARE })); },
  cow: (s, { muzzle }) => { s.ball(muzzle === "#fbeed8" ? "#f6bf94" : muzzle, [0.5, 0.3, 0.32], [0, 0.17, 0.255]); SIDES.forEach((k) => s.ball(darker(muzzle, 0.6), [0.05, 0.065, 0.03], [k * 0.095, 0.215, 0.402], BARE)); },
  monkey: (s, { muzzle }) => { SIDES.forEach((k) => s.ball(muzzle, [0.33, 0.33, 0.2], [k * 0.135, 0.405, 0.245], BARE)); s.ball(muzzle, [0.56, 0.36, 0.3], [0, 0.185, 0.22], BARE); SIDES.forEach((k) => s.ball(darker(muzzle, 0.55), [0.03, 0.024, 0.02], [k * 0.03, 0.275, 0.366], BARE)); },
  bird: (s, { muzzle, hasPaintedMuzzle }) => {
    const beak = hasPaintedMuzzle ? muzzle : YELLOW;
    s.add(sheet((u, v) => { const [side, long] = [u * Math.PI * 2, 1 - v]; const wide = (1 - long) ** 0.75; return [Math.cos(side) * 0.115 * wide, 0.265 + Math.sin(side) * 0.085 * wide - long * long * 0.05, 0.33 + long * 0.29]; }, { across: 10, down: 4, round: true }), beak, [0, 0, 0]);
    SIDES.forEach((k) => s.ball(darker(beak, 0.5), [0.022, 0.016, 0.02], [k * 0.045, 0.31, 0.43], BARE));
  },
  frog: (s, { muzzle }, skin) => { SIDES.forEach((k) => s.ball(skin, [0.29, 0.29, 0.27], [k * 0.2, 0.62, 0.075]).ball(darker(skin, 0.5), [0.025, 0.018, 0.02], [k * 0.045, 0.4, 0.375], BARE)); s.ball(muzzle, [0.68, 0.32, 0.36], [0, 0.135, 0.18], BARE); },
  shark: (s, { muzzle }, skin) => {
    s.ball(muzzle, [0.64, 0.3, 0.38], [0, 0.135, 0.165], BARE);
    [-0.15, -0.09, -0.03, 0.03, 0.09, 0.15].forEach((x) => s.cone(WHITE, [0.033, 0.065, 4], [x, 0.205, 0.352 - Math.abs(x) * 0.22], { turn: [Math.PI, 0, 0], ...BARE }));
    SIDES.forEach((k) => [0, 1, 2].forEach((i) => s.pill(darker(skin, 0.45), [0.009, 0.11], [k * (0.352 - i * 0.006), 0.3, 0.09 - i * 0.055], { turn: [0, 0, k * 0.12], ...BARE })));
  },
  dinosaur: (s, { muzzle, hasPaintedMuzzle }, skin) => { s.ball(skin, [0.54, 0.34, 0.5], [0, 0.2, 0.25], { sides: 11 }).ball(hasPaintedMuzzle ? muzzle : lighter(skin, 0.5), [0.44, 0.16, 0.42], [0, 0.1, 0.265], BARE); SIDES.forEach((k) => s.ball(INK, [0.035, 0.035, 0.03], [k * 0.075, 0.285, 0.475], BARE)); },
  robot: (s, _, skin) => { SIDES.forEach((k) => s.tube(IRON, [0.085, 0.085, 0.07], [k * 0.4, 0.36, 0], { turn: [0, 0, ACROSS] }).tube(darker(skin, 0.2), [0.05, 0.05, 0.05], [k * 0.44, 0.36, 0], { turn: [0, 0, ACROSS] })); [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([x, y]) => s.ball(darker(skin, 0.35), [0.03, 0.03, 0.02], [x! * 0.32, 0.36 + y! * 0.265, 0.318], BARE)); },
  alien: (s, _, skin) => { s.ball(skin, [0.5, 0.5, 0.5], [0, 0.22, 0.03]); [[-0.12, 0.735, 0.21, 0.09], [0.06, 0.78, 0.17, 0.06], [0.17, 0.72, 0.21, 0.05]].forEach(([x, y, z, size]) => s.ball(darker(skin, 0.16), [size!, size! * 0.8, size! * 0.5], [x!, y!, z!], { turn: [-0.7, 0, 0], ...BARE })); },
  monster: (s, _, skin) => { SIDES.forEach((k) => s.cone(WHITE, [0.034, 0.085, 6], [k * 0.085, 0.125, 0.372], { ...BARE })); [[-0.22, 0.57, 0.23], [0.24, 0.55, 0.22], [0.3, 0.42, 0.17], [-0.31, 0.4, 0.17]].forEach(([x, y, z]) => s.ball(darker(skin, 0.22), [0.1, 0.08, 0.05], [x!, y!, z!], { turn: [-0.5, x! * 2, 0], ...BARE })); },
};

/** Curved backwards, thick at its root and thin at its tip. */
const fin = (s: Solids, color: string, [high, long]: readonly [number, number], at: Vec3, tilt: number) =>
  s.add(cord((v) => [0, v * high, -long * 0.75 * v * v], (v) => long * (0.5 * (1 - v) ** 0.8 + 0.05), { along: 5 }), color, at, { turn: [tilt, 0, 0], size: [0.34, 1, 1] });
const crest = (wearer: Wearer, species: Animal, covering: Covering) => {
  const { puppet, head, anatomy: { ears, muzzle, hasPaintedMuzzle }, look: { paint: { skin } } } = wearer;
  const s = puppet.on(head);
  const isFree = covering === "nothing";
  if (species === "bird" && isFree) {
    [-1, 0, 1].forEach((k) => {
      const feather = puppet.joint(head, [k * 0.04, 0.71, -0.02 - Math.abs(k) * 0.02]);
      feather.scale.setScalar(ears);
      puppet.on(feather).ball(k ? darker(skin, 0.12) : skin, [0.085, 0.26 - Math.abs(k) * 0.05, 0.06], [0, 0.09, 0], { sides: 6, rows: 4 });
      puppet.moves(({ drag, twist }) => feather.rotation.set(-0.35 + twist[0] * 1.2 + drag[2] * 1.6, 0, -k * 0.5 - drag[0] * 1.6));
    });
  }
  if (species === "shark") fin(s, skin, isFree ? [0.3 * ears, 0.34] : [0.2 * ears, 0.24], isFree ? [0, 0.69, 0.02] : [0, 0.5, -0.31], isFree ? -0.1 : -1.05);
  if (species === "dinosaur") [0, 1, 2, 3].slice(isFree ? 0 : 2).forEach((i) => { const [, y, z] = onSkull(wearer.anatomy.skull, Math.PI, 1.42 - i * 0.52, -0.015); s.cone(hasPaintedMuzzle ? muzzle : YELLOW, [0.075, 0.17 * ears, 4], [0, y + Math.cos(i * 0.5) * 0.06, z - Math.sin(i * 0.5) * 0.06], { turn: [-0.15 - i * 0.5, 0.78, 0] }); });
  if (species === "cow") SIDES.forEach((k) => s.add(cord((v) => [k * (0.02 + 0.13 * Math.sin(v * 1.9)), 0.23 * v * v + 0.03 * v, 0], (v) => 0.052 * (1 - v * 0.8)), "#fbeed8", isFree ? [k * 0.17, 0.655, 0] : [k * 0.33, 0.55, 0]));
  if (species === "robot" && isFree) {
    const antenna = puppet.joint(head, [0, 0.69, 0]);
    antenna.scale.set(1, ears, 1);
    puppet.on(antenna).tube(IRON, [0.075, 0.09, 0.04], [0, 0.01, 0]).tube(IRON, [0.018, 0.018, 0.2], [0, 0.11, 0]).ball(RED, [0.12, 0.12, 0.12], [0, 0.24, 0]);
    puppet.moves(({ drag, twist }) => antenna.rotation.set(drag[2] * 1.3 + twist[0], 0, -drag[0] * 1.3 + twist[2]));
  }
};
export const drawHead = (wearer: Wearer, species: Animal, covering: Covering) => {
  const { puppet, head, anatomy, look: { hair, paint: { skin } } } = wearer;
  const s = puppet.on(head);
  /** Its top is left out where nobody sees it. */
  s.add(skullcap(anatomy.skull, () => -Math.PI / 2, { out: 0, from: covering === "cover" || hair !== "none" ? 1.05 : ACROSS, thick: 0, across: 18, down: 8 }), skin, [0, 0, 0]);
  FEATURES[species](s, anatomy, skin);
  drawEars(wearer, species, covering);
  crest(wearer, species, covering);
};

/** A tail: where it goes, as its root sees it, how thick it is along the way, and how it wags. */
interface Tail { readonly path: readonly Vec3[]; readonly radius: (v: number) => number; readonly wag: number; readonly speed: number; readonly color?: (skin: string, muzzle: string) => string; readonly end?: (s: Solids, tip: Vec3, skin: string, muzzle: string) => void }
const TAILS: Partial<Record<Animal, Tail>> = {
  fox: { path: [[0, 0, 0], [0, -0.06, -0.2], [0, 0.06, -0.38], [0, 0.26, -0.45]], radius: (v) => 0.05 + 0.085 * Math.sin(Math.min(1, v * 1.15) * Math.PI) ** 0.8, wag: 0.16, speed: 2.1, end: (s, [x, y, z], _, muzzle) => { s.ball(muzzle, [0.17, 0.22, 0.17], [x, y - 0.015, z], { turn: [-0.2, 0, 0] }); } },
  cat: { path: [[0, 0, 0], [0, -0.05, -0.17], [0, 0.08, -0.3], [0, 0.28, -0.29], [0, 0.42, -0.36]], radius: (v) => 0.042 - 0.008 * v, wag: 0.2, speed: 1.5 },
  dog: { path: [[0, 0, 0], [0, 0.1, -0.12], [0, 0.26, -0.16]], radius: (v) => 0.05 - 0.02 * v, wag: 0.42, speed: 9 },
  rabbit: { path: [[0, 0, 0], [0, 0.01, -0.06]], radius: () => 0.05, wag: 0.05, speed: 5, end: (s, _, _skin, muzzle) => { s.ball(muzzle, [0.21, 0.2, 0.19], [0, 0.01, -0.05]); } },
  bear: { path: [[0, 0, 0], [0, 0, -0.04]], radius: () => 0.04, wag: 0.05, speed: 4, end: (s, _, skin) => { s.ball(skin, [0.15, 0.14, 0.13], [0, 0, -0.03]); } },
  monkey: { path: [[0, 0, 0], [0, -0.1, -0.18], [0, 0.02, -0.36], [0, 0.22, -0.38], [0, 0.32, -0.26], [0, 0.22, -0.2]], radius: (v) => 0.038 - 0.006 * v, wag: 0.16, speed: 1.9 },
  mouse: { path: [[0, 0, 0], [0, -0.16, -0.12], [0, -0.24, -0.32], [0, -0.12, -0.5], [0, 0.04, -0.52]], radius: (v) => 0.026 - 0.012 * v, wag: 0.24, speed: 2.4, color: () => PINK },
  pig: { path: [[0, 0, 0], [0.05, 0.03, -0.05], [0.02, 0.08, -0.09], [-0.04, 0.05, -0.1], [-0.02, 0, -0.13], [0.04, 0.02, -0.16]], radius: (v) => 0.024 - 0.006 * v, wag: 0.3, speed: 7 },
  cow: { path: [[0, 0, 0], [0, -0.05, -0.09], [0, -0.24, -0.13], [0, -0.42, -0.12]], radius: () => 0.02, wag: 0.28, speed: 1.7, end: (s, [x, y, z], skin) => { s.ball(darker(skin, 0.6), [0.095, 0.17, 0.095], [x, y - 0.03, z]); } },
  dinosaur: { path: [[0, -0.02, 0.02], [0, -0.2, -0.2], [0, -0.38, -0.46], [0, -0.4, -0.78]], radius: (v) => 0.17 * (1 - v) + 0.02, wag: 0.17, speed: 1.8 },
  shark: { path: [[0, -0.02, 0.02], [0, -0.12, -0.18], [0, -0.14, -0.36]], radius: (v) => 0.13 * (1 - v) + 0.035, wag: 0.24, speed: 2.6, end: (s, [x, y, z], skin) => { fin(s, skin, [0.24, 0.17], [x, y, z], -0.45); fin(s, skin, [0.17, 0.14], [x, y, z], -2.3); } },
  bird: { path: [[0, 0, 0], [0, -0.03, -0.12], [0, -0.05, -0.3]], radius: () => 0.03, wag: 0.12, speed: 3.4, end: (s, _, skin) => [-1, 0, 1].forEach((k) => s.ball(k ? darker(skin, 0.14) : skin, [0.12, 0.05, 0.34], [k * 0.075, -0.035 - Math.abs(k) * 0.008, -0.17], { turn: [0.12, -k * 0.32, 0], sides: 10, rows: 2 })) },
};
const curveThrough = (points: readonly Vec3[]) => (v: number): Vec3 => {
  const at = Math.min(points.length - 1.0001, Math.max(0, v * (points.length - 1)));
  const i = Math.floor(at);
  const k = at - i;
  const [before, from, to, after] = [points[Math.max(0, i - 1)]!, points[i]!, points[i + 1]!, points[Math.min(points.length - 1, i + 2)]!];
  return [0, 1, 2].map((axis) => 0.5 * (2 * from[axis]! + (to[axis]! - before[axis]!) * k + (2 * before[axis]! - 5 * from[axis]! + 4 * to[axis]! - after[axis]!) * k * k + (3 * from[axis]! - before[axis]! - 3 * to[axis]! + after[axis]!) * k ** 3)) as unknown as Vec3;
};
/** Swings joints in a row, each a little later than the one before it. */
const swayed = (joints: readonly Joint[], { drag: [left, up, ahead], twist: [nod, turn], time }: Motion, { wag, speed, seed, loose = 1 }: { readonly wag: number; readonly speed: number; readonly seed: number; readonly loose?: number }) =>
  joints.forEach((joint, i) => {
    const later = Math.sin(time * speed + seed - i * 0.75);
    joint.rotation.set((up * 1.1 - ahead * 0.5 + nod * 0.3) * loose + later * wag * 0.16, (later * wag + (turn * 0.5 - left * 0.9) * loose) * (i ? 0.75 : 1), 0);
  });
/** How high the root of a tail is above the ground when somebody sits. */
const SEAT = 0.1;
export const drawTail = (wearer: Wearer, species: Animal) => {
  const tail = TAILS[species];
  if (!tail) return;
  const { puppet, hips, anatomy: { torso, hip, muzzle }, look: { paint: { skin } }, seed } = wearer;
  const y = torso.at(0.1);
  const root = puppet.joint(hips, [0, y - hip, torso.back(y) + 0.03]);
  const { joints, tie } = puppet.chain(root, tail.path);
  const s = puppet.on(root, tie);
  s.add(cord(curveThrough(tail.path), tail.radius, { along: Math.ceil(tail.path.length * 1.7) }), tail.color?.(skin, muzzle) ?? skin, [0, 0, 0]);
  tail.end?.(s, tail.path.at(-1)!, skin, muzzle);
  /** How far it has to be lifted to lie on the ground when somebody sits. */
  const lying = Math.max(0, ...tail.path.slice(1).map(([, up, along]) => { const long = Math.hypot(up, along); return Math.atan2(-up, -along) - Math.asin(Math.min(1, SEAT / long)); }));
  puppet.moves((motion) => { swayed(joints, motion, { ...tail, seed }); joints[0]!.rotation.x += lying * motion.seated; });
};
