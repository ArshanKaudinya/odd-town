/** What is behind the front door: a floor, four walls of which three are drawn, and whatever somebody puts there. */
import { COLORS } from "../drawing/colors.ts";
import { lifeOf, type Life, type Lives } from "./lives.ts";
import type { JobId } from "./odd-jobs.ts";
import { hexFrom, type Hex } from "./paint.ts";
import { list, number, oneOf, record } from "./reading.ts";

/** Metres of a cell, and how many cells there are across and from the back to the front. */
export const CELL = 0.5;
export const ROOM = { wide: 14, deep: 10 } as const;
export const PAPERS = ["plain", "stripes", "spots", "checks", "flowers", "bricks", "fish", "eyes"] as const;
export const FLOORS = ["boards", "tiles", "carpet", "grass", "clouds", "herringbone"] as const;

export interface Furniture {
  readonly label: string; readonly about: string;
  /** Without it, everybody has it from the start. */ readonly price?: number; /** Or thanks for an odd job, and not for sale. */ readonly thanks?: JobId;
  /** In cells, seen from the front. What hangs on the back wall has no depth. */ readonly wide: number; readonly deep: number;
  /** It hangs on the back wall. */ readonly hangs?: boolean; /** It lies flat, and other things may stand on it. */ readonly lies?: boolean;
  /** What pressing it does, as it stands on the button. */ readonly use: string;
}
export const FURNITURE = {
  bed: { label: "Bed", about: "Second-hand. The first hand is still in it.", wide: 3, deep: 4, use: "Lie down" },
  stool: { label: "Stool", about: "Three legs. It has never missed the fourth.", wide: 1, deep: 1, use: "Sit down" },
  table: { label: "Table", about: "Flat, on purpose.", wide: 3, deep: 2, use: "Knock on it" },
  "round-rug": { label: "Round rug", about: "Covers a stain that covers another stain.", wide: 5, deep: 4, lies: true, use: "Wipe your feet" },
  "floor-lamp": { label: "Lamp", about: "On when it is off. You get used to it.", wide: 1, deep: 1, use: "Switch it" },
  plant: { label: "Plant", about: "Leans towards gossip.", wide: 1, deep: 1, use: "Water it" },
  "crooked-picture": { label: "Crooked picture", about: "It is straight. The house is not.", wide: 2, deep: 0, hangs: true, use: "Straighten it" },
  armchair: { label: "Armchair", about: "Has eaten eleven pens and a remote control.", price: 15, wide: 2, deep: 2, use: "Sit down" },
  sofa: { label: "Sofa", about: "Seats three. One of them is a cushion.", price: 25, wide: 4, deep: 2, use: "Sit down" },
  bookcase: { label: "Bookcase", about: "One of the books opens a passage. To the kitchen.", price: 20, wide: 2, deep: 1, use: "Pull a book" },
  bath: { label: "Bath", about: "For thinking in. Water optional.", price: 35, wide: 4, deep: 2, use: "Get in" },
  fridge: { label: "Fridge", about: "Somebody lives in there. They pay on time.", price: 30, wide: 2, deep: 2, use: "Open it" },
  stove: { label: "Stove", about: "The soup has been on since before you moved in.", price: 25, wide: 2, deep: 2, use: "Stir" },
  "grandfather-clock": { label: "Grandfather clock", about: "Tells the time, and then what was wrong with it.", price: 30, wide: 1, deep: 1, use: "Ask the time" },
  jukebox: { label: "Jukebox", about: "Three songs. All of them the same one.", price: 45, wide: 2, deep: 1, use: "Play it" },
  aquarium: { label: "Aquarium", about: "The fish think you are the one in the tank.", price: 40, wide: 3, deep: 1, use: "Wave at them" },
  toaster: { label: "Toaster", about: "Range: four metres.", price: 15, wide: 1, deep: 1, use: "Launch" },
  globe: { label: "Globe", about: "Only has Oddtown on it, eleven times.", price: 20, wide: 1, deep: 1, use: "Spin it" },
  "disco-ball": { label: "Disco ball", about: "Hangs from nothing. Do not look into it.", price: 50, wide: 1, deep: 1, use: "Start it" },
  "singing-fish": { label: "Singing fish", about: "Knows one song, and that you hate it.", price: 20, wide: 2, deep: 0, hangs: true, use: "Press the fish" },
  "cuckoo-clock": { label: "Cuckoo clock", about: "The cuckoo is freelance.", price: 25, wide: 1, deep: 0, hangs: true, use: "Call it" },
  portrait: { label: "Portrait", about: "Of somebody who blinks when you do not.", price: 20, wide: 2, deep: 0, hangs: true, use: "Stare back" },
  window: { label: "Window", about: "Looks out on somewhere else.", price: 25, wide: 3, deep: 0, hangs: true, use: "Look out" },
  "neon-sock": { label: "Neon sock", about: "Open all night. For what, it does not say.", price: 35, wide: 2, deep: 0, hangs: true, use: "Switch it" },
  hammock: { label: "Hammock", about: "Between two things that were not consulted.", price: 30, wide: 5, deep: 2, use: "Lie down" },
  trampoline: { label: "Indoor trampoline", about: "The ceiling has been told.", price: 45, wide: 3, deep: 3, use: "Bounce" },
  "rubber-duck": { label: "Very large duck", about: "It was the right size in the catalogue.", price: 60, wide: 4, deep: 4, use: "Squeeze it" },
  "bear-rug": { label: "Rug with a bear", about: "The bear is only lying down. Tread kindly.", price: 40, wide: 4, deep: 5, lies: true, use: "Scratch it" },
  "door-mat": { label: "Mat", about: "Says GO AWAY, in a friendly hand.", price: 10, wide: 2, deep: 1, lies: true, use: "Read it" },
  "sock-drawer": { label: "Chest of single socks", about: "Each has a name. None has a partner.", price: 25, wide: 2, deep: 1, use: "Open it" },
  piano: { label: "Upright piano", about: "Slightly less than upright.", price: 70, wide: 3, deep: 2, use: "Play" },
  throne: { label: "Throne", about: "King of this and nothing else.", price: 80, wide: 2, deep: 2, use: "Sit down" },
  volcano: { label: "Small volcano", about: "House-trained, mostly.", price: 90, wide: 3, deep: 3, use: "Poke it" },
  "firefly-jar": { label: "Jar of fireflies", about: "They come and go. They kept the lid.", thanks: "job-dark", wide: 1, deep: 1, use: "Say good night" },
  "tiny-door": { label: "Another small door", about: "Goes to the same room, from the other side.", thanks: "job-door", wide: 1, deep: 0, hangs: true, use: "Knock" },
  "cloud-bed": { label: "Bed for a cloud", about: "Always damp. Never complain to Nigel.", thanks: "job-cloud", wide: 2, deep: 2, use: "Fluff it up" },
  "moon-lamp": { label: "Moon lamp", about: "Waxes when it is pleased.", thanks: "job-moon", wide: 2, deep: 2, use: "Switch it" },
  "mushroom-table": { label: "Meeting table", about: "The minutes are under the wobbly leg.", thanks: "job-meeting", wide: 3, deep: 3, use: "Call to order" },
  "folded-ghost": { label: "Folded ghost", about: "Ironed. It did not enjoy that.", thanks: "job-sheet", wide: 1, deep: 1, use: "Unfold it" },
  "ceiling-tree": { label: "Tree, the wrong way up", about: "Water the ceiling twice a week.", thanks: "job-tree", wide: 2, deep: 2, use: "Water it" },
  "echo-jar": { label: "Jar with an echo", about: "Still says sock. Sock.", thanks: "job-echo", wide: 1, deep: 1, use: "Open the lid" },
  "foot-stool": { label: "Foot stool", about: "Strictly for feet. It can tell.", thanks: "job-foot", wide: 2, deep: 2, use: "Put your feet up" },
  "smallest-town": { label: "The smallest town", about: "Your house is in it. So is this.", thanks: "job-last", wide: 2, deep: 2, use: "Look closely" },
} as const satisfies Readonly<Record<string, Furniture>>;
export type FurnitureId = keyof typeof FURNITURE;
export const FURNITURE_IDS = Object.keys(FURNITURE) as readonly FurnitureId[];
export const furnitureCalled = (id: FurnitureId): Furniture => FURNITURE[id];
export const isFurniture = (id: unknown): id is FurnitureId => typeof id === "string" && Object.hasOwn(FURNITURE, id);

