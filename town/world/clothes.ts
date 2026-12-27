/** Everything people wear from the neck down. Clothes are put on from the inside out, each cut to what is already there, so that any of them can be worn together. */
import { clamp, lerp, smooth, type Vec3 } from "../drawing/geometry.ts";
import type { GarmentKind } from "../src/look.ts";
import { ANKLE, reachOf, type Torso } from "./anatomy.ts";
import { SIDES, type Wearer } from "./body.ts";
import { wearBush, wearCloud, wearSheet } from "./odd-clothes.ts";
import { print, type Cloth } from "./patterns.ts";
import { bowLoop, cord, sheet } from "./sheets.ts";
import type { Solids, Tie } from "./solids.ts";
import { against, darker, GOLD, IRON, lighter, partner, RED, SNOW, STEEL, YELLOW } from "./tints.ts";

const BARE = { bare: true } as const;
const [ACROSS, WHOLE] = [Math.PI / 2, Math.PI * 2];
const NOWHERE: Vec3 = [0, 0, 0];

interface Fitting {
  readonly wearer: Wearer; readonly torso: Torso; readonly color: string;
  /** Solids in the measures of the whole body, which bend with the waist and, further down, with the legs. */ readonly s: Solids;
  readonly wears: (kind: GarmentKind) => boolean; /** Prints the pattern somebody wears. */ readonly printOn: (cloth: Cloth) => void;
}
interface Shell {
  readonly from: number; readonly to: number; readonly out: (y: number) => number; readonly color: string;
  /** How far from the middle of the front it stays open. */ readonly gap?: (y: number) => number;
  readonly thick?: number; readonly lining?: string; readonly across?: number; readonly bare?: boolean;
  /** Folds go inwards: how deep, and how many around. */ readonly folds?: readonly [deep: (y: number) => number, count: number];
  /** Something else covers its front edges. */ readonly isTrimmed?: boolean;
  /** Its lower edge, up or down from `from`. */ readonly hem?: (around: number) => number;
}
/** A share of the way down through rows that are not equally far apart. */
const heightAt = (rows: readonly number[], v: number) => { const at = v * (rows.length - 1); const row = Math.min(rows.length - 2, Math.floor(at)); return lerp(rows[row]!, rows[row + 1]!, at - row); };
/** Cloth all around the body, or nearly. */
const shell = ({ s, torso }: Pick<Fitting, "s" | "torso">, { from, to, out, color, gap, thick = 0.022, lining, across = 16, bare = false, folds, hem, isTrimmed = !gap }: Shell) => {
  const rows = torso.rows(from, to);
  return s.add(sheet((u, v) => {
    const y = heightAt(rows, v);
    const open = gap?.(y) ?? 0;
    const around = gap ? open + u * (WHOLE - open * 2) : u * WHOLE;
    return torso.spot(around, y + (hem ? hem(around) * v ** 3 : 0), out(y) + (folds ? folds[0](y) * (Math.cos(around * folds[1]) - 1) : 0));
  }, { across, down: rows.length - 1, thick, round: !gap, isLined: lining !== undefined, isWrapped: isTrimmed }), color, NOWHERE, { bare, lining });
};
const clothOf = (torso: Torso, from: number, to: number, out: (y: number) => number): Cloth => ({ from, to, arc: [-Math.PI, Math.PI], spot: (around, y, above) => torso.spot(around, y, out(y) + above) });
/** Cloth on part of the front, from one side to the other. */
const front = ({ s, torso }: Pick<Fitting, "s" | "torso">, { from, to, out, half, color, thick = 0.02, bare = false, lining }: Pick<Shell, "from" | "to" | "out" | "color" | "thick" | "bare" | "lining"> & { readonly half: (y: number) => number }) => {
  const rows = torso.rows(from, to);
  return s.add(sheet((u, v) => { const y = heightAt(rows, v); return torso.spot((u - 0.5) * 2 * half(y), y, out(y)); }, { across: 8, down: rows.length - 1, thick, isLined: lining !== undefined }), color, NOWHERE, { bare, lining });
};
/** A ring of cloth: a belt, a hem or a cuff. */
const girdle = (fitting: Pick<Fitting, "s" | "torso">, color: string, y: number, high: number, out: number, thick = 0.028) => shell(fitting, { from: y - high / 2, to: y + high / 2, out: () => out, color, thick });

/** From the back over the shoulder and down the front, `x` from the middle. */
const strap = ({ s, torso }: Pick<Fitting, "s" | "torso">, color: string, x: number, wide: number, [back, ahead]: readonly [number, number], above = 0.012) => {
  let top = torso.at(1);
  while (torso.halfWidth(top) < Math.abs(x) + 0.012 && top > torso.at(0.6)) top -= 0.008;
  return s.add(sheet((u, v) => {
    const isBack = v < 0.5;
    const k = Math.abs(v - 0.5) * 2;
    const y = lerp(torso.at(isBack ? back : ahead), top, Math.sqrt(1 - k * k));
    const across = x + (u - 0.5) * wide;
    const lift = above * (1 + (1 - k));
    return [across, y + above * (1 - k) * 0.8, isBack ? torso.back(y, x) - lift : torso.front(y, x) + lift];
  }, { across: 1, down: 12, thick: 0.014 }), color, NOWHERE);
};
const button = (s: Solids, color: string, at: Vec3, size = 0.036) => s.ball(color, [size, size, size * 0.55], at, BARE);

