import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { factValidator, narratorValidator, notesValidator, optionsValidator, reviewValidator, stageValidator, storyValidator, styleValidator, writingStepValidator } from "./validators";

export default defineSchema({
  reels: defineTable({
    /** An account or a browser, as named by `owners.ts`. */
    owner: v.string(),
    idea: v.string(),
    style: styleValidator,
    narrator: narratorValidator,
    /** Missing on reels made before there was a choice. */
    options: v.optional(optionsValidator),
    stage: stageValidator,
    /** Why the last step failed, in words for the owner. */
    problem: v.optional(v.string()),
    story: v.optional(storyValidator),
    /** The steps this script goes through, and the one it is at. */
    writing: v.optional(v.object({ plan: v.array(writingStepValidator), step: writingStepValidator })),
    /** The step the writing failed at and what was worked out before it, so that trying again goes on from there. */
    unfinished: v.optional(v.object({ step: writingStepValidator, notes: notesValidator })),
    /** What was looked up for this script. */
    facts: v.optional(v.array(factValidator)),
    /** Whether the owner's own script was too long to fit. */
    shortened: v.optional(v.boolean()),
    review: v.optional(reviewValidator),
    queuedAt: v.optional(v.number()),
    /** What the machines work from while the reel is being drawn: files kept with the videos. */
    recording: v.optional(v.object({ production: v.string(), voice: v.string() })),
    /** Length in frames, known once the voice is recorded. */
    frames: v.optional(v.number()),
    /** When each line starts to be spoken, in seconds. */
    lineStarts: v.optional(v.array(v.number())),
    videoKey: v.optional(v.string()),
    posterKey: v.optional(v.string()),
  })
    .index("by_owner", ["owner"])
    .index("by_stage_and_queuedAt", ["stage", "queuedAt"]),

  /** The stretches a reel is drawn in, how far each has got, and its piece of video once it is drawn. */
  chunks: defineTable({ reelId: v.id("reels"), index: v.number(), from: v.number(), frames: v.number(), framesDone: v.number(), video: v.optional(v.string()) })
    .index("by_reel_and_index", ["reelId", "index"]),

  /** Small pictures of a reel in the making, deleted once the video exists. */
  previews: defineTable({ reelId: v.id("reels"), frame: v.number(), picture: v.id("_storage") })
    .index("by_reel_and_frame", ["reelId", "frame"]),

  /** What an account wants each new reel to start with. */
  settings: defineTable({ owner: v.string(), style: styleValidator, narrator: narratorValidator }).index("by_owner", ["owner"]),

  /** Sent from the contact page. */
  messages: defineTable({ owner: v.string(), email: v.string(), text: v.string() }),
});
