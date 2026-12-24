/** Captions and stickers, drawn on top of every style. */
import { captionsOf, type Caption, type CaptionWord } from "./captions.ts";
import { areaOf, shareWithin } from "./camera.ts";
import { clamp, noise } from "./geometry.ts";
import { landingsIn } from "./landings.ts";
import type { Production } from "./production.ts";
import { PALETTE as P } from "./palette.ts";
import { drawSpeech, type BubbleLook } from "./speech.ts";
import { headOf, type Staged } from "./director.ts";
import { stickersOf, type Sticker } from "./stickers.ts";
import { HEIGHT, WIDTH } from "./timing.ts";

export const PAPER_FONT = "Lilita One";
export const BOLD_FONT = "DejaVu Sans";
/** "bold" is white capitals with a thick black edge, as in roblox-reels. "storybook" is cream lettering with a plum edge, and stickers on tags of cream card. */
export type OverlayLook = "paper" | "bold" | "storybook";
type Ink = CanvasRenderingContext2D;

/** The middle of the captions: two lines end below every face the camera keeps in sight, and above the platform's own words. */
const CAPTION_Y = 1412;
/** Platform buttons cover the right edge, so text stays inside this width. */
const SAFE_WIDTH = WIDTH - 2 * 140;
const LINE_PITCH = 1.14;
/** From the middle of a capital down to its foot, in type sizes. Both fonts agree. */
const HALF_CAPITAL = 0.36;

const popIn = (since: number) => 1 - Math.exp(-22 * since) * Math.cos(26 * since) * 0.45;

interface Lettering { readonly font: string; readonly largest: number; readonly width: number }
/** Sets the largest type in which every line fits, and leaves it on the pen. */
const fitted = (ctx: Ink, lines: readonly string[], { font, largest, width }: Lettering) => {
  const widest = () => Math.max(...lines.map((line) => ctx.measureText(line).width));
  ctx.font = `${largest}px "${font}"`;
  const size = Math.min(largest, (largest * width) / widest());
  ctx.font = `${size}px "${font}"`;
  return { size, width: widest() };
};

interface Row { /** The foot of its letters, from the middle of the caption. */ readonly y: number; readonly width: number; readonly words: readonly (CaptionWord & { readonly at: number })[] }
/** Scripts that are read from right to left. */
const RIGHT_TO_LEFT = /[\p{Script=Hebrew}\p{Script=Arabic}\p{Script=Syriac}\p{Script=Thaana}\p{Script=Nko}]/u;
/** Where each word of a caption goes, around its middle, so that words can have colours of their own. */
const rowsOf = (ctx: Ink, { lines }: Caption, lettering: Lettering): { readonly size: number; readonly rows: readonly Row[] } => {
  const { size } = fitted(ctx, lines.map((words) => words.map(({ text }) => text).join(" ")), lettering);
  const space = ctx.measureText(" ").width;
  const reversed = lines.flat().some(({ text }) => RIGHT_TO_LEFT.test(text));
  /** The pen is saved around every caption, so this ends with it. */
  ctx.direction = reversed ? "rtl" : "ltr";
  ctx.textAlign = "left";
  const rows = lines.map((spoken, i): Row => {
    const words = reversed ? spoken.toReversed() : spoken;
    const widths = words.map(({ text }) => ctx.measureText(text).width);
    const width = widths.reduce((sum, one) => sum + one + space, -space);
    let at = -width / 2;
    return { y: (i - (lines.length - 1) / 2) * size * LINE_PITCH + size * HALF_CAPITAL, width, words: words.map((word, w) => { const placed = { ...word, at }; at += widths[w]! + space; return placed; }) };
  });
  return { size, rows };
};
/** Whether a word shows its colour: each does while it is spoken, and key words keep it. */
const lighting = ({ lines }: Caption, t: number) => {
  const spoken = lines.flat().findLast(({ start }) => t >= start)?.start;
  return ({ start, key }: CaptionWord) => start === spoken || (key && t >= start);
};

