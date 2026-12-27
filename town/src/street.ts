/** The town is one long road, counted in metres from its left end. The first stretch was there from the start; every further one is plots, and there is always a free one at the end. */
export interface Lot { readonly id: string; readonly name: string; readonly x: number; readonly width: number; readonly height: number; readonly wall: string; readonly roof: string; readonly sign: string }
/** Along the road, and how far from the houses. */
export interface Ground { readonly x: number; readonly z: number; /** The stretch it lies beside, if it is off the road: on the lawn, the beach or the pier, or past the last house. */ readonly beside?: number }
export interface Spot extends Ground { /** Behind a door, so out of sight. */ readonly inside: boolean }

export const FRONT = -3;
const GAP = 1.5;
type Plan = Omit<Lot, "x">;
const PLANS: readonly Plan[] = [
  { id: "boathouse", name: "Ivo's boathouse", width: 3.8, height: 2.9, wall: "#7fa6b8", roof: "#4f5a7a", sign: "" },
  { id: "post", name: "the post office", width: 4.2, height: 3.6, wall: "#d9705a", roof: "#7d3b3b", sign: "POST" },
  { id: "cottage", name: "Agnes's cottage", width: 3.7, height: 2.8, wall: "#efe0bd", roof: "#a2573f", sign: "" },
  { id: "bakery", name: "the bakery", width: 4.4, height: 3.5, wall: "#f0b7a4", roof: "#9c4a3a", sign: "BREAD" },
  { id: "hardware", name: "the hardware shop", width: 4.4, height: 3.8, wall: "#8fb39a", roof: "#4d6a56", sign: "NAILS" },
  { id: "townhall", name: "the town hall", width: 5, height: 4.6, wall: "#e6d2b5", roof: "#566a8c", sign: "TOWN HALL" },
  { id: "cafe", name: "the café", width: 4.4, height: 3.4, wall: "#9fc3d6", roof: "#566a8c", sign: "COLD CUTS" },
  { id: "paper", name: "the newspaper", width: 4, height: 4.2, wall: "#c9a0b8", roof: "#6a4a6e", sign: "THE ODD" },
  { id: "station", name: "the police station", width: 4.2, height: 3.3, wall: "#8fa3c8", roof: "#3f4c78", sign: "POLICE" },
  { id: "bank", name: "the bank", width: 4.2, height: 4, wall: "#d8c58a", roof: "#7a5a3c", sign: "BANK" },
  { id: "flat", name: "the flats", width: 3.8, height: 4.8, wall: "#e09a6a", roof: "#7a4a3c", sign: "" },
  { id: "tower", name: "Lorna's house", width: 3.4, height: 5.4, wall: "#b7a2dc", roof: "#4b377a", sign: "" },
];
let edge = 0;
export const LOTS: readonly Lot[] = PLANS.map((plan) => { const x = edge + plan.width / 2; edge += plan.width + GAP; return { ...plan, x }; });
export const LENGTH = edge - GAP;

/** From the start of one stretch to the start of the next. */
export const STRIDE = LENGTH + 7;
export const PLOTS = 12;
const PLOT_WIDTH = LENGTH / PLOTS;
export const HOUSE_WIDTH = 4.3;
export interface Plot { readonly stretch: number; readonly number: number }
export const plotId = ({ stretch, number }: Plot) => `plot-${stretch}-${number}`;
export const plotOf = (id: string): Plot | undefined => { const [, stretch, number] = /^plot-([1-9]\d{0,3})-(\d{1,2})$/.exec(id) ?? []; return stretch && Number(number) < PLOTS ? { stretch: Number(stretch), number: Number(number) } : undefined; };
export const plotX = ({ stretch, number }: Plot) => stretch * STRIDE + (number + 0.5) * PLOT_WIDTH;
export const stretchAt = (x: number) => Math.max(0, Math.floor((x + 3.5) / STRIDE));
/** Every other stretch is seen from its far end, so its left is its right. */
export const isTurned = (stretch: number) => stretch % 2 === 1;
/** An open place at the left end of Main Street, where the chapters of the town's story are played. It has depth, too. */
export const SQUARE = { left: -42, right: -8, back: -12, front: 7, x: -25 } as const;
/** Where the signs stand that people choose from. */
export const SIGNPOSTS = [{ x: -25, z: -3.4 }, { x: -34, z: -2.6 }, { x: -16, z: -2.6 }] as const;
/** Where a chapter leaves what it was about, seen between two signs. */
export const SHOWN_AT = { x: -29.9, z: -4.4 } as const;
export const isOnSquare = (x: number) => x < -4;
/** How far from the houses people can walk. */
export const WALKABLE = { back: -2.2, front: 6 } as const;
/** Keeps somebody on the ground they are on: between the ends of their stretch, or on the square. */
export const onGround = (x: number, z: number): Spot => (isOnSquare(x)
  ? { x: Math.min(SQUARE.right, Math.max(SQUARE.left + 1, x)), z: Math.min(SQUARE.front - 1, Math.max(SQUARE.back + 1, z)), inside: false }
  : { x: within(stretchAt(x), x, 0.6), z: Math.min(WALKABLE.front, Math.max(WALKABLE.back, z)), inside: false });
