/** Faces made of a few ink lines. A feeling is a list of numbers, so one can slide into another. Its starting values are ported from cartoon-3d-short (MIT), see THIRD_PARTY_NOTICES.md. */
import { clamp, lerp, smooth, type Vec2 } from "../../geometry.ts";
import type { Expression } from "../../pose.ts";
import type { Mood } from "../../story-spec.ts";
import type { Nuance } from "./nuance.ts";
import { bent, brightness, ellipse, INK, mix, type Pen } from "./pen.ts";

/** Heights are measured in head widths, from the chin up. */
export interface FaceSpot { readonly eyes: readonly [number, number]; readonly eyeY: number; readonly mouth: Vec2; /** Where lopsided things go: -1 or 1, the same for a whole shot. */ readonly side: -1 | 1 }
const EYE_Y = 0.475;
export const faceSpot = (turn: number, pitch: number, side: -1 | 1, { raised = 0, apart = 0.165 } = {}): FaceSpot => {
  const x = turn * 0.27;
  const y = -pitch * 0.24;
  const spread = apart * (1 - 0.32 * Math.abs(turn));
  return { eyes: [x - spread, x + spread], eyeY: EYE_Y + raised + y, mouth: [x * 1.06, 0.265 + y * 0.9], side };
};

interface Eyes {
  /** 0 is a bare black eye, 1 a wide white one with a small pupil. */
  readonly white: number; readonly pupil: number;
  /** How far the cheek pushes the lower lid up; past 0.6 the eye becomes a happy arc. */
  readonly cheek: number;
  /** How much further the lid of the lopsided eye comes down. */
  readonly wink: number;
  readonly bags: number;
}
interface Brows {
  /** Inner and outer end in hundredths of a head, for the lopsided side and the other one. */
  readonly near: Vec2; readonly far: Vec2;
  readonly arch: number; readonly weight: number;
  /** Red from anger, or blue from dread, down from the hair. */
  readonly heat: number; readonly chill: number; readonly blush: number;
}
interface Mouth {
  readonly width: number; /** -1 frown to 1 smile. */ readonly curve: number; readonly tilt: number;
  readonly open: number; /** 1 draws it small and round. */ readonly round: number;
  /** 0 shows none, 1 a clenched row. */ readonly teeth: number; readonly wave: number;
  readonly sweat: number; readonly tears: number;
}
export interface Feeling { readonly eyes: Eyes; readonly brows: Brows; readonly mouth: Mouth }

