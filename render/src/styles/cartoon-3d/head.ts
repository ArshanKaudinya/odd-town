/** Heads: species, hair, hats and what is worn on the face. Measured in head widths, from the chin up. */
import { COLORS as C, type Color } from "../../colors.ts";
import type { Vec2 } from "../../geometry.ts";
import type { Expression } from "../../pose.ts";
import type { Character, FaceWear, Hair, Hat, Species } from "../../story-spec.ts";
import { drawFace, faceSpot, lineOnSkin, type FaceSpot } from "./face.ts";
import type { Nuance } from "./nuance.ts";
import { bean, bent, brightness, ellipse, INK, lighter, mix, shadowOf, smoothed, swung, type Bean, type Pen, type Warp } from "./pen.ts";

/** How tall a head is for its width. */
export const HEAD_RATIO = 0.93;
const MIDDLE = HEAD_RATIO / 2;
const WHITE = "#fffaf0";
const SIDES = [-1, 1] as const;

interface Head {
  readonly skin: string; readonly hair: string; readonly accent: string; readonly outline: readonly Vec2[]; readonly spot: FaceSpot;
  /** -1 to 1: how far it is turned to a side. */ readonly turn: number;
  readonly fromBehind: boolean;
  /** Where the part being drawn ends, so the camera and piles agree with the drawing. */ readonly top: number;
  readonly hatted: boolean;
}
type Draw = (pen: Pen, head: Head) => void;
/** Drawn before the skull, on it but under the face, and over everything. */
interface Part { readonly behind?: Draw; readonly on?: Draw; readonly over?: Draw }
/** Ears show a mood: they stand up, turn out or hang. `flaps` hang over the face to begin with. */
interface Anatomy extends Part { readonly ears?: "upright" | "flaps" }

/** Skin is painted lighter here than in the other looks, as its ink lines are so heavy. */
export const skinTone = (color: Color, species: Species) => (species === "person" ? lighter(C[color], 0.55 * brightness(C[color]) ** 2) : C[color]);

const tri = (pen: Pen, a: Vec2, tip: Vec2, b: Vec2, color: string, ink?: number) => pen.solid([a, ...bent(a, [(a[0] + tip[0]) / 2 - (tip[1] - a[1]) * 0.05 * Math.sign(tip[0] || 1), (a[1] + tip[1]) / 2], tip, 6), b], color, { ink });
const pointedEars = (inner: string, tipColor?: string): Draw => (pen, { skin, top, turn }) => {
  for (const s of SIDES) {
    const x = (d: number) => s * d - turn * 0.05;
    tri(pen, [x(0.46), 0.6], [x(0.4), top], [x(0.1), 0.88], skin);
    tri(pen, [x(0.4), 0.72], [x(0.375), top - 0.1], [x(0.21), 0.87], tipColor ?? inner, 0);
  }
};
const roundEars = (size: number, y: number, inner: string | undefined): Draw => (pen, { skin, turn }) => {
  for (const s of SIDES) {
    const x = s * 0.42 - turn * 0.06;
    pen.solid(ellipse(x, y, size, size), skin);
    pen.fill(ellipse(x + s * 0.01, y - 0.01, size * 0.6, size * 0.6), inner ?? shadowOf(skin, 0.3));
  }
};
const muzzle = (color: (skin: string) => string, width = 0.2, height = 0.13): Draw => (pen, { skin, spot }) => pen.fill(ellipse(spot.mouth[0], spot.mouth[1] + 0.015, width, height), color(skin));
const nose = (color: string, size: number): Draw => (pen, { spot }) => {
  const [x, y] = [spot.mouth[0], spot.mouth[1] + 0.115];
  pen.solid(smoothed([[x - size, y + size * 0.5], [x, y + size * 0.72], [x + size, y + size * 0.5], [x, y - size * 0.6]], true), color, { ink: 0.012, shade: 0.2 });
};
const together = (...draws: Draw[]): Draw => (pen, head) => { for (const draw of draws) draw(pen, head); };
const pale = (skin: string) => lighter(skin, 0.55);

