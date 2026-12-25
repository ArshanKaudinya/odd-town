/** How things are held: how large they are in a hand, where it takes them, and how arms carry them. */
import type { ThingDesign } from "../../render/src/design/thing.ts";
import { clamp, type Vec2, type Vec3 } from "../../render/src/geometry.ts";
import type { Build, Pose } from "../../render/src/pose.ts";
import { foldedTo, type Fold } from "../src/arm.ts";
import { FOREARM, UPPER_ARM } from "./anatomy.ts";

/** "pinched" at its lower edge, by a "handle" at its bottom, as a "staff" that stands on the ground, "around" its middle, on a "palm", by its "neck" from above, or between "two" hands. */
type Way = "pinched" | "handle" | "staff" | "around" | "palm" | "neck" | "two";
export interface Grip {
  readonly way: Way; /** From the size it has on the ground to the one it has in a hand. */ readonly size: number;
  /** Where the middle of its underside is, as a right hand sees it. */ readonly at: Vec3;
  /** Tipped to the front, turned, and tipped to the side. */ readonly turn: Vec3;
  /** 0 stays upright whatever the arm does, 1 turns with it. */ readonly follows: number;
}
const [IN_ONE, IN_TWO, ON_PALM, TALLEST] = [0.62, 0.78, 0.52, 1.75];
const THIN = 0.2;
/** How wide something is where a hand would take it. */
const widthLow = ({ blocks, height }: ThingDesign) => Math.max(...blocks.filter(({ y }) => y < height * 0.22).map(({ x, width }) => Math.abs(x) + width / 2)) * 2;
const WAYS: Partial<Record<string, Way>> = { umbrella: "handle", hammer: "handle", spoon: "handle", key: "handle", pan: "around", broom: "staff", microphone: "staff", letter: "pinched", book: "pinched", phone: "pinched", coin: "pinched", heart: "pinched", trophy: "palm", cake: "palm", plate: "palm", bowl: "palm", bottle: "around", glass: "around", cup: "around", lemonade: "around", "money-bag": "neck", bouquet: "handle", gift: "two", guitar: "neck" };
const wayOf = (design: ThingDesign): Way => {
  const { name, width, height, depth } = design;
  const [wide, low] = [Math.max(width, depth), widthLow(design)];
  if (WAYS[name]) return WAYS[name];
  if (height > 1.1 && low < 0.6) return "staff";
  if (depth < 0.12 && Math.min(width, height) > 0.12 && wide < 0.7) return "pinched";
  if (low < THIN && height > low * 1.8) return "handle";
  if (wide > 0.55 && height > 0.3) return "two";
  return wide > height * 0.9 && wide > 0.24 ? "palm" : "around";
};
/** Those that are swung. Everything else would spill, or be read upside down. */
const SWUNG: ReadonlySet<string> = new Set(["hammer", "spoon", "key", "wooden-sword", "paintbrush", "shovel", "axe"]);
const SIZES: Partial<Record<string, number>> = { umbrella: 0.78, guitar: 0.95 };
/** An umbrella leans back over its owner, and a guitar lies across whoever plays it. */
const TURNS: Partial<Record<string, Vec3>> = { umbrella: [-0.12, 0, 0], guitar: [0, 0, -1.14] };
const grips = new WeakMap<ThingDesign, Grip>();
export const gripOf = (design: ThingDesign): Grip => {
  let grip = grips.get(design);
  if (!grip) {
    const { name, width, height, depth } = design;
    const way = wayOf(design);
    const longest = Math.max(width, height, depth);
    const size = SIZES[name] ?? Math.min(1, (way === "staff" ? TALLEST : way === "two" ? IN_TWO : way === "palm" ? ON_PALM : way === "handle" ? 0.95 : IN_ONE) / longest);
    const [tall, deep] = [height * size, depth * size];
    const held: Record<Way, Vec3> = {
      pinched: [0, -0.03, 0.05], handle: [0, -Math.min(0.12, tall * 0.18), 0.05], staff: [0, -Math.min(1.12, tall * 0.62), 0.05], around: [0, -tall * 0.45, 0.05 + deep * 0.3],
      palm: [0, 0.045, 0.04], neck: [0, -tall * 0.86, 0.03], two: [-(width * size) / 2 - 0.03, -tall * 0.4, 0],
    };
    grips.set(design, (grip = { way, size, at: held[way], turn: TURNS[name] ?? [0, 0, 0], follows: SWUNG.has(name) ? 1 : 0 }));
  }
  return grip;
};

