/** The proportions of a body, and the surfaces that clothes are cut to: the skull and the torso. Metres, for somebody of height 1. */
import { boundsOf } from "../../render/src/design/block.ts";
import { faceSpotOf, type ThingDesign } from "../../render/src/design/thing.ts";
import { clamp, lerp, type Vec2, type Vec3 } from "../../render/src/geometry.ts";
import { bellyFor, type Look, type Species } from "../src/look.ts";
import { sheet } from "./sheets.ts";
import { CREAM } from "./solids.ts";

export const [HIP, NECK, UPPER_ARM, FOREARM, HEAD] = [0.75, 1.3, 0.3, 0.38, 0.37];
const TORSO = NECK - HIP;
export const ANKLE = 0.085;
const TURN = Math.PI * 2;
/** 2 is an ellipse, 8 nearly a box. */
type Squareness = number;
export const reachOf = (across: number, along: number, square: Squareness) => (Math.abs(across) ** square + Math.abs(along) ** square) ** (-1 / square);

/** The head without anything on it, as its neck sees it. */
export interface Skull { readonly centre: Vec3; readonly half: Vec3; readonly square: Squareness; /** How high a flat top is that hats rest on. */ readonly ledge?: number }
/** A point on a head. Around it from the front to its left, in radians; `rise` from -π/2 under the chin to π/2 at the top and on down the back, and as high on a square head as on a round one. */
export const onSkull = ({ centre, half, square }: Skull, around: number, rise: number, out = 0): Vec3 => {
  const up = Math.sin(rise);
  const [x, z] = [Math.sin(around), Math.cos(around)];
  const reach = square === 2 ? Math.cos(rise) : Math.sign(Math.cos(rise)) * Math.max(0, 1 - Math.abs(up) ** square) ** (1 / square) * reachOf(x, z, square);
  return [centre[0] + x * reach * (half[0] + out), centre[1] + up * (half[1] + out), centre[2] + z * reach * (half[2] + out)];
};
/** How far forward a head reaches at a point of its front. */
export const frontOf = ({ centre, half, square }: Skull, x: number, y: number) => centre[2] + half[2] * Math.max(0, 1 - Math.abs((x - centre[0]) / half[0]) ** square - Math.abs((y - centre[1]) / half[1]) ** square) ** (1 / square);
/** Where a ring that is a share of the head's width comes to rest on it. */
export const seatOf = ({ centre, half, square }: Skull, share: number) => centre[1] + half[1] * (1 - share ** square) ** (1 / square);
/** Whatever covers a head from the top, or from how high `from` is, down to `edge`, which is how low it comes at each side. */
export const skullcap = (skull: Skull, edge: (around: number) => number, { out, from = Math.PI / 2, thick = 0.03, across = 18, down = 6 }: { readonly out: number | ((around: number, rise: number) => number); readonly from?: number; readonly thick?: number; readonly across?: number; readonly down?: number }) =>
  sheet((u, v) => { const around = u * TURN; const rise = lerp(from, edge(around), v); return onSkull(skull, around, rise, typeof out === "number" ? out : out(around, rise)); }, { across, down, thick, round: true });

const ROUND: Skull = { centre: [0, 0.36, 0], half: [0.381, 0.37, 0.37], square: 2 };
const SKULLS: Partial<Record<Species, Skull>> = {
  robot: { centre: [0, 0.36, 0], half: [0.38, 0.33, 0.33], square: 7 }, alien: { centre: [0, 0.47, 0], half: [0.44, 0.37, 0.37], square: 2 }, frog: { centre: [0, 0.335, 0], half: [0.41, 0.335, 0.38], square: 2.2 },
  cat: { centre: [0, 0.35, 0], half: [0.4, 0.355, 0.37], square: 2.1 }, pig: { centre: [0, 0.355, 0], half: [0.395, 0.365, 0.37], square: 2.15 }, bear: { centre: [0, 0.36, 0], half: [0.395, 0.37, 0.37], square: 2.1 }, monster: { centre: [0, 0.36, 0], half: [0.4, 0.37, 0.37], square: 2.5 },
};

