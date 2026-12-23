/** Torsos with everything worn on them, tails, arms, legs, hands and shoes, each printed on a piece of its own. Measured in metres from the feet up. */
import { COLORS as C } from "../../colors.ts";
import type { Vec2 } from "../../geometry.ts";
import type { Physique } from "../../pose.ts";
import type { Character, Outfit, Species } from "../../story-spec.ts";
import { HEAD_RATIO, headTop, skinInk } from "./heads.ts";
import { darker, INK, lighter, PAPER } from "./ink.ts";
import { arc, blob, oval, pillow, SIDES, star, type Press } from "./press.ts";
import type { Extent } from "./sheet.ts";

const HEAD_WIDTH = 0.74;
export const TOY_PHYSIQUE: Physique = {
  hip: 0.5, neck: 1, headWidth: HEAD_WIDTH, headHeight: HEAD_WIDTH * HEAD_RATIO, shoulder: 0.4, armJoint: [0.175, 0.9], armLength: 0.56, highestReach: 1.9, headGrowth: 0.55,
  crownOf: (character) => headTop(character) / HEAD_RATIO,
};
export const topInk = ({ top, skin, species }: Character) => (top === skin ? skinInk(skin, species) : C[top]);
const BRASS = "#e9b949";
export const pin = (press: Press, x: number, y: number) => { press.shape(oval(x, y, 0.017), BRASS, { line: press.line * 0.6, shade: 0 }); press.fill(oval(x + 0.005, y + 0.006, 0.005), "#fff3c4"); };

interface Colors { readonly top: string; readonly accent: string; readonly skin: string; readonly furry: boolean }
type Draw = (press: Press, colors: Colors) => void;
interface Side { readonly under?: Draw; /** Printed inside the outline of the torso. */ readonly inside?: Draw; readonly over?: Draw }
/** `hanging` is behind the torso from the front, and over everything else from the back. */
interface Garment { readonly hanging?: Draw; readonly front: Side; readonly back: Side }
const [BOTTOM, TOP] = [0.44, 1.06];
const OUTLINE = pillow(0, (BOTTOM + TOP) / 2, 0.2, (TOP - BOTTOM) / 2, 3.1, 0.13);

