/** Torsos, sleeves, trousers and shoes. Every limb part hangs down from the joint it turns on, at the middle of its own lattice. */
import { COLORS as C, shade } from "../../colors.ts";
import type { Character, Outfit } from "../../story-spec.ts";
import { ARM, LEG, TORSO } from "./proportions.ts";
import { ANATOMY } from "./species.ts";
import { ball, rod, slab, Volume, where, type Solid, type Tone } from "./volume.ts";

const { halfWidth, height, halfDepth } = TORSO;
const SIDES = [-1, 1] as const;
/** The torso, `more` cubes thicker, between two heights. It narrows towards the shoulders. */
const layer = (more: number, low: number, high: number): Solid => {
  const cut = ball([0, height / 2, 0], [halfWidth + more, height / 2 + 1 + more, halfDepth + more], 3);
  return { ...cut, inside: (x, y, z) => { const wide = 1.06 - 0.17 * (y / height); return y > low && y < high && cut.inside(x / wide, y, z / wide); } };
};
/** Cloth that hangs below the hips and widens on its way down. */
const skirt = (low: number, high: number, flare: number, thick = 99): Solid => {
  const widest = halfWidth + flare + 2;
  return { from: [-widest, low, -widest], to: [widest, high, widest], inside: (x, y, z) => { const more = (flare * (high - y)) / (high - low) + 0.6; const far = Math.hypot(x / (halfWidth + more), z / (halfDepth + more)); return far <= 1 && far > 1 - thick / halfWidth; } };
};
const front = (solid: Solid, also: (x: number, y: number) => boolean = () => true) => where(solid, (x, y, z) => z > 1 && also(x, y));

