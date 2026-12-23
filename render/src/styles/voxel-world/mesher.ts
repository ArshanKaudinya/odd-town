/**
 * Turns cubes into as few rectangles as it can. Only faces with nothing in front of them are kept, and neighbours that look the same
 * become one rectangle. Soft shading in corners, and light on worn edges, is worked out here once and stored in the corners.
 */
import { channels } from "../../colors.ts";
import type { Cell, Volume } from "./volume.ts";

export interface Shell {
  /** In cubes, four corners to a rectangle. */
  readonly positions: Float32Array; readonly normals: Int8Array;
  /** Red, green, blue and glow. */
  readonly colors: Uint8Array;
  /** 0 is deep in a corner, 255 stands free. */
  readonly openness: Uint8Array;
  readonly indices: Uint32Array;
}

/** How many cubes away something still darkens a corner. */
const REACH = 3;
const LEVELS = 9;
const WINDOW = 2 * REACH + 1;

/** How full the lattice is around each cube, padded by `REACH` on every side so that it can be asked about just outside. Counts fit in 16 bits, and two buffers take turns. */
const crowding = ({ cells, size, from }: Volume, grounded: boolean) => {
  const [w, h, d] = size.map((n) => n + 2 * REACH) as unknown as Cell;
  let field = new Uint16Array(w * h * d);
  let next = new Uint16Array(w * h * d);
  const floor = grounded ? REACH - from[1] : 0;
  if (floor > 0) for (let k = 0; k < d; k++) field.fill(1, w * h * k, w * h * k + w * Math.min(h, floor));
  for (let k = 0; k < size[2]; k++) for (let j = 0; j < size[1]; j++) for (let i = 0; i < size[0]; i++) if (cells[i + size[0] * (j + size[1] * k)]) field[i + REACH + w * (j + REACH + h * (k + REACH))] = 1;
  for (const [stride, count, lines] of [[1, w, h * d], [w, h, w * d], [w * h, d, w * h]] as const) {
    for (let line = 0; line < lines; line++) {
      const start = stride === 1 ? line * w : stride === w ? (line % w) + Math.floor(line / w) * w * h : line;
      let sum = 0;
      for (let i = -REACH; i < count; i++) {
        if (i + REACH < count) sum += field[start + (i + REACH) * stride]!;
        if (i - REACH - 1 >= 0) sum -= field[start + (i - REACH - 1) * stride]!;
        if (i >= 0) next[start + i * stride] = sum;
      }
    }
    [field, next] = [next, field];
  }
  return (x: number, y: number, z: number) => field[x - from[0] + REACH + w * (y - from[1] + REACH + h * (z - from[2] + REACH))]! / WINDOW ** 3;
};
/** In front of a flat wall, this much of the window is still wall. */
const FLAT = 1 / WINDOW;
const levelOf = (full: number) => {
  const open = full > FLAT ? 0.75 * (1 - (full - FLAT) / 0.62) : 0.75 + (0.25 * (FLAT - full)) / FLAT;
  return Math.max(0, Math.min(LEVELS - 1, Math.round(open * (LEVELS - 1))));
};

/** Rectangles overlap by a hair, or the background would sparkle through where their corners do not meet. */
const LAP = 0.015;
const CORNERS = [[0, 0], [1, 0], [1, 1], [0, 1]] as const;
const CORNERS_FROM_BEHIND = [[0, 0], [0, 1], [1, 1], [1, 0]] as const;
const TRIANGLES = [0, 1, 2, 0, 2, 3] as const;
const NOTES = 8;

