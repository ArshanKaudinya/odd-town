/** Soft-headed drawn characters on flat cards, shared by the three looks that mix drawings with a 3D set. */
import type { Vec2 } from "../geometry.ts";
import { PALETTE as P } from "../scene.ts";
import type { Player } from "./moment.ts";
import { canvas, outlined, tint, type Paint, type Trace } from "./paint.ts";

const INK = "#2a1730";
const LINE = 0.034;
export const CARD = { width: 3.4, height: 4, ground: 0.2, pixelsPerUnit: 330 } as const;

const softSquare = (path: Path2D, rx: number, ry: number, power = 2.7) => {
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    const curve = (v: number) => Math.sign(v) * Math.abs(v) ** (2 / power);
    path.lineTo(curve(Math.cos(a)) * rx, curve(Math.sin(a)) * ry);
  }
  path.closePath();
};

const solid = (g: Paint, trace: Trace, color: string, shade: Vec2 = [0.07, 0.05], line = LINE) => outlined(g, trace, color, { ink: INK, line, shade });

const limb = (g: Paint, from: Vec2, bend: Vec2, to: Vec2, color: string, width = 0.1) => {
  for (const [stroke, w] of [[INK, width + LINE * 1.7], [color, width]] as const) {
    g.strokeStyle = stroke;
    g.lineWidth = w;
    g.beginPath();
    g.moveTo(...from);
    g.quadraticCurveTo(...bend, ...to);
    g.stroke();
  }
};
const dot = (g: Paint, x: number, y: number, rx: number, ry: number, color: string) => {
  g.fillStyle = color;
  g.beginPath();
  g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  g.fill();
};

const face = (g: Paint, { expression: e, look }: Player) => {
  for (const side of [-1, 1] as const) {
    dot(g, side * 0.285, -0.11, 0.062, 0.042, "rgba(240,110,120,0.55)");
    const x = side * 0.15;
    g.beginPath();
    g.ellipse(x, 0.045, 0.092, 0.112 * e.eyeOpen, 0, 0, Math.PI * 2);
    g.fillStyle = "#fffaf0";
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = 0.017;
    g.stroke();
    dot(g, x + e.gaze[0] * 0.038, 0.045 + e.gaze[1] * 0.04, 0.046, 0.06, INK);
    dot(g, x + e.gaze[0] * 0.038 + 0.017, 0.07 + e.gaze[1] * 0.04, 0.015, 0.017, "#fffaf0");
    const y = 0.2 + e.browRaise * 0.035;
    const inner = e.mouth === "worried" ? 0.045 : 0.012;
    g.strokeStyle = tint(look.hair, -0.3);
    g.lineWidth = 0.036;
    g.beginPath();
    g.moveTo(side * 0.075, y + inner);
    g.quadraticCurveTo(side * 0.15, y + 0.035, side * 0.235, y - inner);
    g.stroke();
  }
  const y = -0.17;
  if (e.mouthOpen > 0.05 || e.mouth === "round") {
    const [rx, ry] = e.mouth === "round" ? [0.066, 0.09] : [0.1, 0.075];
    g.beginPath();
    g.ellipse(0, y, rx, ry, 0, 0, Math.PI * 2);
    g.fillStyle = "#5c1730";
    g.fill();
    g.save();
    g.clip();
    dot(g, 0, y - ry * 0.75, rx * 0.8, ry * 0.6, P.coral);
    g.restore();
    g.strokeStyle = INK;
    g.lineWidth = 0.02;
    g.stroke();
  } else {
    const up = e.mouth === "worried" ? 0.07 : -0.07;
    g.strokeStyle = INK;
    g.lineWidth = 0.026;
    g.beginPath();
    g.moveTo(-0.1, y - up * 0.35);
    g.quadraticCurveTo(0, y + up, 0.1, y - up * 0.35);
    g.stroke();
  }
};

