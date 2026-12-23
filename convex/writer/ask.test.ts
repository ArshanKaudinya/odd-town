import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { z } from "zod";
import { ask, UsedUpError } from "./ask";

const answers = vi.fn<(address: string) => Response>();
const said = (word: string) => Response.json({ candidates: [{ content: { parts: [{ text: JSON.stringify({ word }) }] }, finishReason: "STOP" }] });
const refused = (status: number, quotaId = "") => Response.json({ error: { code: status, message: "no", status: "NO", details: [{ violations: [{ quotaId }] }] } }, { status });
const askForAWord = () => ask("key", { system: "Say a word.", content: "Now.", answer: z.object({ word: z.string() }) });

beforeEach(() => {
  answers.mockReset();
  vi.stubGlobal("fetch", async (address: string | URL) => answers(String(address)));
  vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

test("a model that is busy or used up hands over to the next one", async () => {
  answers.mockReturnValueOnce(refused(429, "GenerateRequestsPerDay")).mockReturnValueOnce(refused(503)).mockReturnValueOnce(said("cat"));
  expect(await askForAWord()).toEqual({ word: "cat" });
  expect(new Set(answers.mock.calls.map(([address]) => address)).size).toBe(3);
});

test("a model that never answers hands over too", async () => {
  answers.mockImplementationOnce(() => { throw new DOMException("too slow", "TimeoutError"); }).mockReturnValueOnce(said("cat"));
  expect(await askForAWord()).toEqual({ word: "cat" });
});

test("only when every model is used up for the day is there no point in trying again soon", async () => {
  answers.mockImplementation(() => refused(429, "GenerateRequestsPerDay"));
  await expect(askForAWord()).rejects.toBeInstanceOf(UsedUpError);
  answers.mockImplementationOnce(() => refused(503));
  await expect(askForAWord()).rejects.not.toBeInstanceOf(UsedUpError);
});

test("a request that is wrong in itself is not sent to anyone else", async () => {
  answers.mockImplementation(() => refused(400));
  await expect(askForAWord()).rejects.toThrow();
  expect(answers).toHaveBeenCalledTimes(1);
});
