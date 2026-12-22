/** Cut-paper replacement faces: every mood has its own eyes, brows and mouths, glued on by hand and swapped whole. */
import type { Vec2 } from "../../geometry.ts";
import { clamp, lerp, noise } from "../../geometry.ts";
import { PALETTE as P } from "../../palette.ts";
import type { Expression } from "../../pose.ts";
import type { Mood } from "../../story-spec.ts";
import { ellipse, type DecalShape } from "./solids.ts";

const TEAR = "#8fd0ee";
const LIPS = "#7a2b35";
/** Eyes and teeth stay readable in the dark. */
const BRIGHT = 0.35;

/** A strip of paper cut along a path, narrowing towards both ends. */
const strip = (path: readonly Vec2[], thickness: number, color: string): DecalShape => {
  const edge = (side: 1 | -1) => path.map(([x, y], i): Vec2 => {
    const [before, after] = [path[Math.max(0, i - 1)]!, path[Math.min(path.length - 1, i + 1)]!];
    const [dx, dy] = [after[0] - before[0], after[1] - before[1]];
    const along = i / (path.length - 1);
    const half = ((thickness / 2) * (0.45 + 0.55 * Math.sin(Math.PI * along)) * side) / (Math.hypot(dx, dy) || 1);
    return [x - dy * half, y + dx * half];
  });
  return { points: [...edge(-1), ...edge(1).reverse()], color };
};
const curve = (from: number, to: number, height: (k: number) => number, steps = 10): Vec2[] =>
  Array.from({ length: steps + 1 }, (_, i) => [lerp(from, to, i / steps), height(i / steps)]);

/** How a mood cuts its eyes. Lids are measured in eye heights: `lid` covers the top, `cheek` the bottom, `slant` drops the inner corner, or the outer one when negative. */
interface EyeCut { readonly lid: number; readonly slant: number; readonly cheek: number; readonly pupil: number; readonly wide: number; readonly closed: "joy" | "rest" | "squeeze" }
const EYES: Record<Mood, EyeCut> = {
  happy: { lid: 0, slant: 0, cheek: 0.2, pupil: 1.05, wide: 1, closed: "joy" },
  calm: { lid: 0.06, slant: 0, cheek: 0, pupil: 0.95, wide: 1, closed: "rest" },
  delighted: { lid: 0, slant: 0, cheek: 0.26, pupil: 1.3, wide: 1.1, closed: "joy" },
  proud: { lid: 0.05, slant: -0.1, cheek: 0.16, pupil: 0.95, wide: 1.04, closed: "joy" },
  sly: { lid: 0.06, slant: 0.2, cheek: 0.2, pupil: 0.9, wide: 1.06, closed: "rest" },
  shocked: { lid: 0, slant: 0, cheek: 0, pupil: 0.55, wide: 1.16, closed: "squeeze" },
  worried: { lid: 0.06, slant: -0.28, cheek: 0, pupil: 0.86, wide: 1, closed: "rest" },
  scared: { lid: 0, slant: 0, cheek: 0, pupil: 0.42, wide: 1.12, closed: "squeeze" },
  sad: { lid: 0.06, slant: -0.42, cheek: 0, pupil: 1.15, wide: 1, closed: "rest" },
  angry: { lid: 0.06, slant: 0.5, cheek: 0.14, pupil: 0.72, wide: 1.02, closed: "squeeze" },
  tired: { lid: 0.02, slant: -0.12, cheek: 0, pupil: 0.9, wide: 1, closed: "rest" },
};
const EYE = { x: 0.168, y: 0.035, rx: 0.09, ry: 0.104 };
const SHUT = 0.15;