interface Skull { readonly shape?: Partial<Bean>; readonly eyes?: { readonly raised?: number; readonly apart?: number }; readonly part: Anatomy }
const SKULLS: Record<Species, Skull> = {
  person: { part: {} },
  thing: { part: {} },
  cat: { part: { ears: "upright", behind: pointedEars(C.pink), on: nose("#ee8fa6", 0.036), over: (pen, { spot, skin }) => {
    for (const s of SIDES) for (const y of [0.02, -0.03]) pen.line([[spot.mouth[0] + s * 0.19, spot.mouth[1] + 0.05 + y], [spot.mouth[0] + s * 0.4, spot.mouth[1] + 0.07 + y * 2.2]], 0.014, brightness(skin) < 0.3 ? pale(skin) : INK);
  } } },
  dog: { part: { ears: "flaps", on: together(muzzle(pale), nose(INK, 0.058)), over: (pen, { skin, turn }) => {
    for (const s of SIDES) {
      const ear = smoothed([[0.3, 0.86], [0.5, 0.78], [0.62, 0.5], [0.56, 0.24], [0.43, 0.26], [0.4, 0.56]], true).map(([x, y]): Vec2 => [x * s - turn * 0.05, y]);
      pen.solid(ear, shadowOf(skin, 0.34));
    }
  } } },
  fox: { shape: { pear: -0.06 }, part: { ears: "upright", behind: pointedEars(C.black, INK), on: together((pen, { outline, spot }) => pen.clipped(outline, () => {
    for (const s of SIDES) pen.fill(ellipse(spot.mouth[0] + s * 0.3, spot.mouth[1] - 0.02, 0.24, 0.24), WHITE);
  }), nose(INK, 0.044)) } },
  rabbit: { part: { ears: "upright", behind: (pen, { skin, top, turn }) => {
    for (const s of SIDES) pen.within([s * 0.2 - turn * 0.05, 0.8], -s * 0.1, 1, () => {
      const length = top - 0.8;
      pen.solid(ellipse(0, length / 2, 0.12, length / 2), skin);
      pen.fill(ellipse(0, length / 2, 0.055, length * 0.36), "#f3a9b8");
    });
  }, on: nose("#ee8fa6", 0.036), over: (pen, { spot: { mouth: [x, y] } }) => pen.solid([[x - 0.045, y - 0.035], [x + 0.045, y - 0.035], [x + 0.04, y - 0.11], [x - 0.04, y - 0.11]], WHITE, { ink: 0.012, shade: 0 }) } },
  bear: { part: { behind: roundEars(0.17, 0.84, undefined), on: together(muzzle(pale), nose(INK, 0.062)) } },
  mouse: { part: { ears: "upright", behind: roundEars(0.27, 0.8, C.pink), on: nose("#ee8fa6", 0.04) } },
  pig: { part: { ears: "upright", behind: pointedEars(C.pink), on: (pen, { skin, spot: { mouth: [x, y] } }) => {
    pen.solid(ellipse(x, y + 0.11, 0.12, 0.078), mix(skin, "#d8697e", 0.35), { ink: 0.016, shade: 0.15 });
    for (const s of SIDES) pen.fill(ellipse(x + s * 0.042, y + 0.11, 0.017, 0.028), "#7c3345");
  } } },
  cow: { part: { ears: "upright", behind: (pen, { skin, top, turn }) => {
    for (const s of SIDES) {
      pen.solid(smoothed([[s * 0.2, 0.84], [s * 0.3, top], [s * 0.36, 0.76]], true).map(([x, y]): Vec2 => [x - turn * 0.05, y]), C.cream);
      pen.solid(ellipse(s * 0.56 - turn * 0.05, 0.62, 0.15, 0.085), skin);
    }
  }, on: (pen, { outline, spot: { mouth: [x, y] } }) => {
    pen.clipped(outline, () => { pen.fill(ellipse(0.32, 0.72, 0.24, 0.22), "#3a2f36"); pen.fill(ellipse(x, y + 0.02, 0.27, 0.17), "#f2b3b8"); });
    for (const s of SIDES) pen.fill(ellipse(x + s * 0.09, y + 0.09, 0.02, 0.03), "#8a4150");
  } } },
  monkey: { part: { behind: roundEars(0.16, 0.5, C["skin-light"]), on: (pen, { spot, outline }) => pen.clipped(outline, () => {
    const face = lighter(C["skin-light"], 0.3);
    for (const x of spot.eyes) pen.fill(ellipse(x, spot.eyeY, 0.17, 0.19), face);
    pen.fill(ellipse(spot.mouth[0], spot.mouth[1] + 0.02, 0.31, 0.2), face);
  }) } },
  bird: { part: { behind: (pen, { skin, top }) => {
    for (const [x, tilt] of [[-0.09, 0.35], [0.09, -0.3], [0, 0]] as const) pen.within([x, 0.86], tilt, 1, () => pen.solid(ellipse(0, (top - 0.86) / 2, 0.06, (top - 0.86) / 2 + 0.04), shadowOf(skin, 0.2)));
  }, on: (pen, { spot: { mouth: [x, y], side } }) => pen.solid(smoothed([[x - 0.11, y + 0.1], [x, y + 0.155], [x + 0.11, y + 0.1], [x + side * 0.02, y + 0.03]], true), C.orange, { ink: 0.018 }) } },
  frog: { shape: { square: 2.3, pear: 0.06 }, eyes: { raised: 0.34, apart: 0.24 }, part: { behind: (pen, { skin, spot }) => { for (const x of spot.eyes) pen.solid(ellipse(x, spot.eyeY, 0.18, 0.17), skin); }, on: (pen, { skin, spot, outline }) => {
    for (const x of spot.eyes) pen.fill(ellipse(x, spot.eyeY - 0.02, 0.15, 0.13), skin);
    pen.clipped(outline, () => pen.fill(ellipse(spot.mouth[0], 0.02, 0.42, 0.24), pale(skin)));
  } } },
  shark: { shape: { pear: -0.05 }, part: { behind: (pen, { skin, top }) => pen.solid(smoothed([[-0.16, 0.86], [0.02, top - 0.02], [0.12, top], [0.14, 0.86]], true), skin), on: (pen, { spot, outline }) => pen.clipped(outline, () => pen.fill(ellipse(spot.mouth[0], 0.1, 0.44, 0.33), "#eef2f2")), over: (pen, { spot: { mouth: [x, y] } }) => {
    for (const d of [-0.075, -0.025, 0.025, 0.075]) pen.solid([[x + d - 0.024, y - 0.02], [x + d + 0.024, y - 0.02], [x + d, y - 0.075]], WHITE, { ink: 0.01, shade: 0 });
  } } },
  dinosaur: { shape: { square: 2.4, pear: 0.08 }, part: { behind: (pen, { skin, top }) => {
    for (const [x, size] of [[-0.3, 0.7], [0, 1], [0.3, 0.7]] as const) tri(pen, [x - 0.13, 0.78], [x, 0.8 + (top - 0.8) * size], [x + 0.13, 0.78], shadowOf(skin, 0.45));
  }, on: together(muzzle(pale, 0.27, 0.15), (pen, { spot: { mouth: [x, y] } }) => { for (const s of SIDES) pen.dot(x + s * 0.05, y + 0.115, 0.016); }) } },
  robot: { shape: { square: 6, pear: 0 }, part: { behind: (pen, { skin, top, turn }) => {
    pen.tube([[0, 0.9], [0, top - 0.1]], 0.035, shadowOf(skin));
    pen.solid(ellipse(0, top - 0.09, 0.09, 0.09), C.red);
    for (const s of SIDES) pen.solid(bean({ x: s * 0.53 - turn * 0.05, y: 0.45, halfWidth: 0.075, halfHeight: 0.15, square: 5, pear: 0 }), shadowOf(skin));
  }, on: (pen, { skin, spot }) => {
    const [x0, x1] = spot.eyes;
    pen.solid(bean({ x: (x0 + x1) / 2, y: spot.eyeY + 0.03, halfWidth: (x1 - x0) / 2 + 0.16, halfHeight: 0.18, square: 5, pear: 0 }), lighter(skin, 0.55), { ink: 0.016, shade: 0.1 });
    for (const [bx, by] of [[-0.4, 0.84], [0.4, 0.84], [-0.4, 0.09], [0.4, 0.09]] as const) pen.dot(bx, by, 0.022, shadowOf(skin, 0.6));
  } } },
  alien: { shape: { pear: -0.16 }, part: { behind: (pen, { skin, top }) => {
    for (const s of SIDES) { pen.tube(bent([s * 0.18, 0.84], [s * 0.2, 1.05], [s * 0.3, top - 0.09]), 0.035, skin); pen.solid(ellipse(s * 0.3, top - 0.09, 0.09, 0.09), C.lime); }
  } } },
  monster: { shape: { square: 2.5, pear: 0.05 }, part: { behind: (pen, { top }) => { for (const s of SIDES) pen.solid(smoothed([[s * 0.2, 0.84], [s * 0.42, 1], [s * 0.36, top], [s * 0.54, 0.96], [s * 0.42, 0.7]], true), C.cream); }, over: (pen, { spot: { mouth: [x, y] } }) => {
    for (const s of SIDES) pen.solid([[x + s * 0.075, y - 0.01], [x + s * 0.03, y - 0.01], [x + s * 0.052, y + 0.055]], WHITE, { ink: 0.01, shade: 0 });
  } } },
};

