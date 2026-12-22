/** A face printed on the front of a block, redrawn only when it changes. Ported from roblox-reels (MIT), see THIRD_PARTY_NOTICES.md. */
import type { Expression, Mouth } from "../../pose.ts";
import type { Mood } from "../../story-spec.ts";
import { canvasTexture, INK } from "./kit.ts";

const SIZE = 384;
/** Everything below is drawn on a square this wide. */
const GRID = 256;
const EYES = [{ x: 86, inwards: 1 }, { x: 170, inwards: -1 }] as const;
const EYE_Y = 112;
const BROW_Y = 72;
const MOUTH_Y = 178;
const SMIRKING: ReadonlySet<Mood> = new Set(["sly", "proud"]);
const DROPS: Partial<Record<Mood, "sweat" | "tear">> = { worried: "sweat", scared: "sweat", sad: "tear" };
/** Wider than this and the whites show. */
const POPPING = 1.08;
const HALF_SHUT = 0.86;
const SHUT = 0.12;
const SPEAKING = 0.18;

type Ink = CanvasRenderingContext2D;
/** What a face is drawn on. `skin` is empty for a face worn by a living thing, which has nothing painted behind it. */
interface Canvas { readonly skin: string; /** Ink, or something light on a body too dark for ink. */ readonly line: string }
interface Look extends Expression, Canvas { readonly mood: Mood }

const stroke = (g: Ink, width: number, draw: () => void) => { g.lineWidth = width; g.beginPath(); draw(); g.stroke(); };
const fill = (g: Ink, color: string, draw: () => void) => { g.fillStyle = color; g.beginPath(); draw(); g.fill(); };

const drawEye = (g: Ink, { x, inwards }: (typeof EYES)[number], { eyeOpen, browTilt, gaze: [across, up], skin, line }: Look) => {
  const y = EYE_Y;
  if (eyeOpen <= SHUT) return stroke(g, 9, () => { g.moveTo(x - 17, y + 3); g.quadraticCurveTo(x, y + 13, x + 17, y + 3); });
  const [px, py] = [x + across * 9, y - up * 9];
  if (eyeOpen > POPPING) {
    const wide = 1 + (eyeOpen - 1) * 0.9;
    /** Whites swell up and outwards, clear of an animal's nose. */
    const [popX, popY] = [-10 * inwards, -9];
    const white = () => g.ellipse(x + popX, y + popY, 23 * wide, 27 * wide, 0, 0, Math.PI * 2);
    fill(g, "#ffffff", white);
    g.strokeStyle = INK;
    stroke(g, 6, white);
    g.strokeStyle = line;
    fill(g, INK, () => g.ellipse(px + popX, py + popY, 8, 10, 0, 0, Math.PI * 2));
    return;
  }
  fill(g, line, () => g.ellipse(px, py, 14, 21, 0, 0, Math.PI * 2));
  fill(g, line === INK ? "#ffffff" : INK, () => g.arc(px - 4, py - 8, 4.5, 0, Math.PI * 2));
  if (eyeOpen >= HALF_SHUT) return;
  const lid = py - 21 + 42 * (1 - eyeOpen) * 0.85;
  const slope = browTilt * 5 * inwards;
  if (!skin) g.globalCompositeOperation = "destination-out";
  fill(g, skin || INK, () => { g.moveTo(px - 21, py - 27); g.lineTo(px + 21, py - 27); g.lineTo(px + 21, lid - slope); g.lineTo(px - 21, lid + slope); });
  g.globalCompositeOperation = "source-over";
  stroke(g, 6, () => { g.moveTo(px - 18, lid + slope); g.lineTo(px + 18, lid - slope); });
};

const drawBrow = (g: Ink, { x, inwards }: (typeof EYES)[number], { browRaise, browTilt, line }: Look) => {
  const middle = BROW_Y - 15 * browRaise;
  const [inner, outer] = [middle - 13 * browTilt, middle + 8 * browTilt];
  const [near, far] = [x + 19 * inwards, x - 23 * inwards];
  fill(g, line, () => { g.moveTo(far, outer); g.lineTo(near, inner); g.lineTo(near, inner + 12); g.lineTo(far, outer + 11); });
};

