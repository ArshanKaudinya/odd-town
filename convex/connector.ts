/** What a person's own Claude may do that the website does not offer: hand in a story it wrote and staged itself. */
import { ConvexError, v } from "convex/values";
import { storyProblems, tidied } from "../render/src/story-spec.ts";
import type { Id } from "./_generated/dataModel";
import { internalMutation, mutation } from "./_generated/server";
import { spend } from "./allowance";
import { USUAL_OPTIONS, type Options } from "./options";
import { signedInOwner } from "./owners";
import { checkIdea, editableReel } from "./reels";
import { startingChoices } from "./settings";
import { narratorValidator, storyValidator, styleValidator } from "./validators";

/** Whoever staged it has already looked at the shots, so our own reviewer stays out of it. */
const STAGED_ELSEWHERE: Options = { ...USUAL_OPTIONS, review: "none" };

export const saveStory = mutation({
  args: { idea: v.string(), style: styleValidator, narrator: v.optional(narratorValidator), story: storyValidator, replaces: v.optional(v.id("reels")) },
  returns: v.object({ saved: v.union(v.id("reels"), v.null()), problems: v.array(v.string()) }),
  handler: async (ctx, { idea, style, narrator, story, replaces }): Promise<{ saved: Id<"reels"> | null; problems: string[] }> => {
    const owner = await signedInOwner(ctx, "Sign in to save a story.");
    const ready = tidied(story);
    const problems = storyProblems(ready);
    if (problems.length) return { saved: null, problems };
    await spend(ctx, owner, "story");
    const reel = { idea: checkIdea(idea), style, options: STAGED_ELSEWHERE, story: ready };
    if (replaces) {
      const { narrator: before } = await editableReel(ctx, replaces, "");
      await ctx.db.patch("reels", replaces, { ...reel, narrator: narrator ?? before, stage: "script", problem: undefined, review: undefined, facts: undefined, shortened: undefined });
      return { saved: replaces, problems };
    }
    const saved = await ctx.db.insert("reels", { ...reel, owner, narrator: narrator ?? (await startingChoices(ctx, owner)).narrator, stage: "script" });
    return { saved, problems };
  },
});

/** Test pictures need a rented machine, so they are counted before one is asked for. */
export const bookRehearsal = internalMutation({
  args: { reelId: v.id("reels") },
  handler: async (ctx, { reelId }) => {
    const owner = await signedInOwner(ctx, "Sign in to see test pictures.");
    const { story, style } = await editableReel(ctx, reelId, "");
    if (!story) throw new ConvexError("This reel has no story yet.");
    await spend(ctx, owner, "rehearsal");
    return { story, style };
  },
});
