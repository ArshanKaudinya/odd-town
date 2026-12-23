/** Words built from small cubes, standing out from the board they are on. */
import { inkOn } from "../../colors.ts";
import type { Block } from "../../design/block.ts";
import { Volume } from "./volume.ts";

const FONT = "DejaVu Sans";
/** Cubes from the foot of a capital to its top. */
const CAPITAL = 13;
const FONT_SIZE = CAPITAL / 0.73;
const TALLEST = 0.56;
const WIDEST = 0.88;

/** `at` is the middle of the front of the board, once that is cut into cubes `boardCube` wide. */
export interface Lettering { readonly volume: Volume; readonly cube: number; readonly at: readonly [x: number, y: number, z: number] }
export const letteringOn = ({ text, color, x, y, z, width, height, depth, glow }: Block, boardCube: number): Lettering => {
  const words = text.toUpperCase();
  const g = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
  const font = `900 ${FONT_SIZE}px "${FONT}"`;
  g.font = font;
  const wide = Math.ceil(g.measureText(words).width) + 2;
  const high = Math.ceil(FONT_SIZE * 1.5);
  g.canvas.width = wide;
  g.canvas.height = high;
  g.font = font;
  g.textAlign = "center";
  const foot = Math.round(high * 0.7);
  g.fillText(words, wide / 2, foot);
  const { data } = g.getImageData(0, 0, wide, high);
  const left = Math.floor(wide / 2);
  const bottom = Math.round(foot - CAPITAL / 2);
  const volume = new Volume([-left, bottom - high, 0], [wide - left, bottom, 1]);
  volume.add({ from: volume.from, to: volume.to, inside: (px, py) => data[(Math.floor(px + left) + wide * (bottom - 1 - Math.floor(py))) * 4 + 3]! > 120 }, inkOn(color), glow);
  return { volume, cube: Math.min((height * TALLEST) / CAPITAL, (width * WIDEST) / wide), at: [x, y + height / 2, Math.round((z + depth / 2) / boardCube) * boardCube] };
};