/** Clothes that lie on a body between two heights, `out` from its skin. Open ones leave the middle of the chest free. */
interface Layer { readonly from: number; readonly to: number; readonly out: (y: number) => number; readonly isOpen: boolean }
/** Half as wide, half as deep, and how far forward its middle is. */
type Section = readonly [wide: number, deep: number, forward: number];
export class Torso {
  private readonly layers: Layer[] = [];
  readonly hip: number;
  readonly neck: number;
  private readonly sectionAt: (share: number) => Section;
  readonly square: Squareness;
  constructor(hip: number, neck: number, square: Squareness, sectionAt: (share: number) => Section) { this.hip = hip; this.neck = neck; this.square = square; this.sectionAt = sectionAt; }
  /** The height at a share of the way from the hips, 0, to the neck, 1. */
  at(share: number) { return this.hip + share * (this.neck - this.hip); }
  /** The height at a share of the way from the hips, 0, to the ground, 1. */
  below(share: number) { return this.hip * (1 - share); }
  shareOf(y: number) { return (y - this.hip) / (this.neck - this.hip); }
  /** How far what somebody wears already sticks out. */
  worn(y: number, isFront = false) { return this.layers.reduce((most, { from, to, out, isOpen }) => (y >= from - 0.012 && y <= to + 0.012 && !(isOpen && isFront) ? Math.max(most, out(clamp(y, from, to))) : most), 0); }
  /** Puts on another layer, outside of everything that is there. Answers with how far out it lies. */
  wear(from: number, to: number, own: (y: number) => number, { isOpen = false, gap = 0.016 } = {}) {
    const under = [...this.layers];
    const beneath = (y: number) => under.reduce((most, layer) => (y >= layer.from - 0.03 && y <= layer.to + 0.03 ? Math.max(most, layer.out(clamp(y, layer.from, layer.to))) : most), 0);
    const out = (y: number) => Math.max(own(y), beneath(y) + gap);
    this.layers.push({ from, to, out, isOpen });
    return out;
  }
  /** Where cloth between two heights has its rows, from its top down: all cloth at the same heights, so that no layer cuts through another when the body bends. */
  rows(from: number, to: number) {
    const shared = [...[0.88, 0.6, 0.3].map((share) => this.at(share)), ...[0.05, -0.05, -0.15].map((above) => this.hip + above)];
    return [to, ...shared.filter((y) => y > from + 0.035 && y < to - 0.035), from];
  }
  /** A point on the body, around it from the front to its left. */
  spot(around: number, y: number, out = 0): Vec3 {
    const [wide, deep, forward] = this.sectionAt(this.shareOf(y));
    const [x, z] = [Math.sin(around), Math.cos(around)];
    const reach = reachOf(x, z, this.square);
    return [x * reach * (wide + out), y, forward + z * reach * (deep + out)];
  }
  front(y: number, x = 0) { const [wide, deep, forward] = this.sectionAt(this.shareOf(y)); const out = this.worn(y, Math.abs(x) < 0.09); return forward + (deep + out) * Math.max(0, 1 - Math.abs(x / (wide + out)) ** this.square) ** (1 / this.square); }
  back(y: number, x = 0) { const [wide, deep, forward] = this.sectionAt(this.shareOf(y)); const out = this.worn(y); return forward - (deep + out) * Math.max(0, 1 - Math.abs(x / (wide + out)) ** this.square) ** (1 / this.square); }
  halfWidth(y: number) { return this.sectionAt(this.shareOf(y))[0] + this.worn(y); }
}

