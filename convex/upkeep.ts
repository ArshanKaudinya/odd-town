/** Looks after reels nobody else will: those whose work got lost on the way, and those that were left behind. `due.ts` says when. */
import { v } from "convex/values";
import { internal } from "./_generated/api";
import { internalMutation } from "./_generated/server";
import { STUDIO_STEP_MS } from "./due";
import { chunksOf, discardWork, WITHOUT_WORK } from "./kept";
import { isBrowser } from "./owners";
import { drawNextRound, failMaking, removeReel, skipReview, startNextReel } from "./studio";
import { failWriting, PROBLEMS } from "./writing";

const REELS_AT_ONCE = 25;
const UNDER_WAY = ["writing", "reviewing", "recording", "drawing", "finishing"] as const;

/** Each reel is settled by itself, so that one that cannot be does not hold up the others. */
export const lookAround = internalMutation({
  args: {},
  handler: async (ctx) => {
    const due = await ctx.db.query("reels").withIndex("by_dueAt", (q) => q.gt("dueAt", 0).lte("dueAt", Date.now())).take(REELS_AT_ONCE);
    for (const { _id } of due) await ctx.scheduler.runAfter(0, internal.upkeep.settle, { reelId: _id });
    /** Reels that were under way before there were deadlines get one now. */
    for (const stage of UNDER_WAY) {
      const reels = await ctx.db.query("reels").withIndex("by_stage_and_queuedAt", (q) => q.eq("stage", stage)).take(REELS_AT_ONCE);
      for (const { _id, dueAt } of reels) if (dueAt === undefined) await ctx.db.patch("reels", _id, { dueAt: Date.now() + STUDIO_STEP_MS });
    }
    await startNextReel(ctx);
  },
});

export const settle = internalMutation({
  args: { reelId: v.id("reels") },
  handler: async (ctx, { reelId }) => {
    const reel = await ctx.db.get("reels", reelId);
    if (!reel?.dueAt || reel.dueAt > Date.now()) return;
    const { stage, writing, owner, recording } = reel;
    if (UNDER_WAY.some((busy) => busy === stage)) console.error(reelId, `nothing was heard from this reel while it was ${stage}`);
    if (stage === "writing") return void (await failWriting(ctx, reel, PROBLEMS[writing?.step ?? "draft"]));
    if (stage === "reviewing") return skipReview(ctx, reel);
    if (stage === "drawing") {
      const chunks = await chunksOf(ctx, reelId);
      /** Only the word that it is drawn got lost. */
      if (chunks.length && chunks.every(({ video }) => video)) return drawNextRound(ctx, reel);
    }
    if (stage === "recording" || stage === "drawing" || stage === "finishing") return failMaking(ctx, reel);
    if (recording) await discardWork(ctx, reel);
    else if (isBrowser(owner)) return removeReel(ctx, reel);
    await ctx.db.patch("reels", reelId, { ...WITHOUT_WORK, dueAt: undefined });
  },
});
