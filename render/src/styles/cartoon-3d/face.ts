/** Deadpan faces made of a few ink lines. The expression numbers are ported from cartoon-3d-short (MIT), see THIRD_PARTY_NOTICES.md. */
import { clamp, type Vec2 } from "../../geometry.ts";
import type { Expression } from "../../pose.ts";
import type { Mood } from "../../story-spec.ts";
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

type Eye = "oval" | "joy" | "ring";
type Mouth = { readonly kind: "line"; readonly width: number; /** -1 frown to 1 smile. */ readonly curve: number; readonly tilt?: number } | { readonly kind: "wave" | "laugh" | "gasp" | "shriek" };
interface Feeling {
  readonly eye: Eye; /** How much of the eye the lid covers, for each eye. */ readonly lid: Vec2;
  /** Inner and outer end of each brow, upwards in hundredths of a head. */ readonly brows: readonly [Vec2, Vec2]; readonly arch: number;
  readonly mouth: Mouth; readonly drop?: "sweat" | "tears"; readonly flushed?: boolean;
}
const both = (inner: number, outer: number): readonly [Vec2, Vec2] => [[inner, outer], [inner, outer]];
const FEELINGS: Record<Mood, Feeling> = {
  calm: { eye: "oval", lid: [0.16, 0.16], brows: both(0, 0), arch: 0.35, mouth: { kind: "line", width: 0.045, curve: 0 } },
  happy: { eye: "oval", lid: [0.14, 0.14], brows: both(1, 2), arch: 0.5, mouth: { kind: "line", width: 0.075, curve: 0.8 } },
  proud: { eye: "oval", lid: [0.36, 0.36], brows: both(3, 4), arch: 0.5, mouth: { kind: "line", width: 0.075, curve: 0.75, tilt: 0.012 } },
  sly: { eye: "oval", lid: [0.3, 0.42], brows: [[4, 5], [-4, 1]], arch: 0.3, mouth: { kind: "line", width: 0.07, curve: 0.6, tilt: 0.024 } },
  delighted: { eye: "joy", lid: [0, 0], brows: both(3, 3), arch: 0.5, mouth: { kind: "laugh" } },
  shocked: { eye: "ring", lid: [0, 0], brows: both(7, 6), arch: 0.8, mouth: { kind: "gasp" } },
  worried: { eye: "oval", lid: [0.14, 0.14], brows: both(6, -3), arch: 0.4, mouth: { kind: "wave" }, drop: "sweat" },
  scared: { eye: "ring", lid: [0, 0], brows: both(7, -1), arch: 0.4, mouth: { kind: "shriek" }, drop: "sweat" },
  sad: { eye: "oval", lid: [0.28, 0.28], brows: both(6, -5), arch: 0.3, mouth: { kind: "line", width: 0.06, curve: -0.9 }, drop: "tears" },
  angry: { eye: "oval", lid: [0.24, 0.24], brows: both(-8, 5), arch: -0.2, mouth: { kind: "line", width: 0.07, curve: -0.9 }, flushed: true },
  tired: { eye: "oval", lid: [0.55, 0.55], brows: both(-1, -2), arch: 0.3, mouth: { kind: "line", width: 0.05, curve: -0.25 } },
};
const THROAT = "#a83c49";
const TONGUE = "#f0928f";
const WHITE = "#fffaf0";
const LINE = 0.03;
/** Ink on light skin; on dark skin and fur, a line light enough to see. */
const lineOn = (skin: string) => (brightness(skin) < 0.3 ? mix(skin, "#fff1dc", 0.72) : INK);