const tornStrip = (ctx: Ink, w: number, h: number, seed: number) => {
  const teeth = 5;
  ctx.beginPath();
  ctx.moveTo(-w / 2, -h / 2);
  ctx.lineTo(w / 2, -h / 2 + 3);
  for (let i = 0; i <= teeth; i++) ctx.lineTo(w / 2 + (i % 2 ? 10 : -4) + noise(seed + i) * 7, -h / 2 + (h * i) / teeth);
  ctx.lineTo(-w / 2, h / 2 - 2);
  for (let i = teeth; i >= 0; i--) ctx.lineTo(-w / 2 - (i % 2 ? 10 : -4) - noise(seed + 20 + i) * 7, -h / 2 + (h * i) / teeth);
  ctx.closePath();
};
const shadowed = (ctx: Ink, color: string) => {
  ctx.save();
  ctx.translate(7, 11);
  ctx.fillStyle = "rgba(42,35,66,0.28)";
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = color;
  ctx.fill();
};

const drawPaperCaption = (ctx: Ink, caption: Caption, t: number) => {
  const { start } = caption;
  ctx.save();
  const { size, rows } = rowsOf(ctx, caption, { font: PAPER_FONT, largest: 104, width: SAFE_WIDTH - 70 });
  ctx.translate(WIDTH / 2, CAPTION_Y);
  ctx.rotate((noise(start) - 0.5) * 0.04);
  const k = popIn(t - start);
  ctx.scale(k, k);
  for (const { y, width } of rows) {
    ctx.save();
    ctx.translate(0, y - size * HALF_CAPITAL);
    tornStrip(ctx, width + 64, size * 1.16, start + y);
    shadowed(ctx, P.cream);
    ctx.restore();
  }
  const isLit = lighting(caption, t);
  for (const { y, words } of rows) for (const word of words) {
    ctx.fillStyle = isLit(word) ? P.heroTrim : P.ink;
    ctx.fillText(word.text, word.at, y);
  }
  ctx.restore();
};

const BLACK = "#000000";
const YELLOW = "#ffd92e";
const EDGE = 0.27;
const edged = (ctx: Ink, text: string, x: number, y: number, size: number, color: string, edge = BLACK) => {
  ctx.lineJoin = "round";
  ctx.strokeStyle = ctx.fillStyle = edge;
  ctx.lineWidth = size * EDGE;
  ctx.strokeText(text, x + size * 0.05, y + size * 0.06);
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
};
/** Letters straight on the picture, with an edge that keeps them readable on anything. */
const drawEdgedWords = (ctx: Ink, caption: Caption, lettering: Lettering, t: number, colors: { readonly resting: string; readonly lit: string; readonly edge: string }) => {
  const { size, rows } = rowsOf(ctx, caption, lettering);
  const isLit = lighting(caption, t);
  for (const { y, words } of rows) for (const { text, at } of words) edged(ctx, text, at, y, size, colors.edge, colors.edge);
  for (const { y, words } of rows) for (const word of words) {
    ctx.fillStyle = isLit(word) ? colors.lit : colors.resting;
    ctx.fillText(word.text, word.at, y);
  }
};
const drawBoldCaption = (ctx: Ink, caption: Caption, t: number) => {
  ctx.save();
  ctx.translate(WIDTH / 2, CAPTION_Y);
  drawEdgedWords(ctx, caption, { font: BOLD_FONT, largest: 92, width: SAFE_WIDTH }, t, { resting: "#ffffff", lit: YELLOW, edge: BLACK });
  ctx.restore();
};

/** Every way to put words on a number of lines. */
const splitInto = (words: readonly string[], lines: number): string[][] => lines === 1 ? [[words.join(" ")]]
  : words.slice(lines - 1).flatMap((_, i) => splitInto(words.slice(i + 1), lines - 1).map((rest) => [words.slice(0, i + 1).join(" "), ...rest]));