/** Hair over the skull: down the sides, with its front edge given by `fringe` from right to left. */
const hairCap = (fringe: readonly Vec2[]): Draw => (pen, { hair, turn, fromBehind, hatted }) => {
  const sides = fromBehind ? 0.16 : 0.44;
  const outer = bean({ x: 0, y: MIDDLE, halfWidth: 0.525, halfHeight: hatted ? 0.47 : 0.53, square: 2.1, pear: 0 }).filter(([, y]) => y > sides).sort((a, b) => Math.atan2(b[1] - sides, b[0]) - Math.atan2(a[1] - sides, a[0]));
  const front = fromBehind ? smoothed([[0.36, 0.12], [0.12, 0.05], [-0.12, 0.05], [-0.36, 0.12]]) : smoothed(fringe.map(([x, y]): Vec2 => [Math.min(0.49, Math.max(-0.49, x + turn * 0.16)), y]));
  pen.solid([...outer, ...front], hair, { ink: 0.034 });
  if (!fromBehind && !hatted) pen.line(bent([-0.2 + turn * 0.1, 0.86], [-0.08 + turn * 0.1, 0.92], [0.08 + turn * 0.1, 0.9]), 0.02, lighter(hair, 0.22));
};
const PARTED: Vec2[] = [[0.46, 0.46], [0.42, 0.62], [0.24, 0.72], [0.02, 0.705], [-0.16, 0.76], [-0.38, 0.66], [-0.46, 0.46]];
const STRAIGHT: Vec2[] = [[0.46, 0.44], [0.41, 0.64], [0.2, 0.69], [0, 0.7], [-0.2, 0.69], [-0.41, 0.64], [-0.46, 0.44]];
const curtain = (length: number, width: number): Draw => (pen, { hair, fromBehind }) => {
  const shape = smoothed([[0, 0.98], [0.4, 0.86], [width, 0.5], [width + 0.03, length + 0.12], [0.36, length], [0, length + 0.03], [-0.36, length], [-width - 0.03, length + 0.12], [-width, 0.5], [-0.4, 0.86]], true);
  pen.solid(shape, fromBehind ? hair : mix(hair, INK, 0.2), { ink: 0.034 });
};
const CURLS_AT_SIDES: Vec2[] = [[-0.5, 0.42], [0.5, 0.42], [-0.52, 0.62], [0.52, 0.62]];
const CURLS_ON_TOP: Vec2[] = [[-0.42, 0.82], [0.42, 0.82], [-0.22, 0.97], [0.22, 0.97], [0, 1.02]];
const HAIRSTYLES: Record<Hair, Part> = {
  none: {},
  short: { on: hairCap(PARTED) },
  ponytail: { behind: (pen, { hair, spot: { side } }) => { const s = -side; pen.solid(smoothed([[s * 0.36, 0.86], [s * 0.66, 0.9], [s * 0.76, 0.58], [s * 0.66, 0.2], [s * 0.56, 0.42], [s * 0.44, 0.62]], true), hair, { ink: 0.034 }); }, on: hairCap(STRAIGHT) },
  messy: { on: (pen, head) => {
    const spikes = head.hatted ? [] : [[-0.42, 0.72, 0.5], [-0.24, 0.86, 0.24], [0, 0.9, -0.04], [0.22, 0.86, -0.3], [0.4, 0.74, -0.6]] as const;
    for (const [x, y, tilt] of spikes) pen.within([x, y], tilt, 1, () => tri(pen, [-0.13, -0.04], [0.03, head.top - 0.93], [0.13, -0.04], head.hair, 0.034));
    hairCap([[0.46, 0.46], [0.36, 0.7], [0.26, 0.62], [0.12, 0.74], [-0.04, 0.62], [-0.18, 0.75], [-0.32, 0.62], [-0.46, 0.46]])(pen, head);
  } },
  long: { behind: curtain(-0.36, 0.52), on: hairCap([[0.47, 0.36], [0.4, 0.6], [0.16, 0.74], [-0.06, 0.8], [-0.24, 0.7], [-0.42, 0.56], [-0.47, 0.36]]) },
  bob: { behind: curtain(0.08, 0.55), on: hairCap(STRAIGHT) },
  bun: { behind: (pen, { hair, top, hatted }) => { if (!hatted) pen.solid(ellipse(0, top - 0.17, 0.19, 0.17), hair, { ink: 0.034 }); }, on: hairCap([[0.46, 0.5], [0.36, 0.72], [0.14, 0.79], [0, 0.8], [-0.14, 0.79], [-0.36, 0.72], [-0.46, 0.5]]) },
  curly: { behind: (pen, { hair, hatted }) => { for (const [x, y] of [...CURLS_AT_SIDES, ...(hatted ? [] : CURLS_ON_TOP)]) pen.solid(ellipse(x, y, 0.17, 0.17), hair, { ink: 0.034 }); }, on: (pen, head) => {
    hairCap([[0.47, 0.46], [0.38, 0.66], [0.26, 0.68], [0.14, 0.76], [0, 0.72], [-0.14, 0.76], [-0.26, 0.68], [-0.38, 0.66], [-0.47, 0.46]])(pen, head);
    if (!head.hatted) for (const [x, y] of [[-0.24, 0.84], [0.04, 0.88], [0.28, 0.82]] as const) pen.line(ellipse(x, y, 0.07, 0.06, 0.3, 4.2, 14), 0.018, mix(head.hair, INK, 0.5));
  } },
  mohawk: { behind: (pen, { hair, top, hatted }) => { if (!hatted) pen.solid(smoothed([[-0.15, 0.84], [-0.17, top - 0.1], [-0.07, top - 0.05], [0, top], [0.07, top - 0.05], [0.17, top - 0.1], [0.15, 0.84]], true), hair, { ink: 0.034 }); }, on: (pen, { hair, outline, hatted, turn }) => { if (!hatted) pen.clipped(outline, () => pen.fill(ellipse(turn * 0.16, 0.95, 0.15, 0.24), hair)); } },
};

