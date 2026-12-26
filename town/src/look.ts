/** What somebody looks like, down to every colour, and how that can be changed. Whatever a look does not have a word for can be pinned on as a trinket. */
import { COLORS, type Color } from "../drawing/colors.ts";
import { FACE_WEAR as PLAIN_FACE_WEAR, HAIR as PLAIN_HAIR, HATS as PLAIN_HATS, OUTFITS, SPECIES, type Character, type Species, type Thing } from "../drawing/vocabulary.ts";
import { hexFrom, type Hex } from "./paint.ts";
import { asId, list, number, oneOf, record, thingFrom } from "./reading.ts";
import { settledThing } from "../drawing/settling.ts";

export { SPECIES, type Species };
export const HAIR = [...PLAIN_HAIR, "afro", "braids", "pigtails", "spiky", "quiff", "bowl", "locs"] as const;
export const HATS = [...PLAIN_HATS, "beret", "sombrero", "bowler", "flower-crown", "propeller", "viking", "santa", "jester", "mushroom", "antlers", "bunny-ears", "bow", "fez", "bucket", "horns", "graduation"] as const;
export const FACE_WEAR = [...PLAIN_FACE_WEAR, "monocle", "heart-glasses", "3d-glasses", "clown-nose", "goatee", "freckles", "blush", "face-paint"] as const;
export const GARMENTS = ["apron", "tie", "bow-tie", "suit", "coat", "dress", "overalls", "belt", "sash", "cape", "backpack", "armour", "scarf", "necklace", "medal", "hoodie", "skirt", "tutu", "gloves", "boots", "wings", "jetpack", "poncho", "robe", "suspenders", "swim-ring", "skates", "springs", "sheet", "cloud", "moon-slippers", "bush"] as const;
export const EYES = ["round", "sleepy", "sparkly", "cat", "button", "angry", "big"] as const;
export const PATTERNS = ["none", "stripes", "spots", "checks", "hearts", "stars", "zigzag", "halves"] as const;
/** Everything on a body that has a colour of its own. "belly" is also the muzzle and the inside of the ears. */
export const PARTS = ["skin", "belly", "hair", "eyes", "top", "sleeves", "legs", "shoes", "hat", "face"] as const;
/** From -1 to 1, with 0 for ordinary. */
export const SHAPES_OF_BODY = ["girth", "head", "legs", "arms", "ears"] as const;
/** Where a trinket goes. One that is beside somebody comes along wherever they walk. */
export const PINS = ["head", "face", "neck", "chest", "back", "left-hand", "right-hand", "beside"] as const;

export type Hair = (typeof HAIR)[number];
export type Hat = (typeof HATS)[number];
export type FaceWear = (typeof FACE_WEAR)[number];
export type GarmentKind = (typeof GARMENTS)[number];
export type EyeStyle = (typeof EYES)[number];
export type PatternKind = (typeof PATTERNS)[number];
export type Part = (typeof PARTS)[number];
export type BodyShape = (typeof SHAPES_OF_BODY)[number];
export type Pin = (typeof PINS)[number];
export type Paint = Readonly<Record<Part, Hex>>;
export interface Garment { readonly kind: GarmentKind; readonly color: Hex }
export interface Pattern { readonly kind: PatternKind; readonly color: Hex }
/** Something made of solids that somebody wears, carries or is followed by. `size` is its longest side in metres. */
export interface Trinket { readonly thing: Thing; readonly at: Pin; readonly size: number }

