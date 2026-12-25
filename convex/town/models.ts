/** The models on Amazon Bedrock that we ask, and what they cost. */
const REGION = "us-east-1";
const HOST = `https://bedrock-mantle.${REGION}.api.aws`;

interface Model { readonly id: string; /** Bedrock answers for some models at another address. */ readonly address: string; /** Dollars for a million tokens, from the AWS price list for the region on 2026-12-25. */ readonly price: { readonly asked: number; readonly answered: number } }
const QWEN: Model = { id: "qwen.qwen3-235b-a22b-2507", address: `${HOST}/v1`, price: { asked: 0.22, answered: 0.88 } };
const GEMMA: Model = { id: "google.gemma-4-26b-a4b", address: `${HOST}/openai/v1`, price: { asked: 0.13, answered: 0.4 } };

/** Best first. The next one is asked when the one before is busy or its answer makes no sense. */
export const MODELS: readonly Model[] = [GEMMA, QWEN];

export interface Tokens { readonly inputTokens: number | undefined; readonly outputTokens: number | undefined }
export const costOf = ({ price }: Model, { inputTokens = 0, outputTokens = 0 }: Tokens) => (inputTokens * price.asked + outputTokens * price.answered) / 1e6;
