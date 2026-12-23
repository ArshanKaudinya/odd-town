/** Sculpts a whole head once for every character. */
import { COLORS as C, shade } from "../../colors.ts";
import type { Character } from "../../story-spec.ts";
import { BROW, BROW_COLUMNS, eyesOf, inksOn, type FaceGround } from "./face.ts";
import { FACE_WEARS } from "./face-wear.ts";
import { HAIRSTYLES } from "./hair.ts";
import { HATS, pressUnder } from "./hats.ts";
import { HEAD } from "./proportions.ts";
import { ANATOMY } from "./species.ts";
import { ball, topOf, Volume } from "./volume.ts";

const ROOM = { from: [-24, -14, -24], to: [24, 50, 24] } as const;
/** The number of the first empty cube in front of everything at (x, y). */
const surveyed = (head: Volume) => {
  const depths = new Map<string, number>();
  for (let y = 0; y < ROOM.to[1]; y++) for (let x = -HEAD.width / 2; x < HEAD.width / 2; x++) {
    let z = ROOM.to[2] as number;
    while (z > 0 && !head.at(x, y, z - 1)) z--;
    if (z > 0) depths.set(`${x}|${y}`, z);
  }
  return (x: number, y: number) => depths.get(`${x}|${y}`);
};

type Survey = FaceGround["front"];
/** Higher up, a head curves back too far for a brow to be seen. */
const HIGHEST_BROW = 20;
/** The lowest edge of hair or a hat above the brows, given the head before and after each was put on. */
const ceilingOf = (...worn: readonly (readonly [before: Survey, after: Survey])[]) => {
  let y: number = BROW.y;
  while (y < HIGHEST_BROW && worn.every(([before, after]) => BROW_COLUMNS.every((x) => before(x, y) === after(x, y)))) y++;
  return y;
};

export interface SculptedHead { readonly volume: Volume; readonly ground: FaceGround; /** In heads, above the chin. */ readonly crown: number }
const sculpt = (character: Character): SculptedHead => {
  const { species, hair, hat, face, accent } = character;
  const skin = C[character.skin];
  const { squareness = 2.5, muzzle, features } = ANATOMY[species];
  const volume = new Volume(ROOM.from, ROOM.to).add(ball([0, HEAD.middle, 0], [HEAD.width / 2, HEAD.height / 2, HEAD.height / 2], squareness), skin);
  muzzle(volume, skin);
  const front = surveyed(volume);
  HAIRSTYLES[hair](volume, C[character.hairColor]);
  const haired = surveyed(volume);
  features(volume, skin);
  pressUnder(volume, hat);
  FACE_WEARS[face](volume, (x, y) => front(x, y) ?? 0, character);
  const bareheaded = surveyed(volume);
  HATS[hat](volume, C[accent]);
  const outermost = surveyed(volume);
  const brow = hair === "none" ? shade(skin, 0.42) : shade(C[character.hairColor], 0.8);
  return { volume, crown: Math.max(1, topOf(volume) / HEAD.height), ground: { inks: inksOn(skin, brow), front, outermost, ceiling: ceilingOf([front, haired], [bareheaded, outermost]), depth: 0, eyes: eyesOf(species), shaded: face === "sunglasses" } };
};
const sculpted = new WeakMap<Character, SculptedHead>();
export const headOf = (character: Character): SculptedHead => {
  let head = sculpted.get(character);
  if (!head) sculpted.set(character, (head = sculpt(character)));
  return head;
};