/** What sleeves are made of: those of the outermost garment that has any. */
interface Sleeve { readonly color: string; readonly wide: number; /** How much wider it is at the wrist. */ readonly bell: number; readonly isPrinted: boolean; readonly cuff?: string }
const SLEEVED = ["coat", "robe", "suit", "hoodie", "armour"] as const;
const sleeveOf = ({ look: { garments } }: Wearer): Sleeve | undefined => {
  const kind = SLEEVED.find((one) => garments.some((garment) => garment.kind === one));
  if (!kind) return undefined;
  const { color } = garments.find((one) => one.kind === kind)!;
  if (kind === "armour") return undefined;
  return { color, wide: kind === "suit" ? 0.006 : 0.016, bell: kind === "robe" ? 0.06 : 0, isPrinted: kind === "robe" || kind === "hoodie", cuff: kind === "hoodie" ? darker(color, 0.16) : kind === "coat" ? darker(color, 0.22) : darker(color, 0.12) };
};
const drawArms = (wearer: Wearer) => {
  const { look: { paint, garments, pattern, species }, anatomy: { shoulder: [x, y], upperArm, forearm }, puppet, forearms, onArm } = wearer;
  const wears = (kind: GarmentKind) => garments.find((one) => one.kind === kind);
  const gloves = wears("gloves");
  const outer = sleeveOf(wearer);
  const isBare = !outer && (paint.sleeves === paint.skin || species === "robot");
  const wrist = upperArm + forearm - 0.095;
  SIDES.forEach((side, i) => {
    const s = puppet.on(puppet.body, onArm[i]);
    const sleeve = (color: string, long: number, radius: number, narrow: number, bell = 0) => {
      const wide = (v: number) => radius - narrow * v + bell * smooth((v - 0.45) / 0.55);
      if (bell) s.add(sheet((u, v) => { const [around, r] = [u * WHOLE, wide(v) * Math.min(1, v * 5 + 0.05)]; return [side * x + Math.sin(around) * r, y + radius * Math.max(0, 1 - v * 5) - long * v, Math.cos(around) * r]; }, { across: 10, down: 5, thick: 0.016, round: true, isLined: true, isWrapped: true }), color, NOWHERE, { lining: darker(color, 0.45) });
      else s.add(cord((v) => [side * x, y - long * v, 0], wide, { along: long > 0.3 ? 6 : 3, closed: long > 0.3 ? "start" : "both" }), color, NOWHERE);
      return (around: number, at: number, out: number): Vec3 => { const r = wide(clamp((y - at) / long)) + out; return [side * x + Math.sin(around) * r, at, Math.cos(around) * r]; };
    };
    const cuff = (color: string, at: number, radius: number, high = 0.045) => s.tube(color, [radius, radius, high], [side * x, y - at, 0], { isOpen: true });
    if (isBare) {
      sleeve(paint.skin, wrist, 0.066, 0.012);
      sleeve(species === "robot" ? paint.sleeves : paint.top, species === "robot" ? upperArm * 0.92 : upperArm * 0.55, 0.086, -0.006);
      if (species === "robot") [0.12, 0.2].forEach((at) => s.ring(darker(paint.skin, 0.25), [0.06, 0.009], [side * x, y - upperArm - at, 0], { turn: [ACROSS, 0, 0], ...BARE }));
    } else {
      const { color, wide, bell, isPrinted, cuff: end } = outer ?? { color: paint.sleeves, wide: 0, bell: 0, isPrinted: paint.sleeves === paint.top && !wears("armour"), cuff: darker(paint.sleeves, 0.16) };
      const spot = sleeve(color, wrist, 0.082 + wide, 0.017, bell);
      if (isPrinted) {
        const cloth: Cloth = { spot, from: y - wrist + 0.05, to: y - 0.05, arc: [-Math.PI, Math.PI] };
        if (pattern.kind === "halves") { if (side > 0) print(s, { ...cloth, to: y + 0.02, spot: (around, at, out) => spot(around * 2 - Math.PI, at, out) }, "halves", pattern.color); } else print(s, cloth, pattern.kind, pattern.color);
      }
      /** The shirt shows inside a wide sleeve. */
      if (bell) s.add(cord((v) => [side * x, y - lerp(upperArm, wrist, v), 0], 0.058, { along: 1, closed: "neither" }), paint.sleeves, NOWHERE, BARE);
      else if (end) cuff(end, wrist - 0.012, 0.079 + wide);
      if (outer && !bell && paint.sleeves !== color) cuff(paint.sleeves, wrist + 0.021, 0.083, 0.024);
    }
    const hand = puppet.on(forearms[i]!);
    const at = -(forearm - 0.055);
    const color = gloves?.color ?? paint.skin;
    const size = gloves ? 1.16 : 1;
    if (species === "robot" && !gloves) { hand.ball(color, [0.13, 0.1, 0.13], [0, at + 0.04, 0]); [-0.75, 0.75, 2.6].forEach((turn) => hand.ball(color, [0.062, 0.15, 0.07], [Math.sin(turn) * 0.055, at - 0.03, Math.cos(turn) * 0.05], { turn: [Math.cos(turn) * 0.25, 0, -Math.sin(turn) * 0.25] })); }
    else if (species === "bird" && !gloves) [-1, 0, 1].forEach((k) => hand.ball(k ? darker(color, 0.12) : color, [0.075, 0.23, 0.05], [0, at - 0.02 + Math.abs(k) * 0.025, k * 0.05], { turn: [-k * 0.38, 0, 0], sides: 6, rows: 5 }));
    else hand.ball(color, [0.165 * size, 0.175 * size, 0.16 * size], [0, at, 0]).ball(color, [0.07 * size, 0.1 * size, 0.075 * size], [-side * 0.05, at + 0.025, 0.075 * size], { turn: [-0.5, 0, 0], sides: 6 });
    if (gloves) hand.tube(darker(color, 0.14), [0.088, 0.078, 0.055], [0, at + 0.088, 0]);
  });
};

/** Where its craters are: around from its toes, how high, and how wide. */
const CRATERS = [[0.15, 0.62, 0.105], [1.15, 0.42, 0.08], [-0.95, 0.5, 0.09], [2.5, 0.3, 0.07], [-2.2, 0.25, 0.08]] as const;
/** Soft, round and far too large, with a sole that shines a little. */
const drawSlipper = (foot: Solids, side: -1 | 1, color: string) => {
  const [x, z] = [side * 0.035, 0.055];
  const half: Vec3 = [0.155, 0.135, 0.245];
  foot.ball(color, [half[0] * 2, half[1] * 2, half[2] * 2], [x, 0.012, z], { sides: 12 }).ball(lighter(color, 0.75), [half[0] * 2.08, 0.05, half[2] * 2.06], [x, -0.065, z], { sides: 14, lit: true, ...BARE });
  for (const [around, rise, wide] of CRATERS) {
    const [nx, ny, nz] = [Math.sin(around * side) * Math.cos(rise), Math.sin(rise), Math.cos(around) * Math.cos(rise)];
    const at = (out: number): Vec3 => [x + nx * (half[0] + out), 0.012 + ny * (half[1] + out), z + nz * (half[2] + out)];
    const [ax, ay, az] = [nx / half[0], ny / half[1], nz / half[2]];
    const turn: Vec3 = [Math.atan2(-ay, az), Math.asin(ax / Math.hypot(ax, ay, az)), 0];
    foot.lens(lighter(color, 0.5), [wide, wide, 0.02], at(-0.004), { turn }).lens(darker(color, 0.26), [wide * 0.72, wide * 0.72, 0.016], at(0.003), { turn });
  }
  foot.ring(lighter(color, 0.55), [0.1, 0.045], [0, 0.1, 0], { turn: [ACROSS, 0, 0] });
};
const drawLegs = (wearer: Wearer) => {
  const { look: { paint, garments }, anatomy: { hip, stance, girth }, puppet, feet, onLeg } = wearer;
  const [overalls, plainBoots, skates, springs] = (["overalls", "boots", "skates", "springs"] as const).map((kind) => garments.find((one) => one.kind === kind)?.color);
  const boots = skates ?? springs ?? plainBoots;
  const slippers = garments.find((one) => one.kind === "moon-slippers")?.color;
  const color = overalls ?? paint.legs;
  const wide = 0.1 * (1 + girth * (girth > 0 ? 0.2 : 0.22));
  SIDES.forEach((side, i) => {
    const s = puppet.on(puppet.body, onLeg[i]);
    const [top, end] = [ANKLE + (hip - ANKLE) * 0.36, ANKLE + 0.035];
    /** Nothing of a leg is drawn inside of a boot. */
    const share = boots ? (hip + 0.02 - top) / (hip + 0.05 - end) : 1;
    s.add(cord((v) => [side * stance, lerp(hip + 0.05, end, v * share), 0], (v) => wide - 0.014 * v * share, { along: boots ? 4 : 5, closed: "neither" }), color, NOWHERE);
    if (!boots) s.tube(overalls ? paint.legs : darker(color, 0.16), [wide - 0.006, wide - 0.002, 0.05], [side * stance, ANKLE + 0.038, 0], { isOpen: true });
    const foot = puppet.on(feet[i]!);
    const shoe = boots ?? paint.shoes;
    if (slippers) drawSlipper(foot, side, slippers);
    else foot.ball(against(shoe, 0.42), [0.222, 0.075, 0.352], [0, -0.05, 0.052], { sides: 10, rows: 3 }).ball(shoe, [0.205, 0.165, 0.325], [0, -0.005, 0.045], { sides: 8 });
    if (boots) {
      s.add(cord((v) => [side * stance, lerp(top, ANKLE - 0.01, v), 0], (v) => wide + 0.016 - 0.008 * v, { along: 3, closed: "neither" }), boots, NOWHERE).tube(lighter(boots, 0.3), [wide + 0.03, wide + 0.026, 0.055], [side * stance, top, 0], { isOpen: true });
      if (!skates && !springs) foot.box(GOLD, [0.05, 0.042, 0.02], [0, 0.055, wide + 0.012], { radius: 0.008, ...BARE });
    }
    if (springs) for (const k of [0.2, 0.5, 0.8]) s.tube(GOLD, [wide + 0.05, wide + 0.05, 0.03], [side * stance, lerp(ANKLE, top, k), 0], { isOpen: true });
    if (skates) {
      foot.box(lighter(skates, 0.3), [0.1, 0.05, 0.36], [0, -0.075, 0.05], { radius: 0.01 });
      for (const z of [-0.08, 0.18]) for (const x of SIDES) foot.ball(GOLD, [0.05, 0.1, 0.1], [x * 0.085, -0.08, z], { sides: 7 });
      foot.box(GOLD, [0.09, 0.09, 0.14], [0, 0.04, -0.15], { radius: 0.02 }).ball("#ffb02e", [0.08, 0.08, 0.16], [0, 0.03, -0.25], { sides: 6, ...BARE });
    }
  });
};
/** Shirt and trousers, as far as anything of them is seen. */
const drawBasics = (fitting: Fitting) => {
  const { wearer: { look: { paint, garments }, anatomy: { hip } }, torso, s, wears, printOn } = fitting;
  const legs = garments.find((one) => one.kind === "overalls")?.color ?? paint.legs;
  const isWrapped = (["dress", "hoodie", "armour"] as const).some(wears);
  if (!wears("robe") && !wears("dress")) s.add(sheet((u, v) => torso.spot(u * WHOLE, hip + 0.09 - v * 0.24, -0.004 - 0.19 * Math.max(0, v - 0.35) ** 2.2 / 0.39), { across: 14, down: 4, round: true }), legs, NOWHERE);
  const isHemSeen = !isWrapped && !(["robe", "overalls", "skirt", "suit", "coat"] as const).some(wears);
  shell(fitting, { from: isWrapped ? torso.at(0.91) : wears("robe") ? torso.at(0.3) : isHemSeen ? torso.at(0.035) : torso.hip + 0.05, to: torso.at(1.03), out: () => 0.006, color: paint.top, thick: 0 });
  if (isHemSeen) girdle(fitting, darker(paint.top, 0.13), torso.at(0.055), 0.04, 0.013, 0.02);
  s.ring(darker(paint.top, 0.16), [0.148, 0.026], [0, torso.at(0.965), 0.004], { turn: [ACROSS, 0, 0], size: [1, 0.9, 1] });
  if (!isWrapped) printOn(clothOf(torso, torso.at(0.1), torso.at(0.93), () => 0.006));
};

