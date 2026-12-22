/** Egg-shaped bodies on stick legs, and everything worn on them. Measured in metres from the feet up. */
import { COLORS as C } from "../../colors.ts";
import type { Vec2 } from "../../geometry.ts";
import type { Build, Physique, Pose } from "../../pose.ts";
import type { Character, Outfit, Species } from "../../story-spec.ts";
import { HEAD_RATIO, headTop, skinTone } from "./head.ts";
import { bean, bent, ellipse, INK, lighter, mix, shadowOf, smoothed, type Pen } from "./pen.ts";

export const HEAD_WIDTH = 0.6;
const HIP = 0.6;
const NECK = 1.12;
const ARM = 0.52;
export const CARTOON_PHYSIQUE: Physique = {
  hip: HIP, neck: NECK, headWidth: HEAD_WIDTH, headHeight: HEAD_WIDTH * HEAD_RATIO, shoulder: 0.42,
  armJoint: [0.185, 1.03], armLength: ARM, highestReach: 1.9, headGrowth: 0.6, crownOf: (character) => headTop(character) / HEAD_RATIO,
};
const LIMB = 0.04;
export const BODY_INK = 0.02;
const SIDES = [-1, 1] as const;

/** How a body is turned: `turn` is -1 to 1 towards a side, `facing` is 1 towards the viewer and -1 away. `side` is where lopsided things go, the same for a whole shot. */
export interface Bearing { readonly turn: number; readonly facing: number; readonly side: -1 | 1 }
export const bearingAt = (angle: number, yaw: number): Bearing => ({ turn: Math.sin(angle), facing: Math.cos(angle), side: yaw < 0 ? -1 : 1 });

interface Limb { readonly points: readonly Vec2[]; readonly end: Vec2; readonly towardsViewer: boolean }
/** Two equal bones between two points, bending away from the body. */
const limb = (from: Vec2, to: Vec2, length: number, outward: number, towardsViewer: boolean): Limb => {
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
  const span = Math.max(0.01, Math.hypot(dx, dy));
  const bow = Math.min(0.17, Math.sqrt(Math.max(0, (length / 2) ** 2 - (span / 2) ** 2)));
  const across: Vec2 = [-dy / span, dx / span];
  const side = Math.abs(across[0]) > 0.15 ? Math.sign(across[0] * outward) : -Math.sign(across[1]);
  const elbow: Vec2 = [(from[0] + to[0]) / 2 + across[0] * bow * side, (from[1] + to[1]) / 2 + across[1] * bow * side];
  return { points: smoothed([from, elbow, to]), end: to, towardsViewer };
};
/** `tucked` starts the arm that far inside the body. The end is where the engine has put a hand, seen from the front, so whatever it holds meets the drawing. */
export const armOf = ({ armJoint: [x, y], armLength, highestReach }: Build, pose: Pose, side: -1 | 1, { turn, facing }: Bearing, tucked = 0): Limb => {
  const [swing, lift] = side < 0 ? pose.leftArm : pose.rightArm;
  const forward = Math.min(highestReach, swing);
  const across = side * (x + armLength * Math.cos(forward) * Math.sin(lift));
  const depth = armLength * Math.sin(forward);
  return limb([side * (x - tucked) * facing, y], [across * facing + depth * turn, y - armLength * Math.cos(forward) * Math.cos(lift)], armLength * 1.04, side * facing, depth * facing - across * turn > 0.1);
};
const SITTING = 1.2;
const legOf = (pose: Pose, side: -1 | 1, { turn, facing }: Bearing): Limb => {
  const swing = pose.legs[side < 0 ? 0 : 1];
  const length = HIP - 0.03;
  const spread = swing > SITTING ? 0.13 : 0.02;
  const step = Math.max(0, swing) * (1 - Math.abs(turn)) * 0.13;
  const foot: Vec2 = [side * (0.085 + spread) * facing + Math.sin(swing) * length * turn * Math.abs(turn), HIP - Math.cos(swing) * length + (swing > SITTING ? 0 : step)];
  return limb([side * 0.075 * facing, HIP + 0.02], foot, length * 1.02, side * facing, true);
};
export const drawArm = (pen: Pen, { points, end }: Limb, color: string) => { pen.line(points, LIMB, color); pen.dot(...end, 0.034, color); };
export const limbColor = (color: string) => mix(color, INK, 0.58);
export const drawLegs = (pen: Pen, pose: Pose, bearing: Bearing, color: string) => {
  const shoe = mix(color, INK, 0.72);
  for (const side of SIDES) {
    const { points, end: [x, y] } = legOf(pose, side, bearing);
    pen.line(points, LIMB, limbColor(color));
    const toe = Math.abs(bearing.turn) > 0.45 ? Math.sign(bearing.turn) : side * Math.sign(bearing.facing);
    pen.line([[x - toe * 0.012, y + 0.004], [x + toe * 0.07, y]], 0.052, shoe);
  }
};

