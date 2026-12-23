/** Turns solids into flat cutouts: each block becomes the shape it would have in a picture book, seen from straight ahead and a little from above. */
import type { Path2D } from "@napi-rs/canvas";
import { inkOn } from "../../colors.ts";
import { boundsOf, type Block, type Matter } from "../../design/block.ts";
import { apply, applyInverse, compose, convexHull, noise, normalize, rotateZ, translate, type Transform, type Vec2, type Vec3 } from "../../geometry.ts";
import { cornered, drawn, open, type Outline } from "./brush.ts";

/** Something drawn on the front of a cutout: `right` and `up` are one metre along its face. */
export interface Print { readonly middle: Vec2; readonly right: Vec2; readonly up: Vec2; readonly width: number; readonly height: number }
export interface Cutout {
  readonly block: Block;
  readonly mass: Path2D;
  /** How wide the shaded edge is. */ readonly shade: number;
  /** Whatever grows out of the ground, down past it, so that its foot is not in shade. */ readonly rooted?: Path2D;
  /** The face turned towards us, when a solid is turned so that its side shows as well. */ readonly face?: Path2D;
  /** The top of it, seen from above. */ readonly lid?: Path2D;
  /** Fine lines that say what it is made of. */ readonly grain?: Path2D;
  readonly print?: Print;
  readonly left: number; readonly right: number; readonly bottom: number; readonly top: number;
  /** How far it reaches towards the viewer, and away. */ readonly front: number; readonly back: number;
}

const AROUND = 28;
const ring = (at: (cos: number, sin: number) => Vec3): Vec3[] => Array.from({ length: AROUND }, (_, i) => { const a = (i / AROUND) * Math.PI * 2; return at(Math.cos(a), Math.sin(a)); });
/** How far the ridge of a roof stops short of its gables. */
const RIDGE_INSET = 0.13;
const cornersOf = ({ shape, facing, width, height, depth }: Block): Vec3[] => {
  const [x, y, z] = [width / 2, height / 2, depth / 2];
  const both = (points: readonly Vec3[]) => points.flatMap(([px, py, pz]): Vec3[] => [[px, py, pz], [px, py, -pz]]);
  switch (shape) {
    case "box": return both([[-x, -y, z], [x, -y, z], [x, y, z], [-x, y, z]]);
    case "ball": return [];
    case "roof": return facing === "side"
      ? [[-x, -y, z], [x, -y, z], [-x, -y, -z], [x, -y, -z], [-x + width * RIDGE_INSET, y, 0], [x - width * RIDGE_INSET, y, 0]]
      : both([[-x, -y, z], [x, -y, z], [0, y, z]]);
    case "cylinder": return facing === "side" ? [-x, x].flatMap((end) => ring((c, s) => [end, c * y, s * z])) : facing === "front" ? both(ring((c, s) => [c * x, s * y, z])) : [-y, y].flatMap((end) => ring((c, s) => [c * x, end, s * z]));
    case "cone": return facing === "side" ? [...ring((c, s) => [-x, c * y, s * z]), [x, 0, 0]] : facing === "front" ? [...ring((c, s) => [c * x, s * y, -z]), [0, 0, z]] : [...ring((c, s) => [c * x, -y, s * z]), [0, y, 0]];
  }
};
/** The round top of whatever stands upright, or the flat top of a box. */
const lidOf = ({ shape, facing, width, height, depth }: Block): Vec3[] | undefined => {
  const [x, y, z] = [width / 2, height / 2, depth / 2];
  if (shape === "box") return [[-x, y, z], [x, y, z], [x, y, -z], [-x, y, -z]];
  return shape === "cylinder" && facing === "up" ? ring((c, s) => [c * x, y, s * z]) : undefined;
};

