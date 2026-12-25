import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { doneValidator, footingFields } from "./town/shapes";

export default defineSchema({
  /** Everything that was done to the live town. `at` is in the town's own seconds. `who` is the character that did it, unless it is an older one. */
  townEvents: defineTable({ at: v.number(), done: doneValidator, who: v.optional(v.string()) }).index("by_at", ["at"]).index("by_who", ["who"]),
  /** The town as it was at a moment, as compressed text. Copies from before that have their text in `state` and `townCopyParts`. */
  townCopies: defineTable({ at: v.number(), packed: v.optional(v.bytes()), state: v.optional(v.string()) }).index("by_at", ["at"]),
  townCopyParts: defineTable({ copy: v.id("townCopies"), nth: v.number(), text: v.string() }).index("by_copy_and_nth", ["copy", "nth"]),
  /** Whose character is whose. `plainName` tells names apart however they are typed; those from before names were typed freely have none. */
  townResidents: defineTable({ owner: v.string(), /** The one it was made or taken along in. Rows from before that was kept do not say, until their owner comes by. */ browser: v.optional(v.string()), resident: v.string(), name: v.string(), plainName: v.optional(v.string()), home: v.string(), stretch: v.number() })
    .index("by_owner", ["owner"]).index("by_browser", ["browser"]).index("by_resident", ["resident"]).index("by_home", ["home"]).index("by_plainName", ["plainName"]).index("by_stretch", ["stretch"]),
  /** What the judge said about words people typed, by a key from which nobody can tell the words. */
  townVerdicts: defineTable({ key: v.string(), fine: v.boolean(), expiresAt: v.number() }).index("by_key", ["key"]).index("by_expiresAt", ["expiresAt"]),
  /** One row: when people can choose, and when the chapter that is being prepared begins. All in the town's own seconds. */
  townStory: defineTable({
    voting: v.optional(v.object({ from: v.number(), until: v.number(), choices: v.number() })),
    preparing: v.optional(v.object({ startsAt: v.number() })),
  }),
  townLog: defineTable({ at: v.number(), who: v.array(v.string()), title: v.optional(v.string()), told: v.string(), kind: v.union(v.literal("scene"), v.literal("idea"), v.literal("chapter"), v.literal("note")), scene: v.optional(v.string()) }).index("by_at", ["at"]).index("by_scene", ["scene"]),
  townLogPeople: defineTable({ who: v.string(), at: v.number(), logId: v.id("townLog") }).index("by_who_and_at", ["who", "at"]).index("by_logId", ["logId"]),
  townVisits: defineTable({ owner: v.string(), day: v.number(), seconds: v.number(), seenAt: v.number() }).index("by_owner_and_day", ["owner", "day"]).index("by_seenAt", ["seenAt"]).index("by_day", ["day"]),
  /** Everybody who is walked about by hand just now, and which page does it. Rows go once a page has not been heard of for a while. */
  townWalkers: defineTable({ resident: v.string(), ...footingFields, at: v.number(), page: v.string() }).index("by_resident", ["resident"]).index("by_at", ["at"]).index("by_x", ["x"]),
  townPulse: defineTable({ watching: v.number(), takenDown: v.optional(v.number()), isSparing: v.optional(v.boolean()) }),
  /** How often pages have asked or been told something, by their own count. `month` is like 2026-12. */
  townCalls: defineTable({ month: v.string(), calls: v.number() }).index("by_month", ["month"]),

  /** Dollars the models have cost since the beginning. See `spending.ts`. */
  spent: defineTable({ purse: v.string(), dollars: v.number() }).index("by_purse", ["purse"]),

  /** Sent from the contact page. */
  messages: defineTable({ owner: v.string(), email: v.string(), text: v.string() }).index("by_owner", ["owner"]),
});
