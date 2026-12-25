/** Somebody who has not moved in yet. */
import type { Making } from "@/convex/town/shapes";
import { FACE_WEAR, HAIR, HATS, OUTFITS, SPECIES } from "@/render/src/story-spec";
import type { Color } from "@/render/src/colors";
import { FIRST_NAMES, HOURS, JOBS, LAST_NAMES, SIGNS, VOICES, WANTS, type Rhythm } from "@/town/src/making";

export type Kind = Making["species"];
export const KINDS = SPECIES.filter((one) => one !== "thing") as Kind[];
export const RHYTHMS = Object.keys(HOURS) as Rhythm[];
export const [SHORTEST, TALLEST] = [0.6, 1.2] as const;
const SKINS = ["skin-light", "skin-tan", "skin-brown", "skin-dark"] as const satisfies readonly Color[];
const COATS: Record<Exclude<Kind, "person">, Color> = { cat: "dark-grey", dog: "tan", fox: "orange", rabbit: "white", bear: "brown", mouse: "grey", pig: "pink", cow: "white", monkey: "brown", bird: "light-blue", frog: "lime", shark: "grey", dinosaur: "green", robot: "light-grey", alien: "lime", monster: "lavender" };
const BRIGHT = ["red", "orange", "yellow", "lime", "teal", "purple", "pink", "dark-green", "white", "peach", "gold"] as const satisfies readonly Color[];
const anyOf = <T,>(all: readonly T[]) => all[Math.floor(Math.random() * all.length)]!;
const sometimes = <T,>(share: number, all: readonly T[], otherwise: T) => (Math.random() < share ? anyOf(all) : otherwise);

/** Animals are the colour of their kind until somebody says otherwise. */
export const coatOf = (kind: Kind): Color => (kind === "person" ? "skin-tan" : COATS[kind]);
export const START: Making = { name: "Biscuit Puddle", species: "bear", skin: "tan", top: "yellow", legs: "navy", hair: "none", hairColor: "dark-brown", hat: "cap", face: "none", outfit: "coat", accent: "red", height: 1, job: "lighthouse keeper", want: "a quiet afternoon", voice: "dreamer", rhythm: "ordinary", wall: "white", roof: "red", sign: "SOUP" };
export const anybody = (): Making => {
  const species = anyOf(KINDS);
  const isPerson = species === "person";
  return {
    name: `${anyOf(FIRST_NAMES)} ${anyOf(LAST_NAMES)}`, species, skin: isPerson ? anyOf(SKINS) : COATS[species], top: anyOf(BRIGHT), legs: anyOf(["navy", "brown", "black", "dark-grey", "purple"] as const),
    hair: isPerson ? anyOf(HAIR) : "none", hairColor: anyOf(["black", "dark-brown", "orange", "white", "gold"] as const), hat: sometimes(0.6, HATS, "none"), face: sometimes(0.3, FACE_WEAR, "none"), outfit: anyOf(OUTFITS), accent: anyOf(BRIGHT),
    height: 0.72 + Math.random() * 0.46, job: anyOf(JOBS), want: anyOf(WANTS), voice: anyOf(VOICES), rhythm: anyOf(RHYTHMS), wall: anyOf(BRIGHT), roof: anyOf(["red", "navy", "brown", "purple", "dark-green", "teal"] as const), sign: anyOf(SIGNS),
  };
};
