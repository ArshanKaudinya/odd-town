/** Every way to wear hair. Under a hat only what comes out from beneath it is drawn. */
import { noise, type Vec3 } from "../../render/src/geometry.ts";
import type { Hair, Look } from "../src/look.ts";
import { onSkull, skullcap, type Skull } from "./anatomy.ts";
import { SIDES, type Wearer } from "./body.ts";
import type { Covering } from "./heads.ts";
import type { Motion } from "./puppet.ts";
import { cord, sheet } from "./sheets.ts";
import type { Solids } from "./solids.ts";
import { against, darker, isDark, lighter, partner } from "./tints.ts";

const [ACROSS, WHOLE] = [Math.PI / 2, Math.PI * 2];
interface Cut { readonly wearer: Wearer; readonly s: Solids; readonly skull: Skull; readonly color: string; /** For locks that lie on other locks. */ readonly shade: string; readonly covering: Covering }
interface HairDesign { /** How high it stands above the head, and how much of that a standing hat rests on. */ readonly rises: number; readonly lift: number; readonly draw: (cut: Cut) => void }

/** The edge of the hair: high over the forehead, down before the ears, low in the neck. `fringe` brings it down in front. */
const hairline = ({ forehead = 0.86, temple = 0.3, neck = -0.5, part = 0.12 } = {}) => (around: number) => {
  const side = Math.abs(Math.atan2(Math.sin(around), Math.cos(around)));
  if (side < 0.95) return forehead - part * Math.sin(around * 1.6) - (forehead - temple - 0.34) * (side / 0.95) ** 3;
  if (side < 1.3) return temple + 0.34 * (1 - (side - 0.95) / 0.35) - 0.28 * Math.sin(((side - 0.95) / 0.35) * ACROSS);
  if (side < 1.75) return temple - 0.28 + 0.24 * Math.sin(((side - 1.3) / 0.45) * Math.PI);
  return temple - 0.28 + (neck - temple + 0.28) * Math.min(1, (side - 1.75) / 0.6);
};
const LINE = hairline();
/** Beneath a close hat hair lies flat, so that it never comes through. */
const cover = ({ s, skull, color, covering }: Cut, edge: (around: number) => number = LINE, out = 0.04) =>
  s.add(skullcap(skull, edge, { out: (_, rise) => (covering === "cover" && rise > 0.12 ? 0.018 : covering === "stand" && rise > 0.7 ? Math.min(out, 0.03) : out), from: covering === "cover" ? 0.95 : ACROSS, thick: 0.05, across: 28, down: covering === "cover" ? 3 : 5 }), color, [0, 0, 0]);
const lock = (s: Solids, color: string, path: (v: number) => Vec3, radius: number | ((v: number) => number), along = 5, around?: number) => s.add(cord(path, radius, { along, around }), color, [0, 0, 0]);
/** Something that hangs from the head and is left behind by it. */
const hanging = ({ wearer: { puppet, head, seed } }: Cut, at: Vec3, path: readonly Vec3[], phase = 0) => {
  const root = puppet.joint(head, at);
  const { joints, tie } = puppet.chain(root, path);
  puppet.moves(({ drag: [left, up, ahead], twist: [nod, turn, roll], time }: Motion) => joints.forEach((joint, i) => {
    /** It cannot swing forward through the neck. */
    const back = Math.min(0.25, ahead * 1.5 - nod * 0.6);
    joint.rotation.set(-back * (i ? 0.5 : 0.8) - up * 0.4, turn * 0.25, (left * 1.3 + roll * 0.5) * (i ? 0.5 : 0.9) * 0.8 + Math.sin(time * 1.4 + seed + phase - i * 0.9) * 0.025);
  }));
  return puppet.on(root, tie);
};
const TOP_OF_AFRO = 0.17;
const isUnder = (covering: Covering, rise: number) => covering === "cover" && rise > 0.12;