interface Clothes { readonly sleeve: string; /** How many cubes of the forearm the sleeve covers. */ readonly cuff: number; /** Covers the thighs of someone who sits. */ readonly lap?: Tone }
const LONG = 7;
const SHORT = -1;
/** Dresses the torso and says what the sleeves are like. */
const OUTFITS: Record<Outfit, (body: Volume, top: string, accent: string) => Clothes> = {
  plain: (body, top) => { body.recolor(layer(0, height - 1.4, height + 3), shade(top, 0.84)); return { sleeve: top, cuff: SHORT }; },
  apron: (body, top, accent) => {
    body.add(front(layer(1, 0, 14), (x, y) => Math.abs(x) < (y > 9 ? 4.6 : 7.6)), accent).add(where(layer(1, 7, 8.6), (_, __, z) => z < 3), accent);
    body.add(front(layer(2, 2, 6), (x) => Math.abs(x) < 3.6), shade(accent, 0.84)).add(rod([-4, 13.5, 6.4], [-3, 17.5, 3], 0.9), accent).add(rod([4, 13.5, 6.4], [3, 17.5, 3], 0.9), accent);
    return { sleeve: top, cuff: 3 };
  },
  tie: (body, top, accent) => {
    body.recolor(layer(0, height - 1.8, height + 3), shade(top, 1.2)).add(front(layer(1, 3, 15), (x, y) => Math.abs(x) < (y > 13.4 ? 1.8 : 1 + (y < 6 ? (y - 3) * 0.4 : (14 - y) * 0.14))), accent);
    return { sleeve: top, cuff: LONG };
  },
  suit: (body, top, accent) => {
    body.recolor(front(layer(0, 5, 18), (x, y) => Math.abs(x) < (y - 5) * 0.42), C.white).add(front(layer(1, 5, 16), (x, y) => Math.abs(x) < (y > 14 ? 1.7 : 1.1)), accent);
    for (const side of SIDES) body.add(front(layer(1, 4, 16), (x, y) => Math.abs(x * side - (y - 4) * 0.46) < 1.4), shade(top, 0.74));
    body.add(front(layer(1, 1, 6), (x, y) => Math.abs(x) < 0.9 && Math.floor(y) % 3 === 0), C.gold).add(front(layer(1, 9, 11), (x) => x > 4.6 && x < 7.4), C.white);
    return { sleeve: top, cuff: 6 };
  },
  coat: (body, _, accent) => {
    const open = (x: number, z: number) => z > 0 && Math.abs(x) < 3;
    body.add(where(layer(1.4, 0, 18), (x, __, z) => !open(x, z)), accent).add(where(skirt(-9, 3, 3.6, 2.4), (x, __, z) => !open(x, z)), accent);
    for (const side of SIDES) body.add(front(layer(2.4, 8, 18), (x, y) => Math.abs(x * side - 3.6 - (y - 8) * 0.12) < 1.6), shade(accent, 1.3)).add(front(layer(2.4, 1, 8), (x, y) => Math.abs(x * side - 4) < 0.8 && Math.floor(y) % 3 === 0), C.gold);
    return { sleeve: accent, cuff: 6 };
  },
  dress: (body, top) => { body.add(skirt(-9, 5, 6), (_, y) => (y < -7 ? shade(top, 1.25) : top)).recolor(layer(0, 4, 6), shade(top, 0.76)); return { sleeve: top, cuff: SHORT, lap: (_, __, z) => (z > LAP - 2 ? shade(top, 1.25) : top) }; },
  stripes: (body, top, accent) => { body.recolor(layer(0, 0, 16), (_, y) => (Math.floor(y / 2) % 2 ? accent : top)); return { sleeve: top, cuff: 6 }; },
  overalls: (body, top, accent) => {
    body.add(layer(0.8, -1, 7), accent).add(front(layer(1, 6, 13), (x) => Math.abs(x) < 5.4), accent).add(front(layer(2, 8, 11), (x) => Math.abs(x) < 3), shade(accent, 0.84));
    for (const side of SIDES) body.add(where(layer(1, 11, 19), (x) => Math.abs(x * side - 5) < 1.2), accent).add(front(layer(2, 11, 13), (x) => Math.abs(x * side - 5) < 1), C.gold);
    return { sleeve: top, cuff: SHORT };
  },
  belt: (body, top, accent) => { body.add(layer(1, 1, 4), accent).add(front(layer(2, 0.5, 4.5), (x) => Math.abs(x) < 2.4), C.gold).add(front(layer(2, 1.6, 3.4), (x) => Math.abs(x) < 1.2), shade(accent, 0.7)); return { sleeve: top, cuff: LONG }; },
  sash: (body, top, accent) => {
    body.add(where(layer(1, 0, 18), (x, y, z) => Math.abs((z > 0 ? x : -x) * 0.72 - (y - 8.5) * 0.7) < 2), accent).add(ball([-6.4, 2.6, 6.6], [2.6, 2.6, 1.6]), C.gold);
    return { sleeve: top, cuff: LONG };
  },
  cape: (body, top, accent) => {
    body.add(where(ball([0, 4, -2], [13, 17, 9], 3.4), (x, y, z) => z < -5 + Math.abs(y - 16) * -0.12 && z > -9 - (16 - y) * 0.1 && Math.abs(x) < 9 + (16 - y) * 0.18 && y > -11 && y < 16), (x) => (Math.floor((x + 40) / 3) % 2 ? accent : shade(accent, 0.88)));
    body.add(layer(1.6, 14, 19), accent).add(ball([0, 14.6, 7.6], [1.7, 1.7, 1.2]), C.gold, 0.1);
    return { sleeve: top, cuff: LONG };
  },
  backpack: (body, top, accent) => {
    body.add(slab([-8, 1, -15], [8, 16, -5], 3), accent).add(slab([-6, 2, -17], [6, 8, -13], 2), shade(accent, 1.25)).add(slab([-3, 15, -11], [3, 18, -9], 1), shade(accent, 0.7));
    for (const side of SIDES) body.add(where(layer(1, 3, 19), (x) => Math.abs(x * side - 5.4) < 1.3), shade(accent, 0.8));
    return { sleeve: top, cuff: 3 };
  },
  armour: (body, _, accent) => {
    body.add(layer(1.2, 6, 19), accent).add(layer(0.8, 0, 6), (_, y) => (Math.floor(y) % 3 ? shade(accent, 0.8) : shade(accent, 0.62))).add(front(layer(2, 6, 17), (x) => Math.abs(x) < 0.9), shade(accent, 1.2)).add(front(layer(2, 6, 7.4)), C.gold);
    for (const side of SIDES) body.add(ball([side * 9.4, 13.4, 0], [4.4, 3.4, 5]), shade(accent, 1.12));
    return { sleeve: shade(accent, 0.7), cuff: 6 };
  },
};

/** How far a dress reaches along the thighs. */
const LAP = 14;
/** The same clothes on someone who sits: nothing hangs through the seat. */
const seated = (torso: Volume, lap: Tone | undefined) => {
  const sitting = torso.copy().carve({ from: torso.from, to: [torso.to[0], -3, torso.to[2]], inside: () => true });
  return lap ? sitting.add({ from: [-11, -3, 0], to: [11, 6, LAP], inside: (x, y, z) => ((x / (10 + z * 0.06)) ** 4 + ((y - 0.6) / 4.8) ** 4) < 1 }, lap) : sitting;
};