const closedEye = (side: -1 | 1, cut: EyeCut["closed"]): DecalShape[] => {
  const x = side * EYE.x;
  switch (cut) {
    case "joy": return [strip(curve(x - 0.085, x + 0.085, (k) => EYE.y - 0.035 + Math.sin(Math.PI * k) * 0.075), 0.034, P.ink)];
    case "rest": return [strip(curve(x - 0.08, x + 0.08, (k) => EYE.y - Math.sin(Math.PI * k) * 0.045), 0.03, P.ink)];
    case "squeeze": return [0.05, -0.05].map((dy) => strip([[x + side * 0.075, EYE.y + dy], [x - side * 0.065, EYE.y]], 0.034, P.ink));
  }
};
const openEye = (side: -1 | 1, { eyeOpen, gaze }: Expression, mood: Mood): DecalShape[] => {
  const cut = EYES[mood];
  const narrowed = mood === "sly" && side > 0 ? 0.12 : 0;
  const x = side * EYE.x;
  const [rx, ry] = [EYE.rx * cut.wide, EYE.ry * cut.wide * Math.max(1, eyeOpen)];
  const drop = cut.lid + narrowed + (1 - Math.min(1, eyeOpen)) * 0.75;
  const top = (px: number) => {
    const outward = clamp((side * (px - x)) / rx, -1, 1);
    return EYE.y + ry - 2 * ry * (drop + (Math.abs(cut.slant) * (1 - Math.sign(cut.slant) * outward)) / 2);
  };
  const bottom = EYE.y - ry + 2 * ry * cut.cheek;
  const between = (points: readonly Vec2[]) => points.map(([px, py]): Vec2 => [px, Math.max(bottom, Math.min(Math.max(top(px), bottom + 0.012), py))]);
  const pupil = 0.05 * cut.pupil;
  const middle = Math.max(bottom, Math.min(EYE.y + ry, top(x)));
  const [px, py] = [x + gaze[0] * (rx - pupil) * 0.8, lerp(EYE.y, (bottom + middle) / 2, 0.6) + gaze[1] * (ry - pupil) * 0.55];
  const lidded = drop + Math.abs(cut.slant) > 0.1;
  const lidWidth = rx * Math.min(1.04, Math.sqrt(Math.max(0, 1 - ((top(x) - EYE.y) / ry) ** 2)) + 0.12);
  return [
    { points: between(ellipse(x, EYE.y, rx, ry, 22)), color: P.cream, glow: BRIGHT, raised: true },
    { points: between(ellipse(px, py, pupil, pupil * 1.16, 16)), color: P.ink },
    ...(cut.pupil > 0.6 ? [{ points: between(ellipse(px + 0.017, py + 0.022, 0.015 * cut.pupil, 0.015 * cut.pupil, 8)), color: P.cream, glow: BRIGHT }] : []),
    ...(cut.pupil > 1.2 ? [{ points: between(ellipse(px - 0.02, py - 0.022, 0.009, 0.009, 7)), color: P.cream, glow: BRIGHT }] : []),
    ...(lidded ? [strip(curve(x - lidWidth, x + lidWidth, (k) => top(x + (k * 2 - 1) * lidWidth), 6), 0.028, P.ink)] : []),
    ...(mood === "tired" ? [strip(curve(x - 0.055, x + 0.055, (k) => EYE.y - ry - 0.018 - Math.sin(Math.PI * k) * 0.018, 6), 0.014, P.violet)] : []),
  ];
};

const BROW_THICKNESS: Partial<Record<Mood, number>> = { angry: 0.058, proud: 0.046, scared: 0.032, sad: 0.034 };
const brow = (side: -1 | 1, { browRaise, browTilt }: Expression, mood: Mood, color: string): DecalShape => {
  const cocked = mood === "sly" ? side * -0.035 : 0;
  const y = 0.196 + browRaise * 0.05 + cocked;
  const inner = browTilt * 0.032;
  const arch = mood === "angry" ? 0.004 : 0.022;
  const from = side * 0.262;
  const to = side * 0.082;
  return { ...strip(curve(from, to, (k) => y + lerp(-inner, inner, k) + Math.sin(Math.PI * k) * arch, 6), BROW_THICKNESS[mood] ?? 0.04, color), raised: true };
};