export interface Face { readonly mood: Mood; readonly expression: Expression; /** The colour the face is drawn on. */ readonly skin: string; readonly spot: FaceSpot; readonly outline?: readonly Vec2[] }
export const drawFace = (pen: Pen, { mood, expression, skin, spot, outline }: Face) => {
  const { eye, lid, brows, arch, mouth, drop, flushed } = FEELINGS[mood];
  const ink = lineOn(skin);
  const dark = ink !== INK;
  const { eyes, eyeY, mouth: [mx, my], side: facing } = spot;
  const { eyeOpen, gaze, mouthOpen } = expression;

  if (flushed && outline) pen.clipped(outline, () => {
    const heat = pen.g.createLinearGradient(0, 0.95, 0, 0.45);
    heat.addColorStop(0, "rgba(214,62,62,0.55)");
    heat.addColorStop(1, "rgba(214,62,62,0)");
    pen.fill([[-1, 1.1], [1, 1.1], [1, 0.4], [-1, 0.4]], heat);
  });

  const drawEye = (i: 0 | 1) => {
    const x = eyes[i];
    const side = i ? 1 : -1;
    const [px, py] = [x + clamp(gaze[0], -1, 1) * 0.024, eyeY + clamp(gaze[1], -1, 1) * 0.02];
    if (eyeOpen < 0.15) return pen.line(bent([x - 0.082, eyeY + 0.004], [x, eyeY - 0.05], [x + 0.082, eyeY + 0.004]), LINE, ink);
    if (eye === "joy") return pen.line(bent([x - 0.082, eyeY - 0.03], [x, eyeY + 0.095], [x + 0.082, eyeY - 0.03]), LINE, ink);
    if (eye === "ring") {
      pen.fill(ellipse(x, eyeY, 0.078, 0.092), WHITE);
      pen.line(ellipse(x, eyeY, 0.078, 0.092), LINE * 0.95, INK, true);
      return pen.dot(x + gaze[0] * 0.03, eyeY + gaze[1] * 0.03, 0.022);
    }
    const [rx, ry] = [0.05, 0.066];
    const lidY = py + ry - lid[i] * 2 * ry;
    const slope = clamp((brows[i][1] - brows[i][0]) * 0.018, -0.22, 0.22);
    const at = (dx: number) => lidY + slope * dx * side;
    pen.clipped([[x - 0.2, at(-0.2)], [x + 0.2, at(0.2)], [x + 0.2, eyeY - 0.3], [x - 0.2, eyeY - 0.3]], () => {
      if (dark) pen.fill(ellipse(px, py, rx * 1.5, ry * 1.25), WHITE);
      pen.fill(ellipse(px, py, rx, ry), INK);
    });
    pen.line([[x - side * 0.082, at(-side * 0.082)], [x + side * 0.1, at(side * 0.1)], [x + side * 0.108, at(side * 0.1) - 0.012]], LINE, ink);
  };
  const drawBrow = (i: 0 | 1) => {
    const side = i ? 1 : -1;
    const y = eyeY + (eye === "ring" ? 0.15 : 0.135);
    const [inner, outer] = brows[i];
    const a: Vec2 = [eyes[i] - side * 0.085, y + inner * 0.01];
    const b: Vec2 = [eyes[i] + side * 0.105, y + outer * 0.01];
    pen.line(bent(a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + arch * 0.09], b), LINE * 1.12, ink);
  };
  for (const i of [0, 1] as const) { drawEye(i); drawBrow(i); }

  /** A hole with a tongue in it. `shape` must start and end at the corners of the mouth. */
  const drawOpen = (shape: Vec2[], width: number, bottom: number) => {
    pen.fill(shape, THROAT);
    pen.clipped(shape, () => pen.fill(ellipse(mx + 0.01, bottom - 0.004, width * 0.72, Math.max(0.028, (my - bottom) * 0.62)), TONGUE));
    pen.line(shape, LINE * 0.86, INK, true);
  };
  const grin = (width: number, depth: number) => drawOpen([...bent([mx - width, my + 0.03], [mx, my + 0.012], [mx + width, my + 0.03]), ...ellipse(mx, my + 0.03, width, depth, 0, -Math.PI, 20)], width, my + 0.03 - depth);
  const box = (width: number, height: number, wobble: number) => {
    const across = (y: number, from: number, to: number): Vec2[] => Array.from({ length: 9 }, (_, i) => [mx + from + ((to - from) * i) / 8, y + Math.sin(i * 1.9) * wobble]);
    drawOpen([...across(my + 0.03, -width, width), ...across(my + 0.03 - height, width * 0.78, -width * 0.78)], width, my + 0.03 - height);
  };
  const glad = mood === "happy" || mood === "proud" || mood === "delighted" || mood === "sly";
  if (mouthOpen > 0.08) {
    if (glad) grin(0.09 + mouthOpen * 0.03, 0.05 + mouthOpen * 0.11);
    else box(0.07 + mouthOpen * 0.02, 0.045 + mouthOpen * 0.1, mood === "scared" ? 0.012 : 0);
  } else if (mouth.kind === "line") {
    const { width, curve, tilt = 0 } = mouth;
    const lift = tilt * facing;
    pen.line(bent([mx - width, my + curve * 0.022 - lift], [mx, my - curve * 0.055], [mx + width, my + curve * 0.022 + lift]), LINE, ink);
  } else if (mouth.kind === "wave") pen.line(Array.from({ length: 17 }, (_, i): Vec2 => [mx - 0.09 + i * 0.01125, my + Math.sin(i * 1.05) * 0.017]), LINE, ink);
  else if (mouth.kind === "laugh") grin(0.125, 0.15);
  else if (mouth.kind === "gasp") drawOpen(ellipse(mx, my - 0.02, 0.062, 0.085), 0.062, my - 0.1);
  else box(0.095, 0.13, 0.012);

  if (drop === "sweat") {
    const [x, y] = [mx + facing * 0.33, eyeY + 0.07];
    const shape: Vec2[] = [[x, y + 0.135], ...ellipse(x, y, 0.055, 0.055, Math.PI * 0.12, -Math.PI * 1.12, 20)];
    pen.solid(shape, "#8fd0ff", { ink: 0.02, shade: 0.12 });
    pen.fill(ellipse(x + 0.018, y + 0.012, 0.011, 0.022), WHITE);
  }
  if (drop === "tears") for (const [i, x] of eyes.entries()) {
    const side = i ? 1 : -1;
    const stream: Vec2[] = [[x + side * 0.03, eyeY - 0.075], [x + side * 0.042, eyeY - 0.15], [x + side * 0.034, eyeY - 0.23]];
    pen.line(stream, 0.058);
    pen.line(stream, 0.034, "#9fd4ff");
  }
};