/** Share of the way up, and how wide the body of a grown-up is there. */
const OUTLINE: readonly Vec2[] = [[0, 0.236], [0.2, 0.234], [0.45, 0.222], [0.7, 0.226], [0.84, 0.224], [0.93, 0.196], [1, 0.14], [1.08, 0.1]];
const DEPTH = 0.86;
/** Below the hips cloth hangs straight down. */
const along = (outline: readonly Vec2[], share: number) => {
  const next = outline.findIndex(([at]) => at >= share);
  if (next === 0) return outline[0]![1];
  if (next < 0) return outline.at(-1)![1];
  const [[from, before], [to, after]] = [outline[next - 1]!, outline[next]!];
  const k = (share - from) / (to - from);
  return lerp(before, after, k * k * (3 - 2 * k) * 0.5 + k * 0.5);
};
const torsoOf = (hip: number, girth: number) => new Torso(hip, hip + TORSO, 2.15, (share) => {
  const belly = Math.exp(-(((share - 0.2) / 0.42) ** 2)) * Math.max(0, girth);
  const wide = along(OUTLINE, share) * (1 + girth * (girth > 0 ? 0.2 : 0.26));
  return [wide * (1 + belly * 0.42), wide * DEPTH * (1 + belly * 0.5), belly * 0.05];
});
/** A living thing is head and torso in one: whatever is below its mouth can be dressed. */
const torsoOfThing = (hip: number, neck: number, { blocks }: ThingDesign) => {
  const whole = boundsOf(blocks);
  const sections = new Map<number, Section>();
  return new Torso(hip, neck, 5, (share) => {
    const step = Math.round(clamp(share) * 12);
    let section = sections.get(step);
    if (!section) {
      const y = (step / 12) * (neck - hip);
      const there = blocks.filter((one) => y >= one.y - 0.06 && y <= one.y + one.height + 0.06);
      const { left, right, back, front } = there.length ? boundsOf(there) : whole;
      sections.set(step, (section = [Math.max(0.12, Math.max(right, -left)), Math.max(0.1, (front - back) / 2), (front + back) / 2]));
    }
    return section;
  });
};

/** Hats sit on whatever is highest, as wide as it is, and further down on what ends in a point. */
const topOfThing = ({ blocks }: ThingDesign): Skull => {
  const height = Math.max(...blocks.map((one) => one.y + one.height));
  const highest = blocks.filter((one) => one.y + one.height > height - 0.06);
  const { left, right, back, front } = boundsOf(highest);
  const wide = clamp((right - left) / 2, 0.2, HEAD);
  const pointed = highest.every(({ shape }) => shape === "cone") ? Math.min(...highest.map((one) => one.height * Math.min(1, (0.8 * wide) / one.width))) : 0;
  const isRound = highest.every(({ shape }) => shape === "ball");
  return { centre: [(left + right) / 2, height - pointed - wide * 0.55, (back + front) / 2], half: [wide, wide, wide], square: 2, ledge: height - pointed - (isRound ? wide * 0.2 : 0.01) };
};

/** Where a face is, as the neck sees it. */
export interface Face {
  readonly eyes: readonly [Vec3, Vec3]; /** How big an eye is, with 1 for ordinary. */ readonly eyeSize: number; readonly mouth: Vec3; readonly nose: Vec3;
  /** Lids have the colour of the skin around them. */ readonly skin: string;
}
export interface Anatomy {
  readonly hip: number; readonly neck: number; readonly headSize: number; readonly girth: number;
  readonly upperArm: number; readonly forearm: number; readonly shoulder: Vec2; /** How far a leg is from the middle. */ readonly stance: number;
  readonly torso: Torso; readonly skull: Skull; readonly face: Face; readonly ears: number; readonly alive?: ThingDesign;
  /** The muzzle, the inside of the ears and the like, whatever suits them until somebody paints it. */ readonly muzzle: string; readonly hasPaintedMuzzle: boolean;
}