const MOUTH_Y = -0.17;
const bowl = (width: number, height: number, y = MOUTH_Y + 0.03): Vec2[] => ellipse(0, y, width, height, 16, Math.PI, Math.PI * 2);
const dome = (width: number, height: number, y = MOUTH_Y - 0.05): Vec2[] => ellipse(0, y, width, height, 16, 0, Math.PI);
const ribbon = (width: number, height: (k: number) => number, thickness = 0.032) => strip(curve(-width, width, height), thickness, P.ink);
const teethIn = (width: number, top: number, height: number): DecalShape => ({ points: [[-width, top], [-width * 0.9, top - height], [width * 0.9, top - height], [width, top]], color: P.cream, glow: BRIGHT });

/** Mouths are cut for a few openings only, so talking swaps pieces instead of stretching one. */
const OPENINGS = [0, 0.3, 0.6, 1] as const;
const cutFor = (opening: number) => (opening <= 0.05 ? 0 : OPENINGS.find((o) => o >= opening - 0.12) ?? 1);
const speaking = (opening: number, { mouth }: Expression, mood: Mood): DecalShape[] => {
  if (mouth === "round") return [{ points: ellipse(0, MOUTH_Y, 0.045 + opening * 0.03, 0.05 + opening * 0.075), color: P.ink }, { points: ellipse(0, MOUTH_Y - 0.03 - opening * 0.04, 0.032, 0.02 + opening * 0.015, 10), color: LIPS }];
  const h = 0.035 + opening * 0.12;
  if (mouth === "frown") {
    const w = mood === "angry" ? 0.13 : 0.1;
    const base = MOUTH_Y - 0.03 - h * 0.45;
    return [{ points: dome(w, h, base), color: P.ink }, mood === "angry" ? teethIn(w * 0.6, base + h * 0.72, h * 0.24) : { points: ellipse(0, base + h * 0.16, w * 0.5, h * 0.16, 10), color: P.coral }];
  }
  const w = mouth === "grin" ? 0.17 : opening > 0.8 ? 0.12 : 0.1;
  return [{ points: bowl(w, h), color: P.ink }, ...(mouth === "grin" || opening > 0.8 ? [teethIn(w * 0.82, MOUTH_Y + 0.026, h * 0.22)] : []), { points: ellipse(0, MOUTH_Y + 0.03 - h * 0.74, w * 0.5, h * 0.22, 10), color: P.coral }];
};
const resting = ({ mouth }: Expression, mood: Mood): DecalShape[] => {
  switch (mouth) {
    case "round": return [{ points: ellipse(0, MOUTH_Y, mood === "shocked" ? 0.066 : 0.042, mood === "shocked" ? 0.092 : 0.048), color: P.ink }];
    case "grin": return [{ points: bowl(0.18, 0.14, MOUTH_Y + 0.055), color: P.ink }, teethIn(0.155, MOUTH_Y + 0.05, 0.04), { points: ellipse(0, MOUTH_Y - 0.055, 0.08, 0.026, 10), color: P.coral }];
    case "flat": return [mood === "tired" ? ribbon(0.07, (k) => MOUTH_Y - 0.012 + k * 0.024, 0.026) : ribbon(0.09, () => MOUTH_Y)];
    case "smile": return mood === "sly" ? [ribbon(0.12, (k) => MOUTH_Y - 0.02 + k * k * 0.085), strip([[0.1, MOUTH_Y + 0.085], [0.15, MOUTH_Y + 0.05]], 0.024, P.ink)]
      : mood === "proud" ? [ribbon(0.09, (k) => MOUTH_Y - Math.sin(Math.PI * k) * 0.035), ...[-1, 1].map((side) => strip([[side * 0.095, MOUTH_Y + 0.025], [side * 0.115, MOUTH_Y - 0.02]], 0.024, P.ink))]
      : [ribbon(0.125, (k) => MOUTH_Y + 0.025 - Math.sin(Math.PI * k) * 0.075, 0.034)];
    case "frown": switch (mood) {
      case "scared": return [{ points: ellipse(0, MOUTH_Y, 0.135, 0.058, 16), color: P.ink }, { points: ellipse(0, MOUTH_Y, 0.118, 0.041, 16), color: P.cream, glow: BRIGHT }, ribbon(0.112, (k) => MOUTH_Y + Math.sin(k * Math.PI * 6) * 0.013, 0.016)];
      case "worried": return [ribbon(0.11, (k) => MOUTH_Y + Math.sin(k * Math.PI * 3.4) * 0.02)];
      case "angry": return [ribbon(0.1, (k) => MOUTH_Y - 0.03 + Math.sin(Math.PI * k) * 0.034, 0.042)];
      default: return [ribbon(0.1, (k) => MOUTH_Y - 0.045 + Math.sin(Math.PI * k) * 0.07), strip(curve(-0.03, 0.03, (k) => MOUTH_Y - 0.072 - Math.sin(Math.PI * k) * 0.008, 4), 0.016, P.ink)];
    }
  }
};