/** Cells from the left and from the back wall to its nearest corner. `turns` are quarter turns to the right. */
export interface Placed { readonly kind: FurnitureId; readonly x: number; readonly z: number; readonly turns: number }
export interface Covering<Kind extends string> { readonly kind: Kind; readonly color: Hex }
export interface Room { readonly paper: Covering<(typeof PAPERS)[number]>; readonly floor: Covering<(typeof FLOORS)[number]>; readonly pieces: readonly Placed[] }
export const MOST_PIECES = 30;

/** How much of the floor it takes, the way it is turned. */
export const sizeOf = ({ kind, turns }: Pick<Placed, "kind" | "turns">) => { const { wide, deep } = furnitureCalled(kind); return turns % 2 ? { wide: deep, deep: wide } : { wide, deep }; };
export const isInRoom = (one: Placed) => {
  const { wide, deep } = sizeOf(one);
  const { hangs } = furnitureCalled(one.kind);
  return [one.x, one.z, one.turns].every(Number.isInteger) && one.turns >= 0 && one.turns < 4 && one.x >= 0 && one.z >= 0 && one.x + wide <= ROOM.wide && one.z + deep <= ROOM.deep && (!hangs || (one.z === 0 && one.turns === 0));
};
const layerOf = ({ kind }: Placed) => { const { hangs, lies } = furnitureCalled(kind); return hangs ? "wall" : lies ? "rug" : "floor"; };
const overlap = (a: Placed, b: Placed) => {
  const [one, other] = [sizeOf(a), sizeOf(b)];
  const isBeside = a.x + one.wide <= b.x || b.x + other.wide <= a.x;
  return layerOf(a) === layerOf(b) && !isBeside && (layerOf(a) === "wall" || !(a.z + one.deep <= b.z || b.z + other.deep <= a.z));
};
/** Whether it can stand there with everything else. */
export const fits = (one: Placed, others: readonly Placed[]) => isInRoom(one) && !others.some((other) => overlap(one, other));

