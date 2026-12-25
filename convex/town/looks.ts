/** Makes sure of what somebody says a character or a house looks like. Pages only offer what there is, so whatever does not fit was not sent by one. */
import { ConvexError } from "convex/values";
import { readHouse, readHouseChange } from "../../town/src/house.ts";
import { HEIGHTS, isEmptyChange, MOST_GARMENTS, readLook, readLookChange } from "../../town/src/look.ts";
import { isHex } from "../../town/src/paint.ts";
import type { LookOrder, Making, WordlessOrder } from "./shapes";

type HouseOrder = Extract<WordlessOrder, { do: "build" }>["change"];
const within = (value: number | undefined, [least, most]: readonly [number, number]) => value === undefined || (value >= least && value <= most);
const refuseUnless = (fits: boolean) => { if (!fits) throw new ConvexError("That cannot be made here. Reload the page and try again."); };
const isDifferent = <T>(all: readonly T[]) => new Set(all).size === all.length;

const checkLook = ({ height, build = {}, paint = {}, pattern }: Pick<LookOrder, "height" | "build" | "paint" | "pattern">, garments: Making["look"]["garments"]) => refuseUnless(
  within(height, HEIGHTS) && Object.values(build).every((by) => within(by, [-1, 1])) && [...Object.values(paint), ...garments.map(({ color }) => color), ...(pattern ? [pattern.color] : [])].every(isHex)
  && garments.length <= MOST_GARMENTS && isDifferent(garments.map(({ kind }) => kind)),
);
const checkHouse = ({ wall, roof, door, trim }: HouseOrder) => refuseUnless([wall, roof, door, trim].every((color) => color === undefined || isHex(color)));

export const lookOf = (id: string, look: Making["look"]): Making["look"] & { id: string } => {
  checkLook(look, look.garments);
  const { garments, build, paint, height, eyes, hair, hat, face, pattern } = readLook({ ...look, id });
  return { id, species: look.species, garments: [...garments], build, paint, height, eyes, hair, hat, face, pattern };
};
export const houseOf = (house: Making["house"]): Making["house"] => { checkHouse(house); return readHouse(house); };
export const lookChangeOf = (change: LookOrder): LookOrder => {
  checkLook(change, change.on ?? []);
  const { height, build, paint, eyes, hair, hat, face, pattern, on, off, unpin } = readLookChange(change);
  const read = { height, build, paint, eyes, hair, hat, face, pattern, on: on && [...on], off: off && [...off], unpin };
  refuseUnless(!isEmptyChange(read));
  return read;
};
export const houseChangeOf = (change: HouseOrder): HouseOrder => {
  checkHouse(change);
  const { style, wall, roof, door, trim, yard } = readHouseChange(change);
  const read = { style, wall, roof, door, trim, yard };
  refuseUnless(Object.values(read).some((one) => one !== undefined));
  return read;
};
