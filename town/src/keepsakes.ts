/** Things that fit in a hand. Some are ready made, and the others are put together here. */
import type { Color } from "../../render/src/colors.ts";
import type { Piece, ReadyMade, Shape, Thing } from "../../render/src/story-spec.ts";
import { HOLDS } from "./making.ts";

type Trio = readonly [number, number, number];
const solid = (shape: Shape, color: Color, [width, height, depth]: Trio, [x, y, z]: Trio = [0, 0, 0], facing: Piece["facing"] = "up", tilt = 0): Piece => ({ shape, color, width, height, depth, x, y, z, facing, tilt, text: "" });
const MADE = {
  "ice-cream": [solid("cylinder", "tan", [0.12, 0.3, 0.12]), solid("ball", "pink", [0.34, 0.32, 0.34], [0, 0.24, 0]), solid("ball", "cream", [0.28, 0.28, 0.28], [0, 0.46, 0]), solid("ball", "red", [0.1, 0.1, 0.1], [0, 0.7, 0])],
  "ring": [solid("cylinder", "gold", [0.3, 0.3, 0.07], [0, 0, 0], "front"), solid("cylinder", "cream", [0.2, 0.2, 0.09], [0, 0.05, 0], "front"), solid("cone", "light-blue", [0.18, 0.16, 0.18], [0, 0.28, 0])],
  "crown": [solid("cylinder", "gold", [0.5, 0.18, 0.5]), ...[-0.19, 0, 0.19].map((x) => solid("cone", "gold", [0.16, 0.24, 0.16], [x, 0.16, 0.14])), solid("ball", "red", [0.1, 0.1, 0.1], [0, 0.05, 0.24])],
  "fish": [solid("ball", "teal", [0.6, 0.34, 0.2]), solid("cone", "blue", [0.28, 0.24, 0.1], [-0.34, 0.05, 0], "up", 90), solid("ball", "white", [0.1, 0.1, 0.08], [0.17, 0.17, 0.08]), solid("ball", "black", [0.05, 0.05, 0.05], [0.18, 0.19, 0.11])],
  "balloon": [solid("cylinder", "white", [0.03, 0.7, 0.03]), solid("cone", "red", [0.12, 0.1, 0.12], [0, 0.66, 0]), solid("ball", "red", [0.5, 0.6, 0.5], [0, 0.72, 0])],
  "wooden-sword": [solid("box", "brown", [0.08, 0.22, 0.07]), solid("box", "gold", [0.32, 0.07, 0.1], [0, 0.2, 0]), solid("box", "tan", [0.11, 0.62, 0.04], [0, 0.26, 0]), solid("cone", "tan", [0.11, 0.12, 0.05], [0, 0.88, 0])],
  "lemonade": [solid("cylinder", "yellow", [0.22, 0.32, 0.22]), solid("cylinder", "white", [0.24, 0.04, 0.24], [0, 0.31, 0]), solid("cylinder", "pink", [0.03, 0.3, 0.03], [0.05, 0.28, 0])],
  "bouquet": [solid("cone", "white", [0.3, 0.34, 0.3]), solid("ball", "green", [0.36, 0.2, 0.32], [0, 0.26, 0]), solid("ball", "pink", [0.18, 0.18, 0.18], [-0.12, 0.36, 0.06]), solid("ball", "yellow", [0.18, 0.18, 0.18], [0.12, 0.38, 0.05]), solid("ball", "red", [0.2, 0.2, 0.2], [0, 0.44, 0.02])],
  "pie": [solid("cylinder", "tan", [0.5, 0.12, 0.5]), solid("cylinder", "cream", [0.44, 0.1, 0.44], [0, 0.1, 0]), solid("ball", "red", [0.12, 0.12, 0.12], [0, 0.18, 0])],
} as const satisfies Record<string, readonly Piece[]>;
export type MadeByHand = keyof typeof MADE;
export type Keepsake = MadeByHand | ReadyMade;
export const HOLDABLE: readonly Keepsake[] = [...HOLDS.filter((one) => one !== "cake"), "money-bag", "flowers", "glass", ...(Object.keys(MADE) as MadeByHand[])];
const isMade = (what: Keepsake): what is MadeByHand => Object.hasOwn(MADE, what);
/** What it is called: "ice cream". */
export const keepsakeName = (what: string) => what.replaceAll("-", " ");
const keepsakes = new Map<Keepsake, Thing>();
export const keepsake = (what: Keepsake): Thing => {
  let made = keepsakes.get(what);
  if (!made) keepsakes.set(what, (made = isMade(what) ? { id: what, base: "custom", color: "natural", text: "", pieces: [...MADE[what]] } : { id: what, base: what, color: "natural", text: "", pieces: [] }));
  return made;
};
