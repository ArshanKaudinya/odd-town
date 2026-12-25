/** Copies of the town, so that a page need not work it out from its first day, and the past stays as it was when new stories are added. Writes the public log on the way. */
import { v } from "convex/values";
import { asText, ledTo, readTown, without, type TownState } from "../../town/src/town.ts";
import { internal } from "../_generated/api";
import type { Doc } from "../_generated/dataModel";
import { internalMutation, query } from "../_generated/server";
import { removeEntry } from "./log";
import { latestCopy, timeNow, townAt } from "./record";
import { UNPLAYABLE, type Done } from "./shapes";

/** What was done in the last moments may still be on its way in. */
const SETTLED_AFTER = 20;
const LONGEST_STEP = 3600;
/** The town lets go of notes and scenes when there are many, so they are written down after every few seconds of it. */
const [WRITTEN_EVERY, MOST_ROUNDS] = [20, 180];
const KEPT = 4;
/** A document of the database holds a mebibyte. */
const MOST_BYTES = 1_000_000;

export const latest = query({
  args: {}, returns: v.union(v.null(), v.object({ at: v.number(), state: v.string(), /** How often something had been taken down by then. */ takenDown: v.number() })),
  handler: async (ctx) => {
    const copy = await ctx.db.query("townCopies").withIndex("by_at").order("desc").first();
    const pulse = await ctx.db.query("townPulse").first();
    return copy && { at: copy.at, state: copy.state, takenDown: pulse?.takenDown ?? 0 };
  },
});

const happenedSince = ({ log, notes, time }: TownState, since: number) => [
  ...log.filter(({ until }) => until > since && until <= time).map(({ id, from, script, title, told, form }) => ({ at: from, who: [...script.cast], title, told, kind: form === "idea" ? ("idea" as const) : form === "chapter" ? ("chapter" as const) : ("scene" as const), scene: id })),
  ...notes.filter(({ at }) => at > since && at <= time).map(({ at, who, told }) => ({ at, who: [...who], told, kind: "note" as const })),
];
export const save = internalMutation({
  args: {}, returns: v.null(),
  handler: async (ctx) => {
    const before = await latestCopy(ctx);
    const until = timeNow() - SETTLED_AFTER;
    const at = Math.min(until, before.time ? before.time + LONGEST_STEP : until);
    if (at <= before.time) return null;
    let town = before;
    const round = Math.max(WRITTEN_EVERY, (at - before.time) / MOST_ROUNDS);
    const entries: Omit<Doc<"townLog">, "_id" | "_creationTime">[] = [];
    while (town.time < at) {
      const since = town.time;
      town = await townAt(ctx, Math.min(at, since + round), town);
      entries.push(...happenedSince(town, since));
    }
    for (const entry of entries) {
      const logId = await ctx.db.insert("townLog", entry);
      for (const who of new Set(entry.who)) await ctx.db.insert("townLogPeople", { who, at: entry.at, logId });
    }
    await ctx.db.insert("townCopies", { at, state: asText(town, MOST_BYTES) });
    const old = await ctx.db.query("townCopies").withIndex("by_at").order("desc").take(KEPT + 4);
    for (const { _id } of old.slice(KEPT)) await ctx.db.delete("townCopies", _id);
    if (at < until) await ctx.scheduler.runAfter(0, internal.town.copies.save, {});
    return null;
  },
});

const emptied = (done: Done): Done | undefined => {
  switch (done.kind) {
    case "idea": return { ...done, draft: UNPLAYABLE };
    case "chapter": return { ...done, chapter: { ...done.chapter, heading: "", question: "", choices: [], draft: UNPLAYABLE } };
    default: return undefined;
  }
};
/** Takes an idea or a chapter of the story out of the town, its past and its log, for whoever runs the town, from the dashboard. Nothing it brought along stays. What a character said goes with the character: see `evict`. */
export const takeDown = internalMutation({
  args: { eventId: v.id("townEvents") }, returns: v.null(),
  handler: async (ctx, { eventId }) => {
    const event = await ctx.db.get("townEvents", eventId);
    const done = event && emptied(event.done);
    if (!done) return null;
    await ctx.db.patch("townEvents", eventId, { done });
    const pulse = await ctx.db.query("townPulse").first();
    if (pulse) await ctx.db.patch("townPulse", pulse._id, { takenDown: (pulse.takenDown ?? 0) + 1 });
    else await ctx.db.insert("townPulse", { watching: 0, takenDown: 1 });
    const story = await ctx.db.query("townStory").first();
    if (story?.voting && done.kind === "chapter" && done.chapter.closes === story.voting.until) await ctx.db.patch("townStory", story._id, { voting: undefined });
    const told = new Set<string>([eventId]);
    for (const { _id, state } of await ctx.db.query("townCopies").take(KEPT + 1)) {
      const town = readTown(state);
      for (const scene of ledTo(town, eventId)) told.add(scene);
      await ctx.db.patch("townCopies", _id, { state: JSON.stringify(without(town, eventId)) });
    }
    for (const scene of told) {
      const entry = await ctx.db.query("townLog").withIndex("by_scene", (q) => q.eq("scene", scene)).unique();
      if (entry) await removeEntry(ctx, entry._id);
    }
    return null;
  },
});
