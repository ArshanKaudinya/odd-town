import { v, type GenericValidator, type Infer, type Validator, type VOptional } from "convex/values";
import { COLOR_NAMES } from "../../town/drawing/colors.ts";
import * as words from "../../town/drawing/vocabulary.ts";
import { HOUSE_STYLES, YARDS } from "../../town/src/house.ts";
import { EYES, FACE_WEAR, GARMENTS, HAIR, HATS, PARTS, PATTERNS, SHAPES_OF_BODY, SPECIES } from "../../town/src/look.ts";
import { HOLDS, HOURS, VOICES, type Rhythm } from "../../town/src/making.ts";
import { FLOORS, FURNITURE_IDS, PAPERS } from "../../town/src/room.ts";
import { WARE_IDS } from "../../town/src/shop.ts";

const { ACTIONS, MOODS, OUTFITS } = words;
const oneOf = <T extends string>(values: readonly T[]) => v.union(...values.map((value) => v.literal(value)));
/** The same kind of value under every one of these keys. */
const each = <Key extends string, Value extends GenericValidator>(keys: readonly Key[], value: Value) => v.object(Object.fromEntries(keys.map((key) => [key, value])) as Record<Key, Value>);
const some = <Key extends string, Value>(keys: readonly Key[], value: Validator<Value, "required", never>) => v.object(Object.fromEntries(keys.map((key) => [key, v.optional(value)])) as Record<Key, VOptional<Validator<Value, "required", never>>>);

/** Any "#rrggbb". That it is one is checked in `looks.ts`. */
const hex = v.string();
const garment = v.object({ kind: oneOf(GARMENTS), color: hex });
const pattern = v.object({ kind: oneOf(PATTERNS), color: hex });
/** A look without its id and its trinkets. Nobody is something that came to life, unless an idea made them so. */
const lookFields = {
  species: oneOf(SPECIES.filter((one) => one !== "thing")), height: v.number(), build: each(SHAPES_OF_BODY, v.number()), paint: each(PARTS, hex),
  eyes: oneOf(EYES), hair: oneOf(HAIR), hat: oneOf(HATS), face: oneOf(FACE_WEAR), garments: v.array(garment), pattern,
};
const lookChangeValidator = v.object({
  height: v.optional(v.number()), build: v.optional(some(SHAPES_OF_BODY, v.number())), paint: v.optional(some(PARTS, hex)),
  eyes: v.optional(oneOf(EYES)), hair: v.optional(oneOf(HAIR)), hat: v.optional(oneOf(HATS)), face: v.optional(oneOf(FACE_WEAR)), pattern: v.optional(pattern),
  on: v.optional(v.array(garment)), off: v.optional(v.array(oneOf(GARMENTS))), unpin: v.optional(v.boolean()),
});
const houseFields = { style: oneOf(HOUSE_STYLES), wall: hex, roof: hex, door: hex, trim: hex, yard: oneOf(YARDS) };
const houseChangeFields = { style: v.optional(oneOf(HOUSE_STYLES)), wall: v.optional(hex), roof: v.optional(hex), door: v.optional(hex), trim: v.optional(hex), yard: v.optional(oneOf(YARDS)) };

/** What people fill in to make their character. */
export const makingValidator = v.object({
  name: v.string(), look: v.object(lookFields), house: v.object({ ...houseFields, sign: v.string() }),
  job: v.string(), want: v.string(), voice: oneOf(VOICES), rhythm: oneOf(Object.keys(HOURS) as Rhythm[]),
});
export type Making = Infer<typeof makingValidator>;
export type LookOrder = Infer<typeof lookChangeValidator>;

/** Where somebody stands, as `Ground` in `town/src/street.ts`. */
export const spotValidator = v.object({ x: v.number(), z: v.number(), beside: v.optional(v.number()) });

/** That everything fits is checked in `town/src/room.ts`. */
const roomValidator = v.object({
  paper: v.object({ kind: oneOf(PAPERS), color: hex }), floor: v.object({ kind: oneOf(FLOORS), color: hex }),
  pieces: v.array(v.object({ kind: oneOf(FURNITURE_IDS), x: v.number(), z: v.number(), turns: v.number() })),
});

/** What people can have their character do. None of it has a word of their own in it. */
export const orderValidator = v.union(
  v.object({ do: v.literal("go"), ...spotValidator.fields }),
  /** Deeds and chats come and go, so that it is one of them is checked in `characters.ts`. */
  v.object({ do: v.literal("deed"), deed: v.string(), other: v.optional(v.string()), always: v.optional(v.boolean()) }),
  v.object({ do: v.literal("chat"), other: v.string(), chat: v.string() }),
  v.object({ do: v.literal("answer"), other: v.string(), yes: v.boolean() }),
  v.object({ do: v.literal("wear"), change: lookChangeValidator }),
  v.object({ do: v.literal("build"), change: v.object(houseChangeFields) }),
  v.object({ do: v.literal("buy"), ware: oneOf(WARE_IDS) }),
  v.object({ do: v.literal("sprint"), seconds: v.number() }),
  v.object({ do: v.literal("sock"), day: v.number(), nth: v.number() }),
  v.object({ do: v.literal("job"), job: v.string(), step: v.number(), chose: v.optional(v.number()) }),
  v.object({ do: v.literal("caught"), nth: v.number(), total: v.number() }),
  v.object({ do: v.literal("acquire"), furniture: oneOf(FURNITURE_IDS) }),
  v.object({ do: v.literal("furnish"), room: roomValidator }),
  v.object({ do: v.literal("vote"), choice: v.number() }),
  v.object({ do: v.literal("rest") }),
);
export type SentOrder = Infer<typeof orderValidator>;
/** The only order with words of their own in it, which somebody has judged. */
const signOrder = v.object({ do: v.literal("build"), change: v.object({ sign: v.string() }) });

