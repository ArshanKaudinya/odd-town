/** What a house looks like: the twelve on Main Street, and everything people build. */
import { COLORS } from "../../render/src/colors.ts";
import { hexFrom, type Hex } from "./paint.ts";
import { oneOf, record, shortened } from "./reading.ts";
import type { Lot } from "./street.ts";

export const HOUSE_STYLES = ["cottage", "shop", "townhouse", "tower", "barn", "castle", "mushroom", "teapot", "igloo", "treehouse", "ship", "rocket", "pumpkin", "boot"] as const;
export const YARDS = ["none", "flowers", "vegetables", "pond", "gnomes", "topiary", "washing-line", "telescope", "trampoline", "flamingos", "campfire", "statue"] as const;
export type HouseStyle = (typeof HOUSE_STYLES)[number];
export type Yard = (typeof YARDS)[number];
export interface House { readonly style: HouseStyle; readonly wall: Hex; readonly roof: Hex; readonly door: Hex; readonly trim: Hex; readonly sign: string; readonly yard: Yard }
export type HouseChange = Partial<House>;
export const LONGEST_SIGN = 14;

const PLAIN: House = { style: "cottage", wall: "#f2e3c2", roof: "#8e2f2f", door: "#8a5a36", trim: "#fbfaf6", sign: "", yard: "none" };
export const readHouseChange = (value: unknown): HouseChange => {
  const { style, wall, walls, roof, door, trim, sign, yard } = record(value);
  const read = { style: HOUSE_STYLES.find((one) => one === style), wall: hexFrom(wall ?? walls), roof: hexFrom(roof), door: hexFrom(door), trim: hexFrom(trim), sign: typeof sign === "string" ? shortened(sign, LONGEST_SIGN) : undefined, yard: YARDS.find((one) => one === yard) };
  return Object.fromEntries(Object.entries(read).filter(([, one]) => one !== undefined)) as HouseChange;
};
/** Houses from before there was a choice of style have named colours and nothing else. */
export const readHouse = (value: unknown): House => ({ ...PLAIN, ...readHouseChange(value), style: oneOf(HOUSE_STYLES, record(value).style, "cottage") });
export const houseOn = ({ wall, roof, sign, height, width }: Lot): House => ({ style: sign ? "shop" : height > 4.5 ? (width < 3.5 ? "tower" : "townhouse") : "cottage", wall: wall as Hex, roof: roof as Hex, door: COLORS.brown as Hex, trim: COLORS.white as Hex, sign, yard: "none" });
