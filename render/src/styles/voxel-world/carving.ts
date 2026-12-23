/** Rebuilds the shared solids out of cubes: stepped where they slant, worn round where they would be sharp, and lumpy where they grew. */
import { shade } from "../../colors.ts";
import type { Block, Matter, Panel } from "../../design/block.ts";
import { clamp, noise } from "../../geometry.ts";
import { ball, slab, spike, Volume, where, type Cell, type Solid, type Tone } from "./volume.ts";

/** Edges of the cubes a span covers: never less than one cube. */
const snapped = (low: number, high: number, cube: number): readonly [number, number] => { const from = Math.round(low / cube); return [from, Math.max(from + 1, Math.round(high / cube))]; };
interface Room { readonly from: Cell; readonly to: Cell }
const roomOf = ({ x, y, z, width, height, depth }: Block, cube: number): Room => {
  const spans = [snapped(x - width / 2, x + width / 2, cube), snapped(y, y + height, cube), snapped(z - depth / 2, z + depth / 2, cube)] as const;
  return { from: [spans[0][0], spans[1][0], spans[2][0]], to: [spans[0][1], spans[1][1], spans[2][1]] };
};
const middleOf = ({ from, to }: Room): Cell => [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2];
const halvesOf = ({ from, to }: Room): Cell => [(to[0] - from[0]) / 2, (to[1] - from[1]) / 2, (to[2] - from[2]) / 2];

const ROUNDEST = 4;
/** Thick boxes lose all their edges, thin boards only their corners. */
const wornBox = (room: Room): Solid => {
  const halves = halvesOf(room);
  const [thin, middling] = [...halves].sort((a, b) => a - b) as [number, number, number];
  if (thin >= 1.5) return slab(room.from, room.to, clamp(thin * 0.45, 1, ROUNDEST));
  const rounding = clamp(middling * 0.3, 0, ROUNDEST);
  if (rounding < 1) return slab(room.from, room.to);
  const flat = halves.indexOf(thin);
  const middle = middleOf(room);
  return where(slab(room.from, room.to), (...at) => {
    const over = at.map((value, axis) => (axis === flat ? 0 : Math.max(0, Math.abs(value - middle[axis]!) - halves[axis]! + rounding)));
    return Math.hypot(...over) <= rounding;
  });
};

/** The two axes a round shape is round in, then the axis it is long in. */
const AXES = { up: [0, 2, 1], front: [0, 1, 2], side: [2, 1, 0] } as const;
const roundBar = (room: Room, facing: Block["facing"]): Solid => {
  const [a, b] = AXES[facing];
  const [middle, halves] = [middleOf(room), halvesOf(room)];
  return { ...room, inside: (...at) => ((at[a]! - middle[a]) / halves[a]) ** 2 + ((at[b]! - middle[b]) / halves[b]) ** 2 <= 1 };
};
const cone = (room: Room, facing: Block["facing"]): Solid => {
  const [middle, halves] = [middleOf(room), halvesOf(room)];
  if (facing === "up") return spike([middle[0], room.from[1], middle[2]], [halves[0], halves[1] * 2, halves[2]]);
  const [a, b, long] = AXES[facing];
  return { ...room, inside: (...at) => { const left = 1 - (at[long]! - room.from[long]) / (2 * halves[long]); return ((at[a]! - middle[a]) / Math.max(0.75, halves[a] * left)) ** 2 + ((at[b]! - middle[b]) / Math.max(0.75, halves[b] * left)) ** 2 <= 1; } };
};
/** Courses of a roof, in cubes. */
const COURSE = 3;
const roof = (room: Room, facing: Block["facing"], tiled: boolean): Solid => {
  const across = facing === "side" ? 2 : 0;
  const [middle, halves] = [middleOf(room), halvesOf(room)];
  const height = room.to[1] - room.from[1];
  return { ...room, inside: (...at) => {
    const up = at[1] - room.from[1];
    return Math.abs(at[across]! - middle[across]!) <= Math.max(0.6, halves[across]! * (1 - (tiled ? Math.floor(up / COURSE) * COURSE : up - 0.5) / height));
  } };
};

/** Waves that never line up, for whatever grew or was worn by weather. */
const lumps = (x: number, y: number, z: number, seed: number, size: number) =>
  (Math.sin(x / size + seed) * Math.sin(y / size + seed * 1.7 + 1) + Math.sin(z / size + seed * 2.3) * Math.sin((x + y) / (size * 1.3) + seed)) / 2;