const stoodValidator = v.object({ who: v.string(), ...spotValidator.fields, left: v.number() });
/** What is told about somebody on foot, as in `town/src/footing.ts`. */
export const footingFields = {
  x: v.number(), z: v.number(), vx: v.number(), vz: v.number(), heading: v.number(), left: v.number(),
  up: v.optional(v.number()), gesture: v.optional(v.object({ id: v.string(), nth: v.number() })),
};

const mood = oneOf(MOODS);
const namedColor = oneOf(COLOR_NAMES);
/** Rows from earlier releases: people looked like characters, houses had two named colours, and people typed ideas and lines of their own. Nothing writes them any more, but they stay as they are, and `town/src/stored.ts` reads them. */
const LEGACY = {
  resident: v.object({
    id: v.string(), name: v.string(), job: v.string(), voice: v.string(), house: v.object({ wall: namedColor, roof: namedColor, sign: v.string() }),
    home: v.string(), work: v.string(), want: v.string(), known: v.string(), wakes: v.number(), sleeps: v.number(),
    look: v.object({
      id: v.string(), species: oneOf(words.SPECIES), madeOf: v.string(), skin: namedColor, top: namedColor, legs: namedColor, hair: oneOf(words.HAIR), hairColor: namedColor,
      hat: oneOf(words.HATS), face: oneOf(words.FACE_WEAR), outfit: oneOf(OUTFITS), accent: namedColor, height: v.number(),
    }),
  }),
  order: v.union(
    v.object({ do: v.literal("go"), x: v.number() }),
    v.object({ do: v.literal("act"), action: oneOf(ACTIONS), mood, holds: v.optional(oneOf(HOLDS)) }),
    v.object({ do: v.literal("wear"), hat: oneOf(words.HATS), outfit: oneOf(OUTFITS), top: namedColor }),
    v.object({ do: v.literal("meet"), other: v.string() }),
    v.object({ do: v.literal("say"), text: v.string(), mood }),
    v.object({ do: v.literal("talk"), other: v.string(), text: v.string(), mood, reply: v.string(), feels: mood, warmth: v.number() }),
  ),
  idea: v.object({ kind: v.literal("idea"), draft: v.string(), x: v.number(), by: v.string() }),
  /** Nobody wrote down whose idea it was, and it had to wait its turn before it was stored. */
  ideaOfNobody: v.object({ kind: v.literal("idea"), draft: v.string(), x: v.number(), until: v.number() }),
};

const residentValidator = v.object({
  id: v.string(), name: v.string(), job: v.string(), voice: oneOf(VOICES), house: v.object({ ...houseFields, sign: v.string() }),
  home: v.string(), work: v.string(), want: v.string(), known: v.string(), wakes: v.number(), sleeps: v.number(),
  look: v.object({ id: v.string(), ...lookFields }),
});
const choiceValidator = v.object({ label: v.string(), means: v.string() });
const taskPlanFields = { label: v.string(), deeds: v.array(v.string()), done: v.string() };
/** The id of a chapter is that of its event. */
const chapterValidator = v.object({
  saga: v.string(), sagaTitle: v.string(), number: v.number(), of: v.number(), heading: v.string(), draft: v.string(),
  question: v.string(), choices: v.array(choiceValidator), closes: v.number(),
  task: v.optional(v.object({ ...taskPlanFields, goal: v.number() })), thanks: v.optional(v.array(v.string())),
});
/** What was done to the town. Drafts are kept as text, and read and checked again by every device. */
export const doneValidator = v.union(
  LEGACY.idea, LEGACY.ideaOfNobody,
  v.object({ kind: v.literal("arrival"), resident: v.union(residentValidator, LEGACY.resident) }),
  v.object({ kind: v.literal("departure"), who: v.string() }),
  v.object({ kind: v.literal("order"), who: v.string(), order: v.union(orderValidator, signOrder, LEGACY.order), stood: v.optional(v.array(stoodValidator)) }),
  v.object({ kind: v.literal("chapter"), chapter: chapterValidator }),
);
export type Done = Infer<typeof doneValidator>;
/** What is left of a draft that was taken down. No device can read it, so none plays it. */
export const UNPLAYABLE = "";
