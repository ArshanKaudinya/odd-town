"use node";
import { NonRetryableError } from "@convex-dev/workpool";
import { v } from "convex/values";
import { internal } from "./_generated/api";
import { env, internalAction } from "./_generated/server";
import { USUAL_OPTIONS } from "./options";
import { picturesOf } from "./rehearsing";
import { GaveUpError, UsedUpError } from "./writer/ask";
import { reviewShots } from "./writer/review";

export const reviewReel = internalAction({
  args: { reelId: v.id("reels"), round: v.number() },
  handler: async (ctx, { reelId, round }) => {
    const reel = await ctx.runQuery(internal.reels.read, { reelId });
    if (!reel?.story) throw new NonRetryableError("this reel has no story");
    const { story, style, options = USUAL_OPTIONS } = reel;

    await ctx.runMutation(internal.studio.reviewReached, { reelId, round, state: "picturing" });
    const pictures = await picturesOf(story, style);

    await ctx.runMutation(internal.studio.reviewReached, { reelId, round, state: "mending" });
    try {
      await ctx.runMutation(internal.studio.roundReviewed, { reelId, round, ...(await reviewShots(story, style, options, pictures, env.GEMINI_API_KEY)) });
    } catch (error) {
      if (error instanceof GaveUpError || error instanceof UsedUpError) throw new NonRetryableError(error.message);
      throw error;
    }
  },
});