/** Four toes and a heel under a paw. */
const pads = (skin: string): Tone => (x, _, z) => ((x / 2.2) ** 2 + ((z + 0.4) / 2) ** 2 < 1 || (z > 3 && z < 5 && Math.floor(x + 60) % 2 === 0) ? shade(skin, 1.3) : skin);
/** An animal in the colour of its own fur wears nothing, and shows its belly. */
const isBare = ({ species, skin, top, outfit }: Character) => ANATOMY[species].pawed && skin === top && outfit !== "dress";

export interface Limbs { readonly upperArm: Volume; /** Left, then right: thumbs point at each other. */ readonly forearms: readonly [Volume, Volume]; readonly thigh: Volume; readonly shin: Volume; readonly foot: Volume }
const half = ARM.length / 2;
/** The middle of the fist. The arm's length counts to the knuckles, so that a fist lands on things and not in them. */
const fist = half - 1.8;
const bone = LEG.length / 2;
/** `slim` limbs belong to living things, so that the thing itself stays the star. */
const limbs = ({ sleeve, cuff }: Clothes, skin: string, trousers: string, shoe: string, sole: Tone, slim: number): Limbs => {
  const forearm = (side: -1 | 1) => new Volume([-7, -15, -7], [7, 5, 7])
    .add(rod([0, 0, 0], [0, -fist, 0], 2.1 * slim, 2.4 * slim), (_, y) => (y > -cuff ? sleeve : skin))
    .add(where(rod([0, 0, 0], [0, -fist, 0], 3.1 * slim), (_, y) => cuff > 0 && y < 1 - cuff && y > -1 - cuff), shade(sleeve, 0.82))
    .add(ball([0, -fist - 0.3, 0.2], [3.2, 3.5, 3.3], 2.4), skin).add(rod([-side * 2, -fist + 0.6, 1.4], [-side * 3.3, -fist - 1.4, 2.8], 1.4), skin);
  return {
    upperArm: new Volume([-6, -13, -6], [6, 6, 6]).add(rod([0, 0, 0], [0, -half, 0], 3.2 * slim, 2.8 * slim), (_, y) => (y > -half - cuff ? sleeve : skin)),
    forearms: [forearm(-1), forearm(1)],
    thigh: new Volume([-6, -13, -6], [6, 5, 6]).add(rod([0, 0, 0], [0, -bone, 0], 3.7 * slim, 3.2 * slim), trousers),
    shin: new Volume([-6, -11, -6], [6, 5, 6]).add(rod([0, 0, 0], [0, -bone + 4, 0], 2.4 * slim, 3 * slim), trousers),
    foot: new Volume([-6, 0, -6], [6, 8, 10]).add(where(ball([0, 0.6, 1.8], [4.2, 4.8, 6.2], 2.6), (_, y) => y > 0), shoe).recolor({ from: [-6, 0, -6], to: [6, 1, 10], inside: () => true }, sole),
  };
};

/** A thing that came alive wears white gloves and is its own body. */
export const limbsOfThing = ({ skin, legs }: Character): Limbs => limbs({ sleeve: C[skin], cuff: LONG }, C.white, C[legs], shade(C[legs], 0.6), shade(C[legs], 0.45), 0.8);
export const bodyOf = (character: Character): Limbs & { readonly torso: Volume; readonly seatedTorso: Volume; readonly tail?: Volume } => {
  const { species, outfit } = character;
  const [skin, top, trousers, accent] = [C[character.skin], C[character.top], C[character.legs], C[character.accent]];
  const { tail: shapeTail, pawed } = ANATOMY[species];
  const shoe = pawed ? skin : shade(trousers, character.legs === "black" ? 1.5 : 0.52);
  const bare = isBare(character);
  const torso = new Volume([-20, -14, -20], [20, 22, 16]).add(layer(0, -3, height + 3), (_, y) => (y < 2.4 && !bare ? trousers : top));
  if (bare) torso.recolor(front(layer(0, 0, 18), (x, y) => (x / 6) ** 2 + ((y - 7) / 7.4) ** 2 < 1), shade(skin, 1.24));
  const clothes = OUTFITS[outfit](torso, top, accent);
  let tail: Volume | undefined;
  if (shapeTail) shapeTail((tail = new Volume([-9, -14, -24], [9, 20, 6])), skin);
  return { torso, seatedTorso: seated(torso, clothes.lap), tail, ...limbs(clothes, skin, trousers, shoe, pawed ? pads(skin) : shade(shoe, 0.72), 1) };
};
