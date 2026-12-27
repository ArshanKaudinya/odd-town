/** Where somebody can walk, in metres on the map: every street, the ground at both ends of them, the square, the mountain behind it, and the lawn down to the beach and the pier. Whoever walks into something slides along it. */
import { clamp, lerp } from "../drawing/geometry.ts";
import { isSnowy, mountainHeight, SLIDE, slideAt, standsOnMountain } from "../src/mountain.ts";
import { placeCalled, type PlaceId } from "../src/places.ts";
import { LENGTH, OUTSKIRTS, SHOWN_AT, SQUARE, WALKABLE } from "../src/street.ts";
import { beachHeight, coastOf, lawnEdgeOf, onBeach, PALMS, PARASOLS, PIER, WAYS_OUT } from "./island.ts";
import { BESIDE, streetZ } from "./map.ts";
import { OBSTACLES as ON_THE_MOUNTAIN } from "./mountain.ts";
import { OBSTACLES } from "./outskirts.ts";

/** What steps are heard on. */
export type Surface = "stone" | "grass" | "sand" | "wood" | "snow";
export interface Point { readonly x: number; readonly z: number }
export interface Box { readonly left: number; readonly right: number; readonly back: number; readonly front: number }
interface Round extends Point { readonly r: number }

/** From somebody's middle to whatever they bump into. */
const GIRTH = 0.32;
/** How close to the water, and from where on the ground slopes. */
const [DRY, SAND_FROM, SLOPES_FROM, SHORE] = [2.4, 9.1, 10.3, 40];
/** Before Main Street and the square. */
const LAWN_FROM = 9;
/** A row of houses with the gardens behind it, seen from its street. */
const ROW = { back: -11.7, front: -2.35, over: 0.7 } as const;
const WALLS = { thick: 0.05, from: 1.2 } as const;

/** What stands in the way at a place. Whatever people get on or walk over is not here. */
const SOLID: Readonly<Partial<Record<PlaceId, readonly (readonly [x: number, z: number, r: number])[]>>> = {
  "cash-machine": [[0, 0, 0.4]], "letter-box": [[0, 0, 0.35]], mirror: [[0, 0, 0.45]], "phone-box": [[0, 0, 0.55]], lemonade: [[-0.6, 0, 0.55], [0.6, 0, 0.55]], flowers: [[0, 0, 0.8]],
  ices: [[-0.6, 0, 0.7], [0.6, 0, 0.7]], pies: [[0, -0.6, 0.7], [0, 0.6, 0.7]], fountain: [[0, 0, 2.8], [0, -2.4, 2]], "lucky-wheel": [[0, 0, 0.75]], "weather-machine": [[0, 0, 0.85]], "clock-tower": [[0, 0, 0.35]],
  "lost-property": [[-1.1, 0, 0.8], [0, 0, 0.8], [1.1, 0, 0.8]], lighthouse: [[0, 0, 3.3], [-4.1, 1.4, 1.7]], "spare-moon": [[0, 0, 1.5]], "echo-horn": [[0, 0, 1.2]], "model-town": [[-1, 0, 1.3], [1, 0, 1.3]],
  "lone-door": [[-0.5, 0, 0.3], [0, 0, 0.3], [0.5, 0, 0.3]], "wrong-tree": [[0, 0, 1.15]], "mushroom-ring": [[0, -2.25, 0.4]], stairs: [[0, 0, 1], [-0.9, -0.9, 0.9]], "vending-machine": [[0, 0, 0.75]],
  "big-toe": [[0, -0.2, 1.35], [0, -2.2, 1.7]], snooze: [[0, 0, 1.15]], snore: [[-1, -0.4, 0.7], [0, -0.4, 0.7], [1, -0.4, 0.7]], pillows: [[-0.7, 0.35, 0.5], [0, 0, 0.5], [0.7, -0.35, 0.5]], bobble: [[0, 0, 0.75]],
  pond: [[-1.4, 0, 1.2], [0, 0, 1.55], [1.4, 0, 1.2]], campfire: [[0, 0, 0.65]], telescope: [[0, 0, 0.45]], chess: [[0, 0, 0.42]], piano: [[0, 0, 0.42]], "photo-board": [[-0.6, 0.2, 0.2], [0, 0.2, 0.2], [0.6, 0.2, 0.2]],
};
const LAMPS: readonly Point[] = [{ x: -41.4, z: 8 }, { x: -7.6, z: 8 }, { x: -8.4, z: -9.4 }];
const FLOWER_BEDS: readonly Box[] = [{ left: -39, right: -27, back: 7.75, front: 8.85 }, { left: -23.5, right: -10.5, back: 7.75, front: 8.85 }];