const flared = (torso: Torso, waist: number, base: number, slope: number) => (y: number) => base + Math.max(0, torso.at(waist) - y) * slope;
/** Hangs from one point, and swings away from the body but never into it. */
const dangling = ({ puppet, chest, seed }: Wearer, at: Vec3, sway = 1) => {
  const [, y] = puppet.restOf(chest);
  const joint = puppet.joint(chest, [at[0], at[1] - y, at[2]]);
  puppet.moves(({ drag: [left, up, ahead], pose: { lean }, time }) => joint.rotation.set(-Math.max(0, ahead * 0.9 + lean * 0.8 + Math.abs(up) * 0.9 + Math.sin(time * 1.7 + seed) * 0.012) * sway, 0, (left * 0.8 + Math.sin(time * 1.3 + seed) * 0.02) * sway));
  return { joint, s: puppet.on(joint) };
};
/** Behind somebody: hung on their chest, right outside of all they wear. */
const behind = ({ wearer: { puppet, chest }, torso }: Fitting, y: number) => { const [, base] = puppet.restOf(chest); return puppet.joint(chest, [0, y - base, torso.back(y)]); };

const GARMENTS: Record<Exclude<GarmentKind, "gloves" | "boots" | "skates" | "springs" | "moon-slippers" | "sheet">, (fitting: Fitting) => void> = {
  dress: (fitting) => {
    const { torso, color, s, printOn, wears } = fitting;
    const [from, to] = [torso.below(0.5), torso.at(0.95)];
    const out = torso.wear(from, to, flared(torso, 0.32, 0.018, 0.43));
    const hem = (around: number) => 0.016 * Math.cos(around * 12);
    shell(fitting, { from, to, out, color, hem, across: 24, folds: [(y) => 0.014 * smooth((torso.at(0.1) - y) / 0.25), 12], lining: darker(color, 0.4) });
    printOn(clothOf(torso, from + 0.05, torso.at(0.9), out));
    girdle(fitting, against(color, 0.38), torso.at(0.34), 0.065, out(torso.at(0.34)) + 0.022);
    if (wears("cape")) return;
    const y = torso.at(0.34);
    SIDES.forEach((side) => s.ball(against(color, 0.38), [0.12, 0.075, 0.05], [side * 0.06, y, torso.back(y) - 0.04], { turn: [0, 0, side * 0.45] }));
    s.ball(against(color, 0.5), [0.05, 0.05, 0.05], [0, y, torso.back(y) - 0.05]);
  },
  skirt: (fitting) => {
    const { torso, color } = fitting;
    const [from, to] = [torso.below(0.46), torso.at(0.24)];
    const out = torso.wear(from, to, flared(torso, 0.24, 0.016, 0.4));
    shell(fitting, { from, to, out, color, across: 24, folds: [(y) => 0.016 * smooth((torso.at(0.2) - y) / 0.2), 12], lining: darker(color, 0.4) });
    girdle(fitting, darker(color, 0.2), torso.at(0.23), 0.055, out(torso.at(0.23)) + 0.018);
  },
  overalls: (fitting) => {
    const { torso, color, s } = fitting;
    const [from, to, top] = [torso.at(-0.14), torso.at(0.33), torso.at(0.76)];
    const out = torso.wear(from, to, () => 0.034);
    shell(fitting, { from, to, out, color });
    const bib = torso.wear(to, top, () => 0.024);
    const half = (y: number) => 0.72 - 0.12 * ((y - to) / (top - to));
    front(fitting, { from: to - 0.02, to: top, out: bib, half, color, thick: 0.024 });
    front(fitting, { from: torso.at(0.44), to: torso.at(0.63), out: (y) => bib(y) + 0.01, half: () => 0.34, color: darker(color, 0.14), thick: 0.012 });
    girdle(fitting, darker(color, 0.16), to, 0.035, out(to) + 0.008, 0.02);
    SIDES.forEach((side) => { strap(fitting, color, side * 0.125, 0.062, [0.3, 0.7]); const y = torso.at(0.71); button(s, GOLD, [side * 0.122, y, torso.front(y, 0.122) + 0.03], 0.044); });
  },
  armour: (fitting) => {
    const { wearer: { puppet, upperArms }, torso, color, s } = fitting;
    const [from, to] = [torso.at(0.16), torso.at(0.95)];
    const out = torso.wear(from, to, (y) => 0.03 + 0.03 * Math.sin(clamp((y - from) / (to - from)) * Math.PI));
    shell(fitting, { from, to, out, color, thick: 0.03 });
    s.add(cord((v) => { const y = lerp(torso.at(0.9), torso.at(0.22), v); return [0, y, torso.front(y) + 0.004]; }, 0.014, { along: 6 }), lighter(color, 0.5), NOWHERE, BARE);
    [0, 1, 2].forEach((i) => { const y = torso.at(0.17) - i * 0.068; const low = torso.wear(y - 0.05, y + 0.04, () => 0.04 + i * 0.014, { gap: 0.004 }); shell(fitting, { from: y - 0.05, to: y + 0.04, out: low, color: i % 2 ? color : darker(color, 0.18), thick: 0.024 }); });
    girdle(fitting, "#7d5a34", torso.at(0.22), 0.05, out(torso.at(0.22)) + 0.012);
    s.box(GOLD, [0.085, 0.07, 0.03], [0, torso.at(0.22), torso.front(torso.at(0.22)) + 0.02], { radius: 0.014 }).ring(darker(color, 0.14), [0.165, 0.034], [0, torso.at(0.985), 0], { turn: [ACROSS, 0, 0], size: [1, 0.92, 1] });
    SIDES.forEach((side) => [0.8, 0.45].forEach((share) => { const y = torso.at(share); s.ball(GOLD, [0.03, 0.03, 0.02], [side * 0.14, y, torso.front(y, 0.14) + 0.003], BARE); }));
    SIDES.forEach((side, i) => {
      const arm = puppet.on(upperArms[i]!);
      [[0.13, 0.03, 0], [0.115, -0.045, 0.02]].forEach(([r, y]) => arm.add(sheet((u, v) => { const [around, rise] = [u * WHOLE, ACROSS - v * 1.55]; return [Math.cos(rise) * Math.sin(around) * r! + side * 0.012, y! + Math.sin(rise) * r! * 0.72 - 0.02, Math.cos(rise) * Math.cos(around) * r!]; }, { across: 12, down: 4, thick: 0.022, round: true }), y! > 0 ? color : darker(color, 0.18), NOWHERE));
      arm.ball(GOLD, [0.04, 0.04, 0.03], [side * 0.11, 0.045, 0.05], BARE);
    });
  },
  hoodie: (fitting) => {
    const { torso, color, s, printOn } = fitting;
    const [from, to] = [torso.at(-0.06), torso.at(0.97)];
    const out = torso.wear(from, to, (y) => 0.02 + 0.024 * Math.sin(clamp((y - from) / (to - from)) * Math.PI));
    shell(fitting, { from, to, out, color });
    printOn(clothOf(torso, torso.at(0.42), torso.at(0.92), out));
    girdle(fitting, darker(color, 0.16), torso.at(-0.03), 0.06, out(torso.at(-0.03)) + 0.004, 0.03);
    front(fitting, { from: torso.at(0.08), to: torso.at(0.36), out: (y) => out(y) + 0.014, half: (y) => 0.72 - 0.3 * smooth((y - torso.at(0.12)) / 0.13), color: darker(color, 0.1), thick: 0.016 });
    /** The hood lies on the shoulders. */
    s.add(sheet((u, v) => { const around = Math.PI + (u - 0.5) * 5; const middle = Math.max(0, -Math.cos(around)); const angle = -0.7 + v * 3.6; const thick = 0.05 + 0.042 * middle; const far = 0.17 + 0.035 * middle + Math.cos(angle) * thick; return [Math.sin(around) * far * 1.06, torso.at(0.98) + 0.012 + Math.sin(angle) * thick * (1 + 0.6 * middle) + 0.03 * middle, Math.cos(around) * far]; }, { across: 16, down: 6, thick: 0.012, isLined: true }), color, NOWHERE, { lining: darker(color, 0.4) });
    SIDES.forEach((side) => { const y = torso.at(0.9); s.add(cord((v) => { const at = y - 0.17 * v; return [side * (0.05 + 0.012 * Math.sin(v * 4)), at, torso.front(at, 0.05) + 0.014]; }, 0.009, { along: 4 }), against(color, 0.75), NOWHERE).ball(against(color, 0.5), [0.024, 0.035, 0.024], [side * 0.046, y - 0.18, torso.front(y - 0.18, 0.05) + 0.014], BARE); });
  },
  suspenders: (fitting) => {
    const { torso, color, s } = fitting;
    SIDES.forEach((side) => { strap(fitting, color, side * 0.125, 0.052, [0.07, 0.07], 0.012); const y = torso.at(0.11); s.box(GOLD, [0.058, 0.05, 0.022], [side * 0.125, y, torso.front(y, 0.125) + 0.024], { radius: 0.01 }); });
  },
  apron: (fitting) => {
    const { torso, color, s, wears } = fitting;
    const [from, waist, top] = [torso.below(0.52), torso.at(0.33), torso.at(0.79)];
    const out = torso.wear(from, waist, flared(torso, 0.33, 0.02, 0.2));
    front(fitting, { from, to: waist, out, half: (y) => 1.15 + 0.08 * Math.sin((waist - y) * 6), color, lining: darker(color, 0.4) });
    const bib = torso.wear(waist, top, () => 0.02);
    front(fitting, { from: waist - 0.01, to: top, out: bib, half: (y) => 0.76 - 0.2 * ((y - waist) / (top - waist)), color });
    girdle(fitting, darker(color, 0.14), waist, 0.045, out(waist) + 0.007, 0.018);
    front(fitting, { from: torso.at(-0.12), to: torso.at(0.17), out: (y) => out(y) + 0.012, half: () => 0.5, color: against(color, 0.18), thick: 0.012 });
    SIDES.forEach((side) => strap(fitting, darker(color, 0.14), side * 0.12, 0.034, [0.8, 0.76]));
    if (wears("cape")) return;
    const y = waist;
    SIDES.forEach((side) => s.ball(color, [0.14, 0.085, 0.045], [side * 0.07, y + 0.01, torso.back(y) - 0.03], { turn: [0, 0, side * 0.4] }).pill(color, [0.018, 0.13], [side * 0.04, y - 0.1, torso.back(y - 0.1) - 0.03], { turn: [0, 0, side * 0.25] }));
    s.ball(darker(color, 0.14), [0.045, 0.05, 0.05], [0, y, torso.back(y) - 0.04]);
  },
  suit: (fitting) => {
    const { wearer: { look: { paint } }, torso, color, s } = fitting;
    const [from, to, closed] = [torso.at(-0.1), torso.at(0.97), torso.at(0.36)];
    const shirt = paint.top === color ? SNOW : paint.top;
    const gap = (y: number) => (y > closed ? 0.03 + 0.6 * ((y - closed) / (to - closed)) ** 0.8 : 0.03 + 0.55 * ((closed - y) / (closed - from)) ** 2);
    front(fitting, { from: torso.at(0.2), to: torso.at(0.96), out: () => torso.worn(torso.at(0.5), true) + 0.012, half: (y) => gap(y) + 0.14, color: shirt, thick: 0.008, bare: true });
    const out = torso.wear(from, to, (y) => 0.026 + 0.05 * Math.max(0, torso.at(0.2) - y), { isOpen: true });
    shell(fitting, { from, to, out, color, gap, across: 18, lining: darker(color, 0.35) });
    SIDES.forEach((side) => {
      s.add(sheet((u, v) => { const y = lerp(torso.at(0.95), closed, v); const wide = (0.34 * Math.sin((0.12 + v * 0.88) * Math.PI) ** 0.7 + 0.02) * (v < 0.34 && v > 0.26 ? 0.72 : 1); const k = side > 0 ? u : 1 - u; return torso.spot(side * (gap(y) - 0.015 + k * wide), y, out(y) + 0.013); }, { across: 3, down: 10, thick: 0.014 }), darker(color, 0.2), NOWHERE);
      const y = torso.at(0.12);
      s.add(sheet((u, v) => torso.spot(side * 0.95 + (u - 0.5) * 0.5, y - v * 0.045, out(y) + 0.01), { across: 3, down: 1 }), darker(color, 0.2), NOWHERE, BARE);
    });
    [0.33, 0.2].forEach((share) => { const y = torso.at(share); button(s, against(color, 0.55), torso.spot(0.1, y, out(y) + 0.008)); });
    const square = torso.at(0.68);
    s.cone(partner(color), [0.034, 0.06, 4], torso.spot(0.86, square, out(square) + 0.006), { turn: [0, 0.86, 0], size: [1, 1, 0.4], ...BARE });
  },
  robe: (fitting) => {
    const { torso, color, s, printOn } = fitting;
    const [from, to, closed] = [torso.below(0.84), torso.at(0.97), torso.at(0.36)];
    const gap = (y: number) => (y > closed ? 0.015 + 0.52 * ((y - closed) / (to - closed)) ** 0.9 : 0.015);
    const out = torso.wear(from, to, flared(torso, 0.3, 0.032, 0.17), { isOpen: true });
    const edge = lighter(color, 0.5);
    shell(fitting, { from, to, out, color, gap, isTrimmed: true, across: 22, folds: [(y) => 0.012 * smooth((torso.at(0) - y) / 0.3), 11], lining: darker(color, 0.4) });
    printOn({ ...clothOf(torso, from + 0.06, closed, out), arc: [0.16, WHOLE - 0.16] });
    printOn({ ...clothOf(torso, closed, torso.at(0.9), out), arc: [0.6, WHOLE - 0.6] });
    SIDES.forEach((side) => s.add(sheet((u, v) => { const y = lerp(to, from, v); return torso.spot(side * gap(y) + (u - 0.5) * 0.17 + side * 0.07, y, out(y) + 0.024); }, { across: 2, down: 9, thick: 0.02 }), edge, NOWHERE));
    const y = torso.at(0.3);
    girdle(fitting, darker(color, 0.34), y, 0.075, out(y) + 0.022, 0.03);
    s.ball(darker(color, 0.4), [0.085, 0.08, 0.06], torso.spot(0.35, y, out(y) + 0.045));
    [-0.1, 0.12].forEach((lean) => s.pill(darker(color, 0.34), [0.022, 0.2], torso.spot(0.35 + lean, y - 0.14, out(y - 0.14) + 0.045), { turn: [0, 0, lean], size: [1, 1, 0.6] }));
    torso.wear(y - 0.05, y + 0.05, () => out(y) + 0.05, { gap: 0 });
  },
  coat: (fitting) => {
    const { torso, color, s } = fitting;
    const [from, to] = [torso.below(0.6), torso.at(0.98)];
    const gap = (y: number) => 0.2 + 0.3 * smooth((y - torso.at(0.6)) / 0.2) + 0.14 * smooth((torso.at(0.1) - y) / 0.4);
    const out = torso.wear(from, to, flared(torso, 0.35, 0.034, 0.25), { isOpen: true });
    shell(fitting, { from, to, out, color, gap, across: 17, thick: 0.03, lining: partner(color) });
    /** A collar that stands up behind and lies open in front. */
    s.add(sheet((u, v) => { const around = 0.5 + u * (WHOLE - 1); const isBack = 0.5 - 0.5 * Math.cos(around); const y = torso.at(0.95) + 0.045 * isBack; const down = v * (0.1 + 0.035 * (1 - isBack)); return torso.spot(around, Math.max(torso.at(0.7), y - down), out(torso.at(0.9)) + 0.012 + v * 0.042); }, { across: 12, down: 2, thick: 0.022, isLined: true }), darker(color, 0.24), NOWHERE);
    SIDES.forEach((side) => {
      s.add(sheet((u, v) => { const y = lerp(torso.at(0.9), torso.at(0.42), v); const wide = 0.4 * (1 - v) ** 0.8 + 0.01; const k = side > 0 ? u : 1 - u; return torso.spot(side * (gap(y) - 0.02 + k * wide), y, out(y) + 0.018); }, { across: 3, down: 5, thick: 0.018 }), darker(color, 0.14), NOWHERE);
      const y = torso.at(0.02);
      s.add(sheet((u, v) => torso.spot(side * 1.02 + (u - 0.5) * 0.62, y - v * 0.06, out(y - v * 0.06) + 0.016), { across: 4, down: 1, thick: 0.016 }), darker(color, 0.2), NOWHERE);
      [0.36, 0.14, -0.08].forEach((share) => { const at = torso.at(share); button(s, against(color, 0.6), torso.spot(side * (gap(at) + 0.13), at, out(at) + 0.008), 0.042); });
    });
  },
  tutu: (fitting) => {
    const { wearer: { puppet, hips, seed }, torso, color } = fitting;
    const y = torso.at(0.2);
    const [wide, deep] = [torso.halfWidth(y), (torso.front(y) - torso.back(y)) / 2];
    const middle = (torso.front(y) + torso.back(y)) / 2;
    [0, 1, 2].forEach((i) => {
      const [, base] = puppet.restOf(hips);
      const joint = puppet.joint(hips, [0, y - base - i * 0.03, middle]);
      puppet.on(joint).add(sheet((u, v) => { const around = u * WHOLE; const far = v * (0.27 - i * 0.035); return [Math.sin(around) * (wide - 0.01 + far), -0.01 - 0.09 * v ** 1.6 - i * 0.03 * v + 0.026 * v * Math.cos(around * 13 + i * 2), Math.cos(around) * (deep - 0.01 + far)]; }, { across: 26, down: 2, thick: 0.012, round: true, isLined: i === 2, isPatch: i < 2 }), i === 1 ? lighter(color, 0.45) : i ? darker(color, 0.1) : color, NOWHERE);
      puppet.moves(({ drag: [left, up, ahead], time }) => joint.rotation.set(-ahead * 0.35 + Math.sin(time * 1.9 + seed + i) * 0.015, 0, left * 0.35 + up * 0.12 * Math.sin(time * 9 + i)));
    });
    girdle(fitting, darker(color, 0.2), y + 0.01, 0.055, torso.worn(y) + 0.02);
  },
  poncho: (fitting) => {
    const { wearer: { puppet, chest, upperArms, anatomy: { shoulder: [shoulderX] } }, torso, color } = fitting;
    const top = torso.at(1);
    const long = (around: number) => 0.4 + 0.16 * Math.cos(around) ** 2;
    const [chestNumber, armNumbers] = [puppet.numberOf(chest), upperArms.map((joint) => puppet.numberOf(joint))];
    const tie: Tie = (x) => { const share = 0.62 * smooth((Math.abs(x) - 0.14) / 0.24); return [[armNumbers[x < 0 ? 0 : 1]!, share], [chestNumber, 1 - share]]; };
    const under = torso.wear(torso.at(-0.02), torso.at(0.97), () => 0.05);
    const spot = (around: number, y: number, out: number): Vec3 => {
      const v = clamp((top - y) / long(around));
      const wide = 0.12 + (shoulderX + 0.105 - 0.12) * Math.min(1, v / 0.36) ** 0.62 + 0.055 * v + out;
      const deep = Math.max(0.11 + 0.17 * v ** 0.55, (torso.front(Math.min(y, torso.at(0.9))) - 0.05 + under(Math.max(torso.at(0), y))) * Math.min(1, v * 4)) + out;
      return [Math.sin(around) * wide, y, Math.cos(around) * deep];
    };
    const s = puppet.on(puppet.body, tie);
    s.add(sheet((u, v) => { const around = u * WHOLE; return spot(around, top + 0.012 - v * long(around), 0); }, { across: 22, down: 6, thick: 0.022, round: true, isLined: true, isWrapped: true }), color, NOWHERE, { lining: darker(color, 0.35) });
    s.ring(darker(color, 0.22), [0.128, 0.03], [0, top, 0], { turn: [ACROSS, 0, 0], size: [1, 0.95, 1] });
    for (let i = 0; i < 26; i++) { const around = (i / 26) * WHOLE; const [x, y, z] = spot(around, top + 0.012 - long(around), 0.004); s.cone(against(color, 0.6), [0.015, 0.07, 4], [x, y - 0.018, z], BARE); }
    const { look } = fitting.wearer;
    /** Printed along its slanting edge. */
    if (look.pattern.kind !== "none") print(s, { from: top - 0.36, to: top - 0.1, arc: [-Math.PI, Math.PI], spot: (around, y, above) => spot(around, top - ((top - y) / 0.4) * long(around), above) }, look.pattern.kind, look.pattern.color);
  },
  belt: (fitting) => {
    const { torso, color, s } = fitting;
    const y = torso.at(0.17);
    const out = torso.wear(y - 0.035, y + 0.035, () => 0.014, { gap: 0.012 });
    girdle(fitting, color, y, 0.07, out(y));
    const z = torso.front(y);
    s.box(GOLD, [0.115, 0.095, 0.028], [0, y, z + 0.012], { radius: 0.02 }).box(darker(color, 0.1), [0.062, 0.045, 0.02], [0, y, z + 0.022], { radius: 0.01, ...BARE }).box(GOLD, [0.012, 0.05, 0.018], [0, y, z + 0.03], { radius: 0.004, ...BARE });
  },
  sash: (fitting) => {
    const { torso, color, s } = fitting;
    const middle = (around: number) => torso.at(0.53) - (torso.neck - torso.hip) * 0.4 * Math.sin(around);
    s.add(sheet((u, v) => { const around = u * WHOLE; const y = middle(around) + 0.055 - v * 0.11; return torso.spot(around, y, torso.worn(y) + 0.02); }, { across: 24, down: 2, thick: 0.02, round: true }), color, NOWHERE);
    [0.012, 0.098].forEach((down) => s.add(sheet((u, v) => { const around = u * WHOLE; const y = middle(around) + 0.055 - down + 0.006 - v * 0.012; return torso.spot(around, y, torso.worn(y) + 0.024); }, { across: 24, down: 1, round: true }), against(color, 0.55), NOWHERE, BARE));
    const y = torso.at(0.13);
    const at = torso.spot(1.15, y, torso.worn(y) + 0.045);
    s.ball(color, [0.1, 0.1, 0.06], at, { turn: [0, 1.15, 0] });
    [-0.16, 0.2].forEach((lean) => s.pill(color, [0.026, 0.13], [at[0] + lean * 0.16, at[1] - 0.12, at[2] + 0.01], { turn: [0, 1.15, lean], size: [1, 1, 0.5] }));
  },
  tie: ({ wearer, torso, color }) => {
    const y = torso.at(0.92);
    const z = torso.front(y) + 0.03;
    const { s } = dangling(wearer, [0, y, z]);
    const low = torso.at(0.2);
    const out = (at: number) => torso.front(at) + 0.02 - z;
    const wide = (v: number) => (v < 0.86 ? 0.03 + 0.032 * v : 0.0575 * (1 - (v - 0.86) / 0.14) + 0.001);
    const down = (v: number) => -0.02 - v * (y - low);
    s.add(sheet((u, v) => { const at = y + down(v); return [(u - 0.5) * 2 * wide(v), down(v), Math.max(out(Math.min(at, y - 0.03)), 0) + 0.012 * (1 - Math.abs(u - 0.5) * 2) + 0.004]; }, { across: 2, down: 7, thick: 0.02, isLined: true }), color, NOWHERE);
    [0.36, 0.56, 0.76].forEach((from) => s.add(sheet((u, v) => { const at = from + v * 0.055 + (u - 0.5) * 0.09; return [(u - 0.5) * 2 * wide(at) * 0.99, down(at), Math.max(out(Math.min(y + down(at), y - 0.03)), 0) + 0.012 * (1 - Math.abs(u - 0.5) * 2) + 0.0085]; }, { across: 2, down: 1 }), against(color, 0.34), NOWHERE, BARE));
    s.add(sheet((u, v) => { const around = u * WHOLE; const half = 0.052 - 0.02 * v; return [Math.cos(around) * half, 0.03 - v * 0.07, 0.006 - Math.sin(around) * 0.028]; }, { across: 8, down: 1, thick: 0.015, round: true }), darker(color, 0.12), NOWHERE).ball(darker(color, 0.12), [0.1, 0.03, 0.055], [0, 0.03, 0.006], BARE);
  },
  scarf: (fitting) => {
    const { wearer: { puppet, chest, seed, anatomy: { alive } }, torso, color, s } = fitting;
    const y = torso.at(0.95);
    const [wide, deep] = [Math.max(0.165, torso.spot(ACROSS, torso.at(1), 0)[0] + 0.03), Math.max(0.15, ...(alive ? [0.8, 0.9, 1] : [0.97]).map((share) => torso.front(torso.at(share)) + 0.02))];
    /** Necks are round, and what is alive without one mostly is not. */
    const bulge = (x: number, z: number) => (alive ? reachOf(x, z, torso.square) : 1);
    const loop = (radius: number, grown: number, up: number, lean: number) => s.add(sheet((u, v) => { const [around, angle] = [u * WHOLE, v * WHOLE]; const thick = radius * (1 + 0.08 * Math.cos(around * 7)); const [x, z] = [Math.sin(around), Math.cos(around)]; const out = grown + Math.cos(angle) * thick; return [x * (wide * bulge(x, z) + out), y + up + lean * x - 0.02 * z - Math.sin(angle) * thick * 0.92, z * (deep * bulge(x, z) + out)]; }, { across: 16, down: 5, round: true }), color, NOWHERE);
    loop(0.055, 0.012, -0.005, 0.012); loop(0.047, -0.004, 0.056, -0.014);
    const start: Vec3 = [0.1, y - 0.03, Math.max(deep + 0.05, torso.front(torso.at(0.85), 0.1) + 0.02)];
    const [, base] = puppet.restOf(chest);
    const root = puppet.joint(chest, [start[0], start[1] - base, start[2]]);
    const long = Math.min(0.36, start[1] - torso.at(0.1));
    const path = [0, 0.4, 0.8, 1].map((v): Vec3 => [0.015 * v, -long * v, torso.front(Math.min(torso.at(0.8), start[1] - long * v), 0.1) + 0.03 - start[2]]);
    const { joints, tie } = puppet.chain(root, path.map((one, i) => (i ? one : NOWHERE)));
    const end = puppet.on(root, tie);
    const at = (u: number, v: number, above: number): Vec3 => { const down = v * (path.length - 1); const i = Math.min(path.length - 2, Math.floor(down)); const k = down - i; const [a, b] = [i ? path[i]! : NOWHERE, path[i + 1]!]; return [lerp(a[0], b[0], k) + (u - 0.5) * (0.11 + 0.02 * v), lerp(a[1], b[1], k), lerp(a[2], b[2], k) + above + 0.008 * Math.sin(u * 9)]; };
    end.add(sheet((u, v) => at(u, v, 0.012), { across: 3, down: 6, thick: 0.026, isLined: true }), color, NOWHERE);
    [0.66, 0.82].forEach((from) => end.add(sheet((u, v) => at(u, from + v * 0.075, 0.017), { across: 3, down: 1 }), against(color, 0.55), NOWHERE, BARE));
    for (let i = 0; i < 6; i++) { const [x, down, z] = at((i + 0.5) / 6, 1, 0); end.pill(color, [0.009, 0.035], [x, down - 0.022, z], BARE); }
    s.ball(color, [0.12, 0.1, 0.09], [start[0] - 0.01, start[1] + 0.03, start[2]]);
    puppet.moves(({ drag: [left, up, ahead], time }) => joints.forEach((joint, i) => joint.rotation.set(-Math.max(0, Math.abs(up) * 0.9 + Math.abs(left) * 0.5 - ahead * 0.4 + Math.sin(time * 2.2 + seed - i) * 0.03) * (i ? 0.7 : 0.35), 0, (left * 0.8 + Math.sin(time * 1.6 + seed - i * 0.9) * 0.04) * (i ? 0.7 : 0.4))));
  },
  "bow-tie": ({ wearer: { puppet, chest }, torso, color, wears }) => {
    const y = torso.at(0.93);
    const [, base] = puppet.restOf(chest);
    const joint = puppet.joint(chest, [0, y - base, torso.front(y) + (wears("scarf") ? 0.13 : 0.035)]);
    const s = puppet.on(joint);
    SIDES.forEach((side) => s.add(bowLoop(side, 0.155, 0.078, 0.036), color, NOWHERE).pill(darker(color, 0.25), [0.006, 0.035], [side * 0.05, 0, 0.026], { turn: [0, 0, side * 1.4], ...BARE }));
    s.ball(darker(color, 0.18), [0.056, 0.066, 0.06], NOWHERE);
    puppet.moves(({ drag, time }) => { joint.rotation.z = Math.sin(time * 1.1) * 0.02 - drag[0] * 0.25; });
  },
  necklace: ({ torso, color, s }) => {
    const at = (around: number): Vec3 => { const y = torso.at(0.95) - 0.125 * Math.max(0, Math.cos(around)) ** 1.6; const [x, , z] = torso.spot(around, y, torso.worn(y, Math.cos(around) > 0.8) + 0.018); return [x, y, z]; };
    for (let i = 0; i < 15; i++) { const around = (i / 14 - 0.5) * 3.9; s.ball(i % 2 ? color : lighter(color, 0.4), [0.054, 0.054, 0.054], at(around)); }
    const [, y, z] = at(0);
    s.ball(GOLD, [0.075, 0.085, 0.04], [0, y - 0.055, z + 0.006]).ball(color, [0.046, 0.055, 0.035], [0, y - 0.055, z + 0.022], BARE);
  },
  medal: ({ wearer, torso, color }) => {
    const [top, y] = [torso.at(0.93), torso.at(0.47)];
    const z = torso.front(top) + 0.02;
    const { s } = dangling(wearer, [0, top, z], 0.6);
    const disc = Math.max(...[0.3, 0.47, 0.6].map((share) => torso.front(torso.at(share)))) - z + 0.03;
    SIDES.forEach((side) => s.add(sheet((u, v) => { const at = lerp(0, y - top + 0.05, v); return [side * 0.115 * (1 - v) + (u - 0.5) * 0.05, at, Math.max(torso.front(Math.min(top - 0.02, top + at), 0.115 * (1 - v)) - z + 0.014, disc * v)]; }, { across: 1, down: 5, thick: 0.012, isLined: true }), side > 0 ? color : darker(color, 0.12), NOWHERE));
    s.tube(GOLD, [0.078, 0.078, 0.026], [0, y - top - 0.02, disc + 0.006], { turn: [ACROSS, 0, 0] }).ring(darker(GOLD, 0.3), [0.06, 0.006], [0, y - top - 0.02, disc + 0.02], BARE);
    s.add(sheet((u, v) => { const angle = u * WHOLE + ACROSS; const far = (0.018 + 0.026 * Math.abs(((u * 5) % 1) * 2 - 1)) * v; return [Math.cos(angle) * far, y - top - 0.02 + Math.sin(angle) * far, disc + 0.024]; }, { across: 10, down: 1, round: true, isJagged: true }), "#fff1b0", NOWHERE, BARE);
  },
  cape: (fitting) => {
    const { wearer: { puppet, chest, seed }, torso, color, s } = fitting;
    const [top, low] = [torso.at(0.95), torso.below(0.78)];
    const out = (y: number) => torso.worn(y) + 0.024 + Math.max(0, torso.at(0.7) - y) * 0.2;
    const half = (v: number) => 1.32 + 0.12 * v;
    const point = (u: number, v: number): Vec3 => { const y = lerp(top, low, v); const around = Math.PI + (u - 0.5) * 2 * half(v); const fold = 0.024 * v * Math.cos((u - 0.5) * 30); const most = Math.max(...[0, 0.12, 0.24].map((above) => out(Math.min(top, y + above)))); return torso.spot(around, y, most + fold); };
    const [, base] = puppet.restOf(chest);
    const back = torso.back(torso.at(0.8)) - 0.02;
    const root = puppet.joint(chest, [0, top - base, back]);
    const { joints, tie } = puppet.chain(root, [0, 0.3, 0.6, 1].map((v): Vec3 => [0, (low - top) * v, 0]));
    puppet.on(puppet.body, tie).add(sheet(point, { across: 17, down: 5, thick: 0.024, isLined: true }), color, NOWHERE, { lining: partner(color) });
    s.add(sheet((u, v) => { const around = 0.5 + u * (WHOLE - 1); const isBack = 0.5 - 0.5 * Math.cos(around); return torso.spot(around, torso.at(0.9) + v * -0.02 + (1 - v) * (0.05 + 0.055 * isBack), torso.worn(torso.at(0.93)) + 0.022 + 0.035 * (1 - v) * isBack); }, { across: 12, down: 1, thick: 0.022, isLined: true }), darker(color, 0.18), NOWHERE);
    const y = torso.at(0.9);
    SIDES.forEach((side) => { const [x, , z] = torso.spot(side * 0.52, y, torso.worn(y) + 0.036); s.ball(GOLD, [0.062, 0.062, 0.035], [x, y, z]); });
    s.add(cord((v) => { const side = (v - 0.5) * 1.04; const at = y - 0.03 * Math.sin(v * Math.PI); const [x, , z] = torso.spot(side, at, torso.worn(at) + 0.036); return [x, at, z]; }, 0.011, { along: 5 }), GOLD, NOWHERE);
    puppet.moves(({ drag: [left, up, ahead], twist: [, turn], pose: { lean }, time, seated }) => joints.forEach((joint, i) => {
      const wave = Math.sin(time * 2 + seed - i * 0.9);
      const flying = Math.max(0, -ahead) + Math.abs(left) * 0.25;
      joint.rotation.set(Math.max(-0.02, flying * 1.15 + Math.max(0, up) * 1.3 + lean * 0.35 + wave * (0.02 + flying * 0.16)) * (i ? 0.62 : 0.5) + (i === 2 ? seated * 1.35 : 0), turn * 0.16 * i, (left * 0.5 + wave * 0.014) * (i ? 0.7 : 0.4));
    }));
  },
  backpack: (fitting) => {
    const { wearer: { puppet }, torso, color } = fitting;
    const joint = behind(fitting, torso.at(0.56));
    const s = puppet.on(joint);
    s.box(color, [0.4, 0.44, 0.22], [0, 0, -0.115], { radius: 0.095 }).box(darker(color, 0.14), [0.3, 0.19, 0.09], [0, -0.09, -0.245], { radius: 0.04 }).box(darker(color, 0.22), [0.41, 0.15, 0.235], [0, 0.155, -0.12], { radius: 0.07 });
    s.box(GOLD, [0.045, 0.06, 0.025], [0, 0.085, -0.24], { radius: 0.01 }).pill(against(color, 0.7), [0.007, 0.2], [0, -0.03, -0.293], { turn: [0, 0, ACROSS], ...BARE }).pill(partner(color), [0.062, 0.32], [0, 0.28, -0.12], { turn: [0, 0, ACROSS] });
    [-0.1, 0.1].forEach((x) => s.ring(darker(color, 0.4), [0.066, 0.012], [x, 0.28, -0.12], { turn: [0, ACROSS, 0], ...BARE }));
    SIDES.forEach((side) => strap(fitting, darker(color, 0.22), side * 0.15, 0.06, [0.7, 0.26]));
    puppet.moves(({ drag }) => joint.rotation.set(-drag[1] * 0.25, 0, drag[0] * 0.12));
  },
  jetpack: (fitting) => {
    const { wearer: { puppet, seed }, torso, color } = fitting;
    const pack = behind(fitting, torso.at(0.5));
    const s = puppet.on(pack);
    s.box(IRON, [0.2, 0.24, 0.1], [0, 0.02, -0.06], { radius: 0.03 }).ball(RED, [0.06, 0.06, 0.04], [0, 0.07, -0.115]).ball(YELLOW, [0.035, 0.035, 0.03], [0, -0.02, -0.112], BARE);
    const flames = SIDES.map((side) => {
      s.pill(STEEL, [0.092, 0.24], [side * 0.135, 0.02, -0.12]).add(sheet((u, v) => { const around = u * WHOLE; const r = 0.097 * Math.sqrt(1 - (1 - v) ** 2.2); return [side * 0.135 + Math.sin(around) * r, 0.14 + 0.2 * (1 - v), -0.12 + Math.cos(around) * r]; }, { across: 10, down: 4, thick: 0.01, round: true }), color, NOWHERE).ring(color, [0.093, 0.016], [side * 0.135, -0.03, -0.12], { turn: [ACROSS, 0, 0] }).tube(IRON, [0.055, 0.088, 0.1], [side * 0.135, -0.24, -0.12]);
      s.add(sheet((u, v) => [side * 0.23 + side * 0.13 * (1 - Math.abs(v - 0.4)) * u, 0.02 - v * 0.26 - u * 0.07, -0.12 - side * 0.01], { across: 2, down: 4, thick: 0.02, isLined: true }), color, NOWHERE);
      const flame = puppet.joint(pack, [side * 0.135, -0.28, -0.12]);
      puppet.on(flame).cone("#ff8a2b", [0.07, 0.26], [0, -0.13, 0], { turn: [Math.PI, 0, 0], lit: true, ...BARE }).cone("#ffe06b", [0.04, 0.16], [0, -0.075, 0.028], { turn: [Math.PI, 0, 0], lit: true, ...BARE });
      return flame;
    });
    SIDES.forEach((side) => strap(fitting, darker(color, 0.4), side * 0.14, 0.055, [0.6, 0.2]));
    puppet.moves(({ drag: [left, up, ahead], time, pose: { beats = 0 } }) => flames.forEach((flame, i) => {
      /** It roars whenever they go up. */
      const thrust = 0.55 + Math.max(0, -up) * 4 + beats * 1.3 + 0.16 * Math.sin(time * 31 + seed + i * 2) + 0.1 * Math.sin(time * 47 + i);
      flame.scale.set(0.8 + thrust * 0.22, thrust, 0.8 + thrust * 0.22); flame.rotation.set(-ahead * 0.6, 0, left * 0.6);
    }));
  },
  wings: (fitting) => {
    const { wearer: { puppet, seed }, torso, color, wears } = fitting;
    const root = behind(fitting, torso.at(0.72));
    const deep = wears("backpack") || wears("jetpack") ? -0.12 : -0.02;
    SIDES.forEach((side) => {
      const wing = puppet.joint(root, [side * 0.07, 0, deep]);
      const tip = puppet.joint(wing, [side * 0.27, 0.12, 0]);
      const inner = puppet.on(wing);
      const outer = puppet.on(tip);
      [0, 1, 2, 3, 4].forEach((i) => { const angle = 0.5 - i * 0.42; const long = 0.42 - i * 0.045; outer.ball(i % 2 ? color : lighter(color, 0.3), [long, 0.125, 0.045], [side * Math.cos(angle) * long * 0.42, Math.sin(angle) * long * 0.42, -0.012 * i], { turn: [0, 0, side * angle], sides: 4, rows: 6 }); });
      [0, 1, 2, 3].forEach((i) => { const angle = -0.75 - i * 0.24; const long = 0.36 - i * 0.03; inner.ball(i % 2 ? lighter(color, 0.3) : color, [long, 0.125, 0.045], [side * (0.2 - i * 0.05 + Math.cos(angle) * long * 0.36), 0.05 + Math.sin(angle) * long * 0.4, -0.02 - 0.012 * i], { turn: [0, 0, side * angle], sides: 4, rows: 6 }); });
      inner.add(cord((v) => [side * 0.31 * v, 0.13 * Math.sin(v * 1.7), 0.018], (v) => 0.05 + 0.012 * Math.sin(v * 3), { along: 4 }), lighter(color, 0.55), NOWHERE);
      puppet.moves(({ drag: [, up, ahead], time, pose: { beats } }) => {
        const effort = beats ?? Math.min(1, Math.abs(up) * 5 + Math.max(0, -ahead) * 0.8);
        const beat = Math.sin(time * 2.1 + seed) * (0.13 + effort * 0.1) + Math.sin(time * 15 + seed) * effort * 0.4;
        wing.rotation.set(0, side * (0.42 + beat), side * (0.08 + beat * 0.35)); tip.rotation.set(0, side * (0.14 + beat * 0.7), side * beat * 0.3);
      });
    });
  },
  "swim-ring": (fitting) => {
    const { wearer: { puppet, hips, seed }, torso, color } = fitting;
    const y = torso.at(0.14);
    const [wide, deep, middle] = [torso.halfWidth(y) + 0.07, (torso.front(y) - torso.back(y)) / 2 + 0.07, (torso.front(y) + torso.back(y)) / 2];
    const [, base] = puppet.restOf(hips);
    const joint = puppet.joint(hips, [0, y - base, middle]);
    const s = puppet.on(joint);
    const tube = (from: number, to: number, thick: number, tone: string, bare: boolean) => s.add(sheet((u, v) => { const [around, angle] = [from + u * (to - from), v * WHOLE]; return [Math.sin(around) * (wide + Math.cos(angle) * thick), -Math.sin(angle) * thick, Math.cos(around) * (deep + Math.cos(angle) * thick)]; }, { across: to - from > 6 ? 24 : 3, down: 8, round: to - from > 6 }), tone, NOWHERE, { bare });
    tube(0, WHOLE, 0.094, color, false);
    for (let i = 0; i < 4; i++) tube(0.95 + i * ACROSS, 1.32 + i * ACROSS, 0.0965, SNOW, true);
    const duck: Vec3 = [Math.sin(0.35) * (wide + 0.02), 0.17, Math.cos(0.35) * (deep + 0.03)];
    s.tube(color, [0.055, 0.075, 0.14], [duck[0], 0.09, duck[2]]).ball(color, [0.18, 0.17, 0.18], duck).ball("#f08a2e", [0.1, 0.035, 0.1], [duck[0] + 0.03, duck[1] - 0.012, duck[2] + 0.1], { turn: [0, 0.35, 0] });
    SIDES.forEach((side) => s.ball("#26242e", [0.03, 0.036, 0.02], [duck[0] + 0.024 + side * 0.043, duck[1] + 0.028, duck[2] + 0.076 - side * 0.013], BARE));
    torso.wear(y - 0.09, y + 0.09, () => 0.165, { isOpen: true });
    puppet.moves(({ drag: [left, up, ahead], time }) => { joint.rotation.set(ahead * 0.4, 0, -left * 0.4 + Math.sin(time * 1.8 + seed) * 0.02); joint.position.y = y - base + up * 0.25; });
  },
  bush: wearBush, cloud: wearCloud,
};
/** From the skin outwards: what is hidden under a sheet, and what is worn over one. */
const INSIDE_OUT = ["dress", "skirt", "overalls", "armour", "hoodie", "suspenders", "apron", "suit", "robe", "coat", "tutu", "poncho", "belt", "sash", "tie", "scarf", "bow-tie", "necklace", "medal", "cape"] as const satisfies readonly (keyof typeof GARMENTS)[];
const OUTERMOST = ["backpack", "jetpack", "wings", "swim-ring", "bush", "cloud"] as const satisfies readonly (keyof typeof GARMENTS)[];
/** Something alive has no waist, no shoulders and its face on its front. */
const NOT_FOR_THINGS: ReadonlySet<GarmentKind> = new Set(["hoodie", "suit", "armour", "overalls", "suspenders", "poncho", "robe", "coat", "dress"]);

export const dress = (wearer: Wearer) => {
  const { look: { garments, pattern }, anatomy: { alive }, puppet, overLegs } = wearer;
  const s = puppet.on(puppet.body, overLegs);
  const wears = (kind: GarmentKind) => garments.some((one) => one.kind === kind);
  const fittingIn = (color: string, on = wearer): Fitting => ({ wearer: on, torso: on.anatomy.torso, color, s, wears, printOn: (cloth) => print(s, cloth, pattern.kind, pattern.color) });
  const putOn = (kinds: readonly (keyof typeof GARMENTS)[], on = wearer) => {
    for (const kind of kinds) {
      const garment = garments.find((one) => one.kind === kind);
      if (garment && !(alive && NOT_FOR_THINGS.has(kind))) GARMENTS[kind](fittingIn(garment.color, on));
    }
  };
  const covering = garments.find(({ kind }) => kind === "sheet");
  if (covering) putOn(OUTERMOST, wearSheet({ wearer, color: covering.color }));
  else {
    if (!alive) drawBasics(fittingIn(""));
    putOn(INSIDE_OUT); putOn(OUTERMOST);
    drawArms(wearer);
  }
  drawLegs(wearer);
};
