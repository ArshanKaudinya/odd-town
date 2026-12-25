/** Somebody who has not moved in yet, and what they look like before anybody has changed a thing. */
import { browserStorage } from "@/lib/storage";
import { HOUSE_STYLES, readHouse, YARDS, type House } from "@/town/src/house";
import { changed, EVEN_BUILD, lookFrom, readLook, SPECIES, type FaceWear, type GarmentKind, type Hair, type Hat, type Look, type LookChange, type PatternKind, type Species } from "@/town/src/look";
import { FIRST_NAMES, HOURS, JOBS, LAST_NAMES, SIGNS, VOICES, WANTS, type Rhythm, type Voice } from "@/town/src/making";
import type { Hex } from "@/town/src/paint";
import { oneOf, record } from "@/town/src/reading";

export interface Draft { readonly name: string; readonly look: Look; readonly house: House; readonly job: string; readonly want: string; readonly voice: Voice; readonly rhythm: Rhythm }
export const RHYTHMS = Object.keys(HOURS) as Rhythm[];
export type Kind = Exclude<Species, "thing">;
/** Only an idea can turn somebody into a thing. */
const kindOf = (species: Species): Kind => (species === "thing" ? "person" : species);
export const KINDS = SPECIES.filter((one): one is Kind => one !== "thing");

export const SKINS: readonly Hex[] = ["#f7d7c0", "#f1c6a4", "#e3b083", "#d9a076", "#bf8557", "#a9714a", "#8a5738", "#5a3623"];
/** The first is what an animal looks like until somebody says otherwise. */
const COATS: Readonly<Record<Kind, readonly Hex[]>> = {
  person: ["#d9a076", ...SKINS], cat: ["#8b909b", "#e88132", "#36363f", "#f2e3c2"], dog: ["#d3a56e", "#8a5a36", "#f2e3c2", "#59331f"], fox: ["#e88132", "#cf3f34", "#c9ccd2"], rabbit: ["#fbfaf6", "#d3a56e", "#c9a6e4", "#8b909b"],
  bear: ["#8a5a36", "#d3a56e", "#59331f", "#fbfaf6"], mouse: ["#b9bdc6", "#d3a56e", "#f2e3c2"], pig: ["#f3a0b6", "#f6bf94", "#8a5a36"], cow: ["#fbfaf6", "#8a5a36", "#f2e3c2"], monkey: ["#8a5a36", "#59331f", "#d3a56e"],
  bird: ["#9fd0ea", "#f4c62f", "#cf3f34", "#3cc2bd"], frog: ["#a5cc48", "#4f9d4a", "#f4c62f", "#3cc2bd"], shark: ["#8b9bb0", "#5f7a94", "#9fd0ea"], dinosaur: ["#4f9d4a", "#3cc2bd", "#7d3c78", "#e88132"],
  robot: ["#c9ccd2", "#9fd0ea", "#f0a02c", "#9fe0bd"], alien: ["#a5cc48", "#9fe0bd", "#c9a6e4", "#5ad1d8"], monster: ["#b7a2dc", "#5ad1d8", "#f5785f", "#a5cc48"],
};
/** Another kind of creature comes in its own colour. */
export const becoming = (species: Kind): LookChange => ({ species, paint: { skin: COATS[species][0] } });

/** Colours that go together, chosen by eye. */
const SCHEMES: readonly { readonly top: Hex; readonly legs: Hex; readonly accent: Hex; readonly second: Hex; readonly wall: Hex; readonly roof: Hex }[] = [
  { top: "#f4c62f", legs: "#2b3a63", accent: "#cf3f34", second: "#fbfaf6", wall: "#f2e3c2", roof: "#cf3f34" }, { top: "#3cc2bd", legs: "#22336b", accent: "#f5785f", second: "#f7f0dc", wall: "#f7f0dc", roof: "#f5785f" },
  { top: "#7d3c78", legs: "#26242e", accent: "#f0a02c", second: "#f2e3c2", wall: "#c9a6e4", roof: "#432a68" }, { top: "#9fe0bd", legs: "#2f6146", accent: "#f3a0b6", second: "#fbfaf6", wall: "#f8c7d5", roof: "#2f6146" },
  { top: "#a94f28", legs: "#523425", accent: "#9fd0ea", second: "#f2e3c2", wall: "#dfc58f", roof: "#a94f28" }, { top: "#ea6f92", legs: "#7a2434", accent: "#f8e04c", second: "#f7f0dc", wall: "#f8e04c", roof: "#7a2434" },
  { top: "#22336b", legs: "#26242e", accent: "#f8e04c", second: "#9fd0ea", wall: "#9fd0ea", roof: "#22336b" }, { top: "#c9a6e4", legs: "#6f4a9e", accent: "#a5cc48", second: "#fbfaf6", wall: "#e6d6b4", roof: "#6f4a9e" },
  { top: "#2f6146", legs: "#59331f", accent: "#e88132", second: "#f2e3c2", wall: "#a8d99a", roof: "#59331f" }, { top: "#fbfaf6", legs: "#cf3f34", accent: "#3b7fc9", second: "#cf3f34", wall: "#fbfaf6", roof: "#3b7fc9" },
  { top: "#2f8f8a", legs: "#59331f", accent: "#f6bf94", second: "#f7f0dc", wall: "#f6bf94", roof: "#2f8f8a" }, { top: "#dba726", legs: "#2f8f8a", accent: "#7a2434", second: "#f7f0dc", wall: "#e6d6b4", roof: "#7a2434" },
];
/** Things to wear that make sense together. The first garment gets the accent, and the next one the second colour. */
const COSTUMES: readonly { readonly hat: Hat; readonly on: readonly GarmentKind[]; readonly pattern?: PatternKind; readonly face?: FaceWear }[] = [
  { hat: "wizard", on: ["robe"], pattern: "stars" }, { hat: "cowboy", on: ["boots", "belt"], pattern: "checks" }, { hat: "beret", on: ["scarf"], pattern: "stripes", face: "moustache" }, { hat: "pirate", on: ["belt", "boots"], pattern: "stripes", face: "eyepatch" },
  { hat: "propeller", on: ["overalls"], pattern: "stripes", face: "freckles" }, { hat: "flower-crown", on: ["dress"], pattern: "spots", face: "blush" }, { hat: "top-hat", on: ["bow-tie", "suit"], face: "monocle" }, { hat: "viking", on: ["cape", "belt"] },
  { hat: "beanie", on: ["hoodie"], face: "freckles" }, { hat: "chef", on: ["apron"] }, { hat: "crown", on: ["cape", "medal"] }, { hat: "bucket", on: ["boots", "backpack"], pattern: "zigzag" }, { hat: "none", on: ["jetpack", "gloves"], face: "3d-glasses" },
  { hat: "bow", on: ["tutu"], pattern: "hearts" }, { hat: "headphones", on: ["backpack"], pattern: "halves", face: "sunglasses" }, { hat: "mushroom", on: ["suspenders"], pattern: "spots" }, { hat: "sombrero", on: ["poncho"] }, { hat: "antlers", on: ["scarf", "coat"] },
  { hat: "party", on: ["swim-ring"], pattern: "stripes", face: "heart-glasses" }, { hat: "none", on: ["wings", "necklace"], pattern: "stars" }, { hat: "cap", on: ["tie"], face: "glasses" }, { hat: "graduation", on: ["robe"], face: "glasses" },
];
const HAIRDOS = ["short", "messy", "ponytail", "long", "bob", "bun", "curly", "mohawk", "afro", "braids", "pigtails", "spiky", "quiff", "bowl", "locs"] as const satisfies readonly Hair[];
const HAIR_COLORS: readonly Hex[] = ["#26242e", "#523425", "#8a5a36", "#d7702c", "#ecc968", "#c9ccd2", "#ea6f92", "#3cc2bd"];

