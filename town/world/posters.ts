/** Everything written and painted on what can be used in town, on one sheet. */
import * as THREE from "three";
import type { Pair } from "./carving.ts";
import { INK } from "./solids.ts";

type Pen = CanvasRenderingContext2D;
const SHEET = 1024;
const LETTERS = '100px "Lilita One", sans-serif';
const [CREAM, RED, NAVY, TEAL, GOLD] = ["#fff6e2", "#e8604f", "#2f3f6b", "#3f9c9a", "#ffcf3f"] as const;

const fill = (pen: Pen, color: string, w: number, h: number) => { pen.fillStyle = color; pen.fillRect(0, 0, w, h); };
/** As large as the room lets it be. */
const words = (pen: Pen, text: string, color: string, [x, y]: Pair, [w, h]: Pair) => {
  pen.font = LETTERS;
  pen.font = LETTERS.replace("100", String(Math.min(h, (100 * w) / pen.measureText(text).width)));
  pen.textAlign = "center"; pen.textBaseline = "middle"; pen.fillStyle = color; pen.fillText(text, x, y);
};
/** Painted with a line round it. */
const shape = (pen: Pen, color: string, draw: () => void, line = 7) => { pen.beginPath(); draw(); pen.fillStyle = color; pen.fill(); if (!line) return; pen.strokeStyle = INK; pen.lineWidth = line; pen.lineJoin = pen.lineCap = "round"; pen.stroke(); };
const oval = (pen: Pen, color: string, x: number, y: number, rx: number, ry: number, line?: number, turn = 0) => shape(pen, color, () => pen.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2), line);
const outline = (pen: Pen, points: readonly Pair[]) => () => { points.forEach(([x, y], i) => { if (i) pen.lineTo(x, y); else pen.moveTo(x, y); }); pen.closePath(); };
const stroke = (pen: Pen, color: string, width: number, points: readonly Pair[]) => { pen.beginPath(); points.forEach(([x, y], i) => { if (i) pen.lineTo(x, y); else pen.moveTo(x, y); }); pen.strokeStyle = color; pen.lineWidth = width; pen.lineJoin = pen.lineCap = "round"; pen.stroke(); };

/** The face of the cash machine. */
const screen = (pen: Pen, w: number, h: number) => { fill(pen, "#1f5a5c", w, h); for (let y = 6; y < h; y += 12) { pen.fillStyle = "#276a6b"; pen.fillRect(0, y, w, 4); } };
const GREEN = "#aef5c4";
const smile = (pen: Pen, w: number, h: number) => { pen.beginPath(); pen.arc(w / 2, h * 0.52, h * 0.24, 0.35, Math.PI - 0.35); pen.strokeStyle = GREEN; pen.lineWidth = 9; pen.lineCap = "round"; pen.stroke(); };
const face = (areOpen: boolean) => (pen: Pen, w: number, h: number) => { screen(pen, w, h); for (const x of [0.3, 0.7]) oval(pen, GREEN, w * x, h * 0.4, 10, areOpen ? 16 : 3, 0); smile(pen, w, h); };

