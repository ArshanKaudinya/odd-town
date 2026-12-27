/** What coins are for. Whatever somebody buys is theirs for good, and lets them do something nobody else can. */
import type { Color } from "../drawing/colors.ts";
import type { Piece, Shape, Thing } from "../drawing/vocabulary.ts";
import type { GarmentKind, Look, LookChange } from "./look.ts";

type Trio = readonly [number, number, number];
const solid = (shape: Shape, color: Color, [width, height, depth]: Trio, [x, y, z]: Trio = [0, 0, 0], facing: Piece["facing"] = "up"): Piece => ({ shape, color, width, height, depth, x, y, z, facing, tilt: 0, text: "" });
const toy = (id: string, pieces: readonly Piece[]): Thing => ({ id, base: "custom", color: "natural", text: "", pieces: [...pieces] });

/** What somebody can do with their legs and in the air, and what the town does for them. */
export interface Powers {
  /** Times as fast on the ground. */ readonly pace: number; /** Times as high. */ readonly leap: number; /** Times as long in the air for the same height. */ readonly floats: number;
  /** Times as fast as the fastest run. Without it, they stay on the ground. */ readonly flight?: number;
  /** Houses are no obstacle. */ readonly haunts?: boolean; /** While they stand still, nobody is told who that is. */ readonly hides?: boolean; /** Metres from which socks come to them. */ readonly attracts?: number;
}
/** Something somebody can own. */
export interface Belonging {
  readonly label: string; /** Within a sentence. */ readonly called: string; readonly about: string;
  /** What it looks like on them. */ readonly wears?: LookChange; /** What is in their hand while they use it. */ readonly toy?: Thing;
  /** It follows them wherever they go. This is its picture. */ readonly pet?: Thing;
  readonly gives?: Partial<Powers>;
}
interface Priced extends Belonging { readonly price: number }
export const WARES = {
  "water-pistol": { label: "Water pistol", called: "a water pistol", about: "Soaks whoever stands in front of you.", price: 25, toy: toy("water-pistol", [solid("box", "teal", [0.13, 0.2, 0.46], [0, 0.1, 0.12]), solid("box", "orange", [0.11, 0.24, 0.13], [0, -0.1, -0.02]), solid("cylinder", "orange", [0.09, 0.09, 0.16], [0, 0.16, 0.42], "front"), solid("cylinder", "light-blue", [0.17, 0.22, 0.17], [0, 0.28, 0])]) },
  wings: { label: "Wings", called: "wings", about: "You fly, over the roofs and out to sea.", price: 60, wears: { on: [{ kind: "wings", color: "#fff8ea" }] }, gives: { flight: 1.2 } },
  "confetti-popper": { label: "Confetti popper", called: "a confetti popper", about: "Pop it over anybody. It never runs out.", price: 10, toy: toy("confetti-popper", [solid("cylinder", "red", [0.2, 0.34, 0.2]), solid("cylinder", "yellow", [0.21, 0.07, 0.21], [0, 0.1, 0]), solid("cylinder", "gold", [0.26, 0.05, 0.26], [0, 0.34, 0]), solid("ball", "pink", [0.09, 0.09, 0.09], [0.05, 0.4, 0]), solid("ball", "teal", [0.08, 0.08, 0.08], [-0.06, 0.41, 0.02]), solid("cylinder", "white", [0.03, 0.16, 0.03], [0, -0.16, 0])]) },
  "bubble-wand": { label: "Bubble wand", called: "a bubble wand", about: "Bubbles for the whole street.", price: 15, toy: toy("bubble-wand", [solid("cylinder", "pink", [0.05, 0.5, 0.05]), solid("cylinder", "pink", [0.34, 0.34, 0.05], [0, 0.46, 0], "front"), solid("cylinder", "light-blue", [0.26, 0.26, 0.07], [0, 0.5, 0], "front")]) },
  "jumping-boots": { label: "Jumping boots", called: "jumping boots", about: "You jump three times as high.", price: 30, wears: { on: [{ kind: "springs", color: "#69c94f" }] }, gives: { leap: 3 } },
  "pocket-fireworks": { label: "Pocket fireworks", called: "pocket fireworks", about: "Five rockets at a time. Everybody looks up.", price: 35, toy: toy("pocket-fireworks", [solid("cylinder", "red", [0.12, 0.4, 0.12]), solid("cone", "gold", [0.18, 0.18, 0.18], [0, 0.4, 0]), solid("cylinder", "tan", [0.03, 0.3, 0.03], [0, -0.24, 0])]) },
  puppy: {
    label: "Puppy", called: "a puppy", about: "Follows you everywhere, and sits when you stop.", price: 40,
    pet: toy("puppy", [solid("cylinder", "tan", [0.3, 0.3, 0.3], [0, 0.22, 0]), solid("ball", "tan", [0.42, 0.38, 0.36], [0, 0.56, 0.06]), solid("ball", "cream", [0.2, 0.15, 0.16], [0, 0.5, 0.24]), solid("ball", "black", [0.07, 0.05, 0.05], [0, 0.55, 0.32]), ...[-1, 1].flatMap((side) => [solid("ball", "brown", [0.13, 0.28, 0.12], [side * 0.22, 0.53, 0.04]), solid("ball", "black", [0.05, 0.06, 0.04], [side * 0.09, 0.62, 0.22]), solid("ball", "cream", [0.12, 0.1, 0.18], [side * 0.1, 0.05, 0.12])]), solid("cylinder", "red", [0.27, 0.06, 0.27], [0, 0.37, 0.02])]),
  },
  skates: { label: "Rocket skates", called: "rocket skates", about: "You go half as fast again.", price: 45, wears: { on: [{ kind: "skates", color: "#ff5f7e" }] }, gives: { pace: 1.45 } },
  jetpack: { label: "Jetpack", called: "a jetpack", about: "You fly, and nobody keeps up with you.", price: 150, wears: { on: [{ kind: "jetpack", color: "#ff8a3c" }] }, gives: { flight: 1.6 } },
} as const satisfies Readonly<Record<string, Priced>>;
export type WareId = keyof typeof WARES;
export const WARE_IDS = Object.keys(WARES) as readonly WareId[];
export interface Ware extends Priced { readonly id: WareId }
export const isWare = (id: unknown): id is WareId => typeof id === "string" && Object.hasOwn(WARES, id);
export const wareCalled = (id: WareId): Ware => ({ id, ...WARES[id] });

