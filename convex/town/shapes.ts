import { v, type Infer } from "convex/values";
import { COLOR_NAMES } from "../../render/src/colors.ts";
import { ACTIONS, FACE_WEAR, HAIR, HATS, MOODS, OUTFITS, READY_MADE, SPECIES } from "../../render/src/story-spec.ts";
import { HOURS, JOBS, VOICES, WANTS, type Rhythm } from "../../town/src/making.ts";

const oneOf = <T extends string>(values: readonly T[]) => v.union(...values.map((value) => v.literal(value)));
const color = oneOf(COLOR_NAMES);

/** What people fill in to make a resident. */
export const makingValidator = v.object({
  name: v.string(), species: oneOf(SPECIES.filter((one) => one !== "thing")), skin: color, top: color, legs: color, hair: oneOf(HAIR), hairColor: color,
  hat: oneOf(HATS), face: oneOf(FACE_WEAR), outfit: oneOf(OUTFITS), accent: color, height: v.number(),
  job: oneOf(JOBS), want: oneOf(WANTS), voice: oneOf(VOICES), rhythm: oneOf(Object.keys(HOURS) as Rhythm[]),
  wall: color, roof: color, sign: v.string(),
});
export type Making = Infer<typeof makingValidator>;

export const residentValidator = v.object({
  id: v.string(), name: v.string(), job: v.string(), voice: v.string(), house: v.object({ wall: color, roof: color, sign: v.string() }),
  home: v.string(), work: v.string(), want: v.string(), known: v.string(), wakes: v.number(), sleeps: v.number(),
  look: v.object({
    id: v.string(), species: oneOf(SPECIES), madeOf: v.string(), skin: color, top: color, legs: color, hair: oneOf(HAIR), hairColor: color,
    hat: oneOf(HATS), face: oneOf(FACE_WEAR), outfit: oneOf(OUTFITS), accent: color, height: v.number(),
  }),
});
export const orderValidator = v.union(
  v.object({ do: v.literal("go"), x: v.number() }),
  v.object({ do: v.literal("act"), action: oneOf(ACTIONS), mood: oneOf(MOODS), holds: v.optional(oneOf(READY_MADE)) }),
  v.object({ do: v.literal("say"), text: v.string(), mood: oneOf(MOODS) }),
  v.object({ do: v.literal("meet"), other: v.string() }),
  v.object({ do: v.literal("wear"), hat: oneOf(HATS), outfit: oneOf(OUTFITS), top: color }),
  v.object({ do: v.literal("rest") }),
);
/** What was done to the town. The draft of an idea is kept as text, and read and checked again by every device. */
export const doneValidator = v.union(
  v.object({ kind: v.literal("idea"), draft: v.string(), x: v.number(), until: v.number() }),
  v.object({ kind: v.literal("arrival"), resident: residentValidator }),
  v.object({ kind: v.literal("departure"), who: v.string() }),
  v.object({ kind: v.literal("order"), who: v.string(), order: orderValidator }),
);
export const wishStageValidator = oneOf(["writing", "ready", "refused", "failed"] as const);
/** What is left of an idea that was taken down. No device can read it, so none plays it. */
export const UNPLAYABLE = "";