/** Metres off the road. Nothing anybody can stand on is further away. */
const FURTHEST_OFF = 80;
/** Exactly there, on the road of a stretch or off it. */
export const standingAt = (stretch: number, x: number, z: number): Ground => { const on = onGround(x, z); return stretchAt(on.x) === stretch && Math.hypot(on.x - x, on.z - z) < 0.01 ? { x, z } : { x, z, beside: stretch }; };
/** What somebody else says of where they stand, as far as it can be true. */
export const believed = ({ x, z, beside }: Ground): Spot => {
  if (beside === undefined || !Number.isInteger(beside) || beside < 0) return onGround(x, z);
  const from = beside ? beside * STRIDE : SQUARE.left;
  return { x: Math.min(beside * STRIDE + LENGTH + FURTHEST_OFF, Math.max(from - FURTHEST_OFF, x)), z: Math.min(FURTHEST_OFF, Math.max(-FURTHEST_OFF, z)), inside: false, beside };
};
/** Keeps a spot on its stretch, clear of the ends. */
export const within = (stretch: number, x: number, margin: number) => isOnSquare(x) ? Math.min(SQUARE.right - margin, Math.max(SQUARE.left + margin, x)) : Math.min(stretch * STRIDE + LENGTH - margin, Math.max(stretch * STRIDE + margin, x));

const NAMES = ["Main Street", "Kettle Lane", "Button Row", "Pickle Road", "Left Street", "Spoon Hill", "Tuesday Street", "Biscuit Lane", "Sock Lane", "Other Street", "Marmalade Way", "Ladder Street", "Pigeon Row", "Teapot Lane", "Lost Glove Lane", "Quiet Street", "Wobble Road", "Custard Street", "Umbrella Row", "Nearly Lane"];
export const stretchName = (stretch: number) => { const round = Math.floor(stretch / NAMES.length); return `${NAMES[stretch % NAMES.length]}${round ? ` ${round + 1}` : ""}`; };

/** Dot's stand has no walls, so it is a place on the pavement. */
const STAND_X = LOTS.find(({ id }) => id === "cottage")!.x + 2.8;
const lotOf = (id: string) => { const lot = LOTS.find((one) => one.id === id); if (!lot) throw new Error(`no lot called ${id}`); return lot; };
/** A shop's door is right of the middle, because its sign needs the room. */
export const doorOf = (id: string): Spot => { const plot = plotOf(id); if (plot) return { x: plotX(plot) + (isTurned(plot.stretch) ? -1 : 1) * (HOUSE_WIDTH / 4), z: FRONT + 0.05, inside: true }; const { x, width, sign } = lotOf(id); return { x: x + (sign ? width / 4 : 0), z: FRONT + 0.05, inside: true }; };
/** The middle of the counter. */
const COUNTER_Z = -0.88;
export const workspotOf = (id: string): Spot => (id === "stand" ? { x: STAND_X, z: -1.5, inside: false } : doorOf(id));
/** Nothing is played behind a door or behind Dot's counter, where nobody would see it. */
export const inTheOpen = (spot: Spot): Spot => {
  if (spot.inside) return onGround(spot.x, -1.4);
  const isBehindCounter = spot.beside === undefined && Math.abs(spot.x - STAND_X) < 1.4 && spot.z < COUNTER_Z;
  return isBehindCounter ? { ...spot, x: STAND_X, z: 0.6 } : spot;
};
/** Metres from the houses of Main Street. */
const [LAWN_FROM, SAND_FROM] = [8, 16];
/** Off the ends of Main Street, and behind the square. */
export const LANDS = ["riser", "woods", "point"] as const;
export type Land = (typeof LANDS)[number];
interface Outskirt { readonly name: string; readonly x: number; readonly z: number; readonly radius: number; /** Where whoever walks there arrives. */ readonly arrival: { readonly x: number; readonly z: number } }
/** Where they are, in metres on the map. They stay there however far the town grows. */
export const OUTSKIRTS = {
  woods: { name: "the Wrong Woods", x: -78, z: -1, radius: 24, arrival: { x: -78, z: -1 } },
  riser: { name: "the Late Riser", x: -53, z: -48, radius: 30, arrival: { x: -46.8, z: -19.4 } },
  point: { name: "Nearly Point", x: LENGTH + 34, z: 5, radius: 21, arrival: { x: LENGTH + 34, z: 5 } },
} as const satisfies Readonly<Record<Land, Outskirt>>;
const outskirtsAt = (x: number, z: number) => Object.values(OUTSKIRTS).find((one) => Math.hypot(x - one.x, z - one.z) < one.radius);
export const placeNear = ({ x, z = 0, beside }: { readonly x: number; readonly z?: number; readonly beside?: number }) => {
  const outside = beside === 0 && outskirtsAt(x, z);
  if (outside) return outside.name;
  const stretch = beside ?? stretchAt(x);
  if (!stretch && z > LAWN_FROM) return z > SAND_FROM ? "the beach" : "the lawn";
  if (isOnSquare(x)) return "the square";
  if (stretch) return stretchName(stretch);
  return Math.abs(x - STAND_X) < 1.5 ? "Dot's stand" : LOTS.reduce((best, lot) => (Math.abs(lot.x - x) < Math.abs(best.x - x) ? lot : best)).name;
};