const buttons = (press: Press, x: number, color: string, from: number, count: number) => { for (let i = 0; i < count; i++) press.shape(oval(x, from - i * 0.1, 0.014), color, { line: press.line * 0.6, shade: 0 }); };
const collar = (press: Press, color: string) => { for (const s of SIDES) press.shape([[0, 0.95], [s * 0.05, 0.9], [s * 0.13, 0.955], [s * 0.1, 1.03]], color, { line: press.line * 0.8, shade: 0 }); };
const necktie = (press: Press, color: string) => { press.shape([[-0.026, 0.94], [0.026, 0.94], [0.044, 0.68], [0, 0.63], [-0.044, 0.68]], color, { line: press.line * 0.8 }); press.shape([[-0.034, 0.975], [0.034, 0.975], [0.022, 0.92], [-0.022, 0.92]], color, { line: press.line * 0.8, shade: 0 }); };
const wrapped = (color: string, y: number, height: number, press: Press) => { press.fill([[-0.3, y], [0.3, y], [0.3, y + height], [-0.3, y + height]], color); for (const edge of [y, y + height]) press.stroke([[-0.3, edge], [0.3, edge]], press.line * 0.8); };
const skirt = (halfTop: number, top: number, halfHem: number, hem: number): Vec2[] => [[-halfTop, top], [halfTop, top], ...arc([halfHem, hem + 0.02], [halfHem * 0.5, hem - 0.035], [0, hem - 0.03]), ...arc([0, hem - 0.03], [-halfHem * 0.5, hem - 0.035], [-halfHem, hem + 0.02])];
const neckline = (press: Press, color: string) => press.shape([[-0.13, 1.1], [0.13, 1.1], [0.12, 0.985], [0, 0.965], [-0.12, 0.985]], color, { line: press.line * 0.8, shade: 0 });
const bow = (press: Press, y: number, color: string) => {
  for (const s of SIDES) press.shape(blob([[s * 0.01, y - 0.01], [s * 0.045, y - 0.13], [s * 0.075, y - 0.12]]), color, { line: press.line * 0.7, shade: 0 });
  for (const s of SIDES) press.shape(blob([[0, y], [s * 0.09, y + 0.05], [s * 0.1, y - 0.045]]), color, { line: press.line * 0.8, shade: 0 });
  press.shape(oval(0, y, 0.022), color, { line: press.line * 0.7, shade: 0 });
};
const stripes: Draw = (press, { accent }) => { for (const y of [0.46, 0.58, 0.7, 0.82, 0.94]) press.fill([[-0.3, y], [0.3, y], [0.3, y + 0.06], [-0.3, y + 0.06]], accent); };
const flared: Draw = (press, { top, accent }) => {
  press.shape(skirt(0.19, 0.7, 0.33, 0.2), top);
  for (const x of [-0.17, -0.06, 0.06, 0.17]) press.stroke([[x * 0.8, 0.6], [x * 1.45, 0.24]], press.line * 0.7, darker(top, 0.4));
  for (let x = -0.27; x < 0.3; x += 0.09) press.fill(oval(x, 0.235 - 0.1 * (0.09 - x * x) * 0.6, 0.016), accent);
  press.shape([[-0.196, 0.73], [0.196, 0.73], [0.2, 0.67], [-0.2, 0.67]], accent, { line: press.line * 0.8, shade: 0.3 });
};
const shoulderPlates: Draw = (press, { accent }) => { for (const s of SIDES) press.shape(oval(s * 0.17, 0.94, 0.08, 0.066), lighter(accent, 0.1)); };
const breastplate: Draw = (press, { accent }) => {
  press.shape(blob([[-0.25, 1.1], [0.25, 1.1], [0.25, 0.75], [0, 0.62], [-0.25, 0.75]]), lighter(accent, 0.25), { shade: 0.3 });
  press.stroke([[0, 1], [0, 0.63]], press.line * 0.8);
  wrapped(darker(accent, 0.15), 0.46, 0.08, press);
};
const GARMENTS: Record<Outfit, Garment> = {
  plain: {
    front: { inside: (press, { top, furry, skin }) => {
      if (furry) return press.fill(oval(0, 0.71, 0.115, 0.185), lighter(top === skin ? skin : top, 0.5));
      collar(press, lighter(top, 0.45));
      press.stroke([[0, 0.92], [0, 0.4]], press.line * 0.7, darker(top, 0.5));
      buttons(press, 0.03, PAPER, 0.84, 3);
    } },
    back: { inside: (press, { top, furry }) => { if (!furry) neckline(press, lighter(top, 0.45)); } },
  },
  apron: {
    front: {
      inside: (press, { accent }) => { for (const s of SIDES) press.strip([[s * 0.08, 0.86], [s * 0.1, 1.1]], 0.024, accent, press.line * 0.7); },
      over: (press, { accent }) => {
        press.shape(blob([[-0.1, 0.89], [0.1, 0.89], [0.12, 0.74], [0.2, 0.68], [0.215, 0.36], [0, 0.32], [-0.215, 0.36], [-0.2, 0.68], [-0.12, 0.74]]), accent, { shade: 0.3 });
        press.shape(pillow(0, 0.52, 0.085, 0.06, 4), lighter(accent, 0.35), { line: press.line * 0.7, shade: 0 });
      },
    },
    back: {
      inside: (press, { accent }) => { press.strip(arc([-0.1, 1.1], [0, 0.9], [0.1, 1.1]), 0.024, accent, press.line * 0.7); wrapped(accent, 0.63, 0.04, press); for (const s of SIDES) press.shape([[s * 0.3, 0.66], [s * 0.15, 0.66], [s * 0.12, 0.3], [s * 0.3, 0.3]], accent, { shade: 0.3 }); },
      over: (press, { accent }) => bow(press, 0.65, accent),
    },
  },
  tie: { front: { inside: (press, { accent, top }) => { collar(press, lighter(top, 0.7)); necktie(press, accent); } }, back: { inside: (press, { top }) => neckline(press, lighter(top, 0.7)) } },
  suit: {
    front: { inside: (press, { accent, top }) => {
      press.fill([[-0.1, 1.08], [0.1, 1.08], [0.012, 0.62], [-0.012, 0.62]], PAPER);
      necktie(press, accent);
      for (const s of SIDES) press.shape([[s * 0.1, 1.06], [s * 0.17, 0.9], [s * 0.115, 0.86], [s * 0.13, 0.81], [0, 0.6]], darker(top, 0.16), { line: press.line * 0.8, shade: 0 });
      press.stroke([[0, 0.6], [0, 0.4]], press.line * 0.8);
      buttons(press, 0.026, BRASS, 0.57, 2);
      press.fill([[0.1, 0.8], [0.16, 0.82], [0.15, 0.85], [0.1, 0.83]], PAPER);
    } },
    back: { inside: (press, { top }) => {
      neckline(press, darker(top, 0.16));
      press.stroke([[0, 0.965], [0, 0.4]], press.line * 0.7, darker(top, 0.5));
      press.stroke([[0, 0.55], [0.02, 0.4]], press.line * 0.8);
      press.shape([[-0.12, 0.63], [0.12, 0.63], [0.12, 0.6], [-0.12, 0.6]], darker(top, 0.16), { line: press.line * 0.7, shade: 0 });
      buttons(press, -0.095, BRASS, 0.615, 1);
      buttons(press, 0.095, BRASS, 0.615, 1);
    } },
  },
  coat: {
    front: { under: (press, { accent }) => press.shape(skirt(0.17, 0.98, 0.28, 0.2), darker(accent, 0.3)), over: (press, { accent }) => {
      for (const s of SIDES) press.shape(blob([[s * 0.05, 0.99], [s * 0.17, 1.02], [s * 0.21, 0.8], [s * 0.225, 0.55], [s * 0.27, 0.22], [s * 0.09, 0.19], [s * 0.075, 0.6]]), accent);
      for (const s of SIDES) press.shape([[s * 0.035, 1.0], [s * 0.14, 1.03], [s * 0.15, 0.9], [s * 0.065, 0.8]], darker(accent, 0.2), { line: press.line * 0.8, shade: 0 });
      for (const y of [0.72, 0.6, 0.48]) press.shape(oval(0.112, y, 0.014), BRASS, { line: press.line * 0.6, shade: 0 });
    } },
    back: { over: (press, { accent }) => {
      press.shape(blob([[-0.17, 1.02], [0.17, 1.02], [0.21, 0.8], [0.225, 0.55], [0.27, 0.22], [0, 0.18], [-0.27, 0.22], [-0.225, 0.55], [-0.21, 0.8]]), accent);
      press.stroke([[0, 0.52], [0, 0.2]], press.line * 0.8);
      press.shape([[-0.13, 0.64], [0.13, 0.64], [0.13, 0.59], [-0.13, 0.59]], darker(accent, 0.2), { line: press.line * 0.8, shade: 0 });
      for (const x of [-0.105, 0.105]) press.shape(oval(x, 0.615, 0.014), BRASS, { line: press.line * 0.6, shade: 0 });
    } },
  },
  dress: {
    front: { over: (press, colors) => { flared(press, colors); for (const s of SIDES) press.shape([[0, 0.965], [s * 0.075, 1.005], [s * 0.075, 0.925]], colors.accent, { line: press.line * 0.8, shade: 0 }); } },
    back: { inside: (press, { top }) => press.stroke([[0, 1.06], [0, 0.7]], press.line * 0.7, darker(top, 0.5)), over: (press, colors) => { flared(press, colors); bow(press, 0.7, colors.accent); } },
  },
  stripes: { front: { inside: stripes }, back: { inside: stripes } },
  overalls: {
    front: { inside: (press, { accent }) => {
      press.shape([[-0.3, 0.64], [-0.12, 0.67], [-0.11, 0.87], [0.11, 0.87], [0.12, 0.67], [0.3, 0.64], [0.3, 0.3], [-0.3, 0.3]], accent, { shade: 0.25 });
      for (const s of SIDES) { press.strip([[s * 0.09, 0.85], [s * 0.12, 1.1]], 0.032, accent, press.line * 0.7); press.shape(oval(s * 0.09, 0.85, 0.018), BRASS, { line: press.line * 0.6, shade: 0 }); }
      press.shape([[-0.06, 0.81], [0.06, 0.81], [0.055, 0.71], [0, 0.69], [-0.055, 0.71]], lighter(accent, 0.18), { line: press.line * 0.7, shade: 0 });
    } },
    back: { inside: (press, { accent }) => {
      for (const s of SIDES) press.strip([[s * 0.13, 1.1], [s * -0.08, 0.66]], 0.032, accent, press.line * 0.7);
      press.shape([[-0.3, 0.64], [-0.08, 0.69], [0.08, 0.69], [0.3, 0.64], [0.3, 0.3], [-0.3, 0.3]], accent, { shade: 0.25 });
      for (const s of SIDES) press.shape([[s * 0.04, 0.59], [s * 0.14, 0.59], [s * 0.135, 0.5], [s * 0.09, 0.48], [s * 0.045, 0.5]], lighter(accent, 0.18), { line: press.line * 0.7, shade: 0 });
    } },
  },
  belt: {
    front: { inside: (press, { accent, top }) => { collar(press, lighter(top, 0.45)); wrapped(accent, 0.55, 0.075, press); press.stroke(pillow(0, 0.588, 0.04, 0.035, 5), 0.018, BRASS, true); } },
    back: { inside: (press, { accent, top }) => { neckline(press, lighter(top, 0.45)); wrapped(accent, 0.55, 0.075, press); } },
  },
  sash: {
    front: { inside: (press, { accent }) => { press.strip([[0.2, 1.05], [-0.23, 0.55]], 0.1, accent); press.shape(star(0.09, 0.915, 0.048), BRASS, { line: press.line * 0.7, shade: 0 }); } },
    back: { inside: (press, { accent }) => press.strip([[-0.2, 1.05], [0.23, 0.55]], 0.1, accent) },
  },
  cape: {
    hanging: (press, { accent }) => press.shape(blob([[-0.15, 1.02], [0.15, 1.02], [0.29, 0.7], [0.36, 0.22], [0.18, 0.15], [0, 0.2], [-0.18, 0.15], [-0.36, 0.22], [-0.29, 0.7]]), accent),
    front: { inside: (press, { accent }) => {
      for (const s of SIDES) press.shape(blob([[0, 0.93], [s * 0.15, 1.08], [s * 0.22, 0.95], [s * 0.05, 0.88]]), accent, { line: press.line * 0.8, shade: 0 });
      press.shape(oval(0, 0.915, 0.028), BRASS, { line: press.line * 0.7, shade: 0 });
    } },
    back: {},
  },
  backpack: {
    hanging: (press, { accent }) => { press.shape(pillow(0, 0.76, 0.27, 0.24, 3.4), accent); press.shape(pillow(0, 0.68, 0.18, 0.1, 3.4), darker(accent, 0.2), { line: press.line * 0.8 }); },
    front: { inside: (press, { accent, top }) => { collar(press, lighter(top, 0.45)); for (const s of SIDES) press.strip(arc([s * 0.09, 1.1], [s * 0.13, 0.85], [s * 0.21, 0.6]), 0.038, accent, press.line * 0.7); } },
    back: {},
  },
  armour: {
    front: { inside: (press, colors) => { breastplate(press, colors); for (const s of SIDES) press.shape(oval(s * 0.11, 0.88, 0.014), BRASS, { line: press.line * 0.6, shade: 0 }); }, over: shoulderPlates },
    back: { inside: breastplate, over: shoulderPlates },
  },
};
export const TORSO_EXTENT: Extent = { left: -0.4, right: 0.4, bottom: 0.13, top: 1.12 };
export const drawTorso = (press: Press, character: Character, fromBehind: boolean) => {
  const { species, outfit, accent } = character;
  const colors: Colors = { top: topInk(character), accent: C[accent], skin: skinInk(character.skin, species), furry: species !== "person" && species !== "robot" };
  const { hanging, front, back } = GARMENTS[outfit];
  const { under, inside, over } = fromBehind ? back : front;
  if (!fromBehind) hanging?.(press, colors);
  under?.(press, colors);
  press.shape(OUTLINE, colors.top, { shade: 0.5 });
  if (inside) press.within(OUTLINE, () => inside(press, colors));
  press.stroke(OUTLINE, press.line, INK, true);
  over?.(press, colors);
  if (fromBehind) hanging?.(press, colors);
};