/** A sticker's words on as few lines as keep them large: a title needs two or three. */
const STICKER_HEIGHT = 225;
const WORTH_ANOTHER_LINE = 1.25;
const stacked = (ctx: Ink, text: string, lettering: Lettering) => {
  const words = text.toUpperCase().split(" ");
  const sized = [1, 2, 3].flatMap((count) => splitInto(words, count)).map((lines) =>
    ({ lines, ...fitted(ctx, lines, { ...lettering, largest: Math.min(lettering.largest, lines.length > 1 ? STICKER_HEIGHT / (lines.length * LINE_PITCH) : Infinity) }) }));
  const best = sized.reduce((chosen, way) => (way.size > chosen.size * (way.lines.length > chosen.lines.length ? WORTH_ANOTHER_LINE : 1) ? way : chosen));
  ctx.font = `${best.size}px "${lettering.font}"`;
  const footOf = (i: number) => (i - (best.lines.length - 1) / 2) * best.size * LINE_PITCH + best.size * HALF_CAPITAL;
  return { ...best, rows: best.lines.map((line, i) => ({ line, y: footOf(i) })), /** Of the lines together, without any margin. */ tall: best.size * LINE_PITCH * (best.lines.length - 1) };
};

const burst = (ctx: Ink, r: number) => {
  ctx.beginPath();
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    ctx.lineTo(Math.cos(a) * (i % 2 ? r * 0.83 : r), Math.sin(a) * (i % 2 ? r * 0.83 : r));
  }
  ctx.closePath();
};
/** Stickers sit above the action, clear of the platform's top bar. */
const STICKER_Y = 305;
/** Short stickers are round badges; longer ones are tilted strips. */
const drawPaperSticker = (ctx: Ink, { text, start }: Sticker, t: number, middle: number) => {
  const since = t - start;
  const badge = text.length <= 3;
  ctx.save();
  ctx.translate(badge ? 800 : WIDTH / 2, middle);
  ctx.rotate(badge ? 0.16 : -0.04);
  const k = popIn(since) * clamp(since * 20);
  ctx.scale(k, k);
  ctx.textAlign = "center";
  const { size, width, tall, rows } = stacked(ctx, text, { font: PAPER_FONT, largest: 128, width: badge ? 190 : 680 });
  if (badge) {
    burst(ctx, 152);
    shadowed(ctx, P.cream);
    burst(ctx, 136);
  } else {
    tornStrip(ctx, width + 90, tall + size * 1.4, start);
    shadowed(ctx, P.cream);
    tornStrip(ctx, width + 66, tall + size * 1.2, start);
  }
  ctx.fillStyle = P.heroTrim;
  ctx.fill();
  ctx.fillStyle = P.cream;
  for (const { line, y } of rows) ctx.fillText(line, 0, y);
  ctx.restore();
};

const drawBoldSticker = (ctx: Ink, { text, start }: Sticker, t: number, middle: number) => {
  ctx.save();
  ctx.translate(text.length <= 3 ? 790 : WIDTH / 2, middle);
  const k = popIn(t - start);
  ctx.scale(k, k);
  ctx.textAlign = "center";
  const { size, rows } = stacked(ctx, text, { font: BOLD_FONT, largest: 170, width: 780 });
  for (const { line, y } of rows) edged(ctx, line, 0, y, size, YELLOW);
  for (const { line, y } of rows) ctx.fillText(line, 0, y);
  ctx.restore();
};

const [PLUM, CREAM, AMBER] = ["#2b1628", "#fff6e2", "#ffc23d"];
const drawStorybookCaption = (ctx: Ink, caption: Caption, t: number) => {
  ctx.save();
  ctx.translate(WIDTH / 2, CAPTION_Y);
  const k = popIn(t - caption.start);
  ctx.scale(k, k);
  drawEdgedWords(ctx, caption, { font: PAPER_FONT, largest: 110, width: SAFE_WIDTH - 40 }, t, { resting: CREAM, lit: AMBER, edge: PLUM });
  ctx.restore();
};
const drawStorybookSticker = (ctx: Ink, { text, start }: Sticker, t: number, middle: number) => {
  ctx.save();
  ctx.translate(text.length <= 3 ? 790 : WIDTH / 2, middle);
  ctx.rotate(text.length <= 3 ? 0.1 : -0.04);
  const k = popIn(t - start);
  ctx.scale(k, k);
  ctx.textAlign = "center";
  const { size, width, tall, rows } = stacked(ctx, text, { font: PAPER_FONT, largest: 128, width: 680 });
  const [w, h] = [width + 100, tall + size * 1.45];
  const card = (dx: number, dy: number, grow: number) => { ctx.beginPath(); ctx.roundRect(dx - w / 2 - grow, dy - h / 2 - grow, w + grow * 2, h + grow * 2, 34 + grow); };
  ctx.fillStyle = PLUM;
  card(6, 9, 9);
  ctx.fill();
  ctx.fillStyle = CREAM;
  card(0, 0, 0);
  ctx.fill();
  ctx.strokeStyle = AMBER;
  ctx.lineWidth = 6;
  card(0, 0, -14);
  ctx.stroke();
  ctx.fillStyle = PLUM;
  for (const { line, y } of rows) ctx.fillText(line, 0, y);
  ctx.restore();
};

