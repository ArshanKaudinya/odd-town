/** Speech bubbles: the words a character says, drawn above their head in the look of the captions. */
import { projectPoint, type Camera } from "./camera.ts";
import { clamp, type Vec3 } from "./geometry.ts";
import { WIDTH } from "./timing.ts";

/** `at` is the top of the speaker's head in the scene. */
export interface Speech { readonly text: string; readonly since: number; readonly at: Vec3 }
export interface BubbleLook { readonly font: string; readonly size: number; readonly fill: string; readonly ink: string; readonly edge: number }
type Ink = CanvasRenderingContext2D;

const WIDEST_LINE = 600;
const SIDE_MARGIN = 60;
const HIGHEST = 170;
const PADDING = [44, 30] as const;
const TAIL = 58;
const WIDEST_TEXT = WIDTH - 2 * (SIDE_MARGIN + PADDING[0]);

/** The fewest lines that fit, broken where the lines come out most even. */
const wrapped = (ctx: Ink, text: string) => {
  const words = text.split(" ");
  const width = (line: string) => ctx.measureText(line).width;
  if (width(text) <= WIDEST_LINE || words.length === 1) return [text];
  const splits = words.slice(1).map((_, i) => [words.slice(0, i + 1).join(" "), words.slice(i + 1).join(" ")]);
  return splits.reduce((best, split) => (Math.max(...split.map(width)) < Math.max(...best.map(width)) ? split : best));
};

export const drawSpeech = (ctx: Ink, { text, since, at }: Speech, camera: Camera, { font, size, fill, ink, edge }: BubbleLook) => {
  if (since < 0) return;
  const head = projectPoint(camera, at);
  if (!head) return;
  ctx.save();
  ctx.font = `${size}px "${font}"`;
  const lines = wrapped(ctx, text);
  /** Two lines of the widest letters are smaller, rather than running out of the picture. */
  const fitted = size * Math.min(1, WIDEST_TEXT / Math.max(...lines.map((line) => ctx.measureText(line).width)));
  ctx.font = `${fitted}px "${font}"`;
  const [halfWidth, height] = [Math.max(...lines.map((line) => ctx.measureText(line).width)) / 2 + PADDING[0], lines.length * fitted * 1.16 + PADDING[1] * 2];
  const x = clamp(head[0], halfWidth + SIDE_MARGIN, Math.max(halfWidth + SIDE_MARGIN, WIDTH - halfWidth - SIDE_MARGIN));
  const top = Math.max(HIGHEST, head[1] - TAIL - 14 - height);
  const tip = [clamp(head[0], x - halfWidth + 60, x + halfWidth - 60), Math.max(top + height + 26, Math.min(head[1] - 14, top + height + TAIL))] as const;
  const pop = 1 - Math.exp(-20 * since) * Math.cos(24 * since);
  ctx.translate(...tip);
  ctx.scale(pop, pop);
  ctx.translate(-tip[0], -tip[1]);
  ctx.beginPath();
  const [left, right, bottom, r] = [x - halfWidth, x + halfWidth, top + height, Math.min(46, height / 2)];
  ctx.moveTo(tip[0] + 26, bottom);
  ctx.lineTo(tip[0], tip[1]);
  ctx.lineTo(tip[0] - 26, bottom);
  ctx.arcTo(left, bottom, left, top, r);
  ctx.arcTo(left, top, right, top, r);
  ctx.arcTo(right, top, right, bottom, r);
  ctx.arcTo(right, bottom, left, bottom, r);
  ctx.closePath();
  ctx.lineJoin = "round";
  ctx.lineWidth = edge * 2;
  ctx.strokeStyle = ink;
  ctx.stroke();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.fillStyle = ink;
  ctx.textAlign = "center";
  lines.forEach((line, i) => ctx.fillText(line, x, top + PADDING[1] + fitted * (0.94 + i * 1.16)));
  ctx.restore();
};
