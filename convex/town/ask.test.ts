import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { z } from "zod";
import { ask, UsedUpError } from "./ask";
import { FREE_ACCOUNT, modelSaid } from "./model.fixture";
import { MODELS } from "./models";

const answers = vi.fn<(model: string) => Response>();
const refused = (status: number) => Response.json({ error: { message: "no", type: "no" } }, { status });
const word = z.object({ word: z.string() });
const askForAWord = (account = FREE_ACCOUNT) => ask(account, { system: "Say a word.", content: "Now.", answer: word, until: Date.now() + 60_000, mostTokens: 400 });

beforeEach(() => {
  answers.mockReset();
  vi.stubGlobal("fetch", async (_: unknown, { body }: { body: string }) => answers((JSON.parse(body) as { model: string }).model));
  vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

test("a model that is busy hands over to the next one", async () => {
  answers.mockReturnValueOnce(refused(429)).mockReturnValueOnce(modelSaid({ word: "cat" }));
  expect(await askForAWord()).toEqual({ word: "cat" });
  expect(answers.mock.calls.flat()).toEqual(MODELS.map(({ id }) => id));
});

test("a model that never answers hands over too", async () => {
  answers.mockImplementationOnce(() => { throw new DOMException("too slow", "TimeoutError"); }).mockReturnValueOnce(modelSaid({ word: "cat" }));
  expect(await askForAWord()).toEqual({ word: "cat" });
});

test("a model that is cut off is paid for all it may have written by then", async () => {
  const pay = vi.fn(async () => {});
  vi.useFakeTimers();
  answers.mockImplementationOnce(() => { vi.setSystemTime(Date.now() + 20_000); throw new DOMException("too slow", "TimeoutError"); }).mockReturnValueOnce(modelSaid({ word: "cat" }));
  await askForAWord({ ...FREE_ACCOUNT, pay });
  vi.useRealTimers();
  expect(pay.mock.calls.flat()[0]).toBeCloseTo((400 * MODELS[0]!.price.answered) / 1e6, 6);
});

test("an answer that makes no sense is paid for, and the next model is asked", async () => {
  const pay = vi.fn(async () => {});
  answers.mockReturnValueOnce(modelSaid("not what was asked")).mockReturnValueOnce(modelSaid({ word: "cat" }));
  expect(await askForAWord({ ...FREE_ACCOUNT, pay })).toEqual({ word: "cat" });
  const [first, second] = MODELS.map(({ price }) => (price.asked + price.answered) / 1000);
  expect(pay.mock.calls.flat()).toEqual([expect.closeTo(first!), expect.closeTo(second!)]);
});

test("when the day's money is spent, nobody is asked", async () => {
  await expect(askForAWord({ ...FREE_ACCOUNT, hasMoneyLeft: async () => false })).rejects.toBeInstanceOf(UsedUpError);
  expect(answers).not.toHaveBeenCalled();
});

test("a request that is wrong in itself is not sent to anyone else", async () => {
  answers.mockImplementation(() => refused(400));
  await expect(askForAWord()).rejects.toThrow();
  expect(answers).toHaveBeenCalledTimes(1);
});
