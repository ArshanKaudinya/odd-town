/** What sets an animal, a robot or a monster apart from a person: its muzzle, ears, horns and tail. */
import { COLORS as C, shade } from "../../colors.ts";
import type { Species } from "../../story-spec.ts";
import { ball, rod, slab, spike, where, type Cell, type Volume } from "./volume.ts";

type Sculpt = (part: Volume, skin: string) => void;
interface Anatomy {
  /** How square the skull is; 2 is a ball. */
  readonly squareness?: number;
  /** Bulges and patches the face is then drawn on. */
  readonly muzzle: Sculpt;
  /** Nose, ears and whatever else stands out around the face. */
  readonly features: Sculpt;
  /** Swings from where it joins the body, at the middle of its lattice. */
  readonly tail?: Sculpt;
  /** Bare feet in the colour of the skin, instead of shoes. */
  readonly pawed: boolean;
}

const SIDES = [-1, 1] as const;
const nothing: Sculpt = () => {};
const snout = (radii: Cell, tone: (skin: string) => string, y = 5): Sculpt => (head, skin) => { head.add(ball([0, y, 9], radii), tone(skin)); };
const lighter = (skin: string) => shade(skin, 1.22);
const nose = (head: Volume, color: string, wide: number, high: number, y: number, z: number) => head.add(ball([0, y, z], [wide, high, 1.6], 2.6), color);
const pointedEars = (head: Volume, skin: string, inner: string, high = 9, tip = skin) => {
  for (const side of SIDES) {
    head.add(rod([side * 7.4, 19, -1], [side * 9.4, 19 + high, -1], 4.4, 1), (_, y) => (y > 16 + high ? tip : skin));
    head.recolor({ from: [-20, 20, 0], to: [20, 17 + high, 6], inside: (x, y) => Math.abs(Math.abs(x) - 7.4 - ((y - 19) / high) * 2) < 2.6 - (y - 19) / high * 2 }, inner);
  }
};
const roundEars = (head: Volume, skin: string, inner: string, radius: number, [x, y]: readonly [number, number]) => {
  for (const side of SIDES) head.add(ball([side * x, y, -1], [radius, radius, 2.2], 2.2), skin).add(ball([side * x, y, 0.8], [radius * 0.62, radius * 0.62, 1.4]), inner);
};
const whiskers = (head: Volume) => { for (const side of SIDES) for (const y of [3, 6]) head.add(slab([side > 0 ? 8 : -16, y, 8], [side > 0 ? 16 : -8, y + 1, 9]), C.white); };
/** Out behind, then up, thinning a little. */
const curled = (tail: Volume, color: string, tip: string, thick: number) => tail.add(rod([0, 0, 0], [0, 1.5, -7], thick), color).add(rod([0, 1.5, -7], [0, 10, -10], thick), color).add(rod([0, 10, -10], [0, 14, -8], thick * 0.95), tip);
const nostrils = (head: Volume, color: string, apart: number, y: number, z: number) => { for (const side of SIDES) head.add(slab([side * apart - 1, y, z], [side * apart + 1, y + 2, z + 1]), color); };