/** How much wider and taller a grown shape is than its box, how square it is, how lumpy, and how large its lumps are in cubes. */
interface Growth { readonly wide: number; readonly tall: number; readonly squareness: number; readonly lumpy: number; readonly lump: number }
const GROWN: Partial<Record<Matter, Growth>> = {
  leaf: { wide: 1.26, tall: 1.4, squareness: 2.3, lumpy: 0.16, lump: 2.6 }, cloud: { wide: 1.16, tall: 1.6, squareness: 2.2, lumpy: 0.12, lump: 3.4 },
  stone: { wide: 1.1, tall: 1.3, squareness: 3, lumpy: 0.12, lump: 3 }, earth: { wide: 1.35, tall: 2.3, squareness: 2, lumpy: 0.05, lump: 6 },
};
const grown = (block: Block, { wide, tall }: Growth): Block => {
  const [width, height, depth] = [block.width * wide, block.height * tall, block.depth * wide];
  return { ...block, shape: "ball", width, height, depth, y: block.matter === "earth" ? block.y + block.height - height : block.y - (height - block.height) / 2 };
};
const lumpyBall = (room: Room, { squareness, lumpy, lump }: Growth, seed: number): Solid => {
  const [middle, halves] = [middleOf(room), halvesOf(room)];
  return { ...room, inside: (x, y, z) => {
    const reach = Math.abs((x - middle[0]) / halves[0]) ** squareness + Math.abs((y - middle[1]) / halves[1]) ** squareness + Math.abs((z - middle[2]) / halves[2]) ** squareness;
    return reach <= 1 + lumpy * (lumps(x, y, z, seed, lump) - 0.4) * 2;
  } };
};

/** Anticlockwise as the viewer sees it, about its own middle. */
const tilted = (solid: Solid, tilt: number): Solid => {
  const [cx, cy] = middleOf(solid);
  const [hx, hy] = halvesOf(solid);
  const [c, s] = [Math.cos(tilt), Math.sin(tilt)];
  const [rx, ry] = [Math.abs(hx * c) + Math.abs(hy * s) + 1, Math.abs(hx * s) + Math.abs(hy * c) + 1];
  /** Slanted boards need to be a little over half a cube thick, or they fall into dashes. */
  const [slackX, slackY] = [Math.max(0, 0.72 - hx), Math.max(0, 0.72 - hy)];
  return {
    from: [Math.floor(cx - rx), Math.floor(cy - ry), solid.from[2]], to: [Math.ceil(cx + rx), Math.ceil(cy + ry), solid.to[2]],
    inside: (x, y, z) => {
      const [along, up] = [(x - cx) * c + (y - cy) * s, (y - cy) * c - (x - cx) * s];
      return Math.abs(along) <= hx + slackX && Math.abs(up) <= hy + slackY && solid.inside(cx + clamp(along, -hx, hx), cy + clamp(up, -hy, hy), z);
    },
  };
};

const patch = (x: number, y: number, z: number, wide: number, high: number, seed: number) => noise(Math.floor(x / wide) * 7.3 + Math.floor(y / high) * 13.7 + Math.floor(z / wide) * 3.1 + seed);
/** What a material does to its colour, from cube to cube. */
const toneOf = ({ color, matter, facing }: Block, { from, to }: Room, seed: number): Tone => {
  switch (matter) {
    case "plain": case "wallpaper": case "cloth": return color;
    case "cloud": return (_, y) => (y < from[1] + (to[1] - from[1]) * 0.35 ? shade(color, 0.93) : color);
    case "leaf": { const tones = [shade(color, 0.84), color, shade(color, 1.13)]; return (x, y, z) => tones[clamp(Math.round((y - from[1]) / (to[1] - from[1]) * 1.4 + lumps(x, y, z, seed, 2) * 1.5), 0, 2)]!; }
    case "stone": { const tones = [shade(color, 0.9), color, shade(color, 1.07)]; return (x, y, z) => tones[Math.floor(patch(x, y, z, 5, 4, seed) * 3)]!; }
    case "earth": { const tones = [color, shade(color, 1.06), shade(color, 0.94)]; return (x, y, z) => tones[clamp(Math.round(lumps(x, y, z, seed, 5) * 2 + 0.4), 0, 2)]!; }
    case "wood": {
      const tones = [shade(color, 0.9), color, shade(color, 1.07)];
      const long = [0, 1, 2].reduce((best, axis) => (to[axis]! - from[axis]! > to[best]! - from[best]! ? axis : best), 0);
      const [a, b] = [0, 1, 2].filter((axis) => axis !== long) as [number, number];
      return (...at) => tones[Math.floor(noise(Math.floor(at[a]! / 3) * 5.1 + Math.floor(at[b]! / 3) * 11.3 + Math.floor(at[long]! / 14 + noise(at[a]! / 3)) * 2.9 + seed) * 3)]!;
    }
    case "shingle": {
      const tones = [shade(color, 0.86), color, shade(color, 1.12)];
      const along = facing === "side" ? 0 : 2;
      return (...at) => { const course = Math.floor((at[1] - from[1]) / COURSE); return tones[Math.floor(noise(Math.floor((at[along]! + (course % 2) * 3) / 6) * 3.7 + course * 9.1 + seed) * 3)]!; };
    }
    case "masonry": {
      const [plinth, light, dark] = [shade(color, 0.72), shade(color, 1.06), shade(color, 0.94)];
      return (x, y, z) => {
        if (y - from[1] < 5) return plinth;
        const found = patch(x, y, z, 7, 4, seed);
        return found > 0.86 ? light : found < 0.12 ? dark : color;
      };
    }
  }
};