interface Torso { readonly outline: readonly Vec2[]; readonly top: string; readonly accent: string; readonly skin: string; /** Which way its front has moved, in metres. */ readonly shift: number; readonly side: -1 | 1; readonly furry: boolean }
type Draw = (pen: Pen, torso: Torso) => void;
/** Worn on the back, painted on the front, and worn over the front. */
interface Garment { readonly back?: Draw; readonly front?: Draw; readonly over?: Draw }
const [BOTTOM, TOP] = [0.565, 1.2];
const MIDDLE = (BOTTOM + TOP) / 2;
const HALF_WIDTH = 0.205;

const buttons = (pen: Pen, x: number, color: string, count = 3) => { for (let i = 0; i < count; i++) pen.solid(ellipse(x, 0.99 - i * 0.115, 0.013, 0.013), color, { ink: 0.007, shade: 0 }); };
const knot = (pen: Pen, x: number, color: string) => { for (const s of SIDES) pen.solid([[x, 1.075], [x + s * 0.07, 1.11], [x + s * 0.07, 1.035]], color, { ink: 0.01 }); pen.solid(ellipse(x, 1.073, 0.018, 0.02), color, { ink: 0.008 }); };
const necktie = (pen: Pen, x: number, color: string) => { pen.solid([[x - 0.03, 1.1], [x + 0.03, 1.1], [x + 0.045, 0.83], [x, 0.78], [x - 0.045, 0.83]], color, { ink: 0.01, shade: 0.3 }); pen.solid([[x - 0.034, 1.12], [x + 0.034, 1.12], [x + 0.02, 1.06], [x - 0.02, 1.06]], color, { ink: 0.01, shade: 0 }); };
const collar = (pen: Pen, x: number, color: string) => { for (const s of SIDES) pen.solid([[x, 1.085], [x + s * 0.11, 1.15], [x + s * 0.1, 1.05], [x + s * 0.035, 1.02]], color, { ink: 0.009, shade: 0.14 }); };
/** Cloth hanging from the waist: wider at the hem than at the top. */
const skirt = (top: number, hem: number, halfTop: number, halfHem: number): Vec2[] => [[-halfTop, top], [halfTop, top], [halfHem, hem + 0.02], ...bent([halfHem, hem], [0, hem - 0.05], [-halfHem, hem])];
const GARMENTS: Record<Outfit, Garment> = {
  plain: { front: (pen, { top, shift, furry, skin, outline }) => {
    if (furry) return pen.fill(ellipse(shift, 0.8, 0.12, 0.19), lighter(top === skin ? skin : top, 0.4));
    collar(pen, shift, lighter(top, 0.35));
    pen.clipped(outline, () => pen.line(bent([shift, 1.02], [shift * 1.3, 0.8], [shift, 0.5]), 0.011, shadowOf(top, 0.6)));
    buttons(pen, shift + 0.03, "#f3cf63");
  } },
  apron: { front: (pen, { accent, shift }) => { for (const s of SIDES) pen.line([[shift + s * 0.09, 1.0], [shift + s * 0.11, 1.2]], 0.026, accent); }, over: (pen, { accent, shift }) => {
    pen.solid([[shift - 0.1, 1.0], [shift + 0.1, 1.0], [shift + 0.12, 0.84], [shift + 0.19, 0.78], [shift + 0.2, 0.44], ...bent([shift + 0.2, 0.44], [shift, 0.4], [shift - 0.2, 0.44]), [shift - 0.19, 0.78], [shift - 0.12, 0.84]], accent, { ink: 0.013, shade: 0.24 });
    pen.solid([[shift - 0.075, 0.72], [shift + 0.075, 0.72], [shift + 0.07, 0.6], [shift - 0.07, 0.6]], lighter(accent, 0.25), { ink: 0.008, shade: 0 });
  } },
  tie: { front: (pen, { accent, shift, top }) => { collar(pen, shift, lighter(top, 0.6)); necktie(pen, shift, accent); } },
  suit: { front: (pen, { accent, shift, top }) => {
    pen.fill([[shift - 0.1, 1.2], [shift + 0.1, 1.2], [shift + 0.012, 0.76], [shift - 0.012, 0.76]], "#fffaf0");
    necktie(pen, shift, accent);
    for (const s of SIDES) pen.solid([[shift + s * 0.09, 1.19], [shift + s * 0.17, 1.07], [shift + s * 0.12, 1.02], [shift + s * 0.14, 0.98], [shift, 0.74]], shadowOf(top, 0.18), { ink: 0.01, shade: 0.12 });
    pen.line([[shift, 0.74], [shift, 0.5]], 0.012);
    for (const y of [0.7, 0.62]) pen.dot(shift + 0.028, y, 0.012, "#f3cf63");
  } },
  coat: { back: (pen, { accent }) => pen.solid(skirt(1.1, 0.3, 0.19, 0.27), shadowOf(accent, 0.35)), over: (pen, { accent, shift }) => {
    for (const s of SIDES) pen.solid(smoothed([[shift + s * 0.05, 1.12], [s * 0.19, 1.06], [s * 0.235, 0.75], [s * 0.27, 0.32], [shift + s * 0.09, 0.29], [shift + s * 0.075, 0.7]], true), accent);
    for (const s of SIDES) pen.solid([[shift + s * 0.04, 1.14], [shift + s * 0.14, 1.1], [shift + s * 0.12, 0.96], [shift + s * 0.07, 0.9]], shadowOf(accent, 0.22), { ink: 0.01, shade: 0 });
  } },
  dress: { over: (pen, { top, accent, shift }) => {
    const shape = skirt(0.8, 0.3, 0.2, 0.32);
    pen.solid(shape, top);
    pen.clipped(shape, () => { for (const x of [-0.2, -0.07, 0.07, 0.2]) pen.line([[x * 0.6, 0.76], [x, 0.24]], 0.011, shadowOf(top, 0.6)); });
    pen.solid([[-0.205, 0.83], [0.205, 0.83], [0.208, 0.77], [-0.208, 0.77]], accent, { ink: 0.012, shade: 0.25 });
    knot(pen, shift, accent);
  } },
  stripes: { front: (pen, { accent }) => { for (const y of [0.6, 0.74, 0.88, 1.02, 1.16]) pen.line(bent([-0.3, y + 0.02], [0, y - 0.03], [0.3, y + 0.02]), 0.062, accent); } },
  overalls: { front: (pen, { accent, shift }) => {
    pen.solid([[-0.3, 0.76], [shift - 0.12, 0.79], [shift - 0.11, 0.98], [shift + 0.11, 0.98], [shift + 0.12, 0.79], [0.3, 0.76], [0.3, 0.4], [-0.3, 0.4]], accent, { ink: 0.013, shade: 0.24 });
    for (const s of SIDES) { pen.tube([[shift + s * 0.095, 0.97], [shift + s * 0.13, 1.2]], 0.032, accent, 0.009); pen.dot(shift + s * 0.095, 0.965, 0.017, "#f3cf63"); }
    pen.solid([[shift - 0.06, 0.92], [shift + 0.06, 0.92], [shift + 0.055, 0.84], [shift - 0.055, 0.84]], lighter(accent, 0.15), { ink: 0.008, shade: 0 });
  } },
  belt: { front: (pen, { accent, shift, top }) => {
    collar(pen, shift, lighter(top, 0.35));
    pen.line(bent([-0.3, 0.72], [0, 0.68], [0.3, 0.72]), 0.092);
    pen.line(bent([-0.3, 0.72], [0, 0.68], [0.3, 0.72]), 0.07, accent);
    pen.line([[shift - 0.035, 0.735], [shift + 0.035, 0.735], [shift + 0.035, 0.665], [shift - 0.035, 0.665]], 0.018, "#f3cf63", true);
  } },
  sash: { front: (pen, { accent, side }) => { const band: Vec2[] = [[side * 0.2, 1.2], [-side * 0.22, 0.66]]; pen.line(band, 0.112); pen.line(band, 0.09, accent); pen.solid(ellipse(side * 0.08, 1.045, 0.034, 0.034), "#f3cf63", { ink: 0.009 }); } },
  cape: { back: (pen, { accent }) => pen.solid(smoothed([[-0.17, 1.14], [0.17, 1.14], [0.3, 0.8], [0.37, 0.3], [0.14, 0.24], [0, 0.29], [-0.14, 0.24], [-0.37, 0.3], [-0.3, 0.8]], true), accent), front: (pen, { accent, shift }) => {
    for (const s of SIDES) pen.solid(smoothed([[shift, 1.07], [s * 0.18, 1.18], [s * 0.21, 1.02], [shift + s * 0.04, 1.03]], true), accent, { ink: 0.012 });
    pen.solid(ellipse(shift, 1.055, 0.026, 0.026), "#f3cf63", { ink: 0.009 });
  } },
  backpack: { back: (pen, { accent, side }) => pen.solid(bean({ x: -side * 0.06, y: 0.9, halfWidth: 0.25, halfHeight: 0.24, square: 3.4, pear: 0.05 }), accent), front: (pen, { accent, top, shift }) => {
    collar(pen, shift, lighter(top, 0.35));
    for (const s of SIDES) pen.tube([[shift + s * 0.1, 1.2], [shift + s * 0.12, 0.95], [s * 0.2, 0.78]], 0.04, accent, 0.009);
  } },
  armour: { front: (pen, { accent, shift }) => {
    pen.solid(smoothed([[-0.24, 1.2], [0.24, 1.2], [0.24, 0.86], [shift, 0.76], [-0.24, 0.86]], true), lighter(accent, 0.12), { ink: 0.013 });
    pen.line([[shift, 1.12], [shift, 0.79]], 0.012);
    for (const y of [0.72, 0.62]) pen.line(bent([-0.3, y + 0.02], [shift, y - 0.05], [0.3, y + 0.02]), 0.014);
    for (const s of SIDES) pen.dot(shift + s * 0.11, 1.03, 0.012, shadowOf(accent, 0.6));
  }, over: (pen, { accent }) => { for (const s of SIDES) pen.solid(ellipse(s * 0.18, 1.06, 0.075, 0.062), accent, { ink: 0.014 }); } },
};