/** What no coin buys: thanks for an odd job. */
export const ODDITIES = {
  "pocket-door": { label: "Pocket door", called: "a pocket door", about: "Step through it, and you are somewhere else in town.", toy: toy("pocket-door", [solid("box", "teal", [0.34, 0.6, 0.05]), solid("box", "cream", [0.24, 0.2, 0.06], [0, 0.32, 0.01]), solid("ball", "gold", [0.06, 0.06, 0.06], [0.11, 0.24, 0.05])]) },
  "pocket-lighthouse": { label: "Pocket lighthouse", called: "a pocket lighthouse", about: "Sweeps a beam round you. Small ships will turn up.", toy: toy("pocket-lighthouse", [solid("cylinder", "white", [0.2, 0.14, 0.2]), solid("cylinder", "red", [0.18, 0.12, 0.18], [0, 0.14, 0]), solid("cylinder", "white", [0.16, 0.12, 0.16], [0, 0.26, 0]), solid("ball", "yellow", [0.15, 0.15, 0.15], [0, 0.38, 0]), solid("cone", "red", [0.2, 0.12, 0.2], [0, 0.5, 0])]) },
  biscuits: { label: "Two biscuits", called: "two biscuits", about: "One makes you small. The other one overdoes it.", toy: toy("biscuits", [solid("cylinder", "tan", [0.3, 0.06, 0.3], [0, 0.1, 0], "front"), solid("ball", "brown", [0.06, 0.06, 0.05], [0.05, 0.27, 0.05]), solid("ball", "brown", [0.06, 0.06, 0.05], [-0.06, 0.2, 0.05]), solid("cylinder", "cream", [0.18, 0.05, 0.18], [0.16, 0.02, 0.05], "front")]) },
  "spare-sheet": { label: "Spare sheet", called: "a spare sheet", about: "Walk through houses. Nobody asks a ghost for a key.", wears: { on: [{ kind: "sheet", color: "#f3f1ff" }] }, gives: { haunts: true } },
  cloud: { label: "Your own cloud", called: "a cloud", about: "It rains on you and nobody else. Its name is Nigel.", wears: { on: [{ kind: "cloud", color: "#dfe6f2" }] } },
  "moon-slippers": { label: "Moon slippers", called: "moon slippers", about: "You jump higher than a house and take your time about it.", wears: { on: [{ kind: "moon-slippers", color: "#c9ccf2" }] }, gives: { leap: 5, floats: 1.9 } },
  bush: { label: "Ordinary bush", called: "an ordinary bush", about: "Stand still, and nobody knows it is you.", wears: { on: [{ kind: "bush", color: "#5f9a48" }] }, gives: { hides: true } },
  "sock-magnet": { label: "Sock magnet", called: "a sock magnet", about: "Golden socks come to you from five metres away.", toy: toy("sock-magnet", [solid("box", "red", [0.1, 0.3, 0.1], [-0.13, 0.12, 0]), solid("box", "red", [0.1, 0.3, 0.1], [0.13, 0.12, 0]), solid("box", "red", [0.36, 0.1, 0.1], [0, 0.02, 0]), solid("box", "light-grey", [0.11, 0.09, 0.11], [-0.13, 0.42, 0]), solid("box", "light-grey", [0.11, 0.09, 0.11], [0.13, 0.42, 0])]), gives: { attracts: 5 } },
  "spare-sheep": { label: "Spare sheep", called: "a spare sheep", about: "Count it. The others turn up, and jump over you.", toy: toy("spare-sheep", [solid("ball", "white", [0.4, 0.32, 0.3], [0, 0.08, 0]), solid("ball", "white", [0.22, 0.2, 0.22], [-0.16, 0.16, 0]), solid("ball", "dark-grey", [0.17, 0.2, 0.17], [0.23, 0.18, 0.02]), solid("ball", "white", [0.15, 0.1, 0.15], [0.22, 0.33, 0]), solid("cylinder", "dark-grey", [0.05, 0.12, 0.05], [-0.09, 0, 0.05]), solid("cylinder", "dark-grey", [0.05, 0.12, 0.05], [0.09, 0, 0.05])]) },
  "other-glove": { label: "The other glove", called: "the other glove", about: "Wave it at the sky. Somebody very large waves back.", toy: toy("other-glove", [solid("box", "red", [0.2, 0.2, 0.08], [0, 0.1, 0]), solid("box", "red", [0.05, 0.18, 0.07], [-0.075, 0.28, 0]), solid("box", "red", [0.05, 0.22, 0.07], [0, 0.28, 0]), solid("box", "red", [0.05, 0.18, 0.07], [0.075, 0.28, 0]), solid("box", "red", [0.12, 0.06, 0.07], [0.14, 0.18, 0]), solid("box", "cream", [0.22, 0.09, 0.1])]) },
} as const satisfies Readonly<Record<string, Belonging>>;
export type OddityId = keyof typeof ODDITIES;
export const ODDITY_IDS = Object.keys(ODDITIES) as readonly OddityId[];

