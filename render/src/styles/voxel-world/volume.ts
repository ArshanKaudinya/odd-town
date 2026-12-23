/** A lattice of little cubes, and the solids it can be sculpted from. One unit is one cube; a cube at (x, y, z) reaches to (x + 1, y + 1, z + 1). */
import { clamp } from "../../geometry.ts";

export type Cell = readonly [x: number, y: number, z: number];
/** Colours are hex. A cube may give off its own light, from 0 to 1. */
export interface Paint { readonly color: string; readonly glow: number }
/** One colour, or a colour for each cube, asked for at the middle of the cube. */
export type Tone = string | ((x: number, y: number, z: number) => string);

/** A shape in the lattice. `inside` is asked about the middles of cubes between `from` and `to`. */
export interface Solid { readonly from: Cell; readonly to: Cell; readonly inside: (x: number, y: number, z: number) => boolean }

const around = ([x, y, z]: Cell, [rx, ry, rz]: Cell): Pick<Solid, "from" | "to"> => ({ from: [Math.floor(x - rx), Math.floor(y - ry), Math.floor(z - rz)], to: [Math.ceil(x + rx), Math.ceil(y + ry), Math.ceil(z + rz)] });

/** `squareness` 2 is a ball; higher numbers fill out towards a box with ever smaller corners. */
export const ball = (middle: Cell, radii: Cell, squareness = 2): Solid => {
  const [cx, cy, cz] = middle;
  const [rx, ry, rz] = radii;
  return { ...around(middle, radii), inside: (x, y, z) => Math.abs((x - cx) / rx) ** squareness + Math.abs((y - cy) / ry) ** squareness + Math.abs((z - cz) / rz) ** squareness <= 1 };
};
/** A box between two corners, with its edges and corners worn round by `rounding` cubes. */
export const slab = (from: Cell, to: Cell, rounding = 0): Solid => {
  const middle = from.map((low, i) => (low + to[i]!) / 2) as unknown as Cell;
  const core = from.map((low, i) => Math.max(0, (to[i]! - low) / 2 - rounding)) as unknown as Cell;
  if (rounding <= 0) return { from, to, inside: () => true };
  return {
    from, to,
    inside: (x, y, z) => Math.hypot(Math.max(0, Math.abs(x - middle[0]) - core[0]), Math.max(0, Math.abs(y - middle[1]) - core[1]), Math.max(0, Math.abs(z - middle[2]) - core[2])) <= rounding,
  };
};
/** A round bar between two points, thicker or thinner towards its end. */
export const rod = (start: Cell, end: Cell, startRadius: number, endRadius = startRadius): Solid => {
  const along = end.map((value, i) => value - start[i]!) as unknown as Cell;
  const square = along[0] ** 2 + along[1] ** 2 + along[2] ** 2 || 1;
  const widest = Math.max(startRadius, endRadius);
  return {
    from: start.map((value, i) => Math.floor(Math.min(value, end[i]!) - widest)) as unknown as Cell, to: start.map((value, i) => Math.ceil(Math.max(value, end[i]!) + widest)) as unknown as Cell,
    inside: (x, y, z) => {
      const k = clamp(((x - start[0]) * along[0] + (y - start[1]) * along[1] + (z - start[2]) * along[2]) / square);
      return Math.hypot(x - start[0] - along[0] * k, y - start[1] - along[1] * k, z - start[2] - along[2] * k) <= startRadius + (endRadius - startRadius) * k;
    },
  };
};
/** An upright spike from a wide foot to a tip. */
export const spike = ([x, y, z]: Cell, [rx, height, rz]: Cell): Solid => ({
  from: [Math.floor(x - rx), y, Math.floor(z - rz)], to: [Math.ceil(x + rx), Math.ceil(y + height), Math.ceil(z + rz)],
  inside: (px, py, pz) => { const left = 1 - (py - y) / height; return left > 0 && ((px - x) / Math.max(0.75, rx * left)) ** 2 + ((pz - z) / Math.max(0.75, rz * left)) ** 2 <= 1; },
});
export const where = (solid: Solid, also: Solid["inside"]): Solid => ({ ...solid, inside: (x, y, z) => solid.inside(x, y, z) && also(x, y, z) });

export class Volume {
  readonly size: Cell;
  /** 0 is empty; anything else is one more than a place in `paints`. */
  readonly cells: Uint16Array;
  readonly paints: Paint[] = [];
  private readonly known = new Map<string, number>();
  readonly from: Cell;
  readonly to: Cell;