interface Region { readonly from: Cell; readonly to: Cell }
/** Only cubes in `region` and not in `except` get faces; the others still hide and shade them. `grounded` is for what stands on a floor at 0, which hides its underside. */
export const shellOf = (volume: Volume, { region, except, grounded = false }: { readonly region?: Region; readonly except?: Region; readonly grounded?: boolean } = {}): Shell => {
  const { cells, size, from, paints } = volume;
  const low = (region?.from ?? from).map((value, i) => value - from[i]!);
  const high = (region?.to ?? volume.to).map((value, i) => value - from[i]!);
  const full = crowding(volume, grounded);
  const strides = [1, size[0], size[0] * size[1]] as const;
  const inks = paints.map(({ color, glow }) => [...channels(color), Math.round(glow * 255)]);
  /** Noted down as `NOTES` small numbers each, and only written out once their number is known: places have tens of thousands. */
  const rectangles: number[] = [];

  for (const axis of [0, 1, 2] as const) {
    const [u, v] = [((axis + 1) % 3) as 0 | 1 | 2, ((axis + 2) % 3) as 0 | 1 | 2];
    const [columns, rows] = [size[u], size[v]];
    const looks = new Uint32Array(columns * rows);
    for (const way of [-1, 1] as const) {
      for (let layer = low[axis]!; layer < high[axis]!; layer++) {
        if (grounded && axis === 1 && way < 0 && layer + from[1] <= 0) continue;
        looks.fill(0);
        let any = false;
        const hiddenBeyond = way > 0 ? layer + 1 < size[axis] : layer > 0;
        const probe = [0, 0, 0];
        probe[axis] = layer + from[axis] + way * REACH;
        const place = [0, 0, 0];
        for (let row = low[v]!; row < high[v]!; row++) for (let column = low[u]!; column < high[u]!; column++) {
          const index = layer * strides[axis] + column * strides[u] + row * strides[v];
          const paint = cells[index]!;
          if (!paint || (hiddenBeyond && cells[index + way * strides[axis]])) continue;
          probe[u] = column + from[u];
          probe[v] = row + from[v];
          if (except) {
            place[axis] = layer + from[axis];
            place[u] = probe[u]!;
            place[v] = probe[v]!;
            if (place.every((value, i) => value >= except.from[i]! && value < except.to[i]!)) continue;
          }
          looks[column + columns * row] = (paint - 1) * LEVELS + levelOf(full(probe[0]!, probe[1]!, probe[2]!)) + 1;
          any = true;
        }
        if (!any) continue;
        for (let row = 0; row < rows; row++) for (let column = 0; column < columns; column++) {
          const look = looks[column + columns * row]!;
          if (!look) continue;
          let wide = 1;
          while (column + wide < columns && looks[column + wide + columns * row] === look) wide++;
          let tall = 1;
          grow: while (row + tall < rows) {
            for (let i = 0; i < wide; i++) if (looks[column + i + columns * (row + tall)] !== look) break grow;
            tall++;
          }
          for (let j = 0; j < tall; j++) looks.fill(0, column + columns * (row + j), column + wide + columns * (row + j));
          rectangles.push(axis, way, layer, column, row, wide, tall, look - 1);
        }
      }
    }
  }
  const count = rectangles.length / NOTES;
  const [positions, normals, colors, openness, indices] = [new Float32Array(count * 12), new Int8Array(count * 12), new Uint8Array(count * 16), new Uint8Array(count * 4), new Uint32Array(count * 6)];
  for (let i = 0; i < count; i++) {
    const [axis, way, layer, column, row, wide, tall, look] = rectangles.slice(i * NOTES, (i + 1) * NOTES) as [0 | 1 | 2, -1 | 1, number, number, number, number, number, number];
    const [u, v] = [((axis + 1) % 3) as 0 | 1 | 2, ((axis + 2) % 3) as 0 | 1 | 2];
    (way > 0 ? CORNERS : CORNERS_FROM_BEHIND).forEach(([right, up], corner) => {
      const at = (i * 4 + corner) * 3;
      positions[at + axis] = from[axis] + layer + (way > 0 ? 1 : 0);
      positions[at + u] = from[u] + column + (right ? wide + LAP : -LAP);
      positions[at + v] = from[v] + row + (up ? tall + LAP : -LAP);
      normals[at + axis] = way;
      colors.set(inks[Math.floor(look / LEVELS)]!, (i * 4 + corner) * 4);
      openness[i * 4 + corner] = Math.round(((look % LEVELS) / (LEVELS - 1)) * 255);
    });
    TRIANGLES.forEach((corner, k) => { indices[i * 6 + k] = i * 4 + corner; });
  }
  return { positions, normals, colors, openness, indices };
};