interface Look {
  readonly charactersPerLine: number;
  readonly caption: (ctx: Ink, caption: Caption, t: number) => void;
  readonly sticker: (ctx: Ink, sticker: Sticker, t: number, middle: number) => void;
  readonly bubble: BubbleLook;
}
const LOOKS: Record<OverlayLook, Look> = {
  paper: { charactersPerLine: 14, caption: drawPaperCaption, sticker: drawPaperSticker, bubble: { font: PAPER_FONT, size: 66, fill: P.cream, ink: P.ink, edge: 5 } },
  storybook: { charactersPerLine: 14, caption: drawStorybookCaption, sticker: drawStorybookSticker, bubble: { font: PAPER_FONT, size: 66, fill: CREAM, ink: PLUM, edge: 6 } },
  bold: { charactersPerLine: 13, caption: drawBoldCaption, sticker: drawBoldSticker, bubble: { font: BOLD_FONT, size: 54, fill: "#ffffff", ink: BLACK, edge: 8 } },
};
/** A title is never larger than this, in any look. */
const TITLE = { width: 780, height: 300 } as const;
/** The most of the middle of a face that a title may cover. */
const HIDES_FACE = 0.2;
/** The cover has no captions, so a title that would hide its lead's face goes where they would be. */
const titleMiddle = ({ camera, performers: [lead] }: Staged) => {
  if (!lead) return STICKER_Y;
  const { at, radius } = headOf(lead);
  const face = areaOf(camera, at, radius, radius);
  const title = { left: (WIDTH - TITLE.width) / 2, right: (WIDTH + TITLE.width) / 2, top: STICKER_Y - TITLE.height / 2, bottom: STICKER_Y + TITLE.height / 2 };
  return face && shareWithin(face, title) > HIDES_FACE ? CAPTION_Y : STICKER_Y;
};
/** Long after any sticker has popped into place. */
const AT_REST = 10;

/** Draws what lies over one moment of a reel, or over its cover, which only bears the title. */
export const createOverlay = (production: Production, look: OverlayLook) => {
  const { charactersPerLine, caption: drawCaption, sticker: drawSticker, bubble } = LOOKS[look];
  const captions = captionsOf(production, charactersPerLine);
  const stickers = stickersOf(production, landingsIn(production));
  return (ctx: Ink, staged: Staged, isCover: boolean) => {
    if (isCover) return drawSticker(ctx, { text: production.story.title, start: 0, end: Infinity }, AT_REST, titleMiddle(staged));
    const { t, speech, camera } = staged;
    if (speech) drawSpeech(ctx, speech, camera, bubble);
    const sticker = stickers.find(({ start, end }) => t >= start && t < end);
    if (sticker) drawSticker(ctx, sticker, t, STICKER_Y);
    const caption = captions.find(({ start, end }) => t >= start && t < end);
    if (caption) drawCaption(ctx, caption, t);
  };
};

/** Night and other moods: one colour multiplied over the finished picture. */
export const applyTint = (ctx: Ink, tint: string | undefined) => {
  if (!tint) return;
  ctx.save();
  ctx.globalCompositeOperation = "multiply";
  ctx.fillStyle = tint;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.restore();
};