  constructor(from: Cell, to: Cell) {
    this.from = from;
    this.to = to;
    this.size = [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
    this.cells = new Uint16Array(this.size[0] * this.size[1] * this.size[2]);
  }

  private paintNumber(color: string, glow: number) {
    const key = glow ? `${color}|${glow}` : color;
    let number = this.known.get(key);
    if (!number) this.known.set(key, (number = this.paints.push({ color, glow })));
    return number;
  }
  /** Where a cube is kept, or -1 outside the lattice. */
  private indexOf(x: number, y: number, z: number) {
    const [i, j, k] = [x - this.from[0], y - this.from[1], z - this.from[2]];
    return i < 0 || j < 0 || k < 0 || i >= this.size[0] || j >= this.size[1] || k >= this.size[2] ? -1 : i + this.size[0] * (j + this.size[1] * k);
  }
  at(x: number, y: number, z: number) {
    const index = this.indexOf(x, y, z);
    return index < 0 ? 0 : this.cells[index]!;
  }
  paintAt(x: number, y: number, z: number): Paint | undefined { return this.paints[this.at(x, y, z) - 1]; }

  private visit({ from, to, inside }: Solid, change: (index: number, x: number, y: number, z: number) => void) {
    for (let z = Math.max(from[2], this.from[2]); z < Math.min(to[2], this.to[2]); z++) {
      for (let y = Math.max(from[1], this.from[1]); y < Math.min(to[1], this.to[1]); y++) {
        for (let x = Math.max(from[0], this.from[0]); x < Math.min(to[0], this.to[0]); x++) if (inside(x + 0.5, y + 0.5, z + 0.5)) change(this.indexOf(x, y, z), x + 0.5, y + 0.5, z + 0.5);
      }
    }
  }
  private brush(tone: Tone, glow: number) {
    if (typeof tone !== "string") return (x: number, y: number, z: number) => this.paintNumber(tone(x, y, z), glow);
    const number = this.paintNumber(tone, glow);
    return () => number;
  }
  add(solid: Solid, tone: Tone, glow = 0) {
    const brush = this.brush(tone, glow);
    this.visit(solid, (index, x, y, z) => { this.cells[index] = brush(x, y, z); });
    return this;
  }
  /** Adds only where nothing is yet. */
  tuck(solid: Solid, tone: Tone, glow = 0) {
    const brush = this.brush(tone, glow);
    this.visit(solid, (index, x, y, z) => { if (!this.cells[index]) this.cells[index] = brush(x, y, z); });
    return this;
  }
  /** Changes the colour of cubes that are there already. */
  recolor(solid: Solid, tone: Tone, glow = 0) {
    const brush = this.brush(tone, glow);
    this.visit(solid, (index, x, y, z) => { if (this.cells[index]) this.cells[index] = brush(x, y, z); });
    return this;
  }
  carve(solid: Solid) {
    this.visit(solid, (index) => { this.cells[index] = 0; });
    return this;
  }
  /** Changes one cube; nothing happens outside the lattice. */
  set(x: number, y: number, z: number, color: string, glow = 0) {
    const index = this.indexOf(x, y, z);
    if (index >= 0) this.cells[index] = this.paintNumber(color, glow);
  }
  clear(x: number, y: number, z: number) {
    const index = this.indexOf(x, y, z);
    if (index >= 0) this.cells[index] = 0;
  }
  copy(): Volume {
    const copy = new Volume(this.from, this.to);
    copy.cells.set(this.cells);
    for (const { color, glow } of this.paints) copy.paintNumber(color, glow);
    return copy;
  }
  /** The same cubes in a lattice of their own, cut down to a region. */
  window(from: Cell, to: Cell): Volume {
    const cut = new Volume(from, to);
    for (let z = from[2]; z < to[2]; z++) for (let y = from[1]; y < to[1]; y++) for (let x = from[0]; x < to[0]; x++) {
      const paint = this.paintAt(x, y, z);
      if (paint) cut.cells[cut.indexOf(x, y, z)] = cut.paintNumber(paint.color, paint.glow);
    }
    return cut;
  }
}
/** How many cubes high the sculpture is. */
export const topOf = ({ cells, size, from }: Volume) => {
  const layer = (j: number) => { for (let k = 0; k < size[2]; k++) for (let i = 0; i < size[0]; i++) if (cells[i + size[0] * (j + size[1] * k)]) return true; return false; };
  let top = size[1];
  while (top > 0 && !layer(top - 1)) top--;
  return top + from[1];
};
