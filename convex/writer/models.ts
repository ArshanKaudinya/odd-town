/** The models on Amazon Bedrock that we ask, what they cost, and who does which job. */
const REGION = "us-east-1";
const HOST = `https://bedrock-mantle.${REGION}.api.aws`;

interface Model { readonly id: string; /** Bedrock answers for some models at another address. */ readonly address: string; /** Dollars for a million tokens, from the AWS price list for the region on 2026-12-25. */ readonly price: { readonly asked: number; readonly answered: number } }
const KIMI: Model = { id: "moonshotai.kimi-k2.5", address: `${HOST}/v1`, price: { asked: 0.6, answered: 3 } };
const MISTRAL: Model = { id: "mistral.mistral-large-3-675b-instruct", address: `${HOST}/v1`, price: { asked: 0.5, answered: 1.5 } };
const QWEN: Model = { id: "qwen.qwen3-235b-a22b-2507", address: `${HOST}/v1`, price: { asked: 0.22, answered: 0.88 } };
const GEMMA: Model = { id: "google.gemma-4-26b-a4b", address: `${HOST}/openai/v1`, price: { asked: 0.13, answered: 0.4 } };

/** Best first. The next one is asked when the one before is busy or its answer makes no sense. The writer and the reviewer both need to see pictures. */
export const LINEUPS = { writer: [KIMI, MISTRAL], judge: [GEMMA, QWEN], talker: [GEMMA, QWEN] } as const satisfies Record<string, readonly Model[]>;
export type Job = keyof typeof LINEUPS;

export interface Tokens { readonly inputTokens: number | undefined; readonly outputTokens: number | undefined }
export const costOf = ({ price }: Model, { inputTokens = 0, outputTokens = 0 }: Tokens) => (inputTokens * price.asked + outputTokens * price.answered) / 1e6;
