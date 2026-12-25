import { NonRetryableError, vOnCompleteValidator } from "@convex-dev/workpool";
import { v } from "convex/values";
import { internal } from "./_generated/api";
import type { Doc } from "./_generated/dataModel";
import { internalAction, internalMutation, type MutationCtx } from "./_generated/server";
import { madeGood } from "./allowance";
import { idleUntil, WRITING_STEP_MS } from "./due";
import { discardWork, WITHOUT_WORK } from "./kept";
import { USUAL_OPTIONS, type Options, type WritingStep } from "./options";
import { untilNextModelRequest } from "./pacing";
import { writers } from "./pools";
import { accountFor } from "./spending";
import { isAt, nextRun, reelAt, tryFields, type Try } from "./tries";
import { notesValidator, storyValidator, writingStepValidator } from "./validators";
import { planFor, stepAfter, takeStep } from "./writer";
import { GaveUpError, UsedUpError } from "./writer/ask";
import type { Script } from "./writer/script";

export const PROBLEMS: Record<WritingStep, string> = {
  research: "Looking this up didn’t work. Try again, or pick a script without research.",
  angles: "The writer got stuck on this one. Try again, or put the idea another way.",
  draft: "The writer got stuck on this one. Try again, or put the idea another way.",
  tableRead: "The writer got stuck on this one. Try again, or put the idea another way.",
  staging: "The script is written, but planning its shots didn’t work. Try again to carry on from there.",
};

const USED_UP = "The writers have done all they can for today. Everything so far is saved, so try again tomorrow.";

type Reel = Doc<"reels">;
type Unfinished = NonNullable<Reel["unfinished"]>;

const goTo = async (ctx: MutationCtx, { reelId, run }: Try, { step, notes }: Unfinished, options: Options) => {
  const wait = await untilNextModelRequest(ctx);
  await ctx.db.patch("reels", reelId, { writing: { plan: planFor(options, notes), step }, dueAt: Date.now() + wait + WRITING_STEP_MS });
  await writers.enqueueAction(ctx, internal.writing.writeStep, { reelId, run, step, notes }, {
    runAfter: wait, onComplete: internal.writing.writeStepEnded, onCompleteExcludeKinds: ["success"], context: { reelId, run, step, notes },
  });
};
/** Starts a new try at the writing. */
const startAt = async (ctx: MutationCtx, reel: Pick<Reel, "_id" | "run">, options: Options, from: Unfinished) => {
  const run = nextRun(reel);
  await ctx.db.patch("reels", reel._id, { stage: "writing", run });
  await goTo(ctx, { reelId: reel._id, run }, from, options);
};

/** `rejected` is the script the owner did not want, so that the next one is different. */
export const startWriting = (ctx: MutationCtx, reel: Pick<Reel, "_id" | "run">, options: Options, rejected?: string) => {
  const notes = { rejected };
  return startAt(ctx, reel, options, { step: planFor(options, notes)[0]!, notes });
};

/** For a script that somebody else has finished: all that is left is to plan its shots. */
export const startStaging = (ctx: MutationCtx, reel: Pick<Reel, "_id" | "run">, options: Options, script: Script) => startAt(ctx, reel, options, { step: "staging", notes: { script } });

/** Goes on from the step that failed, with everything that was worked out before it. */
export const carryOn = startAt;

/** Makes room for a new script: the old one goes, and with it everything that was made from it. */
export const clearScript = async (ctx: MutationCtx, reel: Reel, changes: Partial<Reel>) => {
  await discardWork(ctx, reel);
  await ctx.db.patch("reels", reel._id, { ...WITHOUT_WORK, problem: undefined, unfinished: undefined, story: undefined, facts: undefined, shortened: undefined, review: undefined, ...changes });
};

export const writeStep = internalAction({
  args: { ...tryFields, step: writingStepValidator, notes: notesValidator },
  handler: async (ctx, { reelId, run, step, notes }) => {
    const reel = await ctx.runQuery(internal.reels.read, { reelId });
    if (!isAt(reel, { run }, "writing") || reel.writing?.step !== step) return;
    const { idea, style, options = USUAL_OPTIONS } = reel;
    try {
      const { story, ...next } = await takeStep(step, { idea, style, options }, notes, accountFor(ctx, "reels"));
      await ctx.runMutation(internal.writing.stepWritten, { reelId, run, step, notes: next, story });
    } catch (error) {
      if (error instanceof UsedUpError) {
        await ctx.runMutation(internal.writing.writersUsedUp, { reelId, run, step, notes });
        return;
      }
      if (error instanceof GaveUpError) throw new NonRetryableError(error.message);
      throw error;
    }
  },
});

/** The reel, as long as this step is the one it is waiting for. A step that was tried twice may report twice. */
const reelAtStep = async (ctx: MutationCtx, attempt: Try, step: WritingStep) => {
  const reel = await reelAt(ctx, attempt, "writing");
  return reel?.writing?.step === step ? reel : null;
};

export const stepWritten = internalMutation({
  args: { ...tryFields, step: writingStepValidator, notes: notesValidator, story: v.optional(storyValidator) },
  handler: async (ctx, { reelId, run, step, notes, story }) => {
    const reel = await reelAtStep(ctx, { reelId, run }, step);
    if (!reel) return;
    const { options = USUAL_OPTIONS } = reel;
    const next = stepAfter(step, planFor(options, notes));
    if (next) return goTo(ctx, { reelId, run }, { step: next, notes }, options);
    await ctx.db.patch("reels", reelId, { stage: "script", writing: undefined, story, facts: notes.facts, shortened: notes.script?.leftOut ?? false, dueAt: idleUntil(reel) });
  },
});

/** Without `unfinished`, the next try starts from the beginning. */
export const failWriting = (ctx: MutationCtx, reel: Reel, problem: string, unfinished?: Unfinished) =>
  ctx.db.patch("reels", reel._id, { stage: "failed", writing: undefined, unfinished, problem, charges: madeGood(reel.charges, "writing"), dueAt: idleUntil(reel) });

export const cancelWriting = (ctx: MutationCtx, reel: Reel) =>
  ctx.db.patch("reels", reel._id, { stage: "failed", writing: undefined, problem: "You stopped this one. Your idea is still here.", dueAt: idleUntil(reel) });

export const writersUsedUp = internalMutation({
  args: { ...tryFields, step: writingStepValidator, notes: notesValidator },
  handler: async (ctx, { step, notes, ...attempt }) => {
    const reel = await reelAtStep(ctx, attempt, step);
    if (reel) await failWriting(ctx, reel, USED_UP, { step, notes });
  },
});

export const writeStepEnded = internalMutation({
  args: vOnCompleteValidator(v.object({ ...tryFields, step: writingStepValidator, notes: notesValidator })),
  handler: async (ctx, { context: { step, notes, ...attempt }, result }) => {
    if (result.kind === "failed") console.error(attempt.reelId, step, result.error);
    const reel = await reelAtStep(ctx, attempt, step);
    if (reel) await failWriting(ctx, reel, PROBLEMS[step], { step, notes });
  },
});
