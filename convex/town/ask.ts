import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { APICallError, generateText, NoObjectGeneratedError, Output } from "ai";
import { z } from "zod";
import { costOf, MODELS, type Tokens } from "./models.ts";

/** No model of ours reads or writes more than this, so that whoever pays never thinks too little was spent. */
const [CHARACTERS_A_TOKEN, TOKENS_A_SECOND] = [3, 100];

/** Today's money is spent. */
export class UsedUpError extends Error {}

/** Whoever pays for the answers. */
export interface Account {
  readonly apiKey: string;
  readonly hasMoneyLeft: () => Promise<boolean>;
  readonly pay: (dollars: number) => Promise<void>;
}

interface Question<Schema extends z.ZodType> {
  readonly system: string;
  readonly content: string;
  readonly answer: Schema;
  /** When the answer stops being of use to anybody. */
  readonly until: number;
  readonly mostTokens: number;
}

/** A model that is cut off has been writing all the while, and is paid for that too without saying how much it was. */
const cutOff = (asked: string, seconds: number, mostTokens: number): Tokens =>
  ({ inputTokens: asked.length / CHARACTERS_A_TOKEN, outputTokens: Math.min(mostTokens, seconds * TOKENS_A_SECOND) });
const isLate = (error: unknown) => error instanceof Error && error.name === "TimeoutError";
const isNonsense = (error: unknown) => NoObjectGeneratedError.isInstance(error) || error instanceof z.ZodError;
const isBusy = (error: unknown) => (APICallError.isInstance(error) ? error.statusCode === 429 || (error.statusCode ?? 0) >= 500 : isLate(error));

/** Asks one model after another until one answers. */
export const ask = async <Schema extends z.ZodType>({ apiKey, hasMoneyLeft, pay }: Account, { system, content, answer, until, mostTokens }: Question<Schema>): Promise<z.infer<Schema>> => {
  if (!(await hasMoneyLeft())) throw new UsedUpError("today's money for models is spent");
  let refusal: unknown;
  for (const model of MODELS) {
    const left = until - Date.now();
    if (left <= 0) throw new Error("no model answered in time");
    const bedrock = createOpenAICompatible({ name: "bedrock", baseURL: model.address, apiKey, supportsStructuredOutputs: true });
    const since = Date.now();
    try {
      const { output, usage } = await generateText({
        model: bedrock(model.id), maxRetries: 0, maxOutputTokens: mostTokens, timeout: left, system, messages: [{ role: "user", content }],
        output: Output.object({ schema: answer }),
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