const domed = (width: number, height: number, lobes: number, seed: number): Outline => Array.from({ length: lobes * 6 }, (_, i) => {
  const a = (i / (lobes * 6)) * Math.PI * 2;
  const lobe = 1 + 0.085 * Math.abs(Math.sin((a * lobes) / 2 + seed)) + 0.03 * (noise(seed + Math.floor((i / 6))) - 0.5);
  return [(Math.cos(a) * width * lobe) / 2, (Math.sin(a) * height * lobe) / 2];
});
const hillside = (width: number, height: number) => Array.from({ length: 25 }, (_, i): Vec2 => { const k = i / 12 - 1; return [k * width * 0.56, height * (1.12 * Math.cos((k * Math.PI) / 2) ** 0.8 - 0.5)]; });
/** What a box of a natural material looks like once somebody draws it. */
const GROWN: Partial<Record<Matter, (block: Block, seed: number) => Path2D>> = {
  leaf: ({ width, height }, seed) => cornered(domed(width * 1.14, height * 1.2, Math.max(5, Math.round((width + height) * 3) % 4 + 6), seed)),
  cloud: ({ width: w, height: h }) => drawn((path) => {
    const r = h * 0.55;
    path.moveTo(-w / 2 + r * 0.4, -h / 2);
    path.bezierCurveTo(-w / 2 - r * 0.7, -h / 2, -w / 2 - r * 0.6, h * 0.35, -w * 0.33, h * 0.3);
    path.bezierCurveTo(-w * 0.3, h * 0.95, w * 0.02, h * 0.98, w * 0.08, h * 0.45);
    path.bezierCurveTo(w * 0.16, h * 0.8, w * 0.38, h * 0.75, w * 0.36, h * 0.3);
    path.bezierCurveTo(w / 2 + r * 0.7, h * 0.36, w / 2 + r * 0.6, -h / 2, w / 2 - r * 0.4, -h / 2);
    path.closePath();
  }),
  stone: ({ width: w, height: h }, seed) => { const j = (n: number) => (noise(seed + n) - 0.5) * 0.14; return cornered([[-w / 2, -h / 2], [w / 2, -h / 2], [w * (0.5 + j(1)), h * (0.05 + j(2))], [w * (0.3 + j(3)), h * (0.44 + j(4))], [w * (-0.12 + j(5)), h * 0.52], [w * (-0.4 + j(6)), h * (0.3 + j(7))]], Math.min(w, h) * 0.2); },
  earth: ({ width, height }) => cornered(hillside(width, height)),
};

/** A roof wears shingles, a wall boards, and wood its grain. */
const GRAIN: Partial<Record<Matter, (block: Block) => readonly Vec2[][]>> = {
  shingle: ({ width: w, height: h }) => [0.25, 0.5, 0.75].flatMap((k) => {
    const [across, y] = [w * (1 - 2 * RIDGE_INSET * k), (k - 0.5) * h];
    const count = Math.max(4, Math.round(across / 0.42));
    return Array.from({ length: count }, (_, i): Vec2[] => { const [a, b] = [(i / count - 0.5) * across, ((i + 1) / count - 0.5) * across]; return [[a, y], [(a + b) / 2, y - h * 0.09], [b, y]]; });
  }),
  masonry: ({ width: w, height: h }) => Array.from({ length: Math.min(16, Math.floor(h / 0.42)) }, (_, i): Vec2[] => { const y = h / 2 - (i + 1) * 0.42; const [a, b] = [noise(i + w) * 0.4 - 0.5, 0.5 - noise(i * 3 + h) * 0.3]; return [[a * w, y], [b * w, y]]; }),
  wood: ({ width: w, height: h }) => (Math.max(w, h) < 0.4 || Math.min(w, h) < 0.08 ? [] : w >= h
    ? [0.22, -0.2].map((k, i): Vec2[] => [[w * (-0.36 + i * 0.3), h * k], [w * (0.1 + i * 0.26), h * k]])
    : [-0.2, 0.18].map((k, i): Vec2[] => [[w * k, h * (-0.3 + i * 0.2)], [w * k, h * (0.14 + i * 0.22)]])),
};

const UPRIGHT = 0.97;
const area = (points: Outline) => Math.abs(points.reduce((sum, [x, y], i) => { const [nx, ny] = points[(i + 1) % points.length]!; return sum + x * ny - nx * y; }, 0)) / 2;

/** A band around something taller, such as the hoop of a barrel: its back and its top are out of sight. */
const goesRound = (band: Block, blocks: readonly Block[]) => band.facing === "up" && !band.tilt && (band.shape === "cylinder" || band.shape === "box") && blocks.some((one) => one !== band
  && one.y < band.y + band.height * 0.5 && one.y + one.height > band.y + band.height * 1.5 && Math.abs(one.x - band.x) < band.width * 0.1 && Math.abs(one.z - band.z) < band.depth * 0.1
  && one.width > band.width * 0.6 && one.width <= band.width * 1.02 && one.depth > band.depth * 0.6);