const curl = (color: (skin: string) => string, width: number): Draw => (pen, { skin, side }) => pen.tube(smoothed([[-side * 0.12, 0.66], [-side * 0.34, 0.62], [-side * 0.44, 0.78], [-side * 0.36, 0.95], [-side * 0.44, 1.03]]), width, color(skin));
const same = (skin: string) => skin;
const TAILS: Partial<Record<Species, Draw>> = {
  cat: curl(same, 0.055), monkey: curl(same, 0.045),
  dog: (pen, { skin, side }) => pen.tube(bent([-side * 0.16, 0.68], [-side * 0.32, 0.7], [-side * 0.34, 0.9]), 0.06, skin),
  fox: (pen, { skin, side }) => {
    const tail = smoothed([[-side * 0.12, 0.64], [-side * 0.36, 0.56], [-side * 0.52, 0.78], [-side * 0.46, 1.04], [-side * 0.32, 0.86]], true);
    pen.solid(tail, skin);
    pen.clipped(tail, () => pen.fill(ellipse(-side * 0.47, 1.01, 0.15, 0.13), "#fffaf0"));
  },
  rabbit: (pen, { side }) => pen.solid(ellipse(-side * 0.2, 0.68, 0.075, 0.07), "#fffaf0"),
  bear: (pen, { skin, side }) => pen.solid(ellipse(-side * 0.2, 0.68, 0.06, 0.055), skin),
  mouse: (pen, { side }) => pen.tube(smoothed([[-side * 0.14, 0.64], [-side * 0.34, 0.56], [-side * 0.46, 0.68], [-side * 0.56, 0.62]]), 0.022, "#ee8fa6"),
  pig: (pen, { skin, side }) => pen.tube(smoothed([[-side * 0.18, 0.72], [-side * 0.28, 0.76], [-side * 0.24, 0.83], [-side * 0.21, 0.76], [-side * 0.32, 0.72]]), 0.026, skin),
  cow: (pen, { skin, side }) => { pen.tube(bent([-side * 0.16, 0.74], [-side * 0.36, 0.74], [-side * 0.34, 0.46]), 0.026, skin); pen.solid(ellipse(-side * 0.34, 0.43, 0.035, 0.055), "#3a2f36"); },
  bird: (pen, { skin, side }) => { for (const lift of [0.2, 0.06, -0.08]) pen.within([-side * 0.12, 0.68], side * -lift, 1, () => pen.solid(ellipse(-side * 0.15, 0, 0.13, 0.045), shadowOf(skin, 0.2))); },
  shark: (pen, { skin, side }) => pen.solid(smoothed([[-side * 0.12, 0.7], [-side * 0.32, 0.68], [-side * 0.44, 0.94], [-side * 0.41, 0.68], [-side * 0.46, 0.48], [-side * 0.3, 0.6], [-side * 0.12, 0.6]], true), skin),
  dinosaur: (pen, { skin, side }) => { for (const [x, y] of [[0.27, 0.72], [0.37, 0.64], [0.46, 0.56]] as const) pen.solid([[-side * (x - 0.05), y - 0.03], [-side * (x + 0.02), y + 0.1], [-side * (x + 0.06), y - 0.06]], shadowOf(skin, 0.45), { ink: 0.014 }); pen.solid(smoothed([[-side * 0.08, 0.82], [-side * 0.3, 0.68], [-side * 0.6, 0.47], [-side * 0.32, 0.5], [-side * 0.08, 0.58]], true), skin); },
  monster: curl((skin) => shadowOf(skin, 0.3), 0.065),
};