/** Panels stand out by one cube, or lie one deep: glass sits inside its frame, bars and knobs in front of that. */
const reliefOf = (panels: readonly Panel[], { width, height }: Block): number[] => panels.reduce<number[]>((levels, panel, i) => {
  const behind = panels.findLastIndex((other, k) => k < i && Math.abs(panel.x - other.x) < other.width / 2 && Math.abs(panel.y - other.y) < other.height / 2 && other.width * other.height > panel.width * panel.height);
  const share = (whole: { readonly width: number; readonly height: number }) => (panel.width * panel.height) / (whole.width * whole.height);
  if (behind >= 0) return [...levels, levels[behind]! + (share(panels[behind]!) > 0.4 ? -1 : 1)];
  const groove = Math.min(panel.width, panel.height) < 0.06 && Math.max(panel.width / width, panel.height / height) > 0.95;
  return [...levels, share({ width, height }) > 0.5 || groove || panel.glow > 0 ? -1 : 1];
}, []);
/** Room in front of a sculpture for whatever stands out from it. */
const PROUDEST = 2;
const setPanels = (volume: Volume, block: Block, room: Room, cube: number) => {
  const [middleX, middleY] = [block.x, block.y + block.height / 2];
  const levels = reliefOf(block.panels, block);
  const deep = room.to[2] - room.from[2] >= 3;
  block.panels.forEach((panel, i) => {
    const [left, right] = snapped(middleX + panel.x - panel.width / 2, middleX + panel.x + panel.width / 2, cube);
    const [low, high] = snapped(middleY + panel.y - panel.height / 2, middleY + panel.y + panel.height / 2, cube);
    const front = room.to[2] + (deep ? levels[i]! : Math.max(0, levels[i]!));
    const layer = (z: number, depth = 1): Solid => ({ from: [left, low, z], to: [right, high, z + depth], inside: () => true });
    volume.carve(layer(front, room.to[2] + PROUDEST - front));
    if (front > room.to[2]) for (let z = room.to[2]; z < front; z++) volume.add(where(layer(z), (x, y) => volume.at(Math.floor(x), Math.floor(y), z - 1) > 0), panel.color, panel.glow);
    else volume.recolor(layer(front - 1), panel.color, panel.glow);
  });
};

const solidFor = (block: Block, room: Room, seed: number): Solid => {
  const { shape, facing, matter } = block;
  const growth = GROWN[matter];
  if (growth && shape === "ball") return lumpyBall(room, growth, seed);
  switch (shape) {
    case "box": return matter === "wallpaper" ? slab(room.from, room.to) : wornBox(room);
    case "ball": return ball(middleOf(room), halvesOf(room));
    case "cylinder": return roundBar(room, facing);
    case "cone": return cone(room, facing);
    case "roof": return roof(room, facing, matter === "shingle");
  }
};
const seedOf = ({ x, y, z, width }: Block) => Math.abs(x * 3.1 + y * 5.7 + z * 1.3 + width * 7.9);

/** Where the front of a block ends up, in metres. */
export const frontOf = (block: Block, cube: number) => roomOf(block, cube).to[2] * cube;

const latticeFor = (blocks: readonly Block[], cube: number) => {
  const cut = blocks.map((plain) => {
    const growth = plain.shape === "box" ? GROWN[plain.matter] : undefined;
    const block = growth ? grown(plain, growth) : plain;
    const room = roomOf(block, cube);
    const upright = solidFor(block, room, seedOf(block));
    return { block, room, solid: block.tilt ? tilted(upright, block.tilt) : upright };
  });
  const edge = (pick: "from" | "to", axis: number, choose: (...values: number[]) => number) => choose(...cut.map(({ solid }) => solid[pick][axis]!));
  const [from, to] = [[0, 1, 2].map((axis) => edge("from", axis, Math.min)), [0, 1, 2].map((axis) => edge("to", axis, Math.max) + (axis === 2 ? PROUDEST : 0))] as unknown as [Cell, Cell];
  return { cut, from, to };
};

/** However large something is, sculpting it takes no more memory and time than this many cells do. */
export const MOST_CELLS = 1_500_000;
const COARSER = 1.2;
export interface Sculpture { readonly volume: Volume; /** In metres. */ readonly cube: number }
/** One lattice holding every block, in cubes `wanted` metres wide, or wider ones if there would be too many. */
export const cubesOf = (blocks: readonly Block[], wanted: number): Sculpture => {
  let cube = wanted;
  let lattice = latticeFor(blocks, cube);
  const cells = () => lattice.from.reduce((product, low, axis) => product * (lattice.to[axis]! - low), 1);
  while (cells() > MOST_CELLS) lattice = latticeFor(blocks, (cube *= COARSER));
  const volume = new Volume(lattice.from, lattice.to);
  for (const { block, room, solid } of lattice.cut) {
    volume.add(solid, toneOf(block, room, seedOf(block)), block.glow);
    if (!block.tilt) setPanels(volume, block, room, cube);
  }
  return { volume, cube };
};
