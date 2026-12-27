/** What stands about in town and can be used. Where somebody does it, and which way they look, is the same for everybody. */
import { LOTS, SQUARE, standingAt, type Spot } from "./street.ts";

export const PLACE_IDS = ["cash-machine", "letter-box", "lemonade", "ices", "pies", "flowers", "fountain", "bandstand", "ring", "trampoline", "dance-floor", "campfire", "pond", "telescope", "chess", "photo-board", "bench", "swings", "sandpit", "piano", "seesaw", "hopscotch", "mirror", "phone-box", "lucky-wheel", "cannon", "weather-machine", "pedestal", "clock-tower", "lost-property", "lighthouse", "spare-moon", "echo-horn", "model-town", "lone-door", "mushroom-ring", "wrong-tree", "stairs", "vending-machine", "big-toe", "snooze", "snore", "pillows", "bobble"] as const;
export type PlaceId = (typeof PLACE_IDS)[number];
export interface Place {
  readonly id: PlaceId; /** As it stands in a sentence. */ readonly name: string; /** One dry line about it. */ readonly note: string;
  /** The middle of the thing itself. */ readonly at: { readonly x: number; readonly z: number };
  /** Where people use it. */ readonly spot: { readonly x: number; readonly z: number };
  /** Which way they look: 0 is to the front, a quarter turn to the right. */ readonly faces: number;
  /** How high they stand on it, and how far from `spot` that goes on. */ readonly up?: { readonly height: number; readonly reach: number };
  /** The lawn round it reaches into the road: how far to either side, and to the front and the back. */ readonly lawn?: { readonly wide: number; readonly deep: number };
  /** Drawn by whoever draws the houses and the square already, so it only needs to be pressed. */ readonly isBuilt?: boolean;
}

