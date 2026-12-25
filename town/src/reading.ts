/** Makes sense of loosely written answers. Models and old rows get names and numbers slightly wrong, and nothing they say is taken on trust. */
import { COLOR_NAMES, type Color } from "../../render/src/colors.ts";
import { FACINGS, READY_MADE, SHAPES, tidied, type Piece, type Thing } from "../../render/src/story-spec.ts";

export type Loose = Record<string, unknown>;
export const record = (value: unknown): Loose => (value && typeof value === "object" && !Array.isArray(value) ? (value as Loose) : {});
export const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);
export const number = (value: unknown, otherwise: number) => (Number.isFinite(Number(value)) && value !== null && value !== "" && value !== undefined ? Number(value) : otherwise);
export const oneOf = <T extends string>(known: readonly T[], value: unknown, otherwise: T): T => (known.includes(value as T) ? (value as T) : otherwise);
export const asId = (value: unknown) => String(value ?? "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 24);
export const firstWords = (value: unknown, most: number) => String(value ?? "").replace(/\s+/g, " ").trim().split(" ").slice(0, most).join(" ");
/** As many whole words as there is room for. */
export const shortened = (value: unknown, most: number) => { const said = String(value ?? "").replace(/\s+/g, " ").trim(); return said.length <= most ? said : said.slice(0, most + 1).replace(/\s+\S*$/, "").slice(0, most); };

const MOST_PIECES = 14;
/** Metres. Solids further apart than this could never be joined up. */
const REACH = 8;
const near = (value: unknown) => Math.min(REACH, Math.max(-REACH, number(value, 0)));
const pieceFrom = (value: unknown): Piece => {
  const { shape, color, width, height, depth, x, y, z, facing, tilt, text } = record(value);
  return { shape: oneOf(SHAPES, shape, "box"), color: oneOf<Color>(COLOR_NAMES, color, "grey"), width: number(width, 0.5), height: number(height, 0.5), depth: number(depth, 0.5), x: near(x), y: near(y), z: near(z), facing: oneOf(FACINGS, facing, "up"), tilt: number(tilt, 0), text: String(text ?? "") };
};
export const thingFrom = (value: unknown): Thing => {
  const { id, base, color, text, pieces } = record(value);
  const made = oneOf([...READY_MADE, "custom"], base, list(pieces).length ? "custom" : READY_MADE.find((name) => name === asId(id)) ?? "gift");
  return { id: asId(id ?? base), base: made, color: oneOf<Color | "natural">([...COLOR_NAMES, "natural"], color, "natural"), text: String(text ?? ""), pieces: made === "custom" ? list(pieces).slice(0, MOST_PIECES).map(pieceFrom) : [] };
};
/** Its solids are of a sensible size, stand on the ground and touch each other. */
export const settledThing = (thing: Thing): Thing => tidied({ title: "", places: [], lines: [], characters: [], things: [thing] }).things[0]!;