/** `turned` places the block next to the anchor of its cutout. `above` is how much of the tops shows: the height a metre of depth takes up. */
const cutOut = ({ block, parts }: Whole, blocks: readonly Block[], turned: Transform, above: number): Cutout => {
  const { shape, facing, width, height, depth, matter, text, panels } = block;
  const placeOf = (one: Block) => compose(turned, translate(one.x, one.y + one.height / 2, one.z), rotateZ(one.tilt));
  const local = placeOf(block);
  const seenIn = (place: Transform) => (point: Vec3): Vec2 => { const [x, y, z] = apply(place, point); return [x, y - above * z]; };
  const seen = seenIn(local);
  const [ax, ay, az] = [0, 4, 8].map((row) => Math.hypot(local[row]!, local[row + 1]!, local[row + 2]!));
  const reach = shape === "ball"
    ? [0, 4, 8].map((row) => Math.hypot(local[row]! * width, local[row + 1]! * height, local[row + 2]! * depth) / 2)
    : [Math.abs(local[0]!) * width + Math.abs(local[1]!) * height + Math.abs(local[2]!) * depth, Math.abs(local[4]!) * width + Math.abs(local[5]!) * height + Math.abs(local[6]!) * depth, Math.abs(local[8]!) * width + Math.abs(local[9]!) * height + Math.abs(local[10]!) * depth].map((full) => full / 2);
  const [cx, cy, cz] = [local[3]!, local[7]!, local[11]!];
  const spans = { left: cx - reach[0]!, right: cx + reach[0]!, bottom: cy - reach[1]!, top: cy + reach[1]!, front: cz + reach[2]!, back: cz - reach[2]! };
  const size = Math.hypot(local[1]!, local[5]!, local[9]!);
  const shade = Math.min(0.15 * Math.min(spans.right - spans.left, spans.top - spans.bottom), 0.3 * size);
  const upright = local[5]! / (size || 1) > UPRIGHT && Math.abs(local[1]!) < 0.08 * size;
  /** 1 facing us, 0 edge-on, -1 with its back to us. */
  const facingUs = local[10]! / (Math.hypot(local[2]!, local[6]!, local[10]!) || 1);
  const seed = Math.round((block.x + block.z * 3) * 10) + 7;
  const flat = (points: Outline): Vec2[] => points.map(([x, y]) => seen([x, y, 0]));

  const grown = GROWN[matter];
  if (shape === "box" && grown) {
    const matrix = { a: local[0]!, b: local[4]!, c: local[1]!, d: local[5]!, e: cx, f: cy - above * cz };
    const placed = (path: Path2D) => drawn((whole) => whole.addPath(path, matrix));
    const rooted = matter === "earth" ? placed(cornered([[-width, -height * 1.5], ...hillside(width, height), [width, -height * 1.5]])) : undefined;
    return { block, mass: placed(grown(block, seed)), shade: shade * 1.2, rooted, ...spans };
  }
  if (shape === "ball") {
    /** The outline of a stretched ball is an ellipse: these are the lengths of its projected axes. */
    const rows = [[local[0]! * width, local[1]! * height, local[2]! * depth], [(local[4]! - above * local[8]!) * width, (local[5]! - above * local[9]!) * height, (local[6]! - above * local[10]!) * depth]] as const;
    const [xx, yy, xy] = [rows[0].reduce((s, v) => s + v * v, 0), rows[1].reduce((s, v) => s + v * v, 0), rows[0].reduce((s, v, i) => s + v * rows[1][i]!, 0)];
    const [mean, spread] = [(xx + yy) / 2, Math.hypot((xx - yy) / 2, xy)];
    const mass = drawn((path) => { path.ellipse(cx, cy - above * cz, Math.sqrt(mean + spread) / 2, Math.sqrt(Math.max(1e-9, mean - spread)) / 2, 0.5 * Math.atan2(2 * xy, xx - yy), 0, Math.PI * 2); path.closePath(); });
    return { block, mass, shade: shade * 1.5, ...spans };
  }

  const band = goesRound(block, blocks);
  const [halfWidth, halfHeight, halfDepth] = [width / 2, height / 2, block.shape === "cylinder" ? depth / 2 : 0];
  const nearest = Math.atan2(local[10]!, local[8]!);
  const nearArc = (level: number) => Array.from({ length: 13 }, (_, i): Vec2 => { const a = nearest + Math.PI * (0.5 - i / 12); return seen([Math.cos(a) * halfWidth, level, block.shape === "cylinder" ? Math.sin(a) * halfDepth : depth / 2]); });
  const outline = band ? [...nearArc(-halfHeight), ...nearArc(halfHeight).reverse()] : convexHull(parts.flatMap((part) => cornersOf(part).map(seenIn(placeOf(part)))));
  const soft = Math.min(shape === "box" ? 0.045 * size : 0.07 * size, 0.2 * Math.min(spans.right - spans.left, spans.top - spans.bottom)) * (shape === "cylinder" && facing === "side" ? 4 : 1);
  const [x, y, z] = [width / 2, height / 2, depth / 2];
  const nearSide = facingUs >= 0 ? z : -z;
  const front = shape === "box" ? ([[-x, -y, nearSide], [x, -y, nearSide], [x, y, nearSide], [-x, y, nearSide]] as Vec3[]).map(seen) : undefined;
  /** What is made of several strips has no single front or top to pick out. */
  const oneSolid = parts.length === 1;
  const sideShows = oneSolid && front !== undefined && Math.abs(facingUs) < UPRIGHT && Math.abs(local[8]!) * width > 0.02 * size;
  const tops = oneSolid && upright && !band && above > 0.015 ? lidOf(block)?.map(seen) : undefined;
  const readable = facingUs > 0.15 && (shape === "box" || (shape === "cylinder" && text !== ""));
  const lines = upright && !sideShows ? GRAIN[matter]?.(block) ?? [] : [];
  return {
    block, ...spans, mass: cornered(outline, soft), shade: sideShows || Math.min(ax!, ay!, az!) < 1e-4 ? 0 : shade,
    face: sideShows && front && area(front) > 1e-5 ? cornered(front, soft * 0.5) : undefined,
    lid: tops && area(tops) > 1e-5 ? cornered(tops, shape === "box" ? soft : 0) : undefined,
    grain: lines.length ? drawn((path) => { for (const line of lines) path.addPath(open(flat(line).map(([px, py]): Vec2 => [px, py - above * (local[10]! * z)]))); }) : undefined,
    print: readable && (text || panels.length) ? { middle: seen([0, 0, z]), right: minus(seen([1, 0, z]), seen([0, 0, z])), up: minus(seen([0, 1, z]), seen([0, 0, z])), width, height } : undefined,
  };
};
const minus = (a: Vec2, b: Vec2): Vec2 => [a[0] - b[0], a[1] - b[1]];
export const inkFor = ({ color }: Block) => inkOn(color);

