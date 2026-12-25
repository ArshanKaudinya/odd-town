import type { Account } from "./ask";

/** What Bedrock sends back when a model has answered. */
export const modelSaid = (answer: unknown) => Response.json({ id: "1", object: "chat.completion", created: 1, model: "stand-in", choices: [{ index: 0, message: { role: "assistant", content: typeof answer === "string" ? answer : JSON.stringify(answer) }, finish_reason: "stop" }], usage: { prompt_tokens: 1000, completion_tokens: 1000, total_tokens: 2000 } });
export const FREE_ACCOUNT: Account = { apiKey: "key", hasMoneyLeft: async () => true, pay: async () => {} };