/** What everybody finds when they first open their door. */
export const FIRST_ROOM: Room = {
  paper: { kind: "stripes", color: COLORS.peach as Hex }, floor: { kind: "boards", color: COLORS.tan as Hex },
  pieces: [{ kind: "bed", x: 0, z: 0, turns: 0 }, { kind: "crooked-picture", x: 6, z: 0, turns: 0 }, { kind: "round-rug", x: 5, z: 4, turns: 0 }, { kind: "table", x: 6, z: 4, turns: 0 }, { kind: "stool", x: 9, z: 5, turns: 0 }, { kind: "floor-lamp", x: 13, z: 0, turns: 0 }, { kind: "plant", x: 13, z: 9, turns: 0 }],
};
export const readRoom = (value: unknown): Room => {
  const { paper, floor, pieces } = record(value);
  const [papered, floored] = [record(paper), record(floor)];
  return {
    paper: { kind: oneOf(PAPERS, papered.kind, FIRST_ROOM.paper.kind), color: hexFrom(papered.color) ?? FIRST_ROOM.paper.color },
    floor: { kind: oneOf(FLOORS, floored.kind, FIRST_ROOM.floor.kind), color: hexFrom(floored.color) ?? FIRST_ROOM.floor.color },
    pieces: list(pieces).slice(0, MOST_PIECES).map(record).flatMap(({ kind, x, z, turns }) => { const one = isFurniture(kind) && { kind, x: number(x, -1), z: number(z, -1), turns: number(turns, 0) }; return one ? [one] : []; }).reduce<readonly Placed[]>((all, one) => (fits(one, all) ? [...all, one] : all), []),
  };
};
export const roomOf = ({ room }: Pick<Life, "room">): Room => room ?? FIRST_ROOM;

/** Whether they may put it in their room. */
export const hasFurniture = ({ furniture = [], done }: Pick<Life, "furniture" | "done">, id: FurnitureId) => { const { price, thanks } = furnitureCalled(id); return thanks ? Boolean(done[thanks]) : price === undefined || furniture.includes(id); };
/** Whatever is bought once can be put down as often as somebody likes. Nothing, if they have it already or can not pay. */
export const acquired = <Town extends Lives>(town: Town, who: string, id: FurnitureId): Town | undefined => {
  const [life, { price }] = [lifeOf(town, who), furnitureCalled(id)];
  return price === undefined || hasFurniture(life, id) || life.coins < price ? undefined : { ...town, lives: { ...town.lives, [who]: { ...life, coins: life.coins - price, furniture: [...(life.furniture ?? []), id] } } };
};
export const furnished = <Town extends Lives>(town: Town, who: string, room: Room): Town => {
  const life = lifeOf(town, who);
  return { ...town, lives: { ...town.lives, [who]: { ...life, room: { ...room, pieces: room.pieces.filter(({ kind }) => hasFurniture(life, kind)) } } } };
};