/** Solids sink into what they are fixed to, so two of them count as apart while they share less than this much of the thinner one. */
const SUNK = 0.5;
/** Seen this nearly edge-on, a gap says nothing about who covers whom. */
const EDGE_ON = 0.02;
const along = ({ x, y, height }: Block, [ux, uy]: Vec2) => x * ux + (y + height / 2) * uy;
/** Half of what a block takes up in a direction of its thing's front. */
const halfAlong = ({ shape, width, height, tilt }: Block, [ux, uy]: Vec2) => {
  const [wide, high] = [(width / 2) * Math.abs(ux * Math.cos(tilt) + uy * Math.sin(tilt)), (height / 2) * Math.abs(uy * Math.cos(tilt) - ux * Math.sin(tilt))];
  return shape === "ball" ? Math.hypot(wide, high) : wide + high;
};
interface Gap { /** How far apart they are, or below zero how far they share it. */ readonly width: number; /** The same, against the thinner of the two. */ readonly share: number; /** Above zero if it puts the first one in front. */ readonly side: number }
const gapBetween = (away: number, halfA: number, halfB: number, towardsUs: number): Gap => {
  const width = Math.abs(away) - halfA - halfB;
  return { width, share: width / (2 * Math.min(halfA, halfB) || 1), side: Math.sign(away) * towardsUs };
};
/**
 * Above zero if `a` covers `b`, below if `b` covers `a`. Where a plane fits between two solids, the one on our side of it is in front, however their thing is turned.
 * `sight` points from the thing towards us, in its own directions.
 */
