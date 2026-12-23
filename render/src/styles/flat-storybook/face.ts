/** Faces: big eyes under heavy lids, brows that do most of the talking, and one mouth for every feeling. Measured in head heights, from the chin up. */
import { clamp, lerp, type Vec2 } from "../../geometry.ts";
import type { Expression } from "../../pose.ts";
import type { Mood } from "../../story-spec.ts";
import { band, cornered, curve, drawn, open, oval, type Brush, type Outline } from "./brush.ts";
import { brightness, mixed } from "./tones.ts";

const INK = "#2b1628";
const WHITE = "#fffaf0";
const THROAT = "#571628";
const TONGUE = "#ee6c5b";
const TEAR = "#9fdcf0";

/** Where a feature sits once the head has turned: `k` is how wide it still looks, and nothing at all from behind. */
export interface Seat { readonly x: number; readonly y: number; readonly k: number }
export interface Features { readonly eyes: Vec2; readonly mouth: number; readonly brows: number; readonly size: number }
export const FEATURES: Features = { eyes: [0.205, 0.475], mouth: 0.17, brows: 0.715, size: 1 };

/** How a mood holds its eyes, in eye heights: `lid` comes down from above, `cheek` up from below, and `slant` lowers the inner corner, or the outer one when negative. */
interface Look { readonly lid: number; readonly cheek: number; readonly slant: number; readonly pupil: number; readonly wide: number; readonly shut: "joy" | "rest" | "squeeze"; readonly blush: number }
const LOOKS: Record<Mood, Look> = {
  happy: { lid: 0.04, cheek: 0.16, slant: 0, pupil: 1.05, wide: 1, shut: "joy", blush: 1 },
  calm: { lid: 0.14, cheek: 0, slant: 0, pupil: 1, wide: 0.98, shut: "rest", blush: 0.7 },
  delighted: { lid: 0, cheek: 0.2, slant: 0, pupil: 1.25, wide: 1.1, shut: "joy", blush: 1.3 },
  proud: { lid: 0.08, cheek: 0.16, slant: -0.1, pupil: 0.95, wide: 1, shut: "joy", blush: 1 },
  sly: { lid: 0.12, cheek: 0.18, slant: 0.2, pupil: 0.92, wide: 1.02, shut: "rest", blush: 0.6 },
  shocked: { lid: 0, cheek: 0, slant: 0, pupil: 0.62, wide: 1.16, shut: "squeeze", blush: 0.4 },
  worried: { lid: 0.08, cheek: 0, slant: -0.26, pupil: 0.9, wide: 1.02, shut: "rest", blush: 0.6 },
  scared: { lid: 0, cheek: 0, slant: -0.06, pupil: 0.52, wide: 1.13, shut: "squeeze", blush: 0 },
  sad: { lid: 0.1, cheek: 0, slant: -0.4, pupil: 1.12, wide: 1, shut: "rest", blush: 0.7 },
  angry: { lid: 0.08, cheek: 0.12, slant: 0.46, pupil: 0.8, wide: 1, shut: "squeeze", blush: 1.2 },
  tired: { lid: 0.1, cheek: 0.05, slant: -0.12, pupil: 0.92, wide: 0.98, shut: "rest", blush: 0.4 },
};
const EYE = [0.128, 0.142] as const;
const SHUT = 0.16;
const ROUND = 28;

export interface Wearer {
  readonly expression: Expression; readonly mood: Mood; readonly brows: string; readonly skin: string;
  readonly features: Features; readonly seat: (x: number, y: number) => Seat;
  readonly hides: { readonly brows: boolean; readonly mouth: boolean };
}

