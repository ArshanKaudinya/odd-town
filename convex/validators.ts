import { v } from "convex/values";
import { COLOR_NAMES } from "../render/src/colors.ts";
import { ACTIONS, BACKDROPS, EFFECTS, FACE_WEAR, FACINGS, FRAMINGS, GROUNDS, HAIR, HATS, MOODS, MOTIONS, OUTFITS, READY_MADE, ROWS, SHAPES, SKIES, SPECIES } from "../render/src/story-spec.ts";
import { STYLES } from "../render/src/style-names.ts";
import { NARRATORS } from "./narrators";

const oneOf = <T extends string>(values: readonly T[]) => v.union(...values.map((value) => v.literal(value)));

export const styleValidator = oneOf(STYLES);
export const narratorValidator = oneOf(NARRATORS.map(({ id }) => id));
const color = oneOf(COLOR_NAMES);
export const storyValidator = v.object({
  title: v.string(),
  characters: v.array(v.object({
    id: v.string(), species: oneOf(SPECIES), madeOf: v.string(), skin: color, top: color, legs: color,
    hair: oneOf(HAIR), hairColor: color, hat: oneOf(HATS), face: oneOf(FACE_WEAR), outfit: oneOf(OUTFITS), accent: color, height: v.number(),
  })),
  things: v.array(v.object({
    id: v.string(), base: oneOf([...READY_MADE, "custom"]), color: oneOf([...COLOR_NAMES, "natural"]), text: v.string(),
    pieces: v.array(v.object({
      shape: oneOf(SHAPES), color, width: v.number(), height: v.number(), depth: v.number(), x: v.number(), y: v.number(), z: v.number(),
      facing: oneOf(FACINGS), tilt: v.number(), text: v.string(),
    })),
  })),
  places: v.array(v.object({
    id: v.string(), indoors: v.boolean(), sky: oneOf(SKIES), ground: oneOf(GROUNDS), wall: color, backdrop: oneOf(BACKDROPS),
    things: v.array(v.object({ thing: v.string(), row: oneOf(ROWS) })),
  })),
  lines: v.array(v.object({
    text: v.string(),
    highlight: v.string(),
    shots: v.array(v.object({
      startWord: v.number(), place: v.string(), framing: oneOf(FRAMINGS), hitWord: v.number(), sticker: v.string(), crowd: v.boolean(),
      cast: v.array(v.object({ who: v.string(), action: oneOf(ACTIONS), mood: oneOf(MOODS), holds: v.string(), effect: oneOf(EFFECTS), pileOf: v.string(), level: v.number(), levelAfter: v.number() })),
      exhibits: v.array(v.object({ thing: v.string(), motion: oneOf(MOTIONS), onTop: v.boolean() })),
    })),
  })),
});
/** Everything that can be true of a reel, in the order it usually happens. */
export const stageValidator = oneOf(["writing", "script", "queued", "recording", "drawing", "finishing", "done", "failed"] as const);