const isIn = ({ left, right, back, front }: Box, { x, z }: Point) => x >= left && x <= right && z >= back && z <= front;
const nearestIn = ({ left, right, back, front }: Box, { x, z }: Point): Point => ({ x: clamp(x, left, right), z: clamp(z, back, front) });
const apart = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);
const outOf = ({ left, right, back, front }: Box, { x, z }: Point): Point => {
  const ways = [{ x: left, z }, { x: right, z }, { x, z: back }, { x, z: front }];
  return ways.reduce((best, one) => (apart(one, { x, z }) < apart(best, { x, z }) ? one : best));
};
const within = ({ x, z, r }: Round, at: Point) => Math.hypot(at.x - x, at.z - z) <= r;
const nearestWithin = ({ x, z, r }: Round, at: Point): Point => { const far = Math.hypot(at.x - x, at.z - z); return far <= r ? at : { x: x + ((at.x - x) / far) * r, z: z + ((at.z - z) / far) * r }; };
const grown = ({ left, right, back, front }: Box, by: number): Box => ({ left: left - by, right: right + by, back: back - by, front: front + by });

/** How far out somebody can fly: round everything there is to land on, over the hills and out to sea. */
export const airOver = (streets: number): Box => {
  const lands = Object.values(OUTSKIRTS);
  return { left: Math.min(...lands.map(({ x, radius }) => x - radius)) - 12, right: Math.max(...lands.map(({ x, radius }) => x + radius)) + 12, back: Math.min(streetZ(streets - 1) - 58, ...lands.map(({ z, radius }) => z - radius - 12)), front: SHORE + 30 };
};
/** Off the ends of Main Street, where the land is flat right up to its edge. */
const OUT_THERE: readonly Round[] = [OUTSKIRTS.woods, OUTSKIRTS.point].map(({ x, z, radius }) => ({ x, z, r: radius - 1 }));
const EDGE = 0.7;
const isOutThere = ({ x }: Point) => x < SQUARE.left || x > LENGTH + BESIDE;
/** Neither the mountain nor the way there comes any further to the right or the front. */
const isLeftOfTheTown = ({ x, z }: Point) => x < SQUARE.right && z < WALKABLE.front;
const isOnMountain = (at: Point) => isLeftOfTheTown(at) && standsOnMountain(at) === at;
/** Metres above the streets. Below that lies the quilt. */
const BARE_ROCK_FROM = 10;
const spotOn = ([x, z]: (typeof SLIDE)[number]): Point => ({ x, z });
/** Where one stands before the slide, and the first spot from which it takes them. */
const [SLIDE_TOP, SLIDES_FROM] = [spotOn(SLIDE[0]!), spotOn(SLIDE.find((one) => slideAt(spotOn(one)))!)];
/** Metres between two spots that a way is looked for on. */
const GRID = 0.7;
const STEP = 0.3;
/** Getting out of one thing can lead into the next. */
const ROUNDS = 8;

