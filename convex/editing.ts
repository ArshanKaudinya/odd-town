/** The reviewer: a model that looks at the test pictures and mends the shots that are weak. */
import { NonRetryableError } from "@convex-dev/workpool";
import { v } from "convex/values";
import { internal } from "./_generated/api";
import { internalAction } from "./_generated/server";
import { accountFor } from "./spending";
import { tryFields } from "./tries";
import { GaveUpError, UsedUpError } from "./writer/ask";
import { reviewShots } from "./writer/review";

export const mendShots = internalAction({
  /** `until` is when the reel stops waiting for a reviewer, however often this is tried. */
  args: { ...tryFields, round: v.number(), until: v.number() },
  handler: async (ctx, { until, ...review }) => {
    const wanted = await ctx.runQuery(internal.studio.shotsToMend, review);
    if (!wanted) return;
    const { story, style, options } = wanted;
    try {
      const pictures = await Promise.all(wanted.pictures.map(async (id) => {
        const picture = await ctx.storage.get(id);
        if (!picture) throw new GaveUpError("a test picture is gone");
        return new Uint8Array(await picture.arrayBuffer());
      }));
      await ctx.runMutation(internal.studio.roundReviewed, { ...review, ...(await reviewShots(story, style, options, pictures, accountFor(ctx, "reels"), until)) });
    } catch (error) {
      if (error instanceof GaveUpError || error instanceof UsedUpError) throw new NonRetryableError(error.message);
      throw error;
    }
  },
});