export const ANATOMY: Record<Species, Anatomy> = {
  person: { muzzle: nothing, features: (head, skin) => { head.add(ball([0, 7.5, 10.8], [1.9, 1.6, 1.9]), shade(skin, 0.9)); for (const side of SIDES) head.tuck(ball([side * 12, 10, -0.5], [1.8, 2.8, 2.2]), shade(skin, 0.94)); }, pawed: false },
  thing: { muzzle: nothing, features: nothing, pawed: false },
  cat: {
    muzzle: snout([6.2, 3.6, 3.2], () => C.cream, 4.4),
    features: (head, skin) => {
      nose(head, C.pink, 1.6, 1.1, 7.2, 12); pointedEars(head, skin, C.pink); whiskers(head);
      head.recolor({ from: [-12, 17, -12], to: [12, 24, 12], inside: (x, y, z) => z > -7 && (Math.abs(x) < 1 || (Math.abs(Math.abs(x) - 4) < 1 && y > 19)) }, shade(skin, 0.72));
    },
    tail: (tail, skin) => { curled(tail, skin, shade(skin, 0.7), 1.9); }, pawed: true,
  },
  dog: {
    muzzle: snout([6.4, 4, 4], lighter, 4.8),
    features: (head, skin) => {
      nose(head, C.black, 2.6, 1.7, 7.8, 13);
      for (const side of SIDES) head.add(rod([side * 10.5, 19, -1], [side * 14.4, 14, -0.5], 3), shade(skin, 0.66)).add(rod([side * 14.4, 14, -0.5], [side * 14.4, 6, 0], 3, 3.6), shade(skin, 0.66));
    },
    tail: (tail, skin) => { tail.add(rod([0, 0, 0], [0, 8, -7], 2.2, 1.5), skin); }, pawed: true,
  },
  fox: {
    muzzle: (head, skin) => {
      snout([4.6, 3.2, 5], () => C.white, 5)(head, skin);
      head.recolor({ from: [-12, 0, 2], to: [12, 9, 12], inside: (x, y) => Math.abs(x) > 4 && y < 1 + (Math.abs(x) - 4) * 1.1 }, C.white);
    },
    features: (head, skin) => { nose(head, C.black, 1.7, 1.3, 7, 14); pointedEars(head, skin, C.cream, 11, C.black); },
    tail: (tail, skin) => { tail.add(ball([0, 3, -8], [4, 4, 8]), skin).add(ball([0, 5, -15], [3.2, 3.2, 4.6]), C.white); }, pawed: true,
  },
  rabbit: {
    muzzle: snout([5.4, 3.4, 3], () => C.white, 4.8),
    features: (head, skin) => {
      nose(head, C.pink, 1.6, 1.1, 7.4, 12);
      for (const side of SIDES) head.add(rod([side * 5, 20, -1], [side * 6.6, 38, -2], 3, 2.6), skin).recolor({ from: [-12, 23, 0], to: [12, 38, 4], inside: (x, y) => Math.abs(Math.abs(x) - 5 - (y - 20) * 0.09) < 1.3 }, C.pink);
    },
    tail: (tail) => { tail.add(ball([0, 1, -3], [3.6, 3.6, 3.4]), C.white); }, pawed: true,
  },
  bear: {
    muzzle: snout([6, 3.8, 3.6], lighter, 4.2),
    features: (head, skin) => { nose(head, C.black, 2.4, 1.5, 6.6, 12.8); roundEars(head, skin, shade(skin, 1.25), 4.8, [9.4, 21.5]); },
    tail: (tail, skin) => { tail.add(ball([0, 1, -2], [2.8, 2.8, 2.8]), skin); }, pawed: true,
  },
  mouse: {
    muzzle: snout([4.2, 3, 3.6], lighter, 4.6),
    features: (head, skin) => { nose(head, C.pink, 1.7, 1.5, 7, 12.4); roundEars(head, skin, C.pink, 7.6, [12, 21]); whiskers(head); },
    tail: (tail) => { tail.add(rod([0, 0, 0], [0, -1, -8], 1), C.pink).add(rod([0, -1, -8], [0, 5, -15], 1, 0.7), C.pink); }, pawed: true,
  },
  pig: {
    muzzle: nothing,
    features: (head, skin) => {
      head.add(rod([0, 7.4, 9], [0, 7.4, 13], 3.6), shade(skin, 0.88)); nostrils(head, shade(skin, 0.5), 1.5, 6, 13);
      for (const side of SIDES) head.add(rod([side * 8, 20, 0], [side * 11.5, 22, 4], 3.4, 1), shade(skin, 0.9));
    },
    tail: (tail, skin) => { tail.add(rod([0, 0, 0], [0, 2, -4], 1.1), skin).add(rod([0, 2, -4], [2, 4, -4], 1.1), skin).add(rod([2, 4, -4], [0, 5, -6], 1.1), skin); }, pawed: true,
  },
  cow: {
    muzzle: (head, skin) => { snout([7, 3.8, 3.6], () => C.pink, 4.6)(head, skin); head.recolor(ball([7, 13, 9], [5.4, 6.4, 8]), C.black); },
    features: (head, skin) => {
      nostrils(head, "#a8566c", 3.4, 6, 12);
      for (const side of SIDES) head.add(rod([side * 6.4, 20, -1], [side * 9.5, 27, -1], 2.2, 1), C.cream).add(rod([side * 11, 15, -1], [side * 17, 13.6, 0], 2.8, 1.6), side > 0 ? C.black : skin);
    },
    tail: (tail, skin) => { tail.add(rod([0, 0, 0], [0, -7, -4], 1.1), skin).add(ball([0, -9, -4], [2, 2.6, 2]), C.black); }, pawed: true,
  },
  monkey: {
    muzzle: (head, skin) => {
      head.recolor(where({ from: [-12, 0, 2], to: [12, 18, 12], inside: (x, y) => (Math.abs(x) - 4.6) ** 2 / 27 + (y - 12) ** 2 / 26 < 1 || (x / 8) ** 2 + ((y - 5) / 5.4) ** 2 < 1 }, () => true), C["skin-light"]);
      snout([6.4, 4, 3.4], () => C["skin-light"], 4.8)(head, skin);
    },
    features: (head, skin) => { nostrils(head, shade(C["skin-light"], 0.55), 1.4, 7, 11); roundEars(head, skin, C["skin-light"], 4.6, [13.6, 11]); head.add(rod([0, 21, 2], [1, 26, 3], 2.4, 0.8), skin); },
    tail: (tail, skin) => { curled(tail, skin, skin, 1.5); }, pawed: true,
  },
  bird: {
    squareness: 2.6,
    muzzle: nothing,
    features: (head, skin) => {
      head.add(rod([0, 8, 9.4], [0, 7, 14.4], 3, 1), C.orange);
      for (const [x, high] of [[-3, 5], [0, 7], [3, 4.4]] as const) head.add(rod([x * 0.5, 20, 0], [x * 1.5, 21 + high, -3], 1.8, 1), shade(skin, 0.82));
    },
    tail: (tail, skin) => { for (const x of [-2.4, 0, 2.4]) tail.add(rod([x * 0.5, 0, 0], [x * 1.6, 1.5, -10], 1.5, 1.3), x ? shade(skin, 0.76) : shade(skin, 0.88)); }, pawed: true,
  },
  frog: {
    muzzle: (head, skin) => { head.recolor({ from: [-12, 0, 0], to: [12, 4, 12], inside: () => true }, shade(skin, 1.3)); for (const side of SIDES) head.add(ball([side * 5.4, 18.4, 4.4], [5.8, 5.6, 5.8]), skin); },
    features: (head, skin) => { nostrils(head, shade(skin, 0.55), 2, 9, 10); }, pawed: true,
  },
  shark: {
    muzzle: (head, skin) => { head.recolor({ from: [-12, 0, -4], to: [12, 8, 12], inside: (x, y) => y < 7.4 - (x / 12) ** 2 * 2.4 }, C.white); head.add(ball([0, 10, 9], [5, 3, 4.6]), skin); },
    features: (head, skin) => {
      head.add({ from: [-2, 19, -11], to: [2, 33, 7], inside: (x, y, z) => Math.abs(x) < 1.6 && z < 5 - (y - 19) * 0.85 && z > -5 - (y - 19) * 0.36 }, skin);
      for (const side of SIDES) for (const z of [-3, -5.4]) head.recolor({ from: [-13, 5, z - 1], to: [13, 11, z], inside: (x) => Math.sign(x) === side && Math.abs(x) > 9 }, shade(skin, 0.6));
    },
    tail: (tail, skin) => { tail.add(rod([0, 0, 0], [0, 1, -8], 3, 1.6), skin).add({ from: [-1, -6, -15], to: [1, 13, -5], inside: (_, y, z) => Math.abs(z + 8 + Math.abs(y - 1) * 0.5) < 2.4 - Math.abs(y - 1) * 0.12 }, skin); }, pawed: true,
  },
  dinosaur: {
    muzzle: snout([7.2, 4.6, 5.2], (skin) => shade(skin, 1.12), 5),
    features: (head, skin) => {
      nostrils(head, shade(skin, 0.5), 2.4, 8, 13);
      for (const [y, z] of [[21, 5], [22, 0], [20, -6], [14, -11], [7, -11]] as const) head.add(rod([0, y, z], [0, y + (z > -9 ? 6 : 2), z - (z > -9 ? 2 : 5)], 2.8, 0.8), shade(skin, 0.6));
    },
    tail: (tail, skin) => { tail.add(rod([0, 0, 1], [0, -3, -9], 5.4, 3.6), skin).add(rod([0, -3, -9], [0, 0, -19], 3.6, 1), skin); for (const z of [-4, -9, -14]) tail.add(rod([0, 1, z], [0, 5.4 + z * 0.12, z - 1.4], 1.8, 0.7), shade(skin, 0.6)); }, pawed: true,
  },
  robot: {
    squareness: 7,
    muzzle: (head, skin) => { head.recolor({ from: [-10, 1, 6], to: [10, 19, 12], inside: (x, y) => (x / 9.8) ** 6 + ((y - 10) / 8.8) ** 6 < 1 }, shade(skin, 1.22)); },
    features: (head, skin) => {
      head.add(rod([0, 21, 0], [0, 27, 0], 1), shade(skin, 0.6)).add(ball([0, 28.5, 0], [2.6, 2.6, 2.6]), C.red, 0.55);
      for (const side of SIDES) head.add(rod([side * 11, 10, 0], [side * 14.4, 10, 0], 4), shade(skin, 0.6)).add(rod([side * 14, 10, 0], [side * 15.4, 10, 0], 2), C.yellow, 0.3);
    }, pawed: false,
  },
  alien: {
    squareness: 2.5,
    muzzle: (head, skin) => { head.add(ball([0, 15, -1], [12.4, 10, 10.6], 2.4), skin); },
    features: (head, skin) => { for (const side of SIDES) head.add(rod([side * 5, 23, 0], [side * 9, 31, 0], 1), skin).add(ball([side * 9.4, 32.6, 0], [2.5, 2.5, 2.5]), C.lime, 0.55); }, pawed: true,
  },
  monster: {
    muzzle: (head, skin) => { for (const [x, y, z, r] of [[9, 17, 4, 3], [-10, 15, 0, 2.6], [-4, 20, 4, 2.2], [10, 6, -4, 3]] as const) head.recolor(ball([x, y, z], [r, r, 9]), shade(skin, 0.78)); },
    features: (head, skin) => {
      for (const side of SIDES) head.add(rod([side * 8, 18, 0], [side * 12.6, 23, 0], 3, 2.2), C.cream).add(rod([side * 12.6, 23, 0], [side * 12, 29, 0], 2.2, 0.8), C.cream).add(spike([side * 5.6, 3, 10.6], [1.3, 3.6, 1.2]), C.white);
      for (const x of [-4, -1, 2.4]) head.add(rod([x, 20, -1], [x * 1.4, 26, -3], 1.8, 0.7), shade(skin, 0.66));
    },
    tail: (tail, skin) => { curled(tail, skin, shade(skin, 0.6), 2.2); }, pawed: true,
  },
};
