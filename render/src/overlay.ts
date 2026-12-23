/** Captions and stickers, drawn on top of every style. */
import { clamp, noise } from "./geometry.ts";
import { timedShots, type Production } from "./production.ts";
import { PALETTE as P } from "./palette.ts";
import { drawSpeech, type BubbleLook } from "./speech.ts";
import type { Staged } from "./director.ts";
import { HEIGHT, WIDTH, type Word } from "./timing.ts";

export const PAPER_FONT = "Lilita One";
export const BOLD_FONT = "DejaVu Sans";
/** "bold" reproduces the caption style of roblox-reels: white capitals, thick black edge, key words in yellow. "storybook" is cream lettering with a plum edge, and stickers on tags of cream card. */
export type OverlayLook = "paper" | "bold" | "storybook";
type Ink = CanvasRenderingContext2D;

const CAPTION_Y = HEIGHT * 0.7;
const MAX_CHARACTERS: Record<OverlayLook, number> = { paper: 12, bold: 17, storybook: 14 };
/** Platform buttons cover the right edge, so text stays inside this width. */
const SAFE_WIDTH = WIDTH - 2 * 140;
const STICKER_SECONDS = 1.5;

interface Caption { readonly words: readonly { readonly text: string; readonly key: boolean }[]; readonly start: number; readonly end: number }
interface Sticker { readonly text: string; readonly start: number; readonly end: number }

const plain = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N} ]/gu, "").trim();
/** The words of a line that make up its highlighted phrase. */
const phraseIn = (words: readonly Word[], phrase: string): ReadonlySet<Word> => {
  const wanted = plain(phrase).split(" ").filter(Boolean);
  const from = wanted.length ? words.findIndex((_, i) => wanted.every((w, k) => plain(words[i + k]?.text ?? "") === w)) : -1;
  return new Set(from < 0 ? [] : words.slice(from, from + wanted.length));
};
const captionsOf = ({ story, timing }: Production, look: OverlayLook): Caption[] => timing.lines.flatMap((line, l) => {
  const groups: Word[][] = [];
  line.words.forEach((word, i) => {
    const current = groups.at(-1);
    const brokeSentence = i > 0 && /[,?.!:;]$/.test(line.words[i - 1]!.text);
    if (!current || brokeSentence || [...current, word].map((w) => w.text).join(" ").length > MAX_CHARACTERS[look]) groups.push([word]);
    else current.push(word);
  });
  const highlighted = phraseIn(line.words, story.lines[l]!.highlight);
  return groups.map((words, g) => ({
    words: words.map((w, i) => ({ text: (look !== "bold" && i === words.length - 1 ? w.text.replace(/[,.;:]$/, "") : w.text).toUpperCase(), key: highlighted.has(w) })),
    start: words[0]!.start,
    end: groups[g + 1]?.[0]!.start ?? Math.min(line.end + 0.12, timing.lines[l + 1]?.start ?? Infinity),
  }));
});

const popIn = (since: number) => 1 - Math.exp(-22 * since) * Math.cos(26 * since) * 0.45;

const fitted = (ctx: Ink, text: string, largest: number, width: number, font = PAPER_FONT) => {
  ctx.font = `${largest}px "${font}"`;
  const size = Math.min(largest, (largest * width) / ctx.measureText(text).width);
  ctx.font = `${size}px "${font}"`;
  return { size, width: ctx.measureText(text).width };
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

const drawPaperCaption = (ctx: Ink, { words, start }: Caption, t: number) => {
  const text = words.map((w) => w.text).join(" ");
  const key = words.some((w) => w.key);
  ctx.save();
  const { size, width } = fitted(ctx, text, 104, SAFE_WIDTH - 70);
  ctx.translate(WIDTH / 2, CAPTION_Y);
  ctx.rotate((noise(start) - 0.5) * 0.05);
  const k = popIn(t - start);
  ctx.scale(k, k);
  ctx.textAlign = "center";
  tornStrip(ctx, width + 64, size * 1.32, start);
  shadowed(ctx, key ? P.heroTrim : P.cream);
  ctx.fillStyle = key ? P.cream : P.ink;
  ctx.fillText(text, 0, size * 0.355);
  ctx.restore();
};

const BLACK = "#000000";
const YELLOW = "#ffd92e";
const edged = (ctx: Ink, text: string, x: number, y: number, size: number, color: string, edge = BLACK) => {
  ctx.lineJoin = "round";
  ctx.strokeStyle = ctx.fillStyle = edge;
  ctx.lineWidth = size * 0.27;
  ctx.strokeText(text, x + size * 0.05, y + size * 0.06);
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
};
/** Where each word of a caption starts, so that key words can have a colour of their own. */
const wordByWord = (ctx: Ink, words: Caption["words"], left: number) => {
  const space = ctx.measureText(" ").width;
  let x = left;
  return words.map((w) => {
    const at = x;
    x += ctx.measureText(w.text).width + space;
    return { ...w, at };
  });
};
const drawBoldCaption = (ctx: Ink, { words }: Caption) => {
  const { size, width } = fitted(ctx, words.map((w) => w.text).join(" "), 68, SAFE_WIDTH, BOLD_FONT);
  const placed = wordByWord(ctx, words, (WIDTH - width) / 2);
  ctx.textAlign = "left";
  for (const { text, at } of placed) edged(ctx, text, at, HEIGHT * 0.715 + size * 0.365, size, BLACK);
  for (const { text, key, at } of placed) {
    ctx.fillStyle = key ? YELLOW : "#ffffff";
    ctx.fillText(text, at, HEIGHT * 0.715 + size * 0.365);
  }
};

const burst = (ctx: Ink, r: number) => {
  ctx.beginPath();
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    ctx.lineTo(Math.cos(a) * (i % 2 ? r * 0.83 : r), Math.sin(a) * (i % 2 ? r * 0.83 : r));
  }
  ctx.closePath();
};
/** Short stickers are round badges; longer ones are tilted strips. Both sit above the action. */
const drawPaperSticker = (ctx: Ink, { text, start }: Sticker, t: number) => {
  const words = text.toUpperCase();
  const since = t - start;
  const badge = words.length <= 3;
  ctx.save();
  ctx.translate(badge ? 800 : WIDTH / 2, badge ? 345 : 330);
  ctx.rotate(badge ? 0.16 : -0.05);
  const k = popIn(since) * clamp(since * 20);
  ctx.scale(k, k);
  ctx.textAlign = "center";
  const { size, width } = fitted(ctx, words, 128, badge ? 190 : 620);
  if (badge) {
    burst(ctx, 152);
    shadowed(ctx, P.cream);
    burst(ctx, 136);
  } else {
    tornStrip(ctx, width + 90, size * 1.4, start);
    shadowed(ctx, P.cream);
    tornStrip(ctx, width + 66, size * 1.2, start);
  }
  ctx.fillStyle = P.heroTrim;
  ctx.fill();
  ctx.fillStyle = P.cream;
  ctx.fillText(words, 0, size * 0.355);
  ctx.restore();
};

