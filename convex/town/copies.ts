/** Copies of the town, so that a page need not work it out from its first day, and the past stays as it was when new stories are added. Writes the public log on the way. */
import { v } from "convex/values";
import { RELEASE } from "../../town/src/scenes/index.ts";
import { ledTo, without, type TownState } from "../../town/src/town.ts";
import { internal } from "../_generated/api";
import { internalMutation, query } from "../_generated/server";
import { UNPLAYABLE } from "./shapes";
import { latestCopy, timeNow, townAt } from "./record";

/** What was done in the last moments may still be on its way in. */
const SETTLED_AFTER = 20;
const LONGEST_STEP = 3600;
const KEPT = 4;

export const latest = query({
  args: {}, returns: v.union(v.null(), v.object({ at: v.number(), state: v.string(), release: v.string() })),
  handler: async (ctx) => {
    const copy = await ctx.db.query("townCopies").withIndex("by_at").order("desc").first();
    return copy && { at: copy.at, state: copy.state, release: copy.release };
  },
});

export const save = internalMutation({
  args: {},
  handler: async (ctx) => {
    const before = await latestCopy(ctx);
    const until = timeNow() - SETTLED_AFTER;
    const at = Math.min(until, before.time ? before.time + LONGEST_STEP : until);
    if (at <= before.time) return;
    const town = await townAt(ctx, at, before);
    const scenes = town.log.filter((scene) => scene.until > before.time && scene.until <= at).map(({ id, from, script, title, told, form }) => ({ at: from, who: [...script.cast], title, told, kind: form === "idea" ? ("idea" as const) : ("scene" as const), scene: id }));
    const notes = town.notes.filter((note) => note.at > before.time && note.at <= at).map(({ at: when, who, told }) => ({ at: when, who: [...who], told, kind: "note" as const }));
    for (const entry of [...scenes, ...notes]) {
      const logId = await ctx.db.insert("townLog", entry);
      for (const who of new Set(entry.who)) await ctx.db.insert("townLogPeople", { who, at: entry.at, logId });
    }
    await ctx.db.insert("townCopies", { at, state: JSON.stringify(town), release: RELEASE });
    const old = await ctx.db.query("townCopies").withIndex("by_at").order("desc").take(KEPT + 4);
    for (const { _id } of old.slice(KEPT)) await ctx.db.delete("townCopies", _id);
    if (at < until) await ctx.scheduler.runAfter(0, internal.town.copies.save, {});
  },
});

/** Takes an idea out of the town, its past and its log, for whoever runs the town, from the dashboard. Nothing it brought along stays. */
export const takeDown = internalMutation({
  args: { eventId: v.id("townEvents") },
  handler: async (ctx, { eventId }) => {
    const event = await ctx.db.get("townEvents", eventId);
    if (event?.done.kind !== "idea") return;
    await ctx.db.patch("townEvents", eventId, { done: { ...event.done, draft: UNPLAYABLE } });
    const told = new Set<string>([eventId]);
    for (const { _id, state } of await ctx.db.query("townCopies").take(KEPT + 1)) {
      const town = JSON.parse(state) as TownState;
      for (const scene of ledTo(town, eventId)) told.add(scene);
      await ctx.db.patch("townCopies", _id, { state: JSON.stringify(without(town, eventId)) });
    }
    for (const scene of told) {
      const entry = await ctx.db.query("townLog").withIndex("by_scene", (q) => q.eq("scene", scene)).unique();
      if (!entry) continue;
      for (const { _id } of await ctx.db.query("townLogPeople").withIndex("by_logId", (q) => q.eq("logId", entry._id)).take(100)) await ctx.db.delete("townLogPeople", _id);
      await ctx.db.delete("townLog", entry._id);
    }
  },
});