const drop = (x: number, y: number, size: number): DecalShape => ({ points: [[x, y + size * 1.7], ...ellipse(x, y, size, size, 10, Math.PI * 0.86, Math.PI * 2.14)], color: TEAR, glow: BRIGHT, raised: true });
const EXTRAS: Partial<Record<Mood, readonly DecalShape[]>> = { sad: [drop(-0.215, -0.13, 0.03)], scared: [drop(0.315, 0.15, 0.034), drop(-0.325, 0.09, 0.024)], worried: [drop(0.32, 0.16, 0.03)] };

const CHEEKS: Record<Mood, number> = { happy: 1, calm: 0.7, delighted: 1.3, proud: 1.1, sly: 0.7, shocked: 0, worried: 0.6, scared: 0, sad: 0.7, angry: 1.25, tired: 0.5 };
const cheeks = (mood: Mood, color: string): DecalShape[] => (CHEEKS[mood] ? ([-1, 1] as const).map((side) => ({ points: ellipse(side * 0.29, mood === "delighted" ? -0.075 : -0.105, 0.052 * CHEEKS[mood], 0.034 * CHEEKS[mood], 12), color })) : []);

/** How far a freshly swapped face is from lying flat: 1 as it goes on, 0 once it is pressed down. */
export const swapLift = (sinceSwap: number) => (sinceSwap < 0 ? 0 : clamp(1 - sinceSwap / 0.16));
interface Wearer {
  readonly mood: Mood; readonly seed: number; readonly brows: string; readonly blush: string; readonly lift: number;
  /** Colour of the edge ink is given on dark paper. */
  readonly edge?: string;
}
export const faceShapes = (expression: Expression, { mood, seed, brows, blush, lift, edge }: Wearer): DecalShape[] => {
  const opening = cutFor(expression.mouthOpen);
  const pieces = [
    ...cheeks(mood, blush),
    ...([-1, 1] as const).flatMap((side) => (expression.eyeOpen < SHUT ? closedEye(side, EYES[mood].closed) : openEye(side, expression, mood))),
    ...([-1, 1] as const).map((side) => brow(side, expression, mood, brows)),
    ...(opening ? speaking(opening, expression, mood) : resting(expression, mood)),
    ...(EXTRAS[mood] ?? []),
  ];
  const slip = (n: number) => noise(seed * 7.3 + mood.length * 3.1 + mood.charCodeAt(0) + n) - 0.5;
  const angle = slip(1) * (0.05 + lift * 0.22);
  const size = 1 + lift * 0.12;
  const [c, s] = [Math.cos(angle) * size, Math.sin(angle) * size];
  return pieces.map((piece) => ({ ...piece, edge: piece.color === P.ink || piece.color === brows ? edge : undefined, points: piece.points.map(([x, y]): Vec2 => [x * c - y * s + slip(2) * 0.016, x * s + y * c + slip(3) * 0.012 + lift * 0.02]) }));
};