const shutEye = ({ line }: Brush, { x, y, k }: Seat, side: number, shut: Look["shut"], size: number, ink: string) => {
  const half = 0.115 * k * size;
  if (shut === "squeeze") return line(open([[x + side * half, y + 0.05 * size], [x - side * half * 0.8, y - 0.005], [x + side * half, y - 0.055 * size]]), 0.036 * size, ink);
  const bow = (shut === "joy" ? 0.12 : -0.085) * size;
  line(open(curve([x - half, y - 0.02], [x, y + bow - 0.01], [x + half, y - 0.02])), 0.036 * size, ink);
};
const eye = (brush: Brush, seat: Seat, side: number, { expression: { eyeOpen, gaze }, mood, skin }: Wearer, size: number, ink: string) => {
  const look = LOOKS[mood];
  if (eyeOpen < SHUT) return shutEye(brush, seat, side, look.shut, size, ink);
  const { x, y, k } = seat;
  const [rx, ry] = [EYE[0] * look.wide * k * size, EYE[1] * look.wide * Math.max(1, eyeOpen) * size];
  const drop = look.lid + (mood === "sly" && side > 0 ? 0.14 : 0) + (1 - Math.min(1, eyeOpen)) * 0.45;
  const lidAt = (px: number) => y + ry - 2 * ry * (drop + (Math.abs(look.slant) * (1 - Math.sign(look.slant) * clamp((side * (px - x)) / rx, -1, 1))) / 2);
  const cheekAt = (px: number) => y - ry + 2 * ry * look.cheek * (1 - 0.35 * ((px - x) / rx) ** 2);
  const shaped: Vec2[] = Array.from({ length: ROUND }, (_, i) => { const a = (i / ROUND) * Math.PI * 2; const [px, py] = [x + Math.cos(a) * rx, y + Math.sin(a) * ry]; return [px, Math.max(cheekAt(px), Math.min(Math.max(lidAt(px), cheekAt(px) + 0.012), py))]; });
  const white = cornered(shaped);
  brush.fill(oval(x, y, rx * 1.12, ry * 1.09), mixed(skin, INK, 0.09));
  brush.fill(white, WHITE);
  const pupil = 0.062 * look.pupil * size;
  const [px, py] = [x + clamp(gaze[0], -1, 1) * Math.max(0, rx - pupil * 0.9) * 0.82, lerp(y, (lidAt(x) + cheekAt(x)) / 2, 0.75) + clamp(gaze[1], -1, 1) * (ry - pupil) * 0.5];
  brush.inside(white, () => {
    brush.fill(oval(px, py, pupil * (0.5 + 0.5 * k), pupil * 1.18), INK);
    brush.fill(oval(px + pupil * 0.34, py + pupil * 0.42, pupil * 0.34), WHITE);
    if (look.pupil > 1.1) brush.fill(oval(px - pupil * 0.4, py - pupil * 0.5, pupil * 0.2), WHITE);
  });
  brush.line(white, 0.016 * size, ink);
  const upper = shaped.slice(0, ROUND / 2 + 1);
  brush.line(open(upper), 0.034 * size, ink);
};

const BROW_WEIGHT: Partial<Record<Mood, number>> = { angry: 0.044, proud: 0.036, scared: 0.026, sad: 0.028, worried: 0.029 };
const brow = (brush: Brush, { x, y, k }: Seat, side: number, { expression: { browRaise, browTilt }, mood, brows }: Wearer, size: number) => {
  const cocked = mood === "sly" ? side * -0.05 : 0;
  const [half, lift, tilt] = [0.125 * k * size, (browRaise * 0.055 + cocked) * size, browTilt * 0.05 * size];
  const weight = (BROW_WEIGHT[mood] ?? 0.033) * size;
  const line = curve([x - side * half, y + lift + tilt], [x + side * half * 0.15, y + lift + 0.045 * size], [x + side * half, y + lift - tilt * 0.8 - 0.015]);
  brush.fill(band(line, (at) => weight * (0.55 + 0.45 * Math.sin(Math.PI * Math.min(1, at + 0.25)))), brows);
};

