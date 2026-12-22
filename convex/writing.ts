import { v } from "convex/values";
import { internal } from "./_generated/api";
import { env, internalAction } from "./_generated/server";
import { composeStory } from "./writer";

export const writeStory = internalAction({
  args: { reelId: v.id("reels") },
  handler: async (ctx, { reelId }) => {
    const reel = await ctx.runQuery(internal.reels.read, { reelId });
    if (!reel) return;
    try {
      const story = await composeStory(reel.idea, env.AI_GATEWAY_API_KEY);
      if (story) return void (await ctx.runMutation(internal.reels.storyWritten, { reelId, story }));
    } catch (error) {
      console.error(reelId, error);
    }
    await ctx.runMutation(internal.reels.fail, { reelId, problem: "The writer got stuck on this one. Try again, or put the idea another way." });
  },
});