export type BelongingId = WareId | OddityId;
const BELONGINGS: Readonly<Record<BelongingId, Belonging>> = { ...WARES, ...ODDITIES };
export const BELONGING_IDS: readonly BelongingId[] = [...WARE_IDS, ...ODDITY_IDS];
export const belongingCalled = (id: BelongingId): Belonging => BELONGINGS[id];

/** Who has something that follows them. */
export const hasPet = (owns: readonly BelongingId[] = []) => owns.some((id) => belongingCalled(id).pet);
/** Whoever wants to wear one of these has to own it first. */
export const TO_BE_OWNED: ReadonlyMap<GarmentKind, BelongingId> = new Map(BELONGING_IDS.flatMap((id) => (belongingCalled(id).wears?.on ?? []).map(({ kind }) => [kind, id] as const)));

const ON_FOOT: Powers = { pace: 1, leap: 1, floats: 1 };
/** Whether they have it on, or need not. */
export const isOnThem = ({ wears }: Belonging, garments: Look["garments"]) => (wears?.on ?? []).every(({ kind }) => garments.some((one) => one.kind === kind));
/** Of two things that help with the same, the better one counts. */
export const helpedBy = (all: Powers, one: Partial<Powers>): Powers => {
  const [flight, attracts] = [Math.max(all.flight ?? 0, one.flight ?? 0), Math.max(all.attracts ?? 0, one.attracts ?? 0)];
  return { pace: Math.max(all.pace, one.pace ?? 1), leap: Math.max(all.leap, one.leap ?? 1), floats: Math.max(all.floats, one.floats ?? 1), ...(flight && { flight }), ...(attracts && { attracts }), ...((all.haunts || one.haunts) && { haunts: true }), ...((all.hides || one.hides) && { hides: true }) };
};
/** What somebody owns only helps while they wear it. */
export const powersOf = (owns: readonly BelongingId[] = [], garments: Look["garments"] = []): Powers => owns.map(belongingCalled).filter((one) => isOnThem(one, garments)).map(({ gives = {} }) => gives).reduce<Powers>(helpedBy, ON_FOOT);
/** Times as fast as the fastest run, for whoever stays on the ground. */
export const FASTEST_PACE = Math.max(...BELONGING_IDS.map((id) => belongingCalled(id).gives?.pace ?? 1));
/** The same for whoever has everything. */
export const FASTEST_OF_ALL = Math.max(...BELONGING_IDS.map((id) => Math.max(belongingCalled(id).gives?.pace ?? 1, belongingCalled(id).gives?.flight ?? 1)));