/** A dark hole with something drawn inside it, and a rim where the hole alone would not show. */
const inside = (g: Ink, line: string, shape: () => void, draw?: () => void) => {
  fill(g, INK, shape);
  g.save();
  g.beginPath();
  shape();
  g.clip();
  draw?.();
  g.restore();
  if (line !== INK) stroke(g, 5, shape);
};
const tongue = (g: Ink, y: number, width: number, height: number) => fill(g, "#c8495a", () => g.ellipse(128, y, width, height, 0, 0, Math.PI * 2));
const openMouth = (g: Ink, line: string, width: number, height: number) => {
  const y = MOUTH_Y + 3;
  inside(g, line, () => g.ellipse(128, y, width, height, 0, 0, Math.PI * 2), () => tongue(g, y + height * 0.85, width * 0.75, height * 0.65));
};
/** Flat on top, so that it still smiles while it talks. */
const laughingMouth = (g: Ink, line: string, height: number) => {
  const top = MOUTH_Y - 14;
  inside(g, line, () => { g.moveTo(90, top); g.lineTo(166, top); g.quadraticCurveTo(164, top + height, 128, top + height * 1.05); g.quadraticCurveTo(92, top + height, 90, top); }, () => {
    tongue(g, top + height, 26, height * 0.32);
    fill(g, "#ffffff", () => g.rect(96, top + 3, 64, Math.min(12, height * 0.28)));
  });
};
const MOUTHS: Record<Exclude<Mouth, "grin"> | "smirk", (g: Ink, line: string) => void> = {
  flat: (g) => stroke(g, 9, () => { g.moveTo(104, MOUTH_Y); g.lineTo(152, MOUTH_Y); }),
  smile: (g) => stroke(g, 9, () => { g.moveTo(96, MOUTH_Y - 6); g.quadraticCurveTo(128, MOUTH_Y + 22, 160, MOUTH_Y - 6); }),
  smirk: (g) => stroke(g, 9, () => { g.moveTo(100, MOUTH_Y + 2); g.quadraticCurveTo(140, MOUTH_Y + 10, 162, MOUTH_Y - 12); }),
  frown: (g) => stroke(g, 9, () => { g.moveTo(100, MOUTH_Y + 10); g.quadraticCurveTo(128, MOUTH_Y - 10, 156, MOUTH_Y + 10); }),
  round: (g, line) => inside(g, line, () => g.ellipse(128, MOUTH_Y + 4, 13, 17, 0, 0, Math.PI * 2)),
};
const drawMouth = (g: Ink, { mouth, mouthOpen, mood, line }: Look) => {
  const speaking = mouthOpen > SPEAKING;
  if (mouth === "grin") return laughingMouth(g, line, speaking ? 34 + 20 * mouthOpen : 46);
  if (!speaking) return MOUTHS[mouth === "smile" && SMIRKING.has(mood) ? "smirk" : mouth](g, line);
  if (mouth === "smile") return laughingMouth(g, line, 12 + 30 * mouthOpen);
  openMouth(g, line, mouth === "round" ? 14 + 6 * mouthOpen : 25 - 5 * mouthOpen, 6 + 20 * mouthOpen);
};

const drawDrop = (g: Ink, kind: "sweat" | "tear") => {
  const [x, y] = kind === "sweat" ? [224, 58] : [62, 138];
  const drop = () => { g.moveTo(x, y); g.quadraticCurveTo(x + 16, y + 32, x, y + 38); g.quadraticCurveTo(x - 16, y + 32, x, y); };
  fill(g, "#7cc7ff", drop);
  stroke(g, 4, drop);
};

const drawFace = (g: Ink, look: Look) => {
  g.setTransform(SIZE / GRID, 0, 0, SIZE / GRID, 0, 0);
  g.clearRect(0, 0, GRID, GRID);
  if (look.skin) fill(g, look.skin, () => g.rect(0, 0, GRID, GRID));
  g.strokeStyle = look.line;
  g.lineCap = g.lineJoin = "round";
  for (const eye of EYES) { drawEye(g, eye, look); drawBrow(g, eye, look); }
  drawMouth(g, look);
  const drop = DROPS[look.mood];
  g.strokeStyle = INK;
  if (drop) drawDrop(g, drop);
};

const coarse = (value: number, step: number) => Math.round(value / step) * step;
/** Changes too small to see never cost a redraw. */
const simplified = ({ mouth, mouthOpen, eyeOpen, gaze, browRaise, browTilt }: Expression): Expression =>
  ({ mouth, mouthOpen: coarse(mouthOpen, 0.1), eyeOpen: coarse(eyeOpen, 0.05), gaze: [coarse(gaze[0], 0.1), coarse(gaze[1], 0.1)], browRaise: coarse(browRaise, 0.05), browTilt: coarse(browTilt, 0.05) });

export const createFace = (canvas: Canvas) => {
  let pen: Ink;
  const texture = canvasTexture(SIZE, SIZE, (g) => { pen = g; });
  let shown = "";
  return {
    texture,
    show: (expression: Expression, mood: Mood) => {
      const look: Look = { ...simplified(expression), mood, ...canvas };
      const wanted = JSON.stringify(look);
      if (wanted === shown) return;
      drawFace(pen, look);
      texture.needsUpdate = true;
      shown = wanted;
    },
  };
};
