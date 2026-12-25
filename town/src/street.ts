/** The first street: who lives and works where, in metres from its left end. */
export interface Lot { readonly id: string; readonly name: string; readonly x: number; readonly width: number; readonly height: number; readonly wall: string; readonly roof: string; readonly sign: string }
export interface Spot { readonly x: number; readonly z: number; /** Behind a door, so out of sight. */ readonly inside: boolean }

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

/** Dot's stand has no walls, so it is a place on the pavement. */
const STAND_X = LOTS.find(({ id }) => id === "cottage")!.x + 2.8;
const lotOf = (id: string) => { const lot = LOTS.find((one) => one.id === id); if (!lot) throw new Error(`no lot called ${id}`); return lot; };
/** A shop's door is right of the middle, because its sign needs the room. */
export const doorOf = (id: string): Spot => { const { x, width, sign } = lotOf(id); return { x: x + (sign ? width / 4 : 0), z: FRONT + 0.05, inside: true }; };
export const workspotOf = (id: string): Spot => (id === "stand" ? { x: STAND_X, z: -1.5, inside: false } : doorOf(id));
export const placeNear = (x: number) => (Math.abs(x - STAND_X) < 1.5 ? "Dot's stand" : LOTS.reduce((best, lot) => (Math.abs(lot.x - x) < Math.abs(best.x - x) ? lot : best)).name);