/** A rounded cap whose lower edge sags towards the viewer. */
const dome = (halfWidth: number, base: number, top: number, square = 2.3): Vec2[] => [
  ...bean({ x: 0, y: base, halfWidth, halfHeight: top - base, square, pear: 0 }).filter((_, i) => i <= 32),
  ...bent([-halfWidth, base], [0, base - 0.07], [halfWidth, base], 10),
];
const strip = (halfWidth: number, y: number, height: number): Vec2[] => [...bent([-halfWidth, y], [0, y - 0.07], [halfWidth, y]), ...bent([halfWidth, y + height], [0, y + height - 0.07], [-halfWidth, y + height])];
const star = (x: number, y: number, r: number): Vec2[] => Array.from({ length: 10 }, (_, i) => { const a = Math.PI / 2 + (i * Math.PI) / 5; const k = i % 2 ? r * 0.45 : r; return [x + Math.cos(a) * k, y + Math.sin(a) * k]; });
const BROW = 0.69;
const HATS: Record<Hat, Part> = {
  none: {},
  cap: { over: (pen, { accent, top, spot, turn, fromBehind }) => {
    pen.solid(dome(0.535, BROW, top), accent);
    pen.line(bent([0.02, top - 0.01], [0.1 * spot.side + turn * 0.3, 0.92], [turn * 0.36, BROW - 0.03]), 0.016, shadowOf(accent, 0.6));
    if (!fromBehind) pen.solid(ellipse(spot.side * 0.12 + turn * 0.3, BROW - 0.02, 0.37, 0.062), shadowOf(accent, 0.3));
    pen.dot(0, top, 0.035, shadowOf(accent, 0.5));
  } },
  beanie: { over: (pen, { accent, top }) => {
    pen.solid(ellipse(0, top - 0.11, 0.13, 0.12), WHITE);
    pen.solid(dome(0.53, BROW, top - 0.17), accent);
    pen.solid(strip(0.55, BROW - 0.03, 0.13), shadowOf(accent, 0.2));
    for (let x = -0.44; x < 0.5; x += 0.11) pen.line([[x, BROW - 0.035 - (0.3 - x * x) * 0.12], [x, BROW + 0.075 - (0.3 - x * x) * 0.12]], 0.013, shadowOf(accent, 0.6));
  } },
  chef: { over: (pen, { top }) => {
    const puff = top - 0.19;
    pen.solid(smoothed([[-0.36, 0.84], [-0.56, puff - 0.04], [-0.44, top - 0.06], [-0.2, top - 0.05], [0, top], [0.2, top - 0.05], [0.44, top - 0.06], [0.56, puff - 0.04], [0.36, 0.84]], true), WHITE, { shade: 0.24 });
    pen.solid(strip(0.41, BROW + 0.03, 0.17), WHITE, { shade: 0.16 });
    for (const x of [-0.18, 0.02, 0.2]) pen.line([[x, 0.92], [x * 1.25, top - 0.17]], 0.014, "#b9aeb4");
  } },
  "top-hat": { over: (pen, { accent, top }) => {
    pen.solid([[-0.36, BROW + 0.03], [-0.4, top], [0.4, top], [0.36, BROW + 0.03]], mix(accent, INK, 0.25));
    pen.fill(strip(0.375, BROW + 0.05, 0.12), C.gold);
    pen.solid(ellipse(0, BROW + 0.03, 0.6, 0.07), mix(accent, INK, 0.35));
  } },
  crown: { over: (pen, { top }) => {
    const base = BROW + 0.04;
    const low = base + 0.13;
    const tips = [-0.42, -0.21, 0, 0.21, 0.42];
    pen.solid([...bent([-0.42, base], [0, base - 0.07], [0.42, base]), ...tips.toReversed().flatMap((x, i): Vec2[] => (i ? [[x + 0.105, low], [x, top]] : [[x, top]]))], "#f3c33c");
    for (const x of tips) pen.dot(x, top, 0.03, "#fff0b8");
    for (const [x, color] of [[-0.21, C.blue], [0, C.red], [0.21, C.blue]] as const) pen.solid(ellipse(x, base + 0.045, 0.045, 0.04), color, { ink: 0.012 });
  } },
  pirate: { over: (pen, { accent, top, spot: { side } }) => {
    pen.solid(smoothed([[-0.7, BROW + 0.02], [-0.52, BROW + 0.24], [-0.26, top - 0.05], [0, top], [0.26, top - 0.05], [0.52, BROW + 0.24], [0.7, BROW + 0.02], [0.34, BROW - 0.02], [0, BROW + 0.01], [-0.34, BROW - 0.02]], true), mix(accent, INK, 0.12));
    pen.line(smoothed([[-0.62, BROW + 0.07], [-0.46, BROW + 0.23], [-0.22, top - 0.09], [0, top - 0.05], [0.22, top - 0.09], [0.46, BROW + 0.23], [0.62, BROW + 0.07]]), 0.028, C.gold);
    const [x, y] = [side * 0.04, BROW + 0.2];
    for (const s of SIDES) pen.line([[x - 0.12, y - 0.09 * s - 0.03], [x + 0.12, y + 0.09 * s - 0.03]], 0.032, WHITE);
    pen.fill(ellipse(x, y + 0.02, 0.085, 0.08), WHITE);
    for (const s of SIDES) pen.dot(x + s * 0.032, y + 0.02, 0.02);
  } },
  wizard: { over: (pen, { accent, top }) => {
    pen.solid(smoothed([[-0.44, BROW + 0.03], [-0.25, BROW + 0.42], [0.02, top - 0.14], [0.2, top], [0.17, top - 0.2], [0.27, BROW + 0.42], [0.44, BROW + 0.03]], true), accent);
    for (const [x, y, r] of [[-0.12, 0.96, 0.07], [0.12, 1.13, 0.05], [0.02, 1.33, 0.045]] as const) pen.fill(star(x, y, r), "#ffe27a");
    pen.fill(strip(0.44, BROW + 0.04, 0.1), C.gold);
    pen.solid(ellipse(0, BROW + 0.03, 0.68, 0.075), accent);
  } },
  cowboy: { over: (pen, { accent, top }) => {
    pen.solid(smoothed([[-0.38, BROW], [-0.36, top - 0.07], [-0.2, top], [0, top - 0.06], [0.2, top], [0.36, top - 0.07], [0.38, BROW]], true), accent);
    pen.fill(strip(0.385, BROW + 0.05, 0.08), shadowOf(accent, 0.7));
    pen.solid(smoothed([[-0.8, BROW + 0.17], [-0.42, BROW + 0.06], [0, BROW + 0.03], [0.42, BROW + 0.06], [0.8, BROW + 0.17], [0.52, BROW - 0.05], [0, BROW - 0.08], [-0.52, BROW - 0.05]], true), accent);
  } },
  "hard-hat": { over: (pen, { accent, top, turn }) => {
    pen.solid(dome(0.53, BROW + 0.03, top), accent);
    pen.solid([...bent([-0.08 + turn * 0.2, BROW + 0.02], [-0.1 + turn * 0.12, top - 0.05], [-0.05, top + 0.005]), ...bent([0.05, top + 0.005], [0.1 + turn * 0.12, top - 0.05], [0.08 + turn * 0.2, BROW + 0.02])], lighter(accent, 0.2), { ink: 0.014 });
    pen.solid(ellipse(turn * 0.08, BROW + 0.01, 0.62, 0.062), shadowOf(accent, 0.12));
  } },
  party: { over: (pen, { accent, top }) => {
    const cone: Vec2[] = [[-0.29, 0.83], ...bent([-0.29, 0.83], [0, 0.77], [0.29, 0.83]), [0.03, top - 0.08], [-0.03, top - 0.08]];
    pen.solid(cone, accent);
    pen.clipped(cone, () => { for (const y of [0.9, 1.08, 1.26]) pen.line([[-0.4, y - 0.08], [0.4, y + 0.06]], 0.045, C.yellow); });
    pen.solid(ellipse(0, top - 0.07, 0.085, 0.08), C.yellow);
  } },
  halo: { over: (pen, { top }) => { const ring = ellipse(0, top - 0.07, 0.36, 0.075); pen.line(ring, 0.1, INK, true); pen.line(ring, 0.055, "#ffe48a", true); } },
  headphones: { over: (pen, { accent, turn }) => {
    pen.tube(ellipse(0, 0.5, 0.545, 0.53, 0.05, Math.PI - 0.05), 0.07, accent);
    for (const s of SIDES) pen.solid(bean({ x: s * 0.53 - turn * 0.06, y: 0.44, halfWidth: 0.1, halfHeight: 0.17, square: 3, pear: 0 }), shadowOf(accent, 0.3));
  } },
  nightcap: { over: (pen, { accent, top, spot: { side } }) => {
    pen.solid(smoothed([[-side * 0.5, BROW + 0.04], [-side * 0.34, 1.02], [side * 0.08, top], [side * 0.5, top - 0.09], [side * 0.74, 0.98], [side * 0.76, 0.66], [side * 0.67, 0.67], [side * 0.6, 0.9], [side * 0.5, BROW + 0.04]], true), accent);
    pen.solid(ellipse(side * 0.72, 0.6, 0.095, 0.095), WHITE);
    pen.solid(strip(0.55, BROW - 0.03, 0.14), WHITE, { shade: 0.16 });
  } },
  "space-helmet": {
    behind: (pen, { top }) => { const bottom = -0.06; pen.solid(ellipse(0, (top + bottom) / 2, 0.68, (top - bottom) / 2), "#e9edf4"); },
    over: (pen, { accent, top }) => {
      const [middle, high] = [(top - 0.06) / 2, (top + 0.06) / 2];
      pen.line(ellipse(0, middle, 0.63, high - 0.05), 0.13, INK, true);
      pen.line(ellipse(0, middle, 0.63, high - 0.05), 0.08, "#f4f6fa", true);
      pen.fill(ellipse(0, middle, 0.58, high - 0.1), "rgba(170,215,245,0.16)");
      pen.line(ellipse(0, middle, 0.47, high - 0.2, 1.9, 2.7, 12), 0.05, "rgba(255,255,255,0.8)");
      for (const s of SIDES) pen.solid(bean({ x: s * 0.68, y: middle, halfWidth: 0.07, halfHeight: 0.13, square: 4, pear: 0 }), accent);
    },
  },
};