const HEAD = { rx: 0.43, ry: 0.38 };
const headwear = (g: Paint, { look }: Player) => {
  const top = HEAD.ry;
  const sideHair = () => { for (const s of [-1, 1] as const) solid(g, (p) => { p.moveTo(s * 0.34, 0.34); p.lineTo(s * 0.45, 0.2); p.quadraticCurveTo(s * 0.47, 0.08, s * 0.425, 0.03); p.quadraticCurveTo(s * 0.38, 0.12, s * 0.3, 0.29); p.closePath(); }, look.hair, [0.02, 0.02]); };
  switch (look.headwear) {
    case "chef":
      sideHair();
      solid(g, (p) => {
        p.moveTo(-0.3, top - 0.02);
        p.lineTo(-0.33, top + 0.2);
        p.bezierCurveTo(-0.66, top + 0.2, -0.6, top + 0.62, -0.27, top + 0.5);
        p.bezierCurveTo(-0.2, top + 0.76, 0.2, top + 0.76, 0.27, top + 0.5);
        p.bezierCurveTo(0.6, top + 0.62, 0.66, top + 0.2, 0.33, top + 0.2);
        p.lineTo(0.3, top - 0.02);
        p.closePath();
      }, P.cream);
      solid(g, (p) => { p.roundRect(-0.36, top - 0.1, 0.72, 0.18, 0.05); }, tint(P.cream, -0.08));
      g.strokeStyle = "rgba(62,24,92,0.35)";
      g.lineWidth = 0.02;
      for (const x of [-0.16, 0.02, 0.18]) { g.beginPath(); g.moveTo(x, top + 0.14); g.quadraticCurveTo(x + 0.03, top + 0.28, x - 0.01, top + 0.4); g.stroke(); }
      break;
    case "topHat":
      sideHair();
      solid(g, (p) => {
        p.moveTo(-0.27, top - 0.02);
        p.lineTo(-0.32, top + 0.58);
        p.quadraticCurveTo(0, top + 0.65, 0.32, top + 0.58);
        p.lineTo(0.27, top - 0.02);
        p.closePath();
      }, "#4a3a78");
      g.fillStyle = P.butter;
      g.beginPath();
      g.moveTo(-0.275, top + 0.04);
      g.lineTo(-0.29, top + 0.17);
      g.quadraticCurveTo(0, top + 0.13, 0.29, top + 0.17);
      g.lineTo(0.275, top + 0.04);
      g.fill();
      solid(g, (p) => { p.ellipse(0, top - 0.02, 0.52, 0.075, 0, 0, Math.PI * 2); }, "#4a3a78");
      break;
    case "spikes":
      solid(g, (p) => {
        p.moveTo(-0.44, 0.08);
        for (const [cx, cy, x, y] of [[-0.6, 0.3, -0.5, 0.42], [-0.42, 0.42, -0.34, 0.4], [-0.38, 0.56, -0.3, 0.64], [-0.2, 0.56, -0.12, 0.48], [-0.08, 0.62, 0.04, 0.68], [0.1, 0.56, 0.14, 0.48], [0.26, 0.6, 0.4, 0.6], [0.36, 0.48, 0.36, 0.4], [0.5, 0.42, 0.56, 0.32], [0.46, 0.24, 0.44, 0.08]] as const) p.quadraticCurveTo(cx, cy, x, y);
        p.quadraticCurveTo(0.34, 0.26, 0.2, 0.25);
        p.lineTo(0.12, 0.31);
        p.lineTo(0.02, 0.24);
        p.lineTo(-0.1, 0.31);
        p.lineTo(-0.2, 0.24);
        p.quadraticCurveTo(-0.36, 0.24, -0.44, 0.08);
        p.closePath();
      }, look.hair);
      break;
    default: throw new Error(`no drawn headwear for ${look.headwear}`);
  }
};