const bowl = (x: number, y: number, half: number, depth: number, smile: number): Outline => [...curve([x - half, y + smile], [x, y + smile * 0.2], [x + half, y + smile], 8), ...curve([x + half * 0.98, y + smile * 0.8], [x + half * 0.7, y - depth * 1.5], [x, y - depth], 8), ...curve([x, y - depth], [x - half * 0.7, y - depth * 1.5], [x - half * 0.98, y + smile * 0.8], 8)];
const agape = (brush: Brush, outline: Outline, { teeth, tongue }: { readonly teeth?: Outline; readonly tongue: readonly [x: number, y: number, rx: number, ry: number] }, size: number, ink: string) => {
  const path = cornered(outline, 0.02 * size);
  brush.fill(path, THROAT);
  brush.inside(path, () => { brush.fill(oval(...tongue), TONGUE); if (teeth) brush.fill(cornered(teeth), WHITE); });
  brush.line(path, 0.022 * size, ink);
};
const mouth = (brush: Brush, { x, y, k }: Seat, { expression: { mouth: shape, mouthOpen }, mood }: Wearer, size: number, ink: string) => {
  const w = k * size;
  const stroke = (points: Outline, weight = 0.03) => brush.line(open(points), weight * size, ink);
  const wide = clamp(mouthOpen);
  if (shape === "round" && (wide > 0.05 || mood === "shocked")) {
    const [rx, ry] = [(0.062 + 0.02 * wide) * w, (0.082 + 0.05 * wide) * size];
    return agape(brush, Array.from({ length: 20 }, (_, i) => { const a = (i / 20) * Math.PI * 2; return [x + Math.cos(a) * rx, y - 0.01 + Math.sin(a) * ry]; }), { tongue: [x, y - ry * 0.85, rx * 0.8, ry * 0.45] }, size, ink);
  }
  if (shape === "round") return brush.fill(oval(x, y, 0.036 * w, 0.042 * size), THROAT);
  if (shape === "grin" || (shape === "smile" && wide > 0.05)) {
    const [half, depth] = [(shape === "grin" ? 0.185 : 0.13) * w, (shape === "grin" ? 0.085 + 0.06 * wide : 0.03 + 0.09 * wide) * size];
    const smile = 0.045 * size;
    const top = y + 0.012 * size;
    return agape(brush, bowl(x, top, half, depth, smile), {
      tongue: [x, top - depth, half * 0.55, depth * 0.45],
      teeth: shape === "grin" || wide > 0.5 ? [...curve([x - half, top + smile], [x, top + smile * 0.2], [x + half, top + smile], 8), ...curve([x + half * 0.86, top - 0.012], [x, top + smile * 0.2 - 0.05 * size], [x - half * 0.86, top - 0.012], 8)] : undefined,
    }, size, ink);
  }
  if (shape === "frown" && (wide > 0.05 || mood === "scared" || mood === "angry")) {
    if (mood === "scared" || mood === "angry") {
      const [half, tall] = [(mood === "scared" ? 0.15 : 0.13) * w, (0.045 + 0.05 * wide) * size];
      const outline: Outline = [...curve([x - half, y - tall * 0.9], [x, y + tall * 1.9], [x + half, y - tall * 0.9], 8), ...curve([x + half, y - tall], [x, y - tall * (mood === "scared" ? 0.2 : 0.4)], [x - half, y - tall], 8)];
      const path = cornered(outline, 0.012);
      brush.fill(path, wide > 0.4 ? THROAT : WHITE);
      brush.inside(path, () => {
        if (wide > 0.4) return brush.fill(cornered([[x - half, y + tall], [x + half, y + tall], [x + half, y + tall * 0.2], [x - half, y + tall * 0.2]]), WHITE);
        stroke([[x - half, y - tall * 0.12], [x + half, y - tall * 0.12]], 0.014);
        for (const at of [-0.5, 0, 0.5]) stroke([[x + at * half, y - tall], [x + at * half, y + tall]], 0.012);
      });
      return brush.line(path, 0.024 * size, ink);
    }
    const [half, depth] = [0.1 * w, (0.03 + 0.07 * wide) * size];
    return agape(brush, [...curve([x - half, y - depth], [x, y + depth * 1.6], [x + half, y - depth], 8), ...curve([x + half, y - depth * 1.1], [x, y - depth * 0.7], [x - half, y - depth * 1.1], 8)], { tongue: [x, y - depth, half * 0.6, depth * 0.5] }, size, ink);
  }
  if (shape === "flat") {
    if (wide > 0.05) return agape(brush, bowl(x, y, 0.09 * w, (0.02 + 0.07 * wide) * size, 0.01), { tongue: [x, y - (0.02 + 0.07 * wide) * size, 0.05 * w, 0.03 * size] }, size, ink);
    return stroke(mood === "tired" ? curve([x - 0.07 * w, y - 0.012], [x, y + 0.03], [x + 0.075 * w, y - 0.02]) : [[x - 0.085 * w, y], [x + 0.085 * w, y + 0.006]]);
  }
  if (shape === "frown") {
    if (mood === "worried") return stroke(Array.from({ length: 13 }, (_, i): Vec2 => [x + (i / 12 - 0.5) * 0.22 * w, y + Math.sin((i / 12) * Math.PI * 3) * 0.018 * size]));
    stroke(curve([x - 0.105 * w, y - 0.045 * size], [x, y + 0.075 * size], [x + 0.105 * w, y - 0.045 * size]));
    return stroke(curve([x - 0.035 * w, y - 0.07 * size], [x, y - 0.085 * size], [x + 0.035 * w, y - 0.07 * size], 4), 0.014);
  }
  if (mood === "sly") { stroke(curve([x - 0.1 * w, y - 0.012], [x + 0.03 * w, y - 0.06 * size], [x + 0.145 * w, y + 0.06 * size])); return stroke(curve([x + 0.12 * w, y + 0.08 * size], [x + 0.16 * w, y + 0.06 * size], [x + 0.165 * w, y + 0.03 * size], 4), 0.02); }
  stroke(curve([x - 0.125 * w, y + 0.03 * size], [x, y - (mood === "proud" ? 0.045 : 0.075) * size], [x + 0.125 * w, y + 0.03 * size]));
  for (const side of [-1, 1]) stroke(curve([x + side * 0.115 * w, y + 0.045 * size], [x + side * 0.145 * w, y + 0.04 * size], [x + side * 0.145 * w, y + 0.015 * size], 4), 0.018);
};

