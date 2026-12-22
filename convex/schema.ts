import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { narratorValidator, stageValidator, storyValidator, styleValidator } from "./validators";

export default defineSchema({
  reels: defineTable({
    /** An account or a browser, as named by `owners.ts`. */
    owner: v.string(),
    idea: v.string(),
    style: styleValidator,
    narrator: narratorValidator,
    stage: stageValidator,
    /** Why the last step failed, in words for the owner. */
    problem: v.optional(v.string()),
    story: v.optional(storyValidator),
    queuedAt: v.optional(v.number()),
    /** Length in frames, known once the voice is recorded. */
    frames: v.optional(v.number()),
    /** When each line starts to be spoken, in seconds. */
    lineStarts: v.optional(v.array(v.number())),
    videoKey: v.optional(v.string()),
    posterKey: v.optional(v.string()),
  })
    .index("by_owner", ["owner"])
    .index("by_stage_and_queuedAt", ["stage", "queuedAt"]),

  /** How far each render machine has got with its share of a reel. */
  chunks: defineTable({ reelId: v.id("reels"), index: v.number(), frames: v.number(), framesDone: v.number() })
    .index("by_reel_and_index", ["reelId", "index"]),

  /** Small pictures of a reel in the making, deleted once the video exists. */
  previews: defineTable({ reelId: v.id("reels"), frame: v.number(), picture: v.id("_storage") })
    .index("by_reel_and_frame", ["reelId", "frame"]),

  /** What an account wants each new reel to start with. */
  settings: defineTable({ owner: v.string(), style: styleValidator, narrator: narratorValidator }).index("by_owner", ["owner"]),

  /** Sent from the contact page. */
  messages: defineTable({ owner: v.string(), email: v.string(), text: v.string() }),
});