const coverage = (a: Block, b: Block, sight: Vec3): number => {
  const flat = [0, a.tilt, b.tilt].flatMap((tilt): Vec2[] => [[Math.cos(tilt), Math.sin(tilt)], [-Math.sin(tilt), Math.cos(tilt)]]);
  const gaps = [
    ...flat.map((way) => gapBetween(along(a, way) - along(b, way), halfAlong(a, way), halfAlong(b, way), way[0] * sight[0] + way[1] * sight[1])),
    gapBetween(a.z - b.z, a.depth / 2, b.depth / 2, sight[2]),
  ].filter(({ side }) => Math.abs(side) > EDGE_ON);
  const clear = gaps.filter(({ width }) => width >= 0);
  /** If two planes disagree, nowhere does one cover the other. */
  if (clear.length) return clear.every(({ side }) => side > 0) ? 1 : clear.every(({ side }) => side < 0) ? -1 : 0;
  const widest = gaps.reduce<Gap | undefined>((best, gap) => (gap.share > (best?.share ?? -SUNK) ? gap : best), undefined);
  if (widest) return widest.side;
  /** Through and through one another, as a wheel is in a car: whichever comes further out of the front or back we see shows. */
  const reach = (one: Block) => (Math.abs(sight[2]) > EDGE_ON ? Math.sign(sight[2]) * one.z + one.depth / 2 : Math.sign(sight[0]) * one.x + one.width / 2);
  return reach(a) - reach(b);
};
const apart = (a: Cutout, b: Cutout, above: number) => {
  const [aLow, bLow, aHigh, bHigh] = [a.bottom - above * a.front, b.bottom - above * b.front, a.top - above * a.back, b.top - above * b.back];
  return a.right < b.left || b.right < a.left || aHigh < bLow || bHigh < aLow;
};
/** Even level with our eyes, a thing on top of another one stands over it. */
const LEAST_ABOVE = 0.05;
/** Bottom to top of the pile. Keeps like colours together where the order is free, so that they can share one contour and one shade. */
const stacked = (cutouts: readonly Cutout[], turned: Transform, above: number): Cutout[] => {
  const sight = normalize(applyInverse([...turned.slice(0, 3), 0, ...turned.slice(4, 7), 0, ...turned.slice(8, 11), 0], [0, Math.max(above, LEAST_ABOVE), 1]));
  const left = new Set(cutouts);
  const under = new Map(cutouts.map((one) => [one, cutouts.filter((other) => other !== one && !apart(one, other, above) && coverage(one.block, other.block, sight) > 0)]));
  const order: Cutout[] = [];
  while (left.size) {
    const free = [...left].filter((one) => under.get(one)!.every((other) => !left.has(other)));
    const last = order.at(-1);
    const next = free.find((one) => one.block.color === last?.block.color) ?? free[0] ?? [...left][0]!;
    left.delete(next);
    order.push(next);
  }
  return order;
};

/** What is built in steps but is one thing to the eye: the tiers of a hill, the strips of a sail. */
const SEAMLESS: ReadonlySet<Matter> = new Set(["earth", "cloth"]);
interface Whole { /** The box around all of it. */ readonly block: Block; readonly parts: readonly Block[] }
const continues = (above: Block, below: Block) => above.matter === below.matter && above.color === below.color && Math.abs(above.y - below.y - below.height) < below.height * 0.1 && Math.abs(above.z - below.z) < 0.01 && Math.abs(above.x - below.x) < (above.width + below.width) / 2;
const madeWhole = (blocks: readonly Block[]): Whole[] => blocks.reduce<Whole[]>((made, block) => {
  const last = made.at(-1);
  if (!last || !SEAMLESS.has(block.matter) || !continues(block, last.parts.at(-1)!)) return [...made, { block, parts: [block] }];
  const parts = [...last.parts, block];
  const { left, right, bottom, top } = boundsOf(parts);
  return [...made.slice(0, -1), { block: { ...last.block, x: (left + right) / 2, y: bottom, width: right - left, height: top - bottom }, parts }];
}, []);
/** The cutouts of one thing, bottom to top of the pile. Once it has gone to pieces, its parts are only parts. */
export const cutOutAll = (blocks: readonly Block[], turned: Transform, above: number, broken = false): Cutout[] =>
  stacked((broken ? blocks.map((block): Whole => ({ block, parts: [block] })) : madeWhole(blocks)).map((whole) => cutOut(whole, blocks, turned, above)), turned, above);

const TOUCHING = 0.16;
/** Blocks that touch belong together: one house, one tree, one bench. */
export const clustered = (blocks: readonly Block[]): Block[][] => {
  const loose = new Set(blocks);
  const clusters: Block[][] = [];
  for (const first of blocks) {
    if (!loose.delete(first)) continue;
    const cluster = [first];
    for (const one of cluster) for (const other of loose) {
      if (Math.abs(one.x - other.x) > (one.width + other.width) / 2 + TOUCHING || Math.abs(one.z - other.z) > (one.depth + other.depth) / 2 + TOUCHING) continue;
      if (one.y > other.y + other.height + TOUCHING || other.y > one.y + one.height + TOUCHING) continue;
      loose.delete(other);
      cluster.push(other);
    }
    clusters.push(cluster);
  }
  return clusters;
};
