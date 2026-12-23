import { createGoogle } from "@ai-sdk/google";
import { createGateway, generateText, Output, type ToolSet, type UserContent } from "ai";
import type { z } from "zod";

const ATTEMPTS = 3;
/** Rides out a short hiccup. A step that still fails is started again later by the pool it runs in. */
const RETRIES = 2;
/** The longest answers take two minutes. Anything slower has been lost on the way. */
const PATIENCE_MS = 200_000;

/** The model kept getting it wrong, so asking the same thing again would not help. */
export class GaveUpError extends Error {}

/** With a Gemini key, one model of Google's answers everything that needs no tools. That is only for trials on our own machines: with a free key, Google may read whatever is sent. */
export interface ModelKeys { readonly gateway: string; readonly gemini?: string }
const TRIAL_MODEL = "gemini-helium";

interface Question<Schema extends z.ZodType> {
  readonly model: string;
  /** How long the model thinks before it answers. Without it, these models do not think at all. */
  readonly effort?: "low" | "medium" | "high";
  readonly system: string;
  readonly content: string | Exclude<UserContent, string>;
  readonly answer: Schema;
  readonly tools?: (gateway: ReturnType<typeof createGateway>) => ToolSet;
}

export const ask = async <Schema extends z.ZodType>(keys: ModelKeys, { model, effort, system, content, answer, tools }: Question<Schema>) => {
  const gateway = createGateway({ apiKey: keys.gateway });
  const { output, toolResults } = await generateText({
    model: keys.gemini && !tools ? createGoogle({ apiKey: keys.gemini })(TRIAL_MODEL) : gateway(model), maxRetries: RETRIES, timeout: PATIENCE_MS, system, messages: [{ role: "user", content }], output: Output.object({ schema: answer }), tools: tools?.(gateway),
    providerOptions: effort && { openai: { reasoningEffort: effort }, google: { thinkingConfig: { thinkingLevel: effort } } },
  });
  return { answer: output as z.infer<Schema>, toolResults };
};

interface Persistence<Draft, Finished> {
  readonly askWith: (correction: string) => Promise<Draft>;
  readonly finish: (draft: Draft) => Finished;
  readonly problemsIn: (finished: Finished) => string[];
  /** Gives up details of a draft that was sent back before, rather than all of it. */
  readonly lastResort?: (finished: Finished) => Finished;
}
/** Asks until nothing is wrong with the answer. Each correction names everything that was wrong with the last one. */
export const persist = async <Draft, Finished>({ askWith, finish, problemsIn, lastResort }: Persistence<Draft, Finished>) => {
  let correction = "";
  for (let attempt = 1; attempt <= ATTEMPTS; attempt++) {
    const draft = await askWith(correction);
    const finished = finish(draft);
    const problems = problemsIn(finished);
    if (!problems.length) return finished;
    console.warn(`draft ${attempt} was sent back`, problems);
    if (attempt > 1 && lastResort) {
      const salvaged = lastResort(finished);
      if (!problemsIn(salvaged).length) return salvaged;
    }
    correction = `\n\nYour last draft:\n${JSON.stringify(draft)}\nFix every one of these and return all of it again:\n- ${problems.join("\n- ")}`;
  }
  throw new GaveUpError(`still wrong after ${ATTEMPTS} drafts`);
};