/** An arm of this body with its hand at a point, counted from between the feet. */
export const armTo = ({ armJoint: [x, y], armLength }: Pick<Build, "armJoint" | "armLength">, [out, up, ahead]: Vec3, by?: "front" | "side"): Fold =>
  foldedTo([out - x, up - y, ahead], (armLength * UPPER_ARM) / (UPPER_ARM + FOREARM), (armLength * FOREARM) / (UPPER_ARM + FOREARM), by);

interface Carrying { readonly right: Fold; /** Only what is too large for one hand takes both. */ readonly left?: Fold }
/** Arms that carry a thing while nothing else is asked of them. */
const carryingOf = (design: ThingDesign, build: Build): Carrying => {
  const { way, size, at } = gripOf(design);
  const [shoulder, chest] = build.armJoint;
  const half = (design.width * size) / 2 + 0.03;
  switch (way) {
    case "pinched": return { right: armTo(build, [shoulder * 0.42, chest - 0.2, 0.46]) };
    case "handle": return { right: design.name === "umbrella" ? armTo(build, [shoulder + 0.1, chest + 0.12, 0.34], "side") : armTo(build, [shoulder + 0.06, chest - 0.2, 0.44]) };
    case "staff": return { right: armTo(build, [shoulder + 0.14, Math.min(chest + 0.1, -at[1]), 0.36]) };
    case "around": return { right: armTo(build, [shoulder * 0.7, chest - 0.24, 0.44]) };
    case "palm": return { right: armTo(build, [shoulder + 0.05, chest - 0.16, 0.46]) };
    case "neck": return { right: armTo(build, [shoulder + 0.12, chest - 0.5, 0.26]) };
    case "two": { const ahead = Math.max(0.3, 0.24 + (design.depth * size) / 2); const fold = armTo(build, [half, chest - 0.34, ahead]); return { right: fold, left: fold }; }
  }
};
const isRaised = ([swing, lift]: Vec2) => lift > 0.75 || swing > 1.3;
const eased = ([a, b]: Vec2, [c, d]: Vec2, k: number): Vec2 => [a + (c - a) * k, b + (d - b) * k];
/** A little of what the arm would have done still shows, and what it cannot do any more the other one does. */
const LOOSE = 0.12;
/** `firmly` is how much of the arm the thing has, from 0 to 1. */
export const holding = (pose: Pose, design: ThingDesign, build: Build, firmly = 1): Pose => {
  const { right, left } = carryingOf(design, build);
  const k = clamp(firmly) * (1 - LOOSE);
  const swaps = !left && isRaised(pose.rightArm) && !isRaised(pose.leftArm);
  const [other, elbow] = swaps ? [pose.rightArm, pose.elbows[1]] : [pose.leftArm, pose.elbows[0]];
  return {
    ...pose, rightArm: eased(pose.rightArm, right.arm, k), leftArm: left ? eased(pose.leftArm, left.arm, k) : swaps ? eased(pose.leftArm, other, firmly) : other,
    elbows: [left ? pose.elbows[0] + (left.elbow - pose.elbows[0]) * k : swaps ? pose.elbows[0] + (elbow - pose.elbows[0]) * firmly : elbow, pose.elbows[1] + (right.elbow - pose.elbows[1]) * k],
  };
};