const drop = (x: number, y: number, size: number) => drawn((path) => { path.moveTo(x, y + size * 2.2); path.bezierCurveTo(x + size * 0.4, y + size * 1.1, x + size, y + size * 0.6, x + size, y); path.bezierCurveTo(x + size, y - size * 1.3, x - size, y - size * 1.3, x - size, y); path.bezierCurveTo(x - size, y + size * 0.6, x - size * 0.4, y + size * 1.1, x, y + size * 2.2); path.closePath(); });
const DROPS: Partial<Record<Mood, readonly (readonly [x: number, y: number, size: number])[]>> = { sad: [[-0.245, 0.27, 0.034]], scared: [[0.39, 0.7, 0.036], [-0.4, 0.62, 0.028]], worried: [[0.385, 0.68, 0.034]] };

const VISIBLE = 0.12;
/** Skin darker than this hides ink, so its features are drawn in something paler than itself. */
const DARK_SKIN = 62;
export const drawFace = (brush: Brush, wearer: Wearer) => {
  const { features: { eyes, mouth: mouthY, brows: browY, size }, seat, mood, skin, hides } = wearer;
  const ink = brightness(skin) < DARK_SKIN ? mixed(skin, "#fff0d8", 0.55) : INK;
  const blush = LOOKS[mood].blush;
  const sides = [-1, 1] as const;
  if (blush) for (const side of sides) { const { x, y, k } = seat(side * 0.29 * size, eyes[1] - 0.185 * size); if (k > VISIBLE) brush.fill(oval(x, y, 0.068 * k * blush ** 0.5 * size, 0.04 * blush ** 0.5 * size), mixed(skin, "#ee5c55", 0.36)); }
  for (const side of sides) {
    const at = seat(side * eyes[0], eyes[1]);
    if (at.k > VISIBLE) eye(brush, at, side, wearer, size, ink);
    const above = seat(side * eyes[0] * 1.02, browY);
    if (above.k > VISIBLE && !hides.brows) brow(brush, above, side, wearer, size);
  }
  const at = seat(0, mouthY);
  if (at.k > VISIBLE && !hides.mouth) mouth(brush, at, wearer, size, ink);
  for (const [x, y, wide] of DROPS[mood] ?? []) { const place = seat(x, y); if (place.k > VISIBLE) brush.mass([{ path: drop(place.x, place.y, wide * size), color: TEAR }], 0.5); }
};