export interface Look {
  readonly id: string; readonly species: Species; /** For species "thing": what is alive. */ readonly madeOf: string;
  readonly height: number; readonly build: Readonly<Record<BodyShape, number>>;
  readonly paint: Paint; readonly eyes: EyeStyle; readonly hair: Hair; readonly hat: Hat; readonly face: FaceWear;
  /** In the order in which they were put on. Nobody wears two of a kind. */ readonly garments: readonly Garment[];
  /** On the top, and on a dress or a robe. */ readonly pattern: Pattern;
  readonly trinkets: readonly Trinket[];
}
/** Only what is to be different. */
export interface LookChange {
  readonly species?: Species; readonly madeOf?: string; readonly height?: number; readonly build?: Partial<Record<BodyShape, number>>;
  readonly paint?: Partial<Paint>; readonly eyes?: EyeStyle; readonly hair?: Hair; readonly hat?: Hat; readonly face?: FaceWear; readonly pattern?: Pattern;
  /** Put on, or painted if they wear one already. */ readonly on?: readonly Garment[]; readonly off?: readonly GarmentKind[];
  readonly pin?: readonly Trinket[]; /** Takes every trinket off first. */ readonly unpin?: boolean;
}

export const HEIGHTS = [0.35, 1.6] as const;
export const MOST_GARMENTS = 6;
export const MOST_TRINKETS = 4;
const TRINKET_SIZES = [0.1, 1.6] as const;
const held = (value: number, [least, most]: readonly [number, number]) => Math.min(most, Math.max(least, value));
export const EVEN_BUILD: Look["build"] = { girth: 0, head: 0, legs: 0, arms: 0, ears: 0 };

/** Hats that have a colour of their own until somebody paints them. */
const HAT_COLORS: Partial<Record<Hat, Hex>> = { chef: "#fbfaf6", crown: "#f4c62f", pirate: "#2b1628", cowboy: "#8a5a36", "hard-hat": "#f4c62f", halo: "#f4c62f", "space-helmet": "#fbfaf6", sombrero: "#e8c06a", "flower-crown": "#f3a0b6", viking: "#8b909b", santa: "#cf3f34", mushroom: "#cf3f34", antlers: "#8a5a36", graduation: "#26242e", fez: "#8e2f2f" };
export const hatColor = (hat: Hat, otherwise: Hex): Hex => HAT_COLORS[hat] ?? otherwise;
const mixed = (a: Hex, b: Hex, k: number): Hex => `#${[1, 3, 5].map((i) => Math.round(Number.parseInt(a.slice(i, i + 2), 16) * (1 - k) + Number.parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, "0")).join("")}`;
/** The lighter fur that goes with a colour. */
export const bellyFor = (skin: Hex) => mixed(skin, "#fff4e0", 0.5);
const shoesFor = (legs: Hex) => mixed(legs, "#2b1628", 0.45);

/** A character wears one outfit that shares its colour with the hat. */
export const lookFrom = (character: Character): Look => {
  const hex = (color: Color) => COLORS[color] as Hex;
  const { id, species, madeOf, height, hair, hat, face, outfit } = character;
  const [skin, top, legs, hairColor, accent] = [hex(character.skin), hex(character.top), hex(character.legs), hex(character.hairColor), hex(character.accent)];
  return {
    id, species, madeOf, height, build: EVEN_BUILD, eyes: "round", hair, hat, face,
    paint: { skin, belly: bellyFor(skin), hair: hairColor, eyes: "#2b1628", top, sleeves: outfit === "apron" && species === "person" ? skin : top, legs, shoes: shoesFor(legs), hat: hatColor(hat, accent), face: face === "beard" || face === "moustache" ? hairColor : "#2b1628" },
    garments: outfit === "plain" || outfit === "stripes" ? [] : [{ kind: outfit, color: outfit === "armour" ? "#c9ccd2" : outfit === "belt" ? "#2b1628" : outfit === "suit" || outfit === "coat" || outfit === "dress" ? top : accent }],
    pattern: outfit === "stripes" ? { kind: "stripes", color: accent } : { kind: "none", color: accent },
    trinkets: [],
  };
};
/** What the acting needs to know of somebody. It never draws them, so whatever it has no word for is left out. */
export const characterOf = ({ id, species, madeOf, height, hair, hat, face }: Look): Character => ({
  id, species, madeOf, height, skin: "grey", top: "grey", legs: "grey", hairColor: "grey", accent: "grey", outfit: "plain",
  hair: oneOf(PLAIN_HAIR, hair, "short"), hat: oneOf(PLAIN_HATS, hat, "none"), face: oneOf(PLAIN_FACE_WEAR, face, "none"),
});