const HAIRS: Record<Exclude<Hair, "none">, HairDesign> = {
  short: { rises: 0.07, lift: 0, draw: (cut) => {
    cover(cut);
    if (cut.covering === "nothing") lock(cut.s, cut.color, (v) => onSkull(cut.skull, -0.62 + v * 1.25, 0.84 + 0.2 * Math.sin(v * 2.6), 0.045), (v) => 0.03 + 0.045 * Math.sin(Math.min(1, v * 1.1) * Math.PI) ** 0.7, 7);
  } },
  messy: { rises: 0.17, lift: 0, draw: (cut) => {
    const { s, skull, color, covering } = cut;
    cover(cut);
    for (let i = 0; i < 17; i++) {
      const around = i * 2.4;
      const rise = 1.32 - (i / 17) * 1.02;
      const isOverFace = Math.cos(around) > 0.35 && rise < 0.78;
      if (isOverFace || isUnder(covering, rise) || (covering === "stand" && rise > 0.6)) continue;
      const [x, y, z] = onSkull(skull, around, rise, 0.01);
      const lean = noise(i) * 1.4 - 0.7;
      const [ox, oy, oz] = onSkull(skull, around + lean * 0.5, rise + 0.12, 0.17);
      lock(s, color, (v) => [x + (ox - x) * v, y + (oy - y) * v + 0.02 * Math.sin(v * 3), z + (oz - z) * v], (v) => 0.075 * (1 - v) ** 0.8 + 0.006, 2, 6);
    }
    if (covering === "nothing") [-0.42, -0.12, 0.2].forEach((around, i) => lock(s, color, (v) => onSkull(skull, around + 0.24 * v, 1.02 - 0.42 * v, 0.055 + 0.02 * Math.sin(v * 3)), (v) => (0.066 - i * 0.004) * (1 - v) ** 0.7 + 0.007, 4));
  } },
  ponytail: { rises: 0.04, lift: 0, draw: (cut) => {
    const { s, color, shade, covering } = cut;
    cover(cut, hairline({ neck: -0.35, part: 0.02 }));
    const y = covering === "nothing" ? 0.56 : 0.3;
    const path: Vec3[] = [[0, 0, 0], [0, 0, -0.13], [0, -0.16, -0.2], [0, -0.36, -0.17], [0, -0.52, -0.1]];
    const tail = hanging(cut, [0, y, -0.3 - (0.56 - y) * 0.16], path);
    lock(tail, color, (v) => [0, 0.02 + 0.03 * Math.sin(v * 5) - 0.54 * v ** 1.5, -0.21 * Math.sin(v * 2.5) - 0.02], (v) => 0.05 + 0.075 * Math.sin(Math.min(1, 0.12 + v) * 2.9) ** 0.8, 9);
    s.ring(partner(shade), [0.058, 0.026], [0, y + 0.012, -0.365 - (0.56 - y) * 0.16], { turn: [0.25, 0, 0] });
  } },
  long: { rises: 0.07, lift: 0, draw: (cut) => {
    const { color, shade, skull, s, covering } = cut;
    cover(cut);
    const fall = hanging(cut, [0, 0.42, -0.1], [[0, 0, 0], [0, -0.28, 0], [0, -0.52, 0], [0, -0.74, 0]]);
    fall.add(sheet((u, v) => { const around = Math.PI + (u - 0.5) * 3.3; const [x, , z] = onSkull(skull, around, 0, 0.045 * Math.min(1, v * 6) - 0.05 * Math.max(0, 1 - v * 6) + 0.014 * Math.cos(u * 34) * v); const narrow = 1 - 0.1 * v; return [x * narrow, 0.12 - 0.76 * v - (0.05 * Math.cos((u - 0.5) * 5) + 0.018 * Math.cos(u * 34)) * v, (z + 0.1) * (1 + 0.05 * v)]; }, { across: 20, down: 5, thick: 0.06, isLined: true }), color, [0, 0, 0]);
    if (covering === "nothing") [-1, 1].forEach((side) => lock(s, side < 0 ? color : shade, (v) => onSkull(skull, -0.12 + side * (0.1 + 1.12 * v), 1.12 - 0.72 * v ** 1.6, 0.05), (v) => 0.03 + 0.04 * Math.sin((0.1 + v * 0.85) * Math.PI), 7));
  } },
  bob: { rises: 0.08, lift: 0, draw: (cut) => {
    const { color, skull, s, covering } = cut;
    const edge = (around: number) => { const side = Math.abs(Math.atan2(Math.sin(around), Math.cos(around))); return side < 0.78 ? 0.68 + 0.03 * Math.cos(around * 14) : 0.68 - 1.3 * Math.min(1, (side - 0.78) / 0.24); };
    s.add(skullcap(skull, covering === "cover" ? (around) => Math.min(0.5, edge(around)) - (Math.cos(around) > 0.72 ? -0.4 : 0) : edge, { out: (_, rise) => (isUnder(covering, rise) ? 0.018 : 0.045 + 0.075 * Math.max(0, 0.55 - rise) ** 1.2), thick: 0.055, across: 32, down: 8 }), color, [0, 0, 0]);
  } },
  bun: { rises: 0.23, lift: 0, draw: (cut) => {
    const { color, shade, skull, covering, wearer: { puppet, head } } = cut;
    cover(cut, hairline({ part: 0.02, neck: -0.35 }));
    const isHigh = covering === "nothing";
    const bun = puppet.joint(head, isHigh ? [0, skull.centre[1] + skull.half[1] + 0.03, -0.07] : [0, 0.22, -0.4]);
    const s = puppet.on(bun);
    s.ball(color, [0.27, 0.23, 0.27], isHigh ? [0, 0.085, 0] : [0, 0, -0.03]);
    const at = isHigh ? ([0, 0.085, 0] as const) : ([0, 0, -0.03] as const);
    s.add(cord((v) => { const angle = v * 9; const wide = 0.128 * Math.sin(0.35 + v * 2.1); return isHigh ? [at[0] + Math.cos(angle) * wide, at[1] + 0.115 * Math.cos(0.35 + v * 2.1), at[2] + Math.sin(angle) * wide] : [at[0] + Math.cos(angle) * wide, at[1] + Math.sin(angle) * wide * 0.9, at[2] - 0.135 * Math.cos(0.35 + v * 2.1)]; }, 0.011, { along: 19 }), shade, [0, 0, 0], { bare: true });
    s.ring(partner(shade), [0.092, 0.024], isHigh ? [0, 0, 0] : [0, 0, 0.055], { turn: isHigh ? [ACROSS, 0, 0] : [0, 0, 0] });
    puppet.moves(({ drag, twist }) => bun.rotation.set(drag[2] * 0.7 + twist[0] * 0.4, 0, -drag[0] * 0.7 + twist[2] * 0.4));
  } },
  curly: { rises: 0.17, lift: 0.04, draw: (cut) => {
    const { s, skull, color, shade, covering } = cut;
    cover(cut);
    for (let i = 0; i < 30; i++) {
      const rise = Math.asin(1 - (i / 30) * 1.42);
      const around = i * 2.4;
      const forward = Math.cos(around);
      if ((forward > 0.3 && rise < 0.72 - (1 - forward) * 0.7) || isUnder(covering, rise) || (covering === "stand" && rise > 0.8)) continue;
      const size = 0.17 + noise(i) * 0.055;
      s.ball(i % 5 ? color : shade, [size, size, size], onSkull(skull, around, rise, 0.045), { sides: 8, turn: [i, 0, i * 2] });
    }
  } },
  mohawk: { rises: 0.3, lift: 0, draw: (cut) => {
    const { skull, color, shade, covering, wearer: { puppet, head } } = cut;
    puppet.on(head).add(skullcap(skull, hairline({ neck: -0.3 }), { out: 0.008, thick: 0, across: 32, down: 6 }), darker(color, 0.45), [0, 0, 0], { bare: true });
    if (covering === "cover") return;
    const blade = puppet.joint(head, [0, skull.centre[1], skull.centre[2]]);
    const s = puppet.on(blade);
    for (let i = 0; i < 8; i++) {
      const rise = 0.88 + i * 0.32;
      if (covering === "stand" && rise < 2.1) continue;
      const [, y, z] = onSkull(skull, 0, rise, -0.02);
      const long = 0.3 - Math.abs(i - 2.2) * 0.022;
      lock(s, i % 2 ? shade : color, (v) => [0, y - skull.centre[1] + Math.sin(rise + 0.35 * v) * long * v, z - skull.centre[2] + Math.cos(rise + 0.35 * v) * long * v], (v) => 0.085 * (1 - v) ** 0.6 + 0.01, 3);
    }
    puppet.moves(({ drag, twist }) => blade.rotation.set(drag[2] * 0.14, 0, -drag[0] * 0.24 + twist[2] * 0.12));
  } },
  afro: { rises: TOP_OF_AFRO + 0.03, lift: TOP_OF_AFRO - 0.04, draw: ({ s, skull, color, covering }) => {
    const face = (around: number) => { const side = Math.abs(Math.atan2(Math.sin(around), Math.cos(around))); return side < 0.7 ? 0.76 : side < 1.25 ? 0.76 - ((side - 0.7) / 0.55) * 1.1 : -0.34 - 0.2 * Math.min(1, side - 1.25); };
    const bumps = (around: number, rise: number) => 0.016 * Math.sin(around * 7 + rise * 4) * Math.cos(rise * 9 + around * 2) * Math.cos(rise);
    s.add(skullcap(skull, face, { out: (around, rise) => { const near = Math.min(1, Math.max(0, (rise - face(around)) / 0.32)); const full = 0.05 + (TOP_OF_AFRO - 0.03) * Math.sqrt(near * (2 - near)); return covering === "cover" ? (rise > 0.22 ? 0.018 : full * 0.95) : full + bumps(around, rise); }, thick: 0.05, across: 28, down: 11 }), color, [0, 0, 0]);
  } },
  braids: { rises: 0.07, lift: 0, draw: (cut) => {
    const { s, skull, color, shade } = cut;
    cover(cut, hairline({ part: 0, forehead: 0.9 }));
    if (cut.covering !== "cover") s.add(cord((v) => onSkull(skull, v < 0.5 ? 0 : Math.PI, 0.9 + (v < 0.5 ? v * 1.34 : (1 - v) * 1.34), 0.043), 0.007, { along: 8 }), darker(color, 0.4), [0, 0, 0], { bare: true });
    SIDES.forEach((side) => {
      const long = 0.6;
      const braid = hanging(cut, [side * 0.355, 0.2, 0.04], [[0, 0, 0], [side * 0.03, -0.2, 0.07], [side * 0.02, -0.4, 0.13], [side * 0.01, -long, 0.14]], side);
      for (let i = 0; i < 7; i++) { const v = i / 7; braid.ball(i % 2 ? shade : color, [0.125 - v * 0.03, 0.115, 0.115 - v * 0.02], [side * (0.03 * Math.sin(v * 3)) + (i % 2 ? 0.012 : -0.012), -v * 0.52, 0.02 + 0.13 * Math.min(1, v * 1.4)], { turn: [0, 0, i % 2 ? 0.4 : -0.4] }); }
      braid.ring(partner(shade), [0.034, 0.02], [side * 0.01, -0.505, 0.15], { turn: [ACROSS, 0, 0] }).cone(color, [0.05, 0.13], [side * 0.01, -0.565, 0.15], { turn: [Math.PI, 0, 0] });
    });
  } },
  pigtails: { rises: 0.07, lift: 0, draw: (cut) => {
    const { s, color, shade, covering, skull } = cut;
    cover(cut, hairline({ part: 0 }));
    const y = covering === "cover" ? 0.24 : 0.47;
    if (covering === "nothing") [-1, 1].forEach((side) => lock(s, color, (v) => onSkull(skull, side * (0.06 + 0.72 * v), 1.04 - 0.36 * v ** 1.5, 0.045), (v) => 0.03 + 0.036 * Math.sin((0.1 + v * 0.85) * Math.PI), 5));
    SIDES.forEach((side) => {
      const tail = hanging(cut, [side * 0.37, y, -0.05], [[0, 0, 0], [side * 0.13, 0.02, 0], [side * 0.2, -0.16, 0.01], [side * 0.2, -0.36, 0.02]], side);
      lock(tail, color, (v) => [side * 0.21 * Math.sin(v * 1.9), 0.06 * Math.sin(v * 3.4) - 0.38 * v ** 1.7, 0.02 * v], (v) => 0.03 + 0.08 * Math.sin((0.13 + v * 0.8) * Math.PI) ** 0.8, 7);
      s.ring(partner(shade), [0.05, 0.027], [side * 0.405, y + 0.012, -0.05], { turn: [0, ACROSS, side * 0.3] });
    });
  } },
  spiky: { rises: 0.3, lift: 0, draw: (cut) => {
    const { s, skull, color, shade, covering } = cut;
    cover(cut, hairline({ part: 0 }));
    const spikes: [around: number, rise: number, long: number][] = [[0, 1.52, 0.3], [0, 1.05, 0.27], [-0.75, 1.05, 0.27], [0.75, 1.05, 0.27], [-1.5, 0.95, 0.29], [1.5, 0.95, 0.29], [-2.35, 1, 0.27], [2.35, 1, 0.27], [Math.PI, 0.95, 0.29], [-1.75, 0.38, 0.25], [1.75, 0.38, 0.25], [-2.6, 0.4, 0.27], [2.6, 0.4, 0.27], [-2.1, -0.12, 0.17], [2.1, -0.12, 0.17], [Math.PI, -0.05, 0.22], [-2.7, -0.3, 0.15], [2.7, -0.3, 0.15]];
    spikes.forEach(([around, rise, long], i) => {
      if (isUnder(covering, rise) || (covering === "stand" && rise > 0.6)) return;
      const [x, y, z] = onSkull(skull, around, rise, -0.01);
      const up = rise + (rise > 0 ? 0.24 : 0.1);
      const [dx, dy, dz] = [Math.cos(up) * Math.sin(around), Math.sin(up), Math.cos(up) * Math.cos(around)];
      s.add(cord((v) => [x + dx * long * v, y + dy * long * v + 0.03 * Math.sin(v * 3), z + dz * long * v], (v) => 0.135 * (1 - v) + 0.004, { along: 2, around: 8 }), i % 3 === 2 ? shade : color, [0, 0, 0]);
    });
  } },
  quiff: { rises: 0.25, lift: 0, draw: (cut) => {
    const { s, skull, color, shade, covering } = cut;
    cover(cut, hairline({ part: 0, neck: -0.35 }), 0.032);
    if (covering !== "nothing") return;
    const top = skull.centre[1] + skull.half[1];
    /** Combed up from the forehead and rolled back. */
    [-0.16, 0.16, -0.085, 0.085, 0].forEach((x, i) => lock(s, i % 2 ? shade : color, (v) => {
      const angle = -0.55 + v * 3.1;
      const big = 1 - Math.abs(x) * 1.7;
      return [x * (1 - 0.25 * v), top - 0.055 - x * x * 1.6 + (0.09 + 0.105 * Math.sin(angle)) * big, 0.17 + 0.15 * Math.cos(angle) * big - 0.1 * v];
    }, (v) => (0.052 + 0.032 * Math.sin(v * Math.PI)) * (1 - Math.max(0, v - 0.8) * 2.5), 8));
  } },
  bowl: { rises: 0.08, lift: 0, draw: ({ s, skull, color, covering }) => {
    const edge = (around: number) => { const front = Math.max(0, Math.cos(around)); return -0.16 + 0.77 * front ** 0.45; };
    s.add(skullcap(skull, covering === "cover" ? (around) => (Math.cos(around) > 0.5 ? 0.75 : -0.12) : edge, { out: (_, rise) => (isUnder(covering, rise) ? 0.018 : 0.045 + 0.04 * (1 - Math.max(0, rise) / ACROSS)), thick: 0.065, across: 28, down: 6 }), color, [0, 0, 0]);
  } },
  locs: { rises: 0.09, lift: 0, draw: (cut) => {
    const { skull, color, shade, covering, s } = cut;
    cover(cut, hairline({ part: 0 }));
    /** They swing in bunches. */
    for (let bunch = 0; bunch < 5; bunch++) {
      const middle = Math.PI + (bunch / 4 - 0.5) * 3.7;
      const [mx, , mz] = onSkull(skull, middle, 0, 0.045);
      const pieces = hanging(cut, [mx, 0.34, mz], [[0, 0, 0], [0, -0.22, 0], [0, -0.44, 0]], bunch);
      for (let i = 0; i < 3; i++) {
        const around = middle + (i / 2 - 0.5) * 0.6;
        const long = (Math.cos(around) > 0.1 ? 0.5 : 0.64) - (i % 2) * 0.05;
        const [x, , z] = onSkull(skull, around, 0, 0.045);
        lock(pieces, i % 2 ? shade : color, (v) => [x - mx + x * 0.06 * Math.sin(v * 3), 0.06 - long * v, z - mz + z * 0.06 * Math.sin(v * 3)], (v) => (v ? 0.048 - 0.008 * v : 0.02), 3, i === 1 ? 6 : 5);
        if (i === bunch % 3) pieces.tube(against(partner(shade), 0.1), [0.054, 0.054, 0.035], [x - mx, 0.06 - long * 0.82, z - mz], { sides: 6 });
      }
    }
    const high = { nothing: 1.42, stand: 0.68, cover: 0.12 }[covering];
    for (let i = 0; i < 8; i++) {
      const around = (i / 8) * WHOLE + 0.2;
      const low = Math.cos(around) > 0.45 ? 0.82 : 0.12;
      if (low < high) lock(s, i % 2 ? color : shade, (v) => onSkull(skull, around, high - (high - low) * v, 0.042), (v) => (v % 1 ? 0.046 : 0.02), 3, 5);
    }
  } },
};

/** What a standing hat rests on, above the bare head. */
export const liftOf = ({ hair }: Pick<Look, "hair">) => (hair === "none" ? 0 : HAIRS[hair].lift);
/** How high the hair reaches above the chin when nothing covers it. */
export const topOfHair = ({ hair }: Pick<Look, "hair">, { centre, half }: Skull) => (hair === "none" ? 0 : centre[1] + half[1] + HAIRS[hair].rises);
export const drawHair = (wearer: Wearer, covering: Covering) => {
  const { look: { hair, paint }, puppet, head, anatomy: { skull } } = wearer;
  if (hair !== "none") HAIRS[hair].draw({ wearer, s: puppet.on(head), skull, color: paint.hair, shade: isDark(paint.hair) ? lighter(paint.hair, 0.035) : darker(paint.hair, 0.16), covering });
};
