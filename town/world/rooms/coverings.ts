/** Papers for the walls and coverings for the floor, painted once over and repeated. Everything is measured in metres. */
import { lerp } from "../../drawing/geometry.ts";
import type { Hex } from "../../src/paint.ts";
import type { Covering, FLOORS, PAPERS } from "../../src/room.ts";

export type Paper = Covering<(typeof PAPERS)[number]>;
export type Floor = Covering<(typeof FLOORS)[number]>;
type Pattern = (typeof PAPERS)[number] | (typeof FLOORS)[number];
type Brush = CanvasRenderingContext2D;
interface Tile { readonly wide: number; readonly high: number; /** On ground that has the colour already. */ readonly paint: (brush: Brush, color: Hex) => void }

const channelsOf = (color: Hex) => [1, 3, 5].map((i) => Number.parseInt(color.slice(i, i + 2), 16));
const mixed = (color: Hex, other: number, by: number): Hex => `#${channelsOf(color).map((one) => Math.round(lerp(one, other, by)).toString(16).padStart(2, "0")).join("")}`;
const [BLACKISH, WHITISH] = [80, 198];
/** Darker below 1 and lighter above, but the other way round where nobody could tell. */
const shade = (color: Hex, k: number): Hex => {
  const [most, least] = [Math.max(...channelsOf(color)), Math.min(...channelsOf(color))];
  const goesDark = k < 1 ? most > BLACKISH : least > WHITISH;
  return mixed(color, goesDark ? 0 : 255, Math.abs(1 - k) * (goesDark ? 1 : k > 1 ? 1.6 : 0.7));
};
const [DARKER, LIGHTER] = [0.88, 1.19];
const rect = (brush: Brush, color: string, x: number, y: number, w: number, h: number) => { brush.fillStyle = color; brush.fillRect(x, y, w, h); };
const oval = (brush: Brush, color: string, x: number, y: number, w: number, h = w, turn = 0) => { brush.fillStyle = color; brush.beginPath(); brush.ellipse(x, y, w / 2, h / 2, turn, 0, Math.PI * 2); brush.fill(); };
const shape = (brush: Brush, color: string, ...points: readonly (readonly [number, number])[]) => { brush.fillStyle = color; brush.beginPath(); for (const [x, y] of points) brush.lineTo(x, y); brush.closePath(); brush.fill(); };
/** Once in the middle of each half, every other one lower. */
const staggered = (draw: (x: number, y: number, isOdd: boolean) => void) => { draw(0.25, 0.25, false); draw(0.75, 0.75, true); };