export const createTerrain = (streets: number) => {
  const [coast, lawnEdge, last] = [coastOf(streets), lawnEdgeOf(streets), streetZ(streets - 1)];
  const pierZ = onBeach(coast, PIER.x, PIER.metres)[2];
  const pierEnds = pierZ + PIER.planks + PIER.end;
  const pier: Box = { left: PIER.x - PIER.half + GIRTH, right: PIER.x + PIER.half - GIRTH, back: pierZ, front: pierEnds - GIRTH };
  const pierEnd: Box = { left: PIER.x - PIER.endHalf + GIRTH, right: PIER.x + PIER.endHalf - GIRTH, back: pierZ + PIER.planks - 0.8 + GIRTH, front: pierEnds - GIRTH };
  const open: readonly Box[] = [
    { left: -BESIDE, right: LENGTH + BESIDE, back: last + WALKABLE.back, front: SHORE },
    { left: SQUARE.left + 1.1, right: SQUARE.right, back: SQUARE.back + 1, front: SHORE },
    pier, pierEnd, ...WAYS_OUT,
  ];
  const rows = Array.from({ length: streets }, (_, i): Box => ({ left: -ROW.over, right: LENGTH + ROW.over, back: streetZ(i) + ROW.back, front: streetZ(i) + ROW.front }));
  /** Nobody gets onto the pier from the side. */
  const railings = [-1, 1].map((side): Box => { const x = PIER.x + side * PIER.half; return { left: x - WALLS.thick, right: x + WALLS.thick, back: pierZ + WALLS.from, front: pierZ + PIER.planks - 0.8 }; });
  const boxes = [...rows, ...FLOWER_BEDS, ...railings].map((one) => grown(one, GIRTH));
  const rounds: readonly Round[] = [
    ...Object.entries(SOLID).flatMap(([id, parts]) => { const { at } = placeCalled(id)!; return parts.map(([x, z, r]) => ({ x: at.x + x, z: at.z + z, r })); }),
    ...LAMPS.map((one) => ({ ...one, r: 0.18 })), { ...SHOWN_AT, r: 1.1 }, ...[...OBSTACLES, ...ON_THE_MOUNTAIN].map(([x, z, r]) => ({ x, z, r })), ...[...PALMS, ...PARASOLS].map(([x, metres]) => ({ x, z: onBeach(coast, x, metres)[2], r: 0.25 })),
  ].map((one) => ({ ...one, r: one.r + GIRTH }));
  const isInside = (at: Point) => open.some((one) => isIn(one, at)) || OUT_THERE.some((one) => within(one, at)) || isOnMountain(at);
  const isOnPier = (at: Point) => isIn(pier, at) || isIn(pierEnd, at);

  /** Moves somebody inland, by as much as they are `over` some line along the shore. */
  const inland = (at: Point, over: (x: number, z: number) => number): Point => {
    const by = over(at.x, at.z);
    if (by <= 0) return at;
    const [dx, dz] = [over(at.x + 0.4, at.z) - over(at.x - 0.4, at.z), over(at.x, at.z + 0.4) - over(at.x, at.z - 0.4)];
    const long = Math.hypot(dx, dz) || 1;
    return { x: at.x - (dx / long) * by, z: at.z - (dz / long) * by };
  };
  const [overTheEdge, inTheWater] = [(x: number, z: number) => lawnEdge(x, z) + EDGE, (x: number, z: number) => coast(x, z) + DRY];
  /** The nearest spot somebody can stand on. Nothing that stands about is in the way of a ghost. */
  const settled = (to: Point, isGhost: boolean): Point => {
    let at = to;
    for (let round = 0; round < ROUNDS; round++) {
      const before = at;
      if (!isInside(at)) at = [...open.map((one) => nearestIn(one, at)), ...OUT_THERE.map((one) => nearestWithin(one, at)), ...(isLeftOfTheTown(at) ? [standsOnMountain(at)] : [])].reduce((best, one) => (apart(one, before) < apart(best, before) ? one : best));
      if (!isGhost) for (const one of boxes) if (isIn(one, at)) at = outOf(one, at);
      if (!isGhost) for (const { x, z, r } of rounds) { const [dx, dz] = [at.x - x, at.z - z]; const far = Math.hypot(dx, dz); if (far < r) at = far > 0.01 ? { x: x + (dx / far) * r, z: z + (dz / far) * r } : { x, z: z + r }; }
      if (isOutThere(at)) { if (!isOnMountain(at)) at = inland(at, overTheEdge); }
      else if (at.z > 9 && !isOnPier(at)) at = inland(at, inTheWater);
      if (apart(at, before) < 1e-4) break;
    }
    return at;
  };
  const settle = (to: Point): Point => settled(to, false);
  /** Over the roofs nothing is in the way, but nobody flies off the picture. */
  const air = airOver(streets);
  const inTheAir = (at: Point): Point => nearestIn(air, at);
  const isOpen = (at: Point, isGhost = false) => apart(settled(at, isGhost), at) < 0.02;
  /** Nobody goes up the slide, or gets onto it on the way to something else. */
  const isWalkable = (at: Point, isGhost: boolean) => isOpen(at, isGhost) && !slideAt(at);
  const isStraight = (from: Point, to: Point, isGhost: boolean) => { const steps = Math.ceil(apart(from, to) / STEP); for (let i = 1; i < steps; i++) if (!isWalkable({ x: lerp(from.x, to.x, i / steps), z: lerp(from.z, to.z, i / steps) }, isGhost)) return false; return true; };

  const [left, back] = [OUTSKIRTS.woods.x - OUTSKIRTS.woods.radius, Math.min(last + WALKABLE.back, OUTSKIRTS.riser.z - OUTSKIRTS.riser.radius)];
  const [wide, deep] = [Math.ceil((OUTSKIRTS.point.x + OUTSKIRTS.point.radius - left) / GRID) + 1, Math.ceil((SHORE + 12 - back) / GRID) + 1];
  /** 0 is not known yet, 1 is open and 2 is not. The second ones are for whoever walks through walls. */
  const [cells, ghostCells] = [new Uint8Array(wide * deep), new Uint8Array(wide * deep)];
  const middleOf = (cell: number): Point => ({ x: left + (cell % wide) * GRID, z: back + Math.floor(cell / wide) * GRID });
  const isFree = (cell: number, isGhost: boolean) => { const known = isGhost ? ghostCells : cells; if (!known[cell]) known[cell] = isWalkable(middleOf(cell), isGhost) ? 1 : 2; return known[cell] === 1; };
  const freeNear = (at: Point, isGhost: boolean): number | undefined => {
    const [i, j] = [Math.round((at.x - left) / GRID), Math.round((at.z - back) / GRID)];
    let best: { readonly cell: number; readonly away: number } | undefined;
    for (let dj = -2; dj <= 2; dj++) for (let di = -2; di <= 2; di++) {
      const [x, z] = [i + di, j + dj];
      if (x < 0 || z < 0 || x >= wide || z >= deep) continue;
      const cell = z * wide + x;
      const away = apart(middleOf(cell), at);
      if (isFree(cell, isGhost) && (!best || away < best.away)) best = { cell, away };
    }
    return best?.cell;
  };
  const NEXT = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2]] as const;
  const search = (from: number, to: number, isGhost: boolean): Point[] | undefined => {
    const [gone, before] = [new Float32Array(wide * deep).fill(Infinity), new Int32Array(wide * deep).fill(-1)];
    const goal = middleOf(to);
    /** Cells by how long the way through them is at least, in steps of half a metre. */
    const waiting: number[][] = [];
    const put = (cell: number) => { const nth = Math.floor((gone[cell]! + apart(middleOf(cell), goal)) * 2); (waiting[nth] ??= []).push(cell); };
    gone[from] = 0;
    put(from);
    for (let nth = 0; nth < waiting.length; nth++) for (let list = waiting[nth]; list?.length; list = waiting[nth]) {
      const cell = list.pop()!;
      if (cell === to) { const way: Point[] = []; for (let at = cell; at >= 0; at = before[at]!) way.push(middleOf(at)); return way.reverse(); }
      const [i, j] = [cell % wide, Math.floor(cell / wide)];
      for (const [di, dj, far] of NEXT) {
        const [x, z] = [i + di, j + dj];
        if (x < 0 || z < 0 || x >= wide || z >= deep) continue;
        /** Nobody cuts a corner. */
        if (di && dj && !(isFree(j * wide + x, isGhost) && isFree(z * wide + i, isGhost))) continue;
        const next = z * wide + x;
        const all = gone[cell]! + far * GRID;
        if (all >= gone[next]! - 1e-3 || !isFree(next, isGhost)) continue;
        gone[next] = all; before[next] = cell;
        put(next);
      }
    }
    return undefined;
  };

  /** The corners of the shortest way there, without where it begins. It ends as near as one can get. */
  const wayTo = (from: Point, wanted: Point, isGhost = false): readonly Point[] => {
    const to = settle(wanted);
    if (slideAt(to)) return [...wayTo(from, SLIDE_TOP, isGhost), SLIDES_FROM];
    if (isStraight(from, to, isGhost)) return [to];
    const [a, b] = [freeNear(from, isGhost), freeNear(to, isGhost)];
    const found = a === undefined || b === undefined ? undefined : search(a, b, isGhost);
    if (!found) return [to];
    const all = [...found, to];
    const way: Point[] = [];
    let at = from;
    for (let i = 0; i < all.length; ) {
      let next = i;
      while (next + 1 < all.length && isStraight(at, all[next + 1]!, isGhost)) next++;
      way.push((at = all[next]!));
      i = next + 1;
    }
    return way;
  };

  return {
    wayTo, slideAt,
    settle, isOpen: (at: Point) => isOpen(at), inTheAir, throughWalls: (at: Point): Point => settled(at, true),
    /** How high the ground is: up the mountain, below the lawn or on the pier. */
    heightAt: (at: Point): number => {
      if (at.z < 10) return mountainHeight(at);
      if (isOutThere(at)) return 0;
      const metres = -coast(at.x, at.z);
      const sand = lerp(beachHeight(clamp(metres, 1.9, SAND_FROM)), 0, clamp((metres - SAND_FROM) / (SLOPES_FROM - SAND_FROM)));
      return isIn(grown(pier, GIRTH), at) || isIn(grown(pierEnd, GIRTH), at) ? Math.max(sand, PIER.y + 0.06) : sand;
    },
    surfaceAt: (at: Point): Surface => (isOnPier(at) ? "wood" : isSnowy(at) ? "snow" : mountainHeight(at) > BARE_ROCK_FROM ? "stone" : isOutThere(at) ? "grass" : at.z < LAWN_FROM ? "stone" : -coast(at.x, at.z) > SAND_FROM ? "grass" : "sand"),
    /** Whether it is in the water, or over the edge of the land. */
    isOffLand: (at: Point) => (isOutThere(at) ? overTheEdge : inTheWater)(at.x, at.z) > 0,
    /** Whether nothing as tall as a house is there. */
    isUnderSky: (at: Point) => !rows.some((one) => isIn(one, at)),
  };
};
export type Terrain = ReturnType<typeof createTerrain>;