const lotX = (id: string, across: number) => { const { x, width } = LOTS.find((one) => one.id === id)!; return x + width * across; };
/** To the houses, and the same from a little to the right, so that whatever it is can be seen past whoever uses it. */
const [BACK, ASLANT] = [Math.PI, 0.65];
export const PLACES: readonly Place[] = [
  { id: "cash-machine", name: "the cash machine", note: "Gives out money. Nobody asks whose.", at: { x: lotX("bank", -0.32), z: -1.95 }, spot: { x: lotX("bank", -0.32) + 0.8, z: -0.95 }, faces: BACK + ASLANT },
  { id: "letter-box", name: "the letter box", note: "Emptied daily. Delivered eventually.", at: { x: lotX("post", -0.42), z: -1.95 }, spot: { x: lotX("post", -0.42) + 0.75, z: -1 }, faces: BACK + ASLANT },
  { id: "lemonade", name: "Dot's stand", note: "Sells whatever Dot found this morning.", at: { x: lotX("cottage", 0.5) + 0.95, z: -0.88 }, spot: { x: lotX("cottage", 0.5) + 0.95, z: 0.6 }, faces: BACK, isBuilt: true },
  { id: "ices", name: "the ice cart", note: "Three flavours, one of them deliberate.", at: { x: -13.2, z: -10.6 }, spot: { x: -13.7, z: -8.9 }, faces: BACK, isBuilt: true },
  { id: "pies", name: "the pie cart", note: "Nobody asks about the Tuesday one.", at: { x: -40.2, z: -4.6 }, spot: { x: -38.4, z: -4 }, faces: -Math.PI / 2, isBuilt: true },
  { id: "flowers", name: "the flower stall", note: "Says sorry, so nobody has to.", at: { x: lotX("hardware", 0.5) + 0.75, z: -1.25 }, spot: { x: lotX("hardware", 0.5) + 1.75, z: 0.05 }, faces: BACK + ASLANT },
  { id: "fountain", name: "the fountain", note: "The goose is brass, and knows it.", at: { x: SQUARE.x, z: -8.6 }, spot: { x: SQUARE.x, z: -5.4 }, faces: BACK, isBuilt: true },
  { id: "bandstand", name: "the bandstand", note: "Good acoustics, entirely by accident.", at: { x: -37.2, z: -10.2 }, spot: { x: -36.9, z: -9.5 }, faces: 0.5, up: { height: 0.48, reach: 2.4 }, isBuilt: true },
  { id: "ring", name: "the boxing ring", note: "For settling who had the last biscuit.", at: { x: 48, z: 5.6 }, spot: { x: 48, z: 5.6 }, faces: 0, up: { height: 0.5, reach: 2 }, lawn: { wide: 3.3, deep: 2.9 } },
  { id: "trampoline", name: "the trampoline", note: "Coming down is included.", at: { x: 23, z: 5.9 }, spot: { x: 23, z: 5.9 }, faces: 0, up: { height: 0.62, reach: 1.1 }, lawn: { wide: 2.2, deep: 1.9 } },
  { id: "dance-floor", name: "the dance floor", note: "Judges nobody. Remembers everything.", at: { x: 36.7, z: 4.6 }, spot: { x: 36.7, z: 4.6 }, faces: 0, up: { height: 0.06, reach: 2.2 }, lawn: { wide: 3.5, deep: 2 } },
  { id: "campfire", name: "the campfire", note: "Smoke follows whoever is best dressed.", at: { x: 3.5, z: 6 }, spot: { x: 4.5, z: 4.95 }, faces: 0, lawn: { wide: 2.5, deep: 1.5 } },
  { id: "pond", name: "the duck pond", note: "The fish are fine. The duck is in charge.", at: { x: 11, z: 7 }, spot: { x: 11, z: 4.9 }, faces: 0, lawn: { wide: 3.2, deep: 2 } },
  { id: "telescope", name: "the telescope", note: "One coin. The moon is always in.", at: { x: 62, z: 6.3 }, spot: { x: 62.6, z: 5.55 }, faces: 0, lawn: { wide: 1.5, deep: 1.25 } },
  { id: "chess", name: "the chess table", note: "White has been thinking since Thursday.", at: { x: 42, z: 5.7 }, spot: { x: 42, z: 4.9 }, faces: 0, lawn: { wide: 2.5, deep: 1.25 } },
  { id: "photo-board", name: "the photo board", note: "Improves most people.", at: { x: 30.5, z: 6.1 }, spot: { x: 30.5, z: 5.65 }, faces: 0, lawn: { wide: 2.1, deep: 0.8 } },
  { id: "bench", name: "the bench", note: "Seats two, or one who has had enough.", at: { x: lotX("bank", 0.5) + 0.2, z: 5.8 }, spot: { x: lotX("bank", 0.5) + 0.2, z: 5.85 }, faces: 0, up: { height: 0.45, reach: 0.7 }, lawn: { wide: 1.9, deep: 0.85 } },
  { id: "swings", name: "the swings", note: "One is free. The bear got there first.", at: { x: 18.75, z: 6 }, spot: { x: 19.55, z: 6 }, faces: 0, up: { height: 0.5, reach: 0.45 }, lawn: { wide: 1.75, deep: 1.15 } },
  { id: "sandpit", name: "the sandpit", note: "The cross was there when we found it.", at: { x: 15.65, z: 6.1 }, spot: { x: 15.72, z: 5.6 }, faces: ASLANT, up: { height: 0.18, reach: 0.5 }, lawn: { wide: 1.2, deep: 1.2 } },
  { id: "piano", name: "the street piano", note: "Plays by itself. Badly, but by itself.", at: { x: 26.85, z: 5.5 }, spot: { x: 26.13, z: 5.83 }, faces: 2, lawn: { wide: 1.4, deep: 1 } },
  { id: "seesaw", name: "the seesaw", note: "The goose has never once been outweighed.", at: { x: 52.75, z: 6 }, spot: { x: 51.77, z: 6 }, faces: 0, up: { height: 0.92, reach: 0.4 }, lawn: { wide: 1.3, deep: 0.9 } },
  { id: "hopscotch", name: "the hopscotch", note: "It goes round. Nobody has ever finished.", at: { x: 59.2, z: 4.25 }, spot: { x: 59.2, z: 3.9 }, faces: 0 },
  { id: "mirror", name: "the bendy mirror", note: "Shows you as you are, roughly.", at: { x: lotX("post", 0.5) + 0.75, z: -1.95 }, spot: { x: lotX("post", 0.5) + 1.5, z: -0.9 }, faces: BACK + ASLANT },
  { id: "phone-box", name: "the telephone box", note: "It is always for you.", at: { x: lotX("townhall", 0.5) + 0.75, z: -1.85 }, spot: { x: lotX("townhall", 0.5) + 1.55, z: -0.75 }, faces: BACK + ASLANT },
  { id: "lucky-wheel", name: "the lucky wheel", note: "Two coins. Everybody wins, maybe.", at: { x: -10.6, z: 4.6 }, spot: { x: -9.5, z: 5.7 }, faces: BACK + 0.8 },
  { id: "cannon", name: "the cannon", note: "Very accurate. You land where you started.", at: { x: -36.4, z: 5.7 }, spot: { x: -36.4, z: 5.7 }, faces: 0, up: { height: 0.62, reach: 0.45 } },
  { id: "weather-machine", name: "the weather machine", note: "Please do not kick it. It remembers.", at: { x: -39.4, z: 0.2 }, spot: { x: -38.2, z: 1.2 }, faces: BACK + 0.87 },
  { id: "pedestal", name: "the empty pedestal", note: "The statue is running late.", at: { x: -17.6, z: -7.4 }, spot: { x: -17.6, z: -7.4 }, faces: 0, up: { height: 0.9, reach: 0.4 } },
  { id: "clock-tower", name: "the town bell", note: "Rings the hour, or whenever you like.", at: { x: -20.6, z: -9.6 }, spot: { x: -20.3, z: -8.85 }, faces: BACK + 0.35 },
  { id: "lost-property", name: "the lost property", note: "One umbrella. Eleven hundred gloves.", at: { x: 82.4, z: -1.6 }, spot: { x: 82.4, z: 0.5 }, faces: BACK },
  { id: "lighthouse", name: "the lighthouse", note: "Leaves the light on. For itself.", at: { x: 100, z: 5 }, spot: { x: 97.7, z: 8.9 }, faces: BACK - 0.6, isBuilt: true },
  { id: "spare-moon", name: "the spare moon", note: "Came down for a minute, in March.", at: { x: 108.6, z: 12 }, spot: { x: 106.6, z: 12.9 }, faces: 1.9 },
  { id: "echo-horn", name: "the echo", note: "Has the last word. Has the last word.", at: { x: 108.4, z: -4.2 }, spot: { x: 106.4, z: -2.8 }, faces: 2.2 },
  { id: "model-town", name: "the smaller town", note: "The whole town, with this in it. And this.", at: { x: 91, z: -4.6 }, spot: { x: 91, z: -1.9 }, faces: BACK },
  { id: "lone-door", name: "the door", note: "It never had a house. It was told it would.", at: { x: -61.4, z: -1.2 }, spot: { x: -61.2, z: 0.5 }, faces: BACK },
  { id: "mushroom-ring", name: "the meeting", note: "Nineteen mushrooms, one agenda.", at: { x: -74.6, z: -8.6 }, spot: { x: -74.6, z: -7.6 }, faces: 0 },
  { id: "wrong-tree", name: "the tree", note: "Planted by the book. The book was upside down.", at: { x: -86, z: 2.6 }, spot: { x: -84.2, z: 3.9 }, faces: -2.2 },
  { id: "stairs", name: "the stairs", note: "Twelve steps up. Whatever was there has moved.", at: { x: -71.6, z: 9 }, spot: { x: -70.2, z: 10.7 }, faces: -2.4 },
  { id: "vending-machine", name: "the vending machine", note: "There is no plug. Nobody has told it.", at: { x: -92.4, z: -5.8 }, spot: { x: -91, z: -4.4 }, faces: -2.4 },
  { id: "big-toe", name: "the foot of the mountain", note: "There is only the one. The other is under the covers.", at: { x: -56.5, z: -26 }, spot: { x: -55.9, z: -23.4 }, faces: BACK + 0.2 },
  { id: "snooze", name: "the alarm clock", note: "Set for the end of the ice age. Somebody keeps pressing it.", at: { x: -73, z: -35.4 }, spot: { x: -71.6, z: -33.3 }, faces: BACK + ASLANT },
  { id: "snore", name: "the cave", note: "In for three seconds, out for three. Mostly onions.", at: { x: -54, z: -40.3 }, spot: { x: -53.2, z: -37.9 }, faces: BACK + 0.35 },
  { id: "pillows", name: "the pillows", note: "For the way down. Please return them to the top.", at: { x: -54, z: -55.9 }, spot: { x: -52.9, z: -54.1 }, faces: BACK + 0.5 },
  { id: "bobble", name: "the summit", note: "The highest point in Oddtown. It is wool.", at: { x: -48.8, z: -57.6 }, spot: { x: -49.7, z: -55.5 }, faces: BACK - 0.4 },
];
export const placeCalled = (id: string | undefined): Place | undefined => PLACES.find((one) => one.id === id);
/** Where it is used, as the town writes it down. Some places are a long way off the road. */
export const groundOf = ({ spot }: Place): Spot => ({ ...standingAt(0, spot.x, spot.z), inside: false });
/** How far to the front one can stand without getting in the way of a place. */
export const clearOf = (x: number) => Math.min(...PLACES.map(({ at, lawn }) => (lawn && Math.abs(x - at.x) < lawn.wide ? at.z - lawn.deep : Infinity)));
/** Whether nothing should grow there at the side of the road, because something stands on that lawn. */
export const isLawnTaken = (x: number, room: number) => PLACES.some(({ at, lawn }) => lawn && Math.abs(x - at.x) < lawn.wide + room);
/** Metres from where a place is used to somebody who is still at it. */
const AT_IT = 3.2;
/** What somebody stands at. */
export const placeAt = ({ x, z }: { readonly x: number; readonly z: number }): Place | undefined => {
  const away = ({ spot, at }: Place) => Math.min(Math.hypot(spot.x - x, spot.z - z), Math.hypot(at.x - x, at.z - z));
  return PLACES.filter((one) => away(one) < AT_IT).sort((a, b) => away(a) - away(b))[0];
};