const CREAM_MUZZLES: ReadonlySet<Species> = new Set(["cat", "fox", "rabbit", "shark", "cow"]);
interface Layout { readonly eyes?: Vec3; readonly mouth?: Vec3; readonly nose?: Vec3; readonly eyeSize?: number }
const LAYOUTS: Partial<Record<Species, Layout>> = {
  person: { nose: [0, 0.285, 0.375] }, alien: { eyes: [0.185, 0.43, 0.31], mouth: [0, 0.135, 0.272], nose: [0, 0.27, 0.32], eyeSize: 1.38 }, frog: { eyes: [0.2, 0.655, 0.2], mouth: [0, 0.23, 0.372], nose: [0, 0.38, 0.38] },
  cow: { mouth: [0, 0.115, 0.405], nose: [0, 0.22, 0.41] }, dinosaur: { mouth: [0, 0.12, 0.468], nose: [0, 0.25, 0.485] }, pig: { mouth: [0, 0.12, 0.34], nose: [0, 0.28, 0.43] }, bird: { mouth: [0, 0.1, 0.325], nose: [0, 0.27, 0.62] },
  robot: { mouth: [0, 0.16, 0.336], nose: [0, 0.28, 0.335], eyes: [0.155, 0.41, 0.315] }, monster: { nose: [0, 0.29, 0.375] }, monkey: { mouth: [0, 0.15, 0.36], nose: [0, 0.29, 0.36] }, shark: { mouth: [0, 0.115, 0.352], nose: [0, 0.32, 0.38] },
  ...Object.fromEntries((["fox", "cat", "dog", "rabbit", "bear", "mouse"] as const).map((one) => [one, { mouth: [0, 0.135, 0.37], nose: [0, 0.28, 0.42] }])),
};

export const hipOf = ({ build }: Pick<Look, "build">) => HIP * (1 + build.legs * (build.legs > 0 ? 0.36 : 0.42));
export const headSizeOf = ({ build }: Pick<Look, "build">) => 1 + build.head * (build.head > 0 ? 0.34 : 0.27);
export const armsOf = ({ build }: Pick<Look, "build">) => 1 + build.arms * 0.3;
export const shoulderOf = ({ build: { girth } }: Pick<Look, "build">) => 0.24 * (1 + girth * (girth > 0 ? 0.24 : 0.22));

export const anatomyOf = (look: Look, alive?: ThingDesign): Anatomy => {
  const { species, build, paint } = look;
  const [hip, arms] = [hipOf(look), armsOf(look)];
  const hasPaintedMuzzle = paint.belly !== bellyFor(paint.skin);
  const shared = {
    hip, headSize: headSizeOf(look), girth: build.girth, upperArm: UPPER_ARM * arms, forearm: FOREARM * arms, stance: 0.118 * (1 + build.girth * 0.22), hasPaintedMuzzle,
    muzzle: hasPaintedMuzzle || !CREAM_MUZZLES.has(species) ? paint.belly : CREAM, ears: 1 + build.ears * (build.ears > 0 ? 0.7 : 0.45),
  };
  if (!alive) {
    const { eyes: [x, y, z] = [0.15, 0.4, 0.325], mouth = [0, 0.16, 0.345], nose = [0, 0.28, 0.375], eyeSize = 1 } = LAYOUTS[species] ?? {};
    return { ...shared, neck: hip + TORSO, shoulder: [shoulderOf(look), hip + TORSO - 0.055], torso: torsoOf(hip, build.girth), skull: SKULLS[species] ?? ROUND, face: { eyes: [[-x, y, z], [x, y, z]], mouth, nose, eyeSize, skin: paint.skin } };
  }
  const spot = faceSpotOf(alive);
  const apart = clamp(spot.size * 0.3, 0.07, 0.17);
  const mouthAt = spot.y - 0.17;
  return {
    ...shared, neck: hip, alive, shoulder: [Math.min(alive.width / 2, spot.edge) + 0.05, hip + Math.min(0.66, alive.height * 0.55)], headSize: 1,
    torso: torsoOfThing(hip, hip + Math.max(0.16, mouthAt - 0.09), alive), skull: topOfThing(alive),
    face: { eyes: [[spot.x - apart, spot.y + 0.06, spot.z], [spot.x + apart, spot.y + 0.06, spot.z]], mouth: [spot.x, mouthAt, spot.z + 0.02], nose: [spot.x, spot.y - 0.05, spot.z + 0.03], eyeSize: Math.min(1, apart / 0.105), skin: spot.color },
  };
};