/** Sleeves and shoes go along with what they belong to, unless they are painted themselves. */
const repainted = (paint: Paint, change: Partial<Paint>): Paint => ({
  ...paint, ...(change.top && { sleeves: change.top }), ...(change.legs && { shoes: shoesFor(change.legs) }), ...(change.skin && { belly: bellyFor(change.skin) }), ...change,
});
export const changed = (look: Look, change: LookChange): Look => {
  const { paint = {}, on = [], off = [], pin = [], unpin = false, build = {}, height, ...rest } = change;
  const hat = change.hat && change.hat !== look.hat && !paint.hat ? { hat: hatColor(change.hat, look.paint.hat) } : {};
  const kept = look.garments.filter(({ kind }) => !off.includes(kind)).map((garment) => on.findLast(({ kind }) => kind === garment.kind) ?? garment);
  const added = on.filter(({ kind }, i) => !kept.some((one) => one.kind === kind) && on.findLastIndex((one) => one.kind === kind) === i);
  const trinkets = [...(unpin ? [] : look.trinkets.filter(({ thing, at }) => !pin.some((one) => one.thing.id === thing.id || (one.at === at && at !== "beside")))), ...pin];
  return {
    ...look, ...rest, madeOf: change.species && change.species !== "thing" ? "" : change.madeOf ?? look.madeOf, height: held(height ?? look.height, HEIGHTS), build: { ...look.build, ...build },
    paint: repainted(look.paint, { ...hat, ...paint }), garments: [...kept, ...added].slice(-MOST_GARMENTS), trinkets: trinkets.slice(-MOST_TRINKETS),
  };
};
export const isEmptyChange = (change: LookChange) => Object.values(change).every((value) => value === undefined || value === false || (Array.isArray(value) && !value.length));

