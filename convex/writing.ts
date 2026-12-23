import { NonRetryableError, Workpool, vOnCompleteValidator } from "@convex-dev/workpool";
import { v } from "convex/values";
import { components, internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import { env, internalAction, internalMutation, type MutationCtx } from "./_generated/server";
import { USUAL_OPTIONS, type Options, type WritingStep } from "./options";
import { untilNextModelRequest } from "./pacing";
import { notesValidator, storyValidator, writingStepValidator } from "./validators";
import { planFor, stepAfter, takeStep, type Notes } from "./writer";
import { GaveUpError, UsedUpError } from "./writer/ask";
import type { Script } from "./writer/script";

/** The first wait is long enough for a one-minute request limit to clear. */
const writers = new Workpool(components.writers, { maxParallelism: 3, retryActionsByDefault: true, defaultRetryBehavior: { maxAttempts: 3, initialBackoffMs: 30_000, base: 2 } });

const PROBLEMS: Record<WritingStep, string> = {
  research: "Looking this up didn’t work. Try again, or pick a script without research.",
  angles: "The writer got stuck on this one. Try again, or put the idea another way.",
  draft: "The writer got stuck on this one. Try again, or put the idea another way.",
  tableRead: "The writer got stuck on this one. Try again, or put the idea another way.",
  staging: "The script is written, but planning its shots didn’t work. Try again to carry on from there.",
};

const USED_UP = "The writers have done all they can for today. Everything so far is saved, so try again tomorrow.";

const goTo = async (ctx: MutationCtx, reelId: Id<"reels">, step: WritingStep, notes: Omit<Notes, "story">, options: Options) => {
  await ctx.db.patch("reels", reelId, { writing: { plan: planFor(options, notes), step } });
  await writers.enqueueAction(ctx, internal.writing.writeStep, { reelId, step, notes }, {
    runAfter: await untilNextModelRequest(ctx), onComplete: internal.writing.writeStepEnded, onCompleteExcludeKinds: ["success"], context: { reelId, step, notes },
  });
};

/** `rejected` is the script the owner did not want, so that the next one is different. */
export const startWriting = async (ctx: MutationCtx, reelId: Id<"reels">, options: Options, rejected?: string) => {
  const notes = { rejected };
  await goTo(ctx, reelId, planFor(options, notes)[0]!, notes, options);
};

/** For a script that somebody else has finished: all that is left is to plan its shots. */
export const startStaging = (ctx: MutationCtx, reelId: Id<"reels">, options: Options, script: Script) => goTo(ctx, reelId, "staging", { script }, options);

/** Goes on from the step that failed, with everything that was worked out before it. */
export const carryOn = (ctx: MutationCtx, reelId: Id<"reels">, options: Options, { step, notes }: NonNullable<Doc<"reels">["unfinished"]>) => goTo(ctx, reelId, step, notes, options);

export const writeStep = internalAction({
  args: { reelId: v.id("reels"), step: writingStepValidator, notes: notesValidator },
  handler: async (ctx, { reelId, step, notes }) => {
    const reel = await ctx.runQuery(internal.reels.read, { reelId });
    if (!reel) return;
    const { idea, style, options = USUAL_OPTIONS } = reel;
    try {
      const { story, ...next } = await takeStep(step, { idea, style, options }, notes, env.GEMINI_API_KEY);
      await ctx.runMutation(internal.writing.stepWritten, { reelId, step, notes: next, story });
    } catch (error) {
      if (error instanceof UsedUpError) {
        await ctx.runMutation(internal.writing.writersUsedUp, { reelId, step, notes });
        return;
      }
      if (error instanceof GaveUpError) throw new NonRetryableError(error.message);
      throw error;
    }
  },
});

/** A step that was tried twice may report twice. Only the report the reel is waiting for counts. */
export const stepWritten = internalMutation({
  args: { reelId: v.id("reels"), step: writingStepValidator, notes: notesValidator, story: v.optional(storyValidator) },
  handler: async (ctx, { reelId, step, notes, story }) => {
    const reel = await ctx.db.get("reels", reelId);
    if (reel?.stage !== "writing" || reel.writing?.step !== step) return;
    const { options = USUAL_OPTIONS } = reel;
    const next = stepAfter(step, planFor(options, notes));
    if (next) return goTo(ctx, reelId, next, notes, options);
    await ctx.db.patch("reels", reelId, { stage: "script", writing: undefined, story, facts: notes.facts, shortened: notes.script?.leftOut ?? false });
  },
});

const stopAt = (ctx: MutationCtx, reelId: Id<"reels">, unfinished: NonNullable<Doc<"reels">["unfinished"]>, problem: string) =>
  ctx.db.patch("reels", reelId, { stage: "failed", writing: undefined, unfinished, problem });

export const writersUsedUp = internalMutation({
  args: { reelId: v.id("reels"), step: writingStepValidator, notes: notesValidator },
  handler: async (ctx, { reelId, step, notes }) => {
    const reel = await ctx.db.get("reels", reelId);
    if (reel?.stage === "writing" && reel.writing?.step === step) await stopAt(ctx, reelId, { step, notes }, USED_UP);
  },
});

export const writeStepEnded = internalMutation({
  args: vOnCompleteValidator(v.object({ reelId: v.id("reels"), step: writingStepValidator, notes: notesValidator })),
  handler: async (ctx, { context: { reelId, step, notes }, result }) => {
    if (result.kind === "failed") console.error(reelId, step, result.error);
    await stopAt(ctx, reelId, { step, notes }, PROBLEMS[step]);
  },
});