const body = (g: Paint, { look }: Player) => {
  for (const side of [-1, 1] as const) {
    limb(g, [side * 0.13, 0.5], [side * 0.15, 0.3], [side * 0.15, 0.1], look.legs, 0.12);
    solid(g, (p) => { p.ellipse(side * 0.19, 0.095, 0.14, 0.075, 0, 0, Math.PI * 2); }, tint(look.legs, -0.45), [0, 0.03]);
  }
  const trunk = (p: Path2D) => {
    p.moveTo(-0.2, 1.17);
    p.bezierCurveTo(-0.34, 1.05, -0.4, 0.7, -0.33, 0.5);
    p.quadraticCurveTo(0, 0.38, 0.33, 0.5);
    p.bezierCurveTo(0.4, 0.7, 0.34, 1.05, 0.2, 1.17);
    p.closePath();
  };
  const outline = new Path2D();
  trunk(outline);
  solid(g, trunk, look.top);
  g.save();
  g.clip(outline);
  g.fillStyle = look.accent;
  if (look.headwear === "chef") {
    g.fillRect(-0.4, 1.0, 0.8, 0.09);
    for (const y of [0.9, 0.76, 0.62]) for (const x of [-0.09, 0.09]) dot(g, x, y, 0.024, 0.024, INK);
  } else if (look.headwear === "topHat") {
    g.fillStyle = P.butter;
    g.beginPath();
    g.moveTo(-0.34, 1.1);
    g.lineTo(-0.2, 1.17);
    g.lineTo(0.4, 0.62);
    g.lineTo(0.36, 0.48);
    g.fill();
  } else g.fillRect(-0.45, 0.76, 0.9, 0.14);
  g.restore();
  g.lineWidth = LINE;
  g.strokeStyle = INK;
  g.stroke(outline);
};

const arm = (g: Paint, player: Player, side: -1 | 1, hand: Vec2) => {
  const shoulder: Vec2 = [side * 0.29, 1.0];
  const raised = hand[1] > 1;
  const bend: Vec2 = raised ? [side * 0.86, 0.86] : [side * 0.52, 0.86];
  limb(g, shoulder, bend, hand, player.look.top === P.cream ? tint(P.cream, -0.06) : player.look.top);
  solid(g, (p) => { p.ellipse(hand[0], hand[1], 0.092, 0.085, 0, 0, Math.PI * 2); }, player.look.skin, [0.02, 0.03]);
};

export interface CardLook { readonly paperEdge: boolean }
export const cartoonCard = (player: Player, { paperEdge }: CardLook) => {
  const [w, h] = [CARD.width * CARD.pixelsPerUnit, CARD.height * CARD.pixelsPerUnit];
  const drawing = canvas(w, h, (g) => {
    g.translate(w / 2, h - CARD.ground * CARD.pixelsPerUnit);
    g.scale(CARD.pixelsPerUnit * player.height, -CARD.pixelsPerUnit * player.height);
    g.lineCap = "round";
    g.lineJoin = "round";
    body(g, player);
    g.save();
    g.translate(0, 1.1);
    g.rotate(player.headTilt);
    g.scale(player.headScale, player.headScale);
    g.translate(0, HEAD.ry * 0.94);
    for (const side of [-1, 1] as const) solid(g, (p) => { p.ellipse(side * 0.44, -0.02, 0.06, 0.085, 0, 0, Math.PI * 2); }, player.look.skin, [0.02, 0.02], LINE / Math.sqrt(player.headScale));
    solid(g, (p) => softSquare(p, HEAD.rx, HEAD.ry), player.look.skin, [0.06, 0.05], LINE / Math.sqrt(player.headScale));
    face(g, player);
    headwear(g, player);
    g.restore();
    arm(g, player, -1, player.leftHand);
    arm(g, player, 1, player.rightHand);
  });
  if (!paperEdge) return drawing;
  return canvas(w, h, (g) => {
    const silhouette = (color: string) => canvas(w, h, (s) => {
      s.drawImage(drawing, 0, 0);
      s.globalCompositeOperation = "source-in";
      s.fillStyle = color;
      s.fillRect(0, 0, w, h);
    });
    for (const [color, radius] of [["#b9a58d", 21], ["#fffaf0", 17]] as const) {
      const shape = silhouette(color);
      for (let i = 0; i < 40; i++) g.drawImage(shape, Math.cos((i / 40) * 2 * Math.PI) * radius, Math.sin((i / 40) * 2 * Math.PI) * radius);
    }
    g.drawImage(drawing, 0, 0);
  });
};