const EYES: Eyes = { white: 0, pupil: 1, cheek: 0, wink: 0, bags: 0 };
const BROWS: Brows = { near: [0, 0], far: [0, 0], arch: 0.4, weight: 1, heat: 0, chill: 0, blush: 0 };
const MOUTH: Mouth = { width: 0.07, curve: 0, tilt: 0, open: 0, round: 0, teeth: 0, wave: 0, sweat: 0, tears: 0 };
const feeling = (eyes: Partial<Eyes>, brows: Partial<Brows>, mouth: Partial<Mouth>): Feeling => ({ eyes: { ...EYES, ...eyes }, brows: { ...BROWS, ...brows }, mouth: { ...MOUTH, ...mouth } });
const FEELINGS: Record<Mood, Feeling> = {
  calm: feeling({}, { arch: 0.3 }, { width: 0.05, tilt: 0.004 }),
  happy: feeling({ cheek: 0.3 }, { near: [0, 1], far: [0, 1.5], arch: 0.55 }, { width: 0.088, curve: 0.85, tilt: 0.006 }),
  proud: feeling({ cheek: 0.2 }, { near: [0, 1], far: [-2, 0], arch: 0.6 }, { width: 0.08, curve: 0.75, tilt: 0.02 }),
  sly: feeling({ cheek: 0.32, wink: 0.2 }, { near: [-6.5, 0.5], far: [2, 4], arch: 0.35 }, { width: 0.088, curve: 0.62, tilt: 0.036 }),
  delighted: feeling({ cheek: 1 }, { arch: 0.65, blush: 1 }, { width: 0.12, curve: 1, open: 0.8 }),
  shocked: feeling({ white: 1, pupil: 0.75 }, { near: [1.5, 0], far: [-1, -1], arch: 0.85, chill: 0.35 }, { width: 0.075, open: 0.75, round: 1 }),
  worried: feeling({ white: 0.3, pupil: 0.9 }, { near: [4, -5], far: [2, -6], arch: 0.4 }, { width: 0.085, curve: -0.25, wave: 1, sweat: 1 }),
  scared: feeling({ white: 1, pupil: 0.55 }, { near: [3, -6], far: [1, -7], arch: 0.3, chill: 1 }, { width: 0.125, curve: -0.35, open: 0.5, teeth: 1, wave: 0.6, sweat: 1 }),
  sad: feeling({ cheek: 0.15, white: 0.1 }, { near: [5, -6], far: [4, -6.5], arch: 0.25 }, { width: 0.066, curve: -0.95, tilt: 0.004, tears: 1 }),
  angry: feeling({ cheek: 0.22 }, { near: [-6, 5], far: [-5, 7], arch: -0.25, weight: 1.45, heat: 1 }, { width: 0.09, curve: -0.8, tilt: 0.014 }),
  tired: feeling({ bags: 1, wink: 0.08 }, { near: [-1, -2], far: [0, -3], arch: 0.25 }, { width: 0.056, curve: -0.3, tilt: 0.012 }),
};
type Numbers<T> = { readonly [Key in keyof T]: T[Key] extends number ? number : Vec2 };
const between = <T extends Numbers<T>>(from: T, to: T, k: number): T => Object.fromEntries(Object.keys(from).map((key) => {
  const [a, b] = [from[key as keyof T] as number | Vec2, to[key as keyof T] as number | Vec2];
  return [key, typeof a === "number" ? lerp(a, b as number, k) : [lerp(a[0], (b as Vec2)[0], k), lerp(a[1], (b as Vec2)[1], k)]];
})) as unknown as T;
const feltAt = ({ from, to, eyes, brows, mouth }: Nuance["change"]): Feeling =>
  ({ eyes: between(FEELINGS[from].eyes, FEELINGS[to].eyes, eyes), brows: between(FEELINGS[from].brows, FEELINGS[to].brows, brows), mouth: between(FEELINGS[from].mouth, FEELINGS[to].mouth, mouth) });

const THROAT = "#8f2f40";
const TONGUE = "#f0928f";
const WHITE = "#fffaf0";
const LINE = 0.03;
/** Ink, or on anything darker than the limit, a line light enough to see. */
const lineOn = (darkest: number) => (color: string) => (brightness(color) < darkest ? mix(color, "#fff1dc", 0.72) : INK);
export const lineOnSkin = lineOn(0.3);
/** Screens and other things carry a face with nothing around it to help it read. */
export const lineOnThing = lineOn(0.42);
const RAISED = 0.055;
const SHUT = 0.15;