const stripes = (pen: Pen, w: number, h: number) => { for (const side of [0, 1]) for (const [i, color] of [RED, GOLD, NAVY].entries()) { pen.fillStyle = color; pen.fillRect(side ? w - (i + 1) * 28 : i * 28, 0, 28, h); } };
/** Three bodies without heads, for whoever stands behind them. */
const seaside = (pen: Pen, w: number, h: number) => {
  fill(pen, "#8fdbe8", w, h);
  pen.fillStyle = "#3aa3b8"; pen.fillRect(0, h * 0.5, w, h * 0.3); pen.fillStyle = "#f0dcaa"; pen.fillRect(0, h * 0.76, w, h * 0.24);
  for (const [x, y] of [[0.06, 0.58], [0.3, 0.63], [0.62, 0.57], [0.68, 0.68], [0.93, 0.62]] as const) stroke(pen, "#c9f1f2", 7, [[w * x - 24, h * y], [w * x, h * y - 6], [w * x + 24, h * y]]);
  const [left, middle, right] = [w * 0.185, w * 0.5, w * 0.815];
  const skin = "#f2bd94";
  /** A mermaid. */
  shape(pen, "#4fae8a", () => { pen.moveTo(left - 62, h * 0.52); pen.quadraticCurveTo(left - 80, h * 0.9, left + 30, h * 0.9); pen.quadraticCurveTo(left + 96, h * 0.9, left + 112, h * 0.72); pen.lineTo(left + 138, h * 0.76); pen.quadraticCurveTo(left + 120, h * 1.0, left + 20, h * 0.985); pen.quadraticCurveTo(left - 130, h * 0.98, left - 62, h * 0.52); });
  shape(pen, "#4fae8a", () => { pen.moveTo(left - 62, h * 0.52); pen.lineTo(left + 62, h * 0.52); pen.quadraticCurveTo(left + 70, h * 0.8, left + 20, h * 0.93); pen.lineTo(left - 40, h * 0.9); pen.quadraticCurveTo(left - 76, h * 0.72, left - 62, h * 0.52); });
  shape(pen, "#7fd0a6", () => { pen.moveTo(left + 116, h * 0.76); pen.quadraticCurveTo(left + 84, h * 0.62, left + 104, h * 0.52); pen.quadraticCurveTo(left + 128, h * 0.6, left + 130, h * 0.66); pen.quadraticCurveTo(left + 150, h * 0.56, left + 176, h * 0.58); pen.quadraticCurveTo(left + 172, h * 0.74, left + 136, h * 0.78); pen.closePath(); });
  for (const [dx, y] of [[-30, 0.62], [4, 0.62], [36, 0.62], [-14, 0.71], [20, 0.71], [2, 0.8]] as const) { pen.beginPath(); pen.arc(left + dx, h * y, 14, 0.2, Math.PI - 0.2); pen.strokeStyle = "#2f7f66"; pen.lineWidth = 5; pen.stroke(); }
  shape(pen, skin, () => { pen.moveTo(left - 34, 0); pen.quadraticCurveTo(left - 34, h * 0.12, left - 92, h * 0.17); pen.quadraticCurveTo(left - 122, h * 0.3, left - 104, h * 0.5); pen.lineTo(left + 104, h * 0.5); pen.quadraticCurveTo(left + 122, h * 0.3, left + 92, h * 0.17); pen.quadraticCurveTo(left + 34, h * 0.12, left + 34, 0); pen.closePath(); });
  for (const side of [-1, 1]) { stroke(pen, INK, 5, [[left + side * 66, h * 0.3], [left + side * 62, h * 0.5]]); oval(pen, "#ff8f6b", left + side * 32, h * 0.33, 31, 27); for (const by of [-10, 0, 10]) stroke(pen, "#d9593f", 4, [[left + side * 32, h * 0.38], [left + side * 32 + by * 1.5, h * 0.29]]); }
  /** A strong man of the old school. */
  for (const side of [-1, 1]) shape(pen, skin, () => pen.rect(middle + side * 34 - 24, h * 0.72, 48, h * 0.32));
  shape(pen, skin, () => { pen.moveTo(middle - 36, 0); pen.quadraticCurveTo(middle - 40, h * 0.1, middle - 104, h * 0.13); pen.quadraticCurveTo(middle - 160, h * 0.22, middle - 146, h * 0.42); pen.lineTo(middle - 96, h * 0.44); pen.lineTo(middle + 96, h * 0.44); pen.lineTo(middle + 146, h * 0.42); pen.quadraticCurveTo(middle + 160, h * 0.22, middle + 104, h * 0.13); pen.quadraticCurveTo(middle + 40, h * 0.1, middle + 36, 0); pen.closePath(); });
  pen.save();
  shape(pen, CREAM, outline(pen, [[middle - 58, h * 0.13], [middle - 30, h * 0.24], [middle + 30, h * 0.24], [middle + 58, h * 0.13], [middle + 84, h * 0.4], [middle + 60, h * 0.62], [middle + 66, h * 0.8], [middle - 66, h * 0.8], [middle - 60, h * 0.62], [middle - 84, h * 0.4]]));
  pen.clip();
  for (let y = 0.27; y < 0.8; y += 0.11) { pen.fillStyle = RED; pen.fillRect(middle - 100, h * y, 200, h * 0.055); }
  pen.restore();
  stroke(pen, INK, 7, [[middle - 58, h * 0.13], [middle - 30, h * 0.24], [middle + 30, h * 0.24], [middle + 58, h * 0.13], [middle + 84, h * 0.4], [middle + 60, h * 0.62], [middle + 66, h * 0.8], [middle - 66, h * 0.8], [middle - 60, h * 0.62], [middle - 84, h * 0.4], [middle - 58, h * 0.13]]);
  stroke(pen, INK, 16, [[middle - 150, h * 0.5], [middle + 150, h * 0.5]]);
  for (const side of [-1, 1]) { oval(pen, "#4b4356", middle + side * 158, h * 0.5, 32, 32); oval(pen, skin, middle + side * 112, h * 0.49, 25, 21); }
  /** A lobster with somewhere to be. */
  for (const side of [-1, 1]) for (const y of [0.52, 0.62, 0.72]) stroke(pen, INK, 9, [[right + side * 56, h * y], [right + side * 100, h * (y + 0.04)], [right + side * 112, h * (y + 0.14)]]);
  for (const side of [-1, 1]) {
    shape(pen, "#d9483b", () => { pen.moveTo(right + side * 50, h * 0.22); pen.quadraticCurveTo(right + side * 110, h * 0.24, right + side * 112, h * 0.38); pen.lineTo(right + side * 84, h * 0.42); pen.quadraticCurveTo(right + side * 80, h * 0.34, right + side * 50, h * 0.36); pen.closePath(); });
    shape(pen, RED, () => { pen.moveTo(right + side * 84, h * 0.4); pen.quadraticCurveTo(right + side * 60, h * 0.56, right + side * 92, h * 0.68); pen.lineTo(right + side * 100, h * 0.53); pen.lineTo(right + side * 122, h * 0.66); pen.quadraticCurveTo(right + side * 148, h * 0.5, right + side * 118, h * 0.38); pen.closePath(); });
  }
  shape(pen, "#d9483b", () => { pen.moveTo(right - 50, h * 0.86); pen.lineTo(right - 74, h * 1.02); pen.lineTo(right + 74, h * 1.02); pen.lineTo(right + 50, h * 0.86); pen.closePath(); });
  shape(pen, RED, () => { pen.moveTo(right - 40, 0); pen.quadraticCurveTo(right - 44, h * 0.1, right - 72, h * 0.18); pen.quadraticCurveTo(right - 82, h * 0.6, right - 46, h * 0.9); pen.lineTo(right + 46, h * 0.9); pen.quadraticCurveTo(right + 82, h * 0.6, right + 72, h * 0.18); pen.quadraticCurveTo(right + 44, h * 0.1, right + 40, 0); pen.closePath(); });
  for (const y of [0.52, 0.65, 0.78]) stroke(pen, "#a8322a", 6, [[right - 58, h * y], [right, h * (y + 0.035)], [right + 58, h * y]]);
  /** With a tie. */
  shape(pen, NAVY, outline(pen, [[right - 15, h * 0.12], [right + 15, h * 0.12], [right + 10, h * 0.19], [right + 22, h * 0.43], [right, h * 0.5], [right - 22, h * 0.43], [right - 10, h * 0.19]]), 6);
};

