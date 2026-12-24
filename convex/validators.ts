import { v } from "convex/values";
import { COLOR_NAMES } from "../render/src/colors.ts";
import { ACTIONS, BACKDROPS, BODY_PARTS, CAMERA_PARTS, DEEDS, EFFECTS, FACE_WEAR, FACINGS, FRAMINGS, GROUNDS, HAIR, HATS, MOODS, MOTIONS, OUTFITS, PACES, partsOf, READY_MADE, ROWS, SHAPES, SKIES, SPECIES, THING_PARTS, WHERES } from "../render/src/story-spec.ts";
import { STYLES } from "../render/src/style-names.ts";
import { NARRATORS } from "./narrators";
import { CARES, LENGTHS, REVIEWS, TONES, WRITING_STEPS } from "./options";

const oneOf = <T extends string>(values: readonly T[]) => v.union(...values.map((value) => v.literal(value)));

export const styleValidator = oneOf(STYLES);
const idsOf = <T extends string>(choices: readonly { readonly id: T }[]) => oneOf(choices.map(({ id }) => id));
export const narratorValidator = idsOf(NARRATORS);
export const toneValidator = idsOf(TONES);
export const optionsValidator = v.object({ care: idsOf(CARES), review: idsOf(REVIEWS), length: idsOf(LENGTHS), tone: toneValidator });
export const writingStepValidator = oneOf(WRITING_STEPS);
export const factValidator = v.object({ text: v.string(), url: v.string() });
/** What one step of the writing hands to the next. */
export const notesValidator = v.object({
  rejected: v.optional(v.string()), facts: v.optional(v.array(factValidator)), angle: v.optional(v.string()),
  script: v.optional(v.object({ source: oneOf(["idea", "script"]), leftOut: v.boolean(), title: v.string(), lines: v.array(v.object({ text: v.string(), picture: v.string() })) })),
});
export const reviewValidator = v.object({
  round: v.number(),
  state: oneOf(["waiting", "picturing", "mending", "done", "failed"]),
  /** What the reviewer changed, in words for the owner. */
  changes: v.array(v.string()),
});
/** `image` is what the machines ran. A newer one may draw differently, so its stretches are never joined to older ones. */
export const recordingValidator = v.object({ production: v.string(), voice: v.string(), image: v.optional(v.string()) });
/** A charge is "spent" until its try fails on our side. Then a try is "owed", and the one that makes up for it is "free". */
const chargeValidator = v.optional(oneOf(["spent", "owed", "free"]));
export const chargesValidator = v.object({ writing: chargeValidator, reel: chargeValidator });
const color = oneOf(COLOR_NAMES);
const beatsOf = <Part extends string>(parts: Record<Part, unknown>) => v.optional(v.array(v.object({ at: v.number(), part: oneOf(partsOf(parts)), to: v.number(), pace: oneOf(PACES), repeats: v.number() })));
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
    breaks: v.optional(v.boolean()),
  })),
  places: v.array(v.object({
    id: v.string(), indoors: v.boolean(), sky: oneOf(SKIES), ground: oneOf(GROUNDS), wall: color, backdrop: oneOf(BACKDROPS),
    things: v.array(v.object({ thing: v.string(), row: oneOf(ROWS) })),
    centre: v.optional(v.string()), props: v.optional(v.array(v.string())),
  })),
  lines: v.array(v.object({
    text: v.string(),
    highlight: v.string(),
    shots: v.array(v.object({
      startWord: v.number(), place: v.string(), framing: oneOf(FRAMINGS), hitWord: v.number(), sticker: v.string(), crowd: v.boolean(), focus: v.optional(v.string()), camera: beatsOf(CAMERA_PARTS),
      cast: v.array(v.object({ who: v.string(), where: v.optional(oneOf(WHERES)), action: oneOf(ACTIONS), mood: oneOf(MOODS), holds: v.string(), says: v.optional(v.string()), effect: oneOf(EFFECTS), pileOf: v.string(), level: v.number(), levelAfter: v.number(), moodAfter: v.optional(oneOf(MOODS)), beats: beatsOf(BODY_PARTS) })),
      exhibits: v.array(v.object({ thing: v.string(), motion: oneOf(MOTIONS), onTop: v.boolean(), beats: beatsOf(THING_PARTS) })),
      acts: v.optional(v.array(v.object({ at: v.number(), who: v.string(), does: oneOf(DEEDS), thing: v.string(), to: v.string() }))),
    })),
  })),
});
/** Everything that can be true of a reel, in the order it usually happens. */
export const stageValidator = oneOf(["writing", "script", "reviewing", "queued", "recording", "drawing", "finishing", "done", "failed"] as const);