export interface Face { readonly nuance: Nuance; readonly expression: Expression; /** The colour the face is drawn on. */ readonly skin: string; /** What its lines are drawn with. */ readonly ink: string; readonly spot: FaceSpot; readonly outline?: readonly Vec2[] }
export const drawFace = (pen: Pen, { nuance, expression, skin, ink, spot, outline }: Face) => {
  const { eyes: eye, brows: brow, mouth } = feltAt(nuance.change);
  const { t, squeeze, syllable } = nuance;
  const dark = ink !== INK;
  const { eyes, eyeY, mouth: [mx, my], side: lopsided } = spot;
  const { eyeOpen, gaze, mouthOpen, browRaise } = expression;
  const sideOf = (i: 0 | 1) => (i ? 1 : -1);
  const isNear = (i: 0 | 1) => sideOf(i) === lopsided;

  const wash = (color: string, strength: number, reach: number) => {
    if (strength < 0.03 || !outline) return;
    const fade = pen.g.createLinearGradient(0, 0.95, 0, reach);
    fade.addColorStop(0, `rgba(${color},${clamp(strength) * 0.6})`);
    fade.addColorStop(1, `rgba(${color},0)`);
    pen.clipped(outline, () => pen.fill([[-1, 1.1], [1, 1.1], [1, reach], [-1, reach]], fade));
  };
  wash("214,62,62", brow.heat, 0.4);
  wash("88,104,190", brow.chill, 0.42);
  if (brow.blush > 0.05) for (const i of [0, 1] as const) pen.fill(ellipse(eyes[i] + sideOf(i) * 0.075, eyeY - 0.115, 0.066, 0.034), `rgba(236,104,112,${clamp(brow.blush) * 0.42})`);

  const slopeOf = (i: 0 | 1) => { const [inner, outer] = isNear(i) ? brow.near : brow.far; return clamp((outer - inner) * 0.02, -0.26, 0.26); };
  const drawEye = (i: 0 | 1) => {
    const x = eyes[i];
    const side = sideOf(i);
    const wide = 1 + clamp(eyeOpen - 1, 0, 0.4) * 0.9;
    const white = clamp(eye.white);
    const [rx, ry] = [lerp(0.05, 0.08, white) * wide, lerp(0.066, 0.094, white) * wide];
    if (squeeze > 0.5) return pen.line([[x + side * 0.075, eyeY + 0.052], [x - side * 0.06, eyeY], [x + side * 0.075, eyeY - 0.052]], LINE * 1.1, ink);
    if (eyeOpen < SHUT) return pen.line(bent([x - 0.082, eyeY + 0.004], [x, eyeY - 0.05], [x + 0.082, eyeY + 0.004]), LINE, ink);
    if (eye.cheek > 0.6) { const lift = lerp(0.02, 0.095, clamp((eye.cheek - 0.6) / 0.4)); return pen.line(bent([x - 0.082, eyeY - 0.03], [x, eyeY + lift], [x + 0.082, eyeY - 0.03]), LINE * 1.1, ink); }

    const cover = clamp((1 - Math.min(1, eyeOpen)) * 0.95 + (isNear(i) ? eye.wink : 0), 0.02, 0.94);
    const lidY = eyeY + ry - cover * 2 * ry + (white < 0.5 ? clamp(gaze[1], -1, 1) * 0.02 : 0);
    const slope = slopeOf(i);
    const at = (dx: number) => lidY + slope * dx * side;
    const floor = eyeY - ry + clamp(eye.cheek) * 0.75 * ry;
    const [px, py] = [x + clamp(gaze[0], -1, 1) * lerp(0.03, 0.042, white), eyeY + clamp(gaze[1], -1, 1) * lerp(0.024, 0.044, white)];
    const seen = white > 0.5 && cover < 0.16 && Math.abs(slope) < 0.05 ? ellipse(x, eyeY, rx * 1.2, ry * 1.2) : [[x - 0.2, at(-0.2)], [x + 0.2, at(0.2)], [x + 0.2, floor], [x - 0.2, floor]] as Vec2[];
    pen.clipped(seen, () => {
      if (white > 0.02) { pen.fill(ellipse(x, eyeY, rx, ry), WHITE); pen.line(ellipse(x, eyeY, rx, ry), LINE * 0.95 * clamp(white * 2), INK, true); }
      else if (dark) pen.fill(ellipse(px, py, rx * 1.5, ry * 1.25), WHITE);
      const pupil = eye.pupil * wide;
      pen.fill(ellipse(px, py, lerp(0.05, 0.03 * pupil, white), lerp(0.066, 0.032 * pupil, white)), INK);
      if (white < 0.5) pen.fill(ellipse(px + 0.014, py + 0.022, 0.012, 0.013), "rgba(255,250,240,0.85)");
    });
    if (white < 0.5 || cover > 0.16 || Math.abs(slope) >= 0.05) pen.line([[x - side * (rx + 0.03), at(-side * (rx + 0.03))], [x + side * (rx + 0.046), at(side * (rx + 0.046))], [x + side * (rx + 0.054), at(side * (rx + 0.046)) - 0.012]], LINE, ink);
    if (eye.cheek > 0.18) pen.line(bent([x - 0.05, floor - 0.008], [x, floor + 0.022], [x + 0.05, floor - 0.008]), LINE * 0.6, ink);
    if (eye.bags > 0.1) pen.line(bent([x - 0.05, eyeY - 0.082], [x + side * 0.01, eyeY - 0.112], [x + 0.06, eyeY - 0.078]), LINE * 0.55 * eye.bags, mix(skin, INK, 0.5));
  };
  const drawBrow = (i: 0 | 1) => {
    const side = sideOf(i);
    const [inner, outer] = isNear(i) ? brow.near : brow.far;
    const pinch = squeeze * -0.05;
    const y = eyeY + lerp(0.125, 0.15, clamp(eye.white)) + clamp(browRaise, -1, 1.3) * RAISED + pinch;
    const a: Vec2 = [eyes[i] - side * (0.085 + 0.012 * (brow.weight - 1)), y + inner * 0.01];
    const b: Vec2 = [eyes[i] + side * 0.105, y + outer * 0.01];
    pen.brushed(bent(a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + brow.arch * 0.09], b), LINE * 1.5 * brow.weight, LINE * 0.8 * brow.weight, ink);
  };
  for (const i of [0, 1] as const) { drawEye(i); drawBrow(i); }

  const talking = clamp((mouthOpen - 0.08) / 0.2);
  const open = Math.max(clamp(mouth.open), mouthOpen);
  const round = clamp(mouth.round + talking * Math.max(0, -syllable) * 0.75);
  const width = Math.max(0.03, mouth.width * (1 + talking * 0.22 * syllable) * (1 - squeeze * 0.15));
  const curve = clamp(mouth.curve, -1.3, 1.3) * (1 - round * 0.8);
  const ripple = (x: number) => mouth.wave * (1 - 0.8 * open) * (0.016 * Math.sin((x / width) * 7.5 + t * 5));
  /** How the corners sit: `x` is -1 to 1 across the mouth. */
  const bend = (x: number) => my + curve * (0.024 - 0.052 * (1 - x * x)) + mouth.tilt * lopsided * x + ripple(x * width);
  const across = Array.from({ length: 17 }, (_, i) => i / 8 - 1);
  if (open < 0.06) pen.line(across.map((x): Vec2 => [mx + x * width, bend(x)]), LINE, ink);
  else {
    const w = width * lerp(1.12, 0.86, round);
    const height = (0.03 + open * 0.15) * lerp(1, 1.12, round);
    // A smile drops its jaw, a frown lifts its upper lip, a gasp does both.
    const upper = height * lerp(clamp(0.3 - curve * 0.45, 0.04, 0.72), 0.5, round);
    const square = lerp(2.1, 4.5, clamp(mouth.teeth));
    const bulge = (x: number) => (1 - Math.abs(x) ** square) ** (1 / square);
    const top = across.map((x): Vec2 => [mx + x * w, bend(x) + upper * bulge(x)]);
    const bottom = across.toReversed().map((x): Vec2 => [mx + x * w, bend(x) - (height - upper) * bulge(x)]);
    const shape = [...top, ...bottom];
    const lowest = my - height + upper;
    pen.fill(shape, THROAT);
    pen.clipped(shape, () => {
      pen.fill(ellipse(mx + 0.01, lowest - 0.01, w * 0.72, height * 0.42), TONGUE);
      const row = Math.max(clamp(mouth.teeth), curve > 0.3 ? 0.24 : 0) * height;
      if (row > 0.012) {
        pen.fill([...top.map(([x, y]): Vec2 => [x, y + 0.02]), ...top.toReversed().map(([x, y]): Vec2 => [x, y - row])], WHITE);
        if (mouth.teeth > 0.5) {
          pen.line(across.map((x): Vec2 => [mx + x * w, bend(x) + upper - height / 2]), 0.013);
          for (let i = 3; i < 15; i += 3) pen.line([[mx + across[i]! * w, my + height], [mx + across[i]! * w, my - height]], 0.011);
        }
      }
    });
    pen.line(shape, LINE * 0.86, INK, true);
  }

  if (mouth.sweat > 0.5) {
    const slide = (t * 0.22) % 1;
    const size = smooth(slide / 0.25) * (1 - smooth((slide - 0.85) / 0.15));
    const [x, y] = [mx + lopsided * 0.33, eyeY + 0.12 - slide * 0.14];
    if (size > 0.05) {
      pen.solid([[x, y + 0.135 * size], ...ellipse(x, y, 0.055 * size, 0.055 * size, Math.PI * 0.12, -Math.PI * 1.12, 20)], "#8fd0ff", { ink: 0.018, shade: 0.12 });
      pen.fill(ellipse(x + 0.018 * size, y + 0.012, 0.011 * size, 0.022 * size), WHITE);
    }
  }
  if (mouth.tears > 0.3) for (const [i, x] of eyes.entries()) {
    const side = i ? 1 : -1;
    // One eye wells up before the other.
    const full = clamp((mouth.tears - 0.3) / 0.7 - (side === lopsided ? 0 : 0.35));
    if (full < 0.05) continue;
    const reach = 0.075 + full * 0.17 + Math.sin(t * 6 + i * 2) * 0.008;
    const stream: Vec2[] = [[x + side * 0.034, eyeY - 0.07], [x + side * 0.046, eyeY - 0.05 - reach * 0.5], [x + side * 0.038, eyeY - reach - 0.02]];
    pen.line(stream, 0.054);
    pen.line(stream, 0.032, "#9fd4ff");
  }
};
