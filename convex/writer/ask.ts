import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { APICallError, generateText, NoObjectGeneratedError, Output, type UserContent } from "ai";
import { z } from "zod";
import { costOf, LINEUPS, type Job, type Tokens } from "./models.ts";

const ATTEMPTS = 3;
/** The longest answers take two minutes. Anything slower has been lost on the way. */
const PATIENCE_MS = 140_000;
const LONGEST_ANSWER_TOKENS = 16_000;
/** No model of ours reads or writes more than this, so that whoever pays never thinks too little was spent. */
const [CHARACTERS_A_TOKEN, TOKENS_A_PICTURE, TOKENS_A_SECOND] = [3, 1500, 100];

/** The model kept getting it wrong, or took too long over it, so asking the same thing again would not help. */
export class GaveUpError extends Error {}

/** Today's money is spent. */
export class UsedUpError extends Error {}

/** Whoever pays for the answers. */
export interface Account {
  readonly apiKey: string;
  readonly hasMoneyLeft: () => Promise<boolean>;
  readonly pay: (dollars: number) => Promise<void>;
}

interface Question<Schema extends z.ZodType> {
  readonly job?: Job;
  readonly system: string;
  readonly content: string | Exclude<UserContent, string>;
  readonly answer: Schema;
  /** The question itself says what the answer looks like, because its shape is too free to be enforced. */
  readonly isDescribed?: boolean;
  /** When the answer stops being of use to anybody. */
  readonly until?: number;
  readonly mostTokens?: number;
}

/** A model that is cut off has been writing all the while, and is paid for that too without saying how much it was. */
const cutOff = (asked: Question<z.ZodType>["content"], seconds: number, mostTokens: number): Tokens => {
  const tokensIn = (text: string) => text.length / CHARACTERS_A_TOKEN;
  const read = typeof asked === "string" ? tokensIn(asked) : asked.reduce((sum, part) => sum + (part.type === "text" ? tokensIn(part.text) : TOKENS_A_PICTURE), 0);
  return { inputTokens: read, outputTokens: Math.min(mostTokens, seconds * TOKENS_A_SECOND) };
};
const isLate = (error: unknown) => error instanceof Error && error.name === "TimeoutError";
const isNonsense = (error: unknown) => NoObjectGeneratedError.isInstance(error) || error instanceof z.ZodError;
const isBusy = (error: unknown) => (APICallError.isInstance(error) ? error.statusCode === 429 || (error.statusCode ?? 0) >= 500 : isLate(error));

/** A step in which every model fails is started again later by the pool it runs in. */
export const ask = async <Schema extends z.ZodType>({ apiKey, hasMoneyLeft, pay }: Account, { job = "writer", system, content, answer, isDescribed = false, until = Infinity, mostTokens = LONGEST_ANSWER_TOKENS }: Question<Schema>): Promise<z.infer<Schema>> => {
  if (!(await hasMoneyLeft())) throw new UsedUpError("today's money for models is spent");
  let refusal: unknown;
  for (const model of LINEUPS[job]) {
    const left = until - Date.now();
    if (left <= 0) throw new GaveUpError("no model answered in time");
    const bedrock = createOpenAICompatible({ name: "bedrock", baseURL: model.address, apiKey, supportsStructuredOutputs: true });
    const since = Date.now();
    try {
      const { output, usage } = await generateText({
        model: bedrock(model.id), maxRetries: 0, maxOutputTokens: mostTokens, timeout: Math.min(PATIENCE_MS, left), system, messages: [{ role: "user", content }],
        output: isDescribed ? Output.json() : Output.object({ schema: answer }),
      });
      await pay(costOf(model, usage.outputTokens === undefined ? cutOff(content, (Date.now() - since) / 1000, mostTokens) : usage));
      return answer.parse(output);
    } catch (error) {
      if (NoObjectGeneratedError.isInstance(error) && error.usage) await pay(costOf(model, error.usage));
      if (isLate(error)) await pay(costOf(model, cutOff(content, (Date.now() - since) / 1000, mostTokens)));
      if (!isNonsense(error) && !isBusy(error)) throw error;
      console.warn(`${model.id} did not answer: ${error instanceof Error ? error.message : error}`);
      refusal = error;
    }
  }
  throw refusal;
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