/** Tails are drawn from their root, reaching to the right. */
const curl = (width: number, color: (skin: string) => string = (skin) => skin): TailDraw => (press, skin) => press.strip(blob([[0, 0], [0.16, -0.05], [0.28, 0.08], [0.22, 0.25], [0.3, 0.36]]).slice(0, 33), width, color(skin));
type TailDraw = (press: Press, skin: string) => void;
const TAILS: Partial<Record<Species, TailDraw>> = {
  cat: curl(0.06), monkey: curl(0.045), monster: curl(0.07, (skin) => darker(skin, 0.3)),
  dog: (press, skin) => press.strip(arc([0, 0], [0.2, 0.02], [0.24, 0.24]), 0.07, skin),
  fox: (press, skin) => { const tail = blob([[-0.02, -0.04], [0.2, -0.12], [0.4, 0.08], [0.38, 0.38], [0.22, 0.24], [0.04, 0.08]]); press.shape(tail, skin); press.within(tail, () => press.fill(oval(0.39, 0.33, 0.13, 0.14), PAPER)); press.stroke(tail, press.line, INK, true); },
  rabbit: (press) => press.shape(oval(0.06, 0, 0.085, 0.08), PAPER), bear: (press, skin) => press.shape(oval(0.05, 0, 0.065, 0.06), skin),
  mouse: (press) => press.strip(blob([[0, 0], [0.2, -0.08], [0.34, 0.05], [0.46, -0.02], [0.5, 0.02]]).slice(0, 25), 0.024, "#ee8fa6"),
  pig: (press, skin) => press.stroke(oval(0.09, 0.02, 0.05, 0.05, 3.1, 8.6), 0.03, darker(skin, 0.15)),
  cow: (press, skin) => { press.strip(arc([0, 0.04], [0.22, 0.05], [0.24, -0.2]), 0.03, skin); press.shape(oval(0.24, -0.24, 0.04, 0.06), "#4a3339"); },
  bird: (press, skin) => { for (const lift of [0.12, 0.02, -0.08]) press.shape(blob([[0, 0], [0.16, lift + 0.05], [0.3, lift], [0.16, lift - 0.05]]), darker(skin, 0.18)); },
  shark: (press, skin) => press.shape(blob([[0, 0.05], [0.18, 0.05], [0.33, 0.3], [0.32, 0.02], [0.36, -0.2], [0.18, -0.06], [0, -0.05]]), skin),
  dinosaur: (press, skin) => { for (const [x, y] of [[0.12, 0.09], [0.24, 0.02], [0.35, -0.06]] as const) press.shape([[x - 0.05, y - 0.02], [x + 0.02, y + 0.09], [x + 0.06, y - 0.05]], darker(skin, 0.42)); press.shape(blob([[-0.04, 0.16], [0.2, 0.04], [0.5, -0.18], [0.24, -0.14], [-0.04, -0.1]]), skin); },
};
export const TAIL_EXTENT: Extent = { left: -0.08, right: 0.6, bottom: -0.36, top: 0.46 };
export const TAIL_ROOT: Vec2 = [0.13, 0.56];
export const hasTail = (species: Species) => TAILS[species] !== undefined;
export const drawTail = (press: Press, { species, skin }: Character) => TAILS[species]?.(press, skinInk(skin, species));

