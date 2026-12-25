import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { doneValidator, wishStageValidator, writtenChapterValidator } from "./town/shapes";
import { chargesValidator, factValidator, narratorValidator, notesValidator, optionsValidator, recordingValidator, reviewValidator, stageValidator, storyValidator, styleValidator, writingStepValidator } from "./validators";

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
    /** Which try at writing or making this is. See `tries.ts`. */
    run: v.optional(v.number()),
    /** What was charged for it and not made good yet. See `allowance.ts`. */
    charges: v.optional(chargesValidator),
    /** When `upkeep.ts` has to step in. See `due.ts`. */
    dueAt: v.optional(v.number()),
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
    /** One picture of every shot, only while a reviewer looks at them. */
    testPictures: v.optional(v.array(v.id("_storage"))),
    queuedAt: v.optional(v.number()),
    /** What the machines work from: files kept with the videos until the reel is finished, also when making it fails. */
    recording: v.optional(recordingValidator),
    /** The round of drawing the machines are at. */
    drawingRound: v.optional(v.number()),
    /** Whether this try went on from work that an earlier one left behind. */
    resumed: v.optional(v.boolean()),
    /** Length in frames, known once the voice is recorded. */
    frames: v.optional(v.number()),
    /** When each line starts to be spoken, in seconds. */
    lineStarts: v.optional(v.array(v.number())),
    videoKey: v.optional(v.string()),
    posterKey: v.optional(v.string()),
  })
    .index("by_owner", ["owner"])
    .index("by_stage_and_queuedAt", ["stage", "queuedAt"])
    .index("by_dueAt", ["dueAt"]),

  /** One small row for every reel in the queue, so that counting them never reads the reels. */
  waiting: defineTable({ reelId: v.id("reels") }).index("by_reel", ["reelId"]),

  /** The stretches a reel is drawn in, how far each has got, and its piece of video once it is drawn. One of them brings the cover along. */
  chunks: defineTable({ reelId: v.id("reels"), index: v.number(), from: v.number(), frames: v.number(), framesDone: v.number(), video: v.optional(v.string()), cover: v.optional(v.string()) })
    .index("by_reel_and_index", ["reelId", "index"]),

  /** Small pictures of a reel in the making, deleted once the video exists. */
  previews: defineTable({ reelId: v.id("reels"), frame: v.number(), picture: v.id("_storage") })
    .index("by_reel_and_frame", ["reelId", "frame"]),

  /** What an account wants each new reel to start with. */
  settings: defineTable({ owner: v.string(), style: styleValidator, narrator: narratorValidator }).index("by_owner", ["owner"]),

  /** Everything that was done to the live town. `at` is in the town's own seconds. `who` is the character that did it, unless it is an older one. */
  townEvents: defineTable({ at: v.number(), done: doneValidator, who: v.optional(v.string()) }).index("by_at", ["at"]).index("by_who", ["who"]),
  /** The town as it was at a moment, as text. */
  townCopies: defineTable({ at: v.number(), state: v.string() }).index("by_at", ["at"]),
  /** What of a copy does not fit into its own document, in order. */
  townCopyParts: defineTable({ copy: v.id("townCopies"), nth: v.number(), text: v.string() }).index("by_copy_and_nth", ["copy", "nth"]),
  /** Whose character is whose. `plainName` tells names apart however they are typed; those from before names were typed freely have none. */
  townResidents: defineTable({ owner: v.string(), resident: v.string(), name: v.string(), plainName: v.optional(v.string()), home: v.string(), stretch: v.number() })
    .index("by_owner", ["owner"]).index("by_resident", ["resident"]).index("by_home", ["home"]).index("by_plainName", ["plainName"]).index("by_stretch", ["stretch"]),
  /** What the judge said about words people typed, by a key from which nobody can tell the words. */
  townVerdicts: defineTable({ key: v.string(), fine: v.boolean(), expiresAt: v.number() }).index("by_key", ["key"]).index("by_expiresAt", ["expiresAt"]),
  /** One row: when people can choose, and when the chapter that is being prepared begins. All in the town's own seconds. */
  townStory: defineTable({
    voting: v.optional(v.object({ from: v.number(), until: v.number(), choices: v.number() })),
    preparing: v.optional(v.object({ startsAt: v.number(), /** From when models wrote chapters. Nothing reads it. */ written: v.optional(writtenChapterValidator) })),
    /** From before chapters began on the hour. Nothing reads them. */ nextAt: v.optional(v.number()), writingSince: v.optional(v.number()),
  }),
  /** What people would have liked to happen next in the story, and ideas they sent in. Nothing writes these two any more, `town/leftovers.ts` can empty them, and they go after that. */
  townSuggestions: defineTable({ by: v.string(), text: v.string() }).index("by_by", ["by"]),
  townWishes: defineTable({ owner: v.string(), text: v.optional(v.string()), x: v.number(), by: v.optional(v.string()), stage: wishStageValidator, eventId: v.optional(v.id("townEvents")), startsAt: v.optional(v.number()), plain: v.optional(v.boolean()) }).index("by_owner", ["owner"]),
  townLog: defineTable({ at: v.number(), who: v.array(v.string()), title: v.optional(v.string()), told: v.string(), kind: v.union(v.literal("scene"), v.literal("idea"), v.literal("chapter"), v.literal("note")), scene: v.optional(v.string()) }).index("by_at", ["at"]).index("by_scene", ["scene"]),
  townLogPeople: defineTable({ who: v.string(), at: v.number(), logId: v.id("townLog") }).index("by_who_and_at", ["who", "at"]).index("by_logId", ["logId"]),
  townVisits: defineTable({ owner: v.string(), day: v.number(), seconds: v.number(), seenAt: v.number() }).index("by_owner_and_day", ["owner", "day"]).index("by_seenAt", ["seenAt"]).index("by_day", ["day"]),
  townPulse: defineTable({ watching: v.number(), takenDown: v.optional(v.number()) }),

  /** Dollars the models have cost since the beginning. See `spending.ts`. */
  spent: defineTable({ purse: v.string(), dollars: v.number() }).index("by_purse", ["purse"]),

  /** Sent from the contact page. */
  messages: defineTable({ owner: v.string(), email: v.string(), text: v.string() }).index("by_owner", ["owner"]),
});