const flower = (brush: Brush, color: Hex, x: number, y: number) => {
  rect(brush, shade(color, 0.76), x - 0.012, y, 0.024, 0.2);
  oval(brush, shade(color, 0.76), x + 0.06, y + 0.14, 0.11, 0.045, -0.5);
  for (let i = 0; i < 5; i++) oval(brush, shade(color, 1.22), x + Math.sin((i * Math.PI * 2) / 5) * 0.066, y - Math.cos((i * Math.PI * 2) / 5) * 0.066, 0.092);
  oval(brush, shade(color, 0.72), x, y, 0.07);
};
const swims = (brush: Brush, color: Hex, x: number, y: number, way: 1 | -1) => {
  shape(brush, color, [x - way * 0.1, y], [x - way * 0.21, y - 0.08], [x - way * 0.18, y], [x - way * 0.21, y + 0.08]);
  oval(brush, color, x, y, 0.27, 0.16);
  oval(brush, "#fffdf8", x + way * 0.07, y - 0.02, 0.05); oval(brush, "#2b1628", x + way * 0.078, y - 0.02, 0.024);
};
const TILES: Readonly<Record<Pattern, Tile>> = {
  plain: { wide: 1, high: 1, paint: () => {} },
  stripes: { wide: 0.5, high: 0.5, paint: (brush, color) => rect(brush, shade(color, DARKER), 0, 0, 0.25, 0.5) },
  spots: { wide: 0.6, high: 0.6, paint: (brush, color) => { brush.scale(0.6, 0.6); staggered((x, y) => oval(brush, shade(color, LIGHTER), x, y, 0.27)); } },
  checks: { wide: 0.6, high: 0.6, paint: (brush, color) => { brush.globalAlpha = 0.55; rect(brush, shade(color, 0.8), 0, 0, 0.3, 0.6); rect(brush, shade(color, 0.8), 0, 0, 0.6, 0.3); brush.globalAlpha = 1; } },
  flowers: { wide: 0.8, high: 0.8, paint: (brush, color) => { brush.scale(0.8, 0.8); staggered((x, y) => flower(brush, color, x, y - 0.06)); } },
  bricks: { wide: 0.6, high: 0.4, paint: (brush, color) => {
    rect(brush, shade(color, 0.72), 0, 0, 0.6, 0.4);
    for (const [x, y, by] of [[0.015, 0.015, 1], [0.315, 0.015, 0.93], [-0.135, 0.215, 1.04], [0.165, 0.215, 0.96], [0.465, 0.215, 1.04]] as const) rect(brush, shade(color, by), x, y, 0.27, 0.17);
  } },
  fish: { wide: 1, high: 1, paint: (brush, color) => { swims(brush, shade(color, 0.78), 0.25, 0.25, 1); swims(brush, shade(color, 0.78), 0.75, 0.75, 1); /** This one has forgotten something. */ swims(brush, shade(color, 1.18), 0.72, 0.27, -1); swims(brush, shade(color, 0.78), 0.24, 0.76, 1); } },
  eyes: { wide: 1, high: 1, paint: (brush, color) => {
    for (const [x, y, gaze, isShut] of [[0.25, 0.22, 0.03, false], [0.75, 0.3, -0.03, false], [0.24, 0.72, 0.02, true], [0.76, 0.8, 0.03, false]] as const) {
      if (isShut) { brush.strokeStyle = shade(color, 0.68); brush.lineWidth = 0.022; brush.beginPath(); brush.ellipse(x, y - 0.03, 0.13, 0.07, 0, 0.25, Math.PI - 0.25); brush.stroke(); continue; }
      oval(brush, shade(color, 0.7), x, y, 0.32, 0.23); oval(brush, "#fffdf8", x, y + 0.012, 0.28, 0.18); oval(brush, shade(color, 0.62), x + gaze, y + 0.012, 0.13); oval(brush, "#2b1628", x + gaze, y + 0.012, 0.065);
    }
  } },
  boards: { wide: 2, high: 1, paint: (brush, color) => {
    for (let i = 0; i < 4; i++) {
      rect(brush, shade(color, [1, 0.94, 1.04, 0.97][i]!), 0, i * 0.25, 2, 0.25);
      rect(brush, shade(color, 0.74), 0, i * 0.25, 2, 0.012);
      const end = [0.3, 1.35, 0.8, 1.7][i]!;
      rect(brush, shade(color, 0.74), end, i * 0.25, 0.012, 0.25);
      for (const y of [0.06, 0.19]) oval(brush, shade(color, 0.7), end + 0.05, i * 0.25 + y, 0.02);
    }
  } },
  tiles: { wide: 1, high: 1, paint: (brush, color) => { rect(brush, shade(color, 0.84), 0, 0, 0.5, 0.5); rect(brush, shade(color, 0.84), 0.5, 0.5, 0.5, 0.5); for (const at of [0, 0.5]) { rect(brush, shade(color, 0.7), at, 0, 0.01, 1); rect(brush, shade(color, 0.7), 0, at, 1, 0.01); } } },
  carpet: { wide: 0.5, high: 0.5, paint: (brush, color) => { for (let i = 0; i < 26; i++) { const [x, y] = [(i * 0.618) % 1, (i * 0.381 + 0.13) % 1]; oval(brush, shade(color, i % 2 ? 0.9 : 1.1), 0.03 + x * 0.44, 0.03 + y * 0.44, 0.045, 0.018, i); } } },
  grass: { wide: 1, high: 1, paint: (brush, color) => {
    for (let i = 0; i < 16; i++) { const [x, y] = [0.06 + ((i * 0.618) % 1) * 0.88, 0.1 + ((i * 0.381) % 1) * 0.86]; for (const by of [-0.03, 0, 0.03]) shape(brush, shade(color, i % 3 ? 0.84 : 1.14), [x + by - 0.01, y], [x + by * 1.9, y - 0.075], [x + by + 0.01, y]); }
    for (const [x, y] of [[0.3, 0.62], [0.82, 0.2]] as const) { for (let i = 0; i < 5; i++) oval(brush, "#fffdf8", x + Math.sin(i * 1.257) * 0.022, y + Math.cos(i * 1.257) * 0.022, 0.03); oval(brush, "#f4c62f", x, y, 0.024); }
  } },
  clouds: { wide: 2, high: 2, paint: (brush, color) => { for (const [x, y, size] of [[0.5, 0.55, 1], [1.45, 1.4, 1.2], [1.5, 0.35, 0.6], [0.42, 1.55, 0.7]] as const) { for (const [low, tint] of [[0.05, shade(color, 0.86)], [0, "#fbfdff"]] as const) for (const [dx, dy, w] of [[-0.2, 0.03, 0.26], [0, -0.05, 0.36], [0.19, 0.02, 0.28]] as const) oval(brush, tint, x + dx * size, y + (dy + low) * size, w * size, w * 0.8 * size); } } },
  herringbone: { wide: 0.8, high: 0.8, paint: (brush, color) => {
    /** Planks of one by four, turn and turn about. */
    const [thick, long] = [0.2, 0.4];
    rect(brush, shade(color, 0.74), 0, 0, 0.8, 0.8);
    for (let i = -4; i < 8; i++) for (let j = -2; j < 4; j++) {
      const [x, y] = [i * thick + j * long * 2 - 0.8, i * thick];
      rect(brush, shade(color, 1.03), x + 0.007, y + 0.007, long - 0.014, thick - 0.014);
      rect(brush, shade(color, 0.92), x + long + 0.007, y + 0.007 - thick, thick - 0.014, long - 0.014);
    }
  } },
};
const DOTS_A_METRE = 256;
/** One repeat of it, and how many metres that is. */
export const tileOf = ({ kind, color }: Paper | Floor, dots = DOTS_A_METRE) => {
  const { wide, high, paint } = TILES[kind];
  const canvas = document.createElement("canvas");
  [canvas.width, canvas.height] = [Math.round(wide * dots), Math.round(high * dots)];
  const brush = canvas.getContext("2d")!;
  brush.scale(dots, dots);
  rect(brush, color, 0, 0, wide, high);
  paint(brush, color);
  return { canvas, wide, high };
};
/** So many metres of it in a small square, as an address for an image. */
export const sampleOf = (covering: Paper | Floor, metres: number, dots: number) => {
  const { canvas } = tileOf(covering, dots / metres);
  const sample = document.createElement("canvas");
  sample.width = sample.height = dots;
  const brush = sample.getContext("2d")!;
  brush.fillStyle = brush.createPattern(canvas, "repeat")!;
  brush.fillRect(0, 0, dots, dots);
  return sample.toDataURL();
};