const PART_WORDS: Partial<Record<string, Part>> = { fur: "skin", body: "skin", feathers: "skin", scales: "skin", metal: "skin", shirt: "top", jumper: "top", sweater: "top", jacket: "top", trousers: "legs", pants: "legs", jeans: "legs", boots: "shoes", shoe: "shoes", beard: "face", moustache: "face", glasses: "face", muzzle: "belly", snout: "belly", eye: "eyes", cap: "hat", helmet: "hat", crown: "hat" };
const garmentFrom = (value: unknown, otherwise: Hex): Garment[] => {
  const { kind, what, color } = typeof value === "string" ? { kind: value, what: "", color: undefined } : record(value);
  const known = GARMENTS.find((one) => one === asId(kind) || one === asId(what));
  return known ? [{ kind: known, color: hexFrom(color) ?? otherwise }] : [];
};
const trinketFrom = (value: unknown): Trinket[] => {
  const { thing, at, size, ...loose } = record(value);
  const read = thingFrom(thing ?? loose);
  return read.id && (read.base !== "custom" || read.pieces.length) ? [{ thing: settledThing(read), at: oneOf(PINS, at, "head"), size: held(number(size, 0.45), TRINKET_SIZES) }] : [];
};
/** Reads what a model or the store says should change, and leaves out what makes no sense. `wearing` settles colours that were not given. */
export const readLookChange = (value: unknown, wearing?: Look): LookChange => {
  const { species, madeOf, height, build, paint, eyes, hair, hat, face, pattern, on, off, pin, unpin } = record(value);
  const optional = <T extends string>(known: readonly T[], given: unknown) => known.find((one) => one === given || one === asId(given));
  const painted: Partial<Record<Part, Hex>> = {};
  const garments = list(on).flatMap((one) => garmentFrom(one, wearing?.paint.hat ?? "#cf3f34"));
  /** "tie: yellow" is a garment, however it was put. */
  for (const [name, color] of Object.entries(record(paint))) {
    const hex = hexFrom(color);
    const garment = GARMENTS.find((one) => one === asId(name));
    const part = PARTS.find((one) => one === name) ?? (garment || !Object.hasOwn(PART_WORDS, asId(name)) ? undefined : PART_WORDS[asId(name)]);
    if (hex && part) painted[part] = hex;
    else if (hex && garment) garments.push({ kind: garment, color: hex });
  }
  const shapes = Object.fromEntries(SHAPES_OF_BODY.flatMap((one) => { const by = number(record(build)[one], Number.NaN); return Number.isFinite(by) ? [[one, held(by, [-1, 1])]] : []; }));
  const kind = optional(PATTERNS, record(pattern).kind ?? pattern);
  const animal = optional(SPECIES, species);
  const read = {
    species: animal === "thing" && !asId(madeOf) ? undefined : animal, madeOf: animal === "thing" ? asId(madeOf) : undefined, height: Number.isFinite(number(height, Number.NaN)) ? held(number(height, 1), HEIGHTS) : undefined,
    build: Object.keys(shapes).length ? shapes : undefined, paint: Object.keys(painted).length ? painted : undefined, eyes: optional(EYES, eyes), hair: optional(HAIR, hair), hat: optional(HATS, hat), face: optional(FACE_WEAR, face),
    pattern: kind && { kind, color: hexFrom(record(pattern).color) ?? "#fbfaf6" }, on: garments.length ? garments.slice(0, MOST_GARMENTS) : undefined,
    off: list(off).flatMap((one) => GARMENTS.filter((garment) => garment === asId(one))), pin: list(pin).flatMap(trinketFrom).slice(0, MOST_TRINKETS), unpin: unpin === true || undefined,
  };
  return Object.fromEntries(Object.entries(read).filter(([, one]) => one !== undefined && !(Array.isArray(one) && !one.length))) as LookChange;
};
const PLAIN = lookFrom({ id: "", species: "monster", madeOf: "", skin: "green", top: "blue", legs: "navy", hair: "none", hairColor: "brown", hat: "none", face: "none", outfit: "plain", accent: "red", height: 1 });
const isCharacter = (value: Record<string, unknown>) => "hairColor" in value || "outfit" in value || "accent" in value || !("paint" in value);
const characterFrom = (value: Record<string, unknown>): Character => {
  const color = (given: unknown, otherwise: Color): Color => (typeof given === "string" && Object.hasOwn(COLORS, given) ? (given as Color) : otherwise);
  return {
    id: asId(value.id), species: oneOf(SPECIES, value.species, "monster"), madeOf: asId(value.madeOf), height: held(number(value.height, 1), HEIGHTS), skin: color(value.skin, "green"), top: color(value.top, "blue"), legs: color(value.legs, "navy"),
    hair: oneOf(PLAIN_HAIR, value.hair, "none"), hairColor: color(value.hairColor, "brown"), hat: oneOf(PLAIN_HATS, value.hat, "none"), face: oneOf(PLAIN_FACE_WEAR, value.face, "none"), outfit: oneOf(OUTFITS, value.outfit, "plain"), accent: color(value.accent, "red"),
  };
};
/** Reads a look, whether it was stored as one, as a character from before there were looks, or as whatever a model made of it. */
export const readLook = (value: unknown): Look => {
  const loose = record(value);
  const base = isCharacter(loose) ? lookFrom(characterFrom(loose)) : { ...PLAIN, id: asId(loose.id) };
  const { garments } = loose;
  const change = readLookChange({ ...loose, on: garments ?? loose.on, pin: loose.trinkets ?? loose.pin, off: [], unpin: false });
  return { ...changed(base, change), id: asId(loose.id) };
};
/** Every word that can be read on somebody. */
export const wordsOn = (trinkets: readonly Trinket[] = []) => trinkets.flatMap(({ thing: { id, text, pieces } }) => [id.replaceAll("-", " "), text, ...pieces.map((piece) => piece.text)]);