/** One square of the hopscotch. */
const chalked = (nth: number, color: string) => ({ at: [nth * 66, 956] as Pair, size: [64, 64] as Pair, draw: (pen: Pen, w: number, h: number) => { fill(pen, color, w, h); pen.strokeStyle = CREAM; pen.lineWidth = 6; pen.strokeRect(5, 5, w - 10, h - 10); words(pen, String(nth + 1), CREAM, [w / 2, h * 0.55], [w * 0.5, h * 0.62]); } });
/** Four kinds of weather and a hand that points to none of them for long. */
const dial = (pen: Pen, w: number, h: number) => { fill(pen, CREAM, w, h); for (const [i, color] of ["#8fd0f0", "#f3a0b6", GOLD, "#f0883a"].entries()) { pen.beginPath(); pen.moveTo(w / 2, h / 2); pen.arc(w / 2, h / 2, w * 0.48, Math.PI * (0.5 + i / 2), Math.PI * (1 + i / 2)); pen.fillStyle = color; pen.fill(); } };

interface Drawing { readonly at: Pair; readonly size: Pair; readonly draw: (pen: Pen, w: number, h: number) => void }
const DRAWINGS = {
  awake: { at: [0, 480], size: [180, 112], draw: face(true) },
  blinking: { at: [190, 480], size: [180, 112], draw: face(false) },
  counting: { at: [380, 480], size: [180, 112], draw: (pen, w, h) => { screen(pen, w, h); for (const [x, y] of [[0.28, 0.64], [0.5, 0.44], [0.72, 0.64]] as const) { oval(pen, GREEN, w * x, h * y, 25, 25, 0); words(pen, "C", "#1f5a5c", [w * x, h * y + 3], [40, 38]); } } },
  thanking: { at: [570, 480], size: [180, 112], draw: (pen, w, h) => { screen(pen, w, h); words(pen, "TA", GREEN, [w / 2, h * 0.54], [w * 0.7, h * 0.72]); } },
  collection: { at: [760, 480], size: [256, 192], draw: (pen, w, h) => { fill(pen, CREAM, w, h); words(pen, "NEXT POST", INK, [w / 2, h * 0.27], [w * 0.86, h * 0.3]); words(pen, "SOON-ISH", RED, [w / 2, h * 0.68], [w * 0.86, h * 0.36]); } },
  prices: { at: [0, 602], size: [360, 160], draw: (pen, w, h) => { fill(pen, "#b98242", w, h); pen.fillStyle = "#3c4a46"; pen.fillRect(10, 10, w - 20, h - 20); words(pen, "SORRY  2", "#fbf3e0", [w / 2, h * 0.33], [w * 0.8, h * 0.34]); words(pen, "VERY SORRY  5", "#ffd98a", [w / 2, h * 0.69], [w * 0.84, h * 0.3]); } },
  bout: { at: [0, 772], size: [880, 96], draw: (pen, w, h) => { fill(pen, CREAM, w, h); stripes(pen, w, h); words(pen, "TONIGHT: BISCUITS AT STAKE", INK, [w / 2, h * 0.55], [w * 0.76, h * 0.72]); } },
  rules: { at: [370, 602], size: [300, 160], draw: (pen, w, h) => { fill(pen, CREAM, w, h); words(pen, "ASK THE DUCK", INK, [w / 2, h * 0.35], [w * 0.86, h * 0.36]); words(pen, "BEFORE FISHING", TEAL, [w / 2, h * 0.7], [w * 0.84, h * 0.3]); } },
  coin: { at: [890, 772], size: [128, 96], draw: (pen, w, h) => { fill(pen, CREAM, w, h); words(pen, "1 COIN", RED, [w / 2, h * 0.55], [w * 0.82, h * 0.7]); } },
  squares: { at: [680, 686], size: [80, 80], draw: (pen, w, h) => { fill(pen, "#fbeed8", w, h); pen.fillStyle = "#8a5a43"; for (let i = 0; i < 64; i++) if ((i + (i >> 3)) % 2) pen.fillRect(((i % 8) * w) / 8, ((i >> 3) * h) / 8, w / 8, h / 8); } },
  dedication: { at: [0, 878], size: [620, 72], draw: (pen, w, h) => { fill(pen, GOLD, w, h); words(pen, "FOR MABEL, WHO PREFERRED INDOORS", INK, [w / 2, h * 0.55], [w * 0.92, h * 0.72]); } },
  "hop-1": chalked(0, RED), "hop-2": chalked(1, TEAL), "hop-3": chalked(2, "#d99a1e"), "hop-4": chalked(3, "#7a6bc0"), "hop-5": chalked(4, "#4f8fc4"), "hop-6": chalked(5, "#d9688f"), "hop-7": chalked(6, "#5f9f52"), "hop-8": chalked(7, "#c9743a"),
  telephone: { at: [532, 956], size: [300, 64], draw: (pen, w, h) => { fill(pen, CREAM, w, h); words(pen, "IT IS FOR YOU", RED, [w / 2, h * 0.55], [w * 0.9, h * 0.72]); } },
  maybe: { at: [630, 878], size: [388, 72], draw: (pen, w, h) => { fill(pen, CREAM, w, h); words(pen, "EVERYBODY WINS (MAYBE)", INK, [w / 2, h * 0.55], [w * 0.92, h * 0.66]); } },
  plaque: { at: [770, 680], size: [250, 86], draw: (pen, w, h) => { fill(pen, GOLD, w, h); words(pen, "STATUE", INK, [w / 2, h * 0.32], [w * 0.8, h * 0.44]); words(pen, "BACK IN 5 MINUTES", "#8a5a22", [w / 2, h * 0.76], [w * 0.88, h * 0.34]); } },
  "no-digging": { at: [840, 956], size: [112, 64], draw: (pen, w, h) => { fill(pen, CREAM, w, h); words(pen, "NOTHING", INK, [w / 2, h * 0.32], [w * 0.86, h * 0.42]); words(pen, "DOWN HERE", RED, [w / 2, h * 0.73], [w * 0.86, h * 0.4]); } },
  dial: { at: [680, 602], size: [76, 76], draw: dial },
  seaside: { at: [0, 0], size: [1024, 470], draw: seaside },
} as const satisfies Readonly<Record<string, Drawing>>;
export type Poster = keyof typeof DRAWINGS;

