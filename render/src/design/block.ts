/** The solids every style draws. Whatever a story shows ends up as a list of these. */
import type { Facing, Shape } from "../story-spec.ts";

/** A flat shape on the front of a block, placed from the middle of that face. */
export interface Panel { readonly x: number; readonly y: number; readonly width: number; readonly height: number; readonly color: string; readonly glow: number }
/** What a solid is made of, for looks that paint materials instead of flat colour. */
export type Matter = "plain" | "wood" | "leaf" | "stone" | "earth" | "cloud" | "shingle" | "masonry" | "wallpaper" | "cloth";
/** A solid given as the box it fills: x and z are its centre, y its underside. Colours are hex. */
export interface Block {
  readonly shape: Shape; readonly color: string;
  readonly width: number; readonly height: number; readonly depth: number;
  readonly x: number; readonly y: number; readonly z: number;
  readonly facing: Facing;
  /** Radians, anticlockwise as the viewer sees it. */
  readonly tilt: number;
  readonly text: string; readonly panels: readonly Panel[]; readonly glow: number;
  readonly matter: Matter;
}
type Size = readonly [width: number, height: number, depth: number];
type Spot = readonly [x: number, y: number, z: number];

export const block = (shape: Shape, color: string, [width, height, depth]: Size, [x, y, z]: Spot, extras: Partial<Pick<Block, "facing" | "tilt" | "text" | "panels" | "glow" | "matter">> = {}): Block =>
  ({ shape, color, width, height, depth, x, y, z, facing: "up", tilt: 0, text: "", panels: [], glow: 0, matter: "plain", ...extras });
export const box = (color: string, size: Size, spot: Spot, extras?: Parameters<typeof block>[4]) => block("box", color, size, spot, extras);
export const panel = (color: string, x: number, y: number, width: number, height: number, glow = 0): Panel => ({ x, y, width, height, color, glow });

export const madeOf = (matter: Matter, blocks: readonly Block[]): Block[] => blocks.map((b) => ({ ...b, matter }));

export const moved = (blocks: readonly Block[], dx: number, dy: number, dz: number): Block[] => blocks.map((b) => ({ ...b, x: b.x + dx, y: b.y + dy, z: b.z + dz }));
export const scaled = (blocks: readonly Block[], kx: number, ky = kx, kz = kx): Block[] => blocks.map((b) => ({
  ...b, width: b.width * kx, height: b.height * ky, depth: b.depth * kz, x: b.x * kx, y: b.y * ky, z: b.z * kz,
  panels: b.panels.map((p) => ({ ...p, x: p.x * kx, y: p.y * ky, width: p.width * kx, height: p.height * ky })),
}));

export interface Bounds { readonly left: number; readonly right: number; readonly bottom: number; readonly top: number; readonly back: number; readonly front: number }
export const boundsOf = (blocks: readonly Block[]): Bounds => {
  const bounds = { left: Infinity, right: -Infinity, bottom: Infinity, top: -Infinity, back: Infinity, front: -Infinity };
  for (const b of blocks) {
    const c = Math.abs(Math.cos(b.tilt));
    const s = Math.abs(Math.sin(b.tilt));
    const halfWidth = (b.width * c + b.height * s) / 2;
    const halfHeight = (b.width * s + b.height * c) / 2;
    const middle = b.y + b.height / 2;
    bounds.left = Math.min(bounds.left, b.x - halfWidth);
    bounds.right = Math.max(bounds.right, b.x + halfWidth);
    bounds.bottom = Math.min(bounds.bottom, middle - halfHeight);
    bounds.top = Math.max(bounds.top, middle + halfHeight);
    bounds.back = Math.min(bounds.back, b.z - b.depth / 2);
    bounds.front = Math.max(bounds.front, b.z + b.depth / 2);
  }
  return bounds;
};