const FACE_WEARS: Record<FaceWear, Part> = {
  none: {},
  glasses: { over: (pen, { spot: { eyes: [a, b], eyeY } }) => {
    for (const x of [a, b]) { pen.fill(ellipse(x, eyeY - 0.01, 0.135, 0.13), "rgba(255,255,255,0.2)"); pen.line(ellipse(x, eyeY - 0.01, 0.135, 0.13), 0.026, INK, true); }
    pen.line([[a + 0.13, eyeY + 0.01], [b - 0.13, eyeY + 0.01]], 0.026);
    pen.line([[a - 0.135, eyeY + 0.01], [Math.max(-0.5, a - 0.33), eyeY + 0.04]], 0.024);
    pen.line([[b + 0.135, eyeY + 0.01], [Math.min(0.5, b + 0.33), eyeY + 0.04]], 0.024);
  } },
  sunglasses: { over: (pen, { spot: { eyes: [a, b], eyeY } }) => {
    pen.line([[Math.max(-0.5, a - 0.33), eyeY + 0.07], [Math.min(0.5, b + 0.33), eyeY + 0.07]], 0.036);
    for (const x of [a, b]) {
      pen.fill(smoothed([[x - 0.15, eyeY + 0.09], [x + 0.15, eyeY + 0.09], [x + 0.12, eyeY - 0.08], [x, eyeY - 0.12], [x - 0.12, eyeY - 0.08]], true), "#1c1626");
      pen.line([[x - 0.07, eyeY + 0.04], [x - 0.02, eyeY - 0.05]], 0.028, "#7d8bb0");
    }
  } },
  eyepatch: { over: (pen, { spot: { eyes: [, x], eyeY }, outline }) => {
    pen.clipped(outline, () => pen.line([[x - 0.75, eyeY + 0.36], [x + 0.6, eyeY - 0.16]], 0.034, "#1c1626"));
    pen.fill(smoothed([[x - 0.12, eyeY + 0.08], [x + 0.12, eyeY + 0.06], [x + 0.09, eyeY - 0.09], [x, eyeY - 0.12], [x - 0.1, eyeY - 0.08]], true), "#1c1626");
  } },
  beard: { on: (pen, { hair, turn, spot: { mouth: [x, y] } }) => {
    const side = (s: -1 | 1, d: number) => s * d + turn * 0.12;
    pen.solid(smoothed([[side(-1, 0.47), 0.42], [side(-1, 0.33), 0.33], [x - 0.13, y + 0.085], [x, y + 0.07], [x + 0.13, y + 0.085], [side(1, 0.33), 0.33], [side(1, 0.47), 0.42], [side(1, 0.4), 0.1], [side(1, 0.2), -0.1], [x, -0.17], [side(-1, 0.2), -0.1], [side(-1, 0.4), 0.1]], true), hair, { ink: 0.028 });
    pen.fill(ellipse(x, y, 0.13, 0.05), mix(hair, "#e8b9a0", 0.55));
  } },
  moustache: { over: (pen, { hair, spot: { mouth: [x, y] } }) => {
    for (const s of SIDES) pen.solid(smoothed([[x, y + 0.095], [x + s * 0.1, y + 0.105], [x + s * 0.23, y + 0.035], [x + s * 0.12, y + 0.045], [x, y + 0.055]], true), hair, { ink: 0.012, shade: 0.2 });
  } },
  mask: { over: (pen, { accent, outline, spot: { mouth: [x, y] } }) => pen.clipped(outline, () => {
    pen.solid(smoothed([[-0.6, 0.42], [x, y + 0.13], [0.6, 0.42], [0.6, -0.1], [-0.6, -0.1]], true), accent, { ink: 0.022, shade: 0.24 });
    for (const d of [0.02, -0.08]) pen.line(bent([x - 0.24, y + d + 0.02], [x, y + d - 0.03], [x + 0.24, y + d + 0.02]), 0.014, shadowOf(accent, 0.5));
  }) },
};

