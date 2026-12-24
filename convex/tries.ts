/**
 * Every try at writing or making a reel has a number, which its work carries along and reports back with.
 * A report from an earlier try, or from a stage the reel has left, is refused, so work that comes late can never undo what happened since.
 */
import { v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import { internalQuery, type QueryCtx } from "./_generated/server";
import { stageValidator } from "./validators";

export type Stage = Doc<"reels">["stage"];
/** Work from before tries were numbered has no number, and neither do the reels it belongs to. */
export const tryFields = { reelId: v.id("reels"), run: v.optional(v.number()) };
export interface Try { readonly reelId: Id<"reels">; readonly run?: number }

export const nextRun = ({ run = 0 }: { readonly run?: number }) => run + 1;
export const isAt = (reel: Doc<"reels"> | null, { run }: Pick<Try, "run">, stage: Stage): reel is Doc<"reels"> => reel?.run === run && reel?.stage === stage;
/** The reel, as long as it is still in this try and at this stage. */
export const reelAt = async (ctx: QueryCtx, attempt: Try, stage: Stage) => {
  const reel = await ctx.db.get("reels", attempt.reelId);
  return isAt(reel, attempt, stage) ? reel : null;
};
export const isWanted = internalQuery({
  args: { ...tryFields, stage: stageValidator },
  returns: v.boolean(),
  handler: async (ctx, { stage, ...attempt }) => (await reelAt(ctx, attempt, stage)) !== null,
});
