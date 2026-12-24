/** What a person's own Claude may do that the website does not offer: hand in a script it wrote. How the script is filmed is worked out here and never sent back. */
import { v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import { mutation } from "./_generated/server";
import { charge } from "./allowance";
import { PICTURE_LENGTH, questionsIn, USUAL_OPTIONS } from "./options";
import { signedInOwner } from "./owners";
import { checkIdea, rewritableReel } from "./reels";
import { startingChoices } from "./settings";
import { narratorValidator, styleValidator, toneValidator } from "./validators";
import { scriptProblems, type Script } from "./writer/script";
import { clearScript, startStaging } from "./writing";

export const saveScript = mutation({
  args: {
    idea: v.string(), style: styleValidator, tone: v.optional(toneValidator), narrator: v.optional(narratorValidator),
    title: v.string(), lines: v.array(v.object({ text: v.string(), picture: v.string() })), replaces: v.optional(v.id("reels")),
  },
  returns: v.object({ saved: v.union(v.id("reels"), v.null()), problems: v.array(v.string()) }),
  handler: async (ctx, { idea, style, tone = USUAL_OPTIONS.tone, narrator, title, lines, replaces }): Promise<{ saved: Id<"reels"> | null; problems: string[] }> => {
    const owner = await signedInOwner(ctx, "Sign in to save a script.");
    const script: Script = { source: "script", leftOut: false, title: title.trim(), lines };
    const problems = [
      ...scriptProblems(script, lines.map(({ text }) => text).join(" ")),
      ...lines.flatMap(({ picture }, i) => (picture.length > PICTURE_LENGTH ? [`The picture of line ${i + 1} is longer than ${PICTURE_LENGTH} characters.`] : [])),
    ];
    if (problems.length) return { saved: null, problems };
    const options = { ...USUAL_OPTIONS, care: "quick" as const, tone };
    const before = replaces && (await rewritableReel(ctx, replaces, ""));
    const reel = { idea: checkIdea(idea), style, options, charges: await charge(ctx, before || { owner }, "writing", questionsIn(["staging"], options)) };
    const saved = before?._id ?? (await ctx.db.insert("reels", { ...reel, owner, narrator: narrator ?? (await startingChoices(ctx, owner)).narrator, stage: "writing" }));
    if (before) await clearScript(ctx, before, { ...reel, narrator: narrator ?? before.narrator });
    await startStaging(ctx, before || { _id: saved }, options, script);
    return { saved, problems };
  },
});