const anyOf = <T,>(all: readonly T[]) => all[Math.floor(Math.random() * all.length)]!;
const about = (spread: number) => Math.round((Math.random() * 2 - 1) * spread * 20) / 20;
export const anyName = () => `${anyOf(FIRST_NAMES)} ${anyOf(LAST_NAMES)}`;
const SOMEBODY = lookFrom({ id: "", species: "person", madeOf: "", skin: "skin-tan", top: "blue", legs: "navy", hair: "none", hairColor: "brown", hat: "none", face: "none", outfit: "plain", accent: "red", height: 1 });

export const anybody = (): Draft => {
  const species = anyOf(KINDS);
  const { top, legs, accent, second, wall, roof } = anyOf(SCHEMES);
  const { hat, on, pattern = "none", face = "none" } = anyOf(COSTUMES);
  return {
    name: anyName(), job: anyOf(JOBS), want: anyOf(WANTS), voice: anyOf(VOICES), rhythm: anyOf(RHYTHMS),
    look: changed(SOMEBODY, {
      species, height: 1 + about(0.25), build: { ...EVEN_BUILD, girth: about(0.6), head: about(0.4), legs: about(0.4), ears: about(0.6) },
      hair: species === "person" ? anyOf(HAIRDOS) : "none", hat, face, pattern: { kind: pattern, color: second }, on: on.map((kind, i) => ({ kind, color: i ? second : accent })),
      paint: { skin: anyOf(COATS[species]), top, legs, hair: anyOf(HAIR_COLORS) },
    }),
    house: { style: anyOf(HOUSE_STYLES), wall, roof, door: accent, trim: second, sign: anyOf(SIGNS), yard: anyOf(YARDS) },
  };
};

/** What the server wants to know. It gives out the id itself, and nobody arrives with things pinned on. */
export const makingOf = ({ look: { species, height, build, paint, eyes, hair, hat, face, garments, pattern }, ...rest }: Draft) => ({ ...rest, look: { species: kindOf(species), height, build, paint, eyes, hair, hat, face, garments: [...garments], pattern } });
/** Everything that is to be different for somebody who looks like `before` to look like `after`. */
export const changeInto = (before: Look, { height, build, paint, eyes, hair, hat, face, pattern, garments, trinkets }: Look) => ({
  height, build, paint, eyes, hair, hat, face, pattern, on: [...garments], off: before.garments.flatMap(({ kind }) => (garments.some((one) => one.kind === kind) ? [] : [kind])),
  ...(before.trinkets.length > trinkets.length && { unpin: true }),
});

const KEPT = "town-draft";
/** Survives a reload and signing in, until its character has moved in. */
export const keptDraft = {
  read: (): Draft | undefined => {
    try {
      const { name, look, house, job, want, voice, rhythm } = record(JSON.parse(browserStorage.read(KEPT) ?? "null"));
      return look ? { name: String(name), look: readLook(look), house: readHouse(house), job: String(job), want: String(want), voice: oneOf(VOICES, voice, "dreamer"), rhythm: oneOf(RHYTHMS, rhythm, "ordinary") } : undefined;
    } catch { return undefined; }
  },
  write: (draft: Draft) => browserStorage.write(KEPT, JSON.stringify(draft)),
  forget: () => browserStorage.remove(KEPT),
};