const drawBoldSticker = (ctx: Ink, { text, start }: Sticker, t: number) => {
  ctx.save();
  ctx.translate(text.length <= 3 ? 790 : WIDTH / 2, 350);
  const k = popIn(t - start);
  ctx.scale(k, k);
  ctx.textAlign = "center";
  const { size } = fitted(ctx, text.toUpperCase(), 170, 760, BOLD_FONT);
  edged(ctx, text.toUpperCase(), 0, size * 0.36, size, YELLOW);
  ctx.restore();
};

const [PLUM, CREAM, AMBER] = ["#2b1628", "#fff6e2", "#ffc23d"];
const drawStorybookCaption = (ctx: Ink, { words, start }: Caption, t: number) => {
  ctx.save();
  const { size, width } = fitted(ctx, words.map((w) => w.text).join(" "), 108, SAFE_WIDTH - 40);
  ctx.translate(WIDTH / 2, CAPTION_Y);
  const k = popIn(t - start);
  ctx.scale(k, k);
  const placed = wordByWord(ctx, words, -width / 2);
  ctx.textAlign = "left";
  for (const { text, at } of placed) edged(ctx, text, at, size * 0.355, size, PLUM, PLUM);
  for (const { text, key, at } of placed) {
    ctx.fillStyle = key ? AMBER : CREAM;
    ctx.fillText(text, at, size * 0.355);
  }
  ctx.restore();
};
const drawStorybookSticker = (ctx: Ink, { text, start }: Sticker, t: number) => {
  const words = text.toUpperCase();
  ctx.save();
  ctx.translate(words.length <= 3 ? 790 : WIDTH / 2, 335);
  ctx.rotate(words.length <= 3 ? 0.1 : -0.045);
  const k = popIn(t - start);
  ctx.scale(k, k);
  ctx.textAlign = "center";
  const { size, width } = fitted(ctx, words, 128, 640);
  const [w, h] = [width + 100, size * 1.45];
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
  ctx.fillText(words, 0, size * 0.355);
  ctx.restore();
};

const LOOKS: Record<OverlayLook, { readonly caption: (ctx: Ink, caption: Caption, t: number) => void; readonly sticker: (ctx: Ink, sticker: Sticker, t: number) => void; readonly bubble: BubbleLook }> = {
  paper: { caption: drawPaperCaption, sticker: drawPaperSticker, bubble: { font: PAPER_FONT, size: 66, fill: P.cream, ink: P.ink, edge: 5 } },
  storybook: { caption: drawStorybookCaption, sticker: drawStorybookSticker, bubble: { font: PAPER_FONT, size: 66, fill: CREAM, ink: PLUM, edge: 6 } },
  bold: { caption: drawBoldCaption, sticker: drawBoldSticker, bubble: { font: BOLD_FONT, size: 54, fill: "#ffffff", ink: BLACK, edge: 8 } },
};

export const createOverlay = (production: Production, look: OverlayLook) => {
  const captions = captionsOf(production, look);
  const stickers: Sticker[] = timedShots(production).filter(({ shot }) => shot.sticker).map(({ shot, hitAt, until }) => ({ text: shot.sticker, start: hitAt, end: Math.min(until, hitAt + STICKER_SECONDS) }));
  return (ctx: Ink, { t, speech, camera }: Staged) => {
    if (speech) drawSpeech(ctx, speech, camera, LOOKS[look].bubble);
    const sticker = stickers.find((s) => t >= s.start && t < s.end);
    if (sticker) LOOKS[look].sticker(ctx, sticker, t);
    const caption = captions.find((c) => t >= c.start && t < c.end);
    if (caption) LOOKS[look].caption(ctx, caption, t);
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