/** Where each tall thing on a head ends, in head widths above the chin. */
const HAT_TOPS: Partial<Record<Hat, number>> = { cap: 1.17, beanie: 1.4, chef: 1.46, "top-hat": 1.52, crown: 1.2, pirate: 1.26, wizard: 1.78, cowboy: 1.26, "hard-hat": 1.15, party: 1.56, halo: 1.24, headphones: 1.08, nightcap: 1.3, "space-helmet": 1.17 };
const HAIR_TOPS: Partial<Record<Hair, number>> = { short: 1, ponytail: 1, messy: 1.24, long: 1.02, bob: 1, bun: 1.24, curly: 1.2, mohawk: 1.28 };
const EAR_TOPS: Partial<Record<Species, number>> = { cat: 1.28, fox: 1.32, rabbit: 1.66, bear: 1.02, mouse: 1.08, pig: 1.16, cow: 1.2, bird: 1.2, frog: 1.02, shark: 1.34, dinosaur: 1.2, robot: 1.26, alien: 1.34, monster: 1.26 };
export const headTop = ({ hat, hair, species }: Character) => Math.max(HEAD_RATIO, HAT_TOPS[hat] ?? 0, EAR_TOPS[species] ?? 0, HAIR_TOPS[hair] ?? 0);

/** These leave the top of the hair in view. */
const OPEN_HATS: ReadonlySet<Hat> = new Set(["none", "halo", "headphones", "space-helmet"]);
/** Whatever sticks out of a head lags behind it, more at its ends. */
const trailing = ([across, up]: Vec2): Warp => ([x, y]) => {
  const loose = Math.min(1.3, Math.abs(y - 0.72) * 1.7) ** 1.4;
  return [x + across * loose, y + up * loose];
};
const perked = (perk: number, ears: "upright" | "flaps"): Warp => {
  const lift = ears === "flaps" ? Math.max(0, perk) * 0.9 + Math.min(0, perk) * 0.06 : Math.min(0, perk) * 1.15 + Math.max(0, perk) * 0.12;
  return (point) => { const s = Math.sign(point[0]); return s ? swung([s * 0.3, 0.8], lift * s)(point) : point; };
};
interface HeadView { readonly character: Character; readonly nuance: Nuance; readonly expression: Expression; readonly turn: number; readonly pitch: number; readonly side: -1 | 1; readonly fromBehind: boolean }
export const drawHead = (pen: Pen, { character, nuance, expression, turn, pitch, side, fromBehind }: HeadView) => {
  const skull = SKULLS[character.species];
  const skin = skinTone(character.skin, character.species);
  const outline = bean({ x: 0, y: MIDDLE, halfWidth: 0.5, halfHeight: MIDDLE, square: 2.12, pear: 0.02, ...skull.shape });
  const spot = faceSpot(turn, pitch, side, skull.eyes);
  const head: Head = { skin, hair: C[character.hairColor], accent: C[character.accent], outline, spot, turn, fromBehind, top: HAT_TOPS[character.hat] ?? 0, hatted: !OPEN_HATS.has(character.hat) };
  const [hair, hat, wear] = [HAIRSTYLES[character.hair], HATS[character.hat], FACE_WEARS[character.face]];
  // Under a hat, ears and horns peek out below the brim instead of growing through it.
  const anatomy: Head = { ...head, top: Math.min(head.hatted ? 1.12 : Infinity, EAR_TOPS[character.species] ?? 0) };
  const locks: Head = { ...head, top: HAIR_TOPS[character.hair] ?? 0 };

  const { ears } = skull.part;
  const loosely = (draw: () => void) => pen.warped(trailing(nuance.drag), draw);
  const withEars = (draw: () => void) => loosely(() => (ears ? pen.warped(perked(nuance.perk, ears), draw) : draw()));

  hat.behind?.(pen, head);
  if (!fromBehind) { loosely(() => hair.behind?.(pen, locks)); withEars(() => skull.part.behind?.(pen, anatomy)); }
  pen.solid(outline, skin, { shade: 0.2 });
  if (fromBehind) {
    withEars(() => skull.part.behind?.(pen, anatomy));
    loosely(() => { hair.on?.(pen, locks); hair.behind?.(pen, locks); });
  } else {
    skull.part.on?.(pen, anatomy);
    loosely(() => hair.on?.(pen, locks));
    wear.on?.(pen, head);
    const faceColor = character.species === "monkey" || character.species === "robot" ? WHITE : skin;
    drawFace(pen, { nuance, expression, skin: faceColor, ink: lineOnSkin(faceColor), spot, outline });
    if (ears === "flaps") withEars(() => skull.part.over?.(pen, anatomy));
    else skull.part.over?.(pen, anatomy);
    wear.over?.(pen, head);
  }
  loosely(() => hat.over?.(pen, head));
};