/** Somewhere on the sheet that is white, for what has no picture on it. */
const WHITE = { at: [960, 960], size: 40 } as const;
export const WHITE_SPOT: Pair = [(WHITE.at[0] + WHITE.size / 2) / SHEET, 1 - (WHITE.at[1] + WHITE.size / 2) / SHEET];
/** Where on the sheet it is, in shares of the sheet from its bottom left. */
export const edgesOf = (name: Poster) => { const { at: [x, y], size: [w, h] } = DRAWINGS[name]; return { left: (x + 1) / SHEET, right: (x + w - 1) / SHEET, top: 1 - (y + 1) / SHEET, bottom: 1 - (y + h - 1) / SHEET }; };
export const createPosters = () => {
  const canvas = Object.assign(document.createElement("canvas"), { width: SHEET, height: SHEET });
  const [pen, sheet] = [canvas.getContext("2d")!, new THREE.CanvasTexture(canvas)];
  sheet.colorSpace = THREE.SRGBColorSpace; sheet.anisotropy = 8;
  const draw = () => {
    fill(pen, CREAM, SHEET, SHEET);
    pen.fillStyle = "#ffffff"; pen.fillRect(...WHITE.at, WHITE.size, WHITE.size);
    for (const { at: [x, y], size: [w, h], draw: drawOne } of Object.values<Drawing>(DRAWINGS)) { pen.save(); pen.translate(x, y); pen.beginPath(); pen.rect(0, 0, w, h); pen.clip(); drawOne(pen, w, h); pen.restore(); }
    sheet.needsUpdate = true;
  };
  draw();
  /** The letters may arrive later than the town. */
  if (!document.fonts.check(LETTERS)) void document.fonts.load(LETTERS).then(draw, () => undefined);
  return sheet;
};
