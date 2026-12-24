import { createGoogle } from "@ai-sdk/google";
import { APICallError, generateText, Output, type UserContent } from "ai";
import type { z } from "zod";

const ATTEMPTS = 3;
/** The longest answers take two minutes. Anything slower has been lost on the way. */
const PATIENCE_MS = 140_000;

/** The model kept getting it wrong, or took too long over it, so asking the same thing again would not help. */
export class GaveUpError extends Error {}

/** No model will answer again before tomorrow. */
export class UsedUpError extends Error {}

/** Best first. Google counts requests for each model on its own, so one that is busy or used up hands over to the next. */
const MODELS = ["gemini-helium", "gemini-4-hydrogen", "gemini-3.8-flash", "gemini-3-flash-preview"] as const;
const isBusy = (error: unknown) => (APICallError.isInstance(error) ? error.statusCode === 429 || (error.statusCode ?? 0) >= 500 : error instanceof Error && error.name === "TimeoutError");
const isUsedUp = (error: unknown) => APICallError.isInstance(error) && error.statusCode === 429 && Boolean(error.responseBody?.includes("PerDay"));

interface Question<Schema extends z.ZodType> {
  /** How long the model thinks before it answers. Without it, the model decides. */
  readonly effort?: "low" | "medium" | "high";
  readonly system: string;
  readonly content: string | Exclude<UserContent, string>;
  readonly answer: Schema;
  /** When the answer stops being of use to anybody. */
  readonly until?: number;
}

/** A step in which every model fails is started again later by the pool it runs in. */
export const ask = async <Schema extends z.ZodType>(apiKey: string, { effort, system, content, answer, until = Infinity }: Question<Schema>): Promise<z.infer<Schema>> => {
  const google = createGoogle({ apiKey });
  const refusals: unknown[] = [];
  for (const model of MODELS) {
    const left = until - Date.now();
    if (left <= 0) throw new GaveUpError("no model answered in time");
    try {
      const { output } = await generateText({
        model: google(model), maxRetries: 0, timeout: Math.min(PATIENCE_MS, left), system, messages: [{ role: "user", content }], output: Output.object({ schema: answer }),
        providerOptions: effort && { google: { thinkingConfig: { thinkingLevel: effort } } },
      });
      return output as z.infer<Schema>;
    } catch (error) {
      if (!isBusy(error)) throw error;
      console.warn(`${model} did not answer: ${error instanceof Error ? error.message : error}`);
      refusals.push(error);
    }
  }
  if (refusals.every(isUsedUp)) throw new UsedUpError("every model has used up its requests for today");
  throw refusals.at(-1);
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