/** Limbs are printed standing on their near joint, a pin through both ends. */
export const LIMB = { width: 0.082, upper: 0.28, lower: 0.25, thigh: 0.245, shin: 0.225 } as const;
export type LimbPiece = Exclude<keyof typeof LIMB, "width">;
export const limbExtent = (piece: LimbPiece): Extent => ({ left: -0.06, right: 0.06, bottom: -0.05, top: LIMB[piece] + 0.05 });
export const drawLimb = (press: Press, piece: LimbPiece, color: string) => {
  const length = LIMB[piece];
  const [near, far] = piece === "thigh" || piece === "upper" ? [LIMB.width, LIMB.width * 0.92] : [LIMB.width * 0.92, LIMB.width * 0.8];
  const outline: Vec2[] = [...oval(0, 0, near / 2, near / 2, Math.PI, Math.PI * 2, 12), ...oval(0, length, far / 2, far / 2, 0, Math.PI, 12)];
  press.shape(outline, color, { shade: 0.45 });
  if (piece === "lower") press.stroke([[-far / 2, length - 0.03], [far / 2, length - 0.03]], press.line * 0.8);
  pin(press, 0, 0);
};

export type Grasp = "relaxed" | "open" | "point" | "fist";
export const HAND_EXTENT: Extent = { left: -0.13, right: 0.13, bottom: -0.08, top: 0.17 };
/** A left hand seen from its back: fingers up, thumb to the right, the origin in its palm. */
const HANDS: Record<Grasp, Draw> = {
  relaxed: (press, { skin }) => { press.shape(blob([[-0.045, -0.045], [-0.058, 0.01], [-0.04, 0.07], [0.005, 0.082], [0.045, 0.06], [0.055, 0], [0.04, -0.045]]), skin); press.shape(blob([[0.03, -0.02], [0.075, 0.01], [0.08, 0.04], [0.05, 0.035]]), skin, { shade: 0 }); },
  open: (press, { skin }) => {
    const fingers: readonly (readonly [Vec2, Vec2])[] = [[[-0.03, 0.02], [-0.065, 0.1]], [[-0.005, 0.03], [-0.008, 0.13]], [[0.022, 0.025], [0.05, 0.11]], [[0.03, -0.01], [0.095, 0.03]]];
    const palm = oval(0, 0, 0.054, 0.05);
    for (const finger of fingers) press.stroke(finger, 0.036 + press.line * 2);
    press.stroke(palm, press.line * 2, INK, true);
    for (const finger of fingers) press.stroke(finger, 0.036, skin);
    press.fill(palm, skin);
  },
  point: (press, { skin }) => { press.strip([[-0.015, 0.02], [-0.015, 0.14]], 0.036, skin); press.shape(pillow(0, 0, 0.056, 0.052, 2.8), skin); press.stroke([[-0.04, 0.03], [0.035, 0.03]], press.line * 0.7); press.shape(oval(0.04, 0.005, 0.02, 0.034), skin, { shade: 0 }); },
  fist: (press, { skin }) => {
    press.shape(blob([[-0.06, -0.03], [-0.066, 0.03], [-0.045, 0.064], [0, 0.07], [0.045, 0.062], [0.062, 0.025], [0.055, -0.032], [0, -0.048]]), skin);
    for (const [x, y] of [[-0.034, 0.036], [-0.002, 0.04], [0.03, 0.036]] as const) press.stroke([[x, y + 0.026], [x, y - 0.008]], press.line * 0.7);
    press.shape(blob([[0.058, -0.03], [0.066, 0], [0.02, 0.014], [-0.012, 0.006], [-0.008, -0.018], [0.03, -0.03]]), skin, { shade: 0, line: press.line * 0.8 });
  },
};
export const drawHand = (press: Press, grasp: Grasp, skin: string) => HANDS[grasp](press, { skin, top: skin, accent: skin, furry: false });

export type ShoeView = "front" | "side";
export const SHOE_EXTENT: Extent = { left: -0.1, right: 0.2, bottom: -0.06, top: 0.08 };
/** Stands on its sole, which is 3.5 cm under the ankle. A shoe seen from the side points to the right. */
export const drawShoe = (press: Press, view: ShoeView, color: string) => {
  const sole = -0.035;
  if (view === "front") { press.shape(blob([[-0.068, sole], [0.068, sole], [0.07, 0.02], [0, 0.06], [-0.07, 0.02]]), color); return press.stroke([[-0.066, sole + 0.018], [0.066, sole + 0.018]], press.line * 0.8, lighter(color, 0.6)); }
  press.shape(blob([[-0.055, sole], [0.14, sole], [0.165, -0.005], [0.12, 0.03], [0.045, 0.05], [-0.03, 0.06], [-0.06, 0.02]]), color);
  press.stroke([[-0.05, sole + 0.018], [0.15, sole + 0.018]], press.line * 0.8, lighter(color, 0.6));
};