/** The body without its head. Arms that reach towards the viewer are left for `drawReachingArms`. */
export const drawBody = (pen: Pen, character: Character, bearing: Bearing, arms: readonly Limb[]) => {
  const { turn, facing } = bearing;
  const skin = skinTone(character.skin, character.species);
  const top = character.top === character.skin ? skin : C[character.top];
  const outline = bean({ x: 0, y: MIDDLE, halfWidth: HALF_WIDTH * (1 - 0.12 * Math.abs(turn)), halfHeight: MIDDLE - BOTTOM, square: 2.45, pear: 0.14 });
  const torso: Torso = { outline, top, accent: C[character.accent], skin, shift: turn * 0.09, side: bearing.side, furry: character.species !== "person" && character.species !== "robot" };
  const garment = GARMENTS[character.outfit];
  const tail = TAILS[character.species];
  const sleeve = limbColor(top);
  const fromBehind = facing < 0;
  if (!fromBehind) { garment.back?.(pen, torso); tail?.(pen, torso); }
  for (const arm of arms) if (!arm.towardsViewer) drawArm(pen, arm, sleeve);
  pen.solid(outline, top, { shade: 0.5 });
  if (fromBehind) { tail?.(pen, torso); garment.back?.(pen, torso); }
  else {
    if (garment.front) pen.clipped(outline, () => garment.front!(pen, torso));
    garment.over?.(pen, torso);
  }
};
export const drawReachingArms = (pen: Pen, character: Character, arms: readonly Limb[]) => {
  const color = limbColor(character.top === character.skin ? skinTone(character.skin, character.species) : C[character.top]);
  for (const arm of arms) if (arm.towardsViewer) drawArm(pen, arm, color);
};
/** A raised hand passes in front of the chin; a lowered one stays behind it. */
export const coversChin = (arms: readonly Limb[]) => arms.some(({ towardsViewer, end }) => towardsViewer && end[1] > NECK - 0.06);
