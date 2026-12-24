import type { Sandbox } from "@daytona/sdk/v0";
import { afterEach, expect, test, vi } from "vitest";
import { all, runLines, withMachine } from "./machines";

vi.mock("@daytona/sdk", () => ({ Daytona: class {} }));
afterEach(() => vi.useRealTimers());

interface Behaviour { readonly says?: readonly string[]; readonly complains?: string; readonly exitCode?: number; readonly hangs?: boolean; readonly deleting?: () => Promise<void> }
/** Prints what it is told to, in the pieces it is told to, and then ends or hangs. */
const fakeMachine = ({ says = [], complains = "", exitCode = 0, hangs = false, deleting = async () => {} }: Behaviour = {}) => {
  const machine = {
    delete: vi.fn(deleting),
    process: {
      createSession: vi.fn(async () => {}),
      executeSessionCommand: vi.fn(async () => ({ cmdId: "command" })),
      getSessionCommandLogs: vi.fn(async (_session: string, _command: string, onOutput: (text: string) => void, onError: (text: string) => void) => {
        for (const text of says) onOutput(text);
        onError(complains);
        if (hangs) await new Promise(() => {});
      }),
      getSessionCommand: vi.fn(async () => ({ exitCode })),
      deleteSession: vi.fn(async () => {}),
    },
  };
  return machine as typeof machine & Sandbox;
};
const renting = (machine: Sandbox) => ({ create: vi.fn(async () => machine) });

test("lines arrive whole and in order, however the output is cut up", async () => {
  const lines: string[] = [];
  await runLines(fakeMachine({ says: ["on", "e\ntwo\nth", "ree\n"] }), "draw", { seconds: 5, onLine: async (line) => {
    await new Promise((resolve) => setTimeout(resolve, line === "one" ? 5 : 0));
    lines.push(line);
  } });
  expect(lines).toEqual(["one", "two", "three"]);
});

test("a refused line ends the wait at once, and the machine goes", async () => {
  const machine = fakeMachine({ says: ["one\ntwo\nthree\n"], hangs: true });
  const seen: string[] = [];
  const work = withMachine(renting(machine), (rented) => runLines(rented, "draw", { seconds: 60, onLine: async (line) => {
    seen.push(line);
    throw new Error("no longer wanted");
  } }));
  await expect(work).rejects.toThrow("no longer wanted");
  expect(seen).toEqual(["one"]);
  expect(machine.delete).toHaveBeenCalledOnce();
});

test("a command that never ends is given up on, and so is one whose work is called off", async () => {
  vi.useFakeTimers();
  const hanging = expect(runLines(fakeMachine({ hangs: true }), "draw", { seconds: 90 })).rejects.toThrow('"draw" took longer than 90 seconds');
  await vi.advanceTimersByTimeAsync(90_000);
  await hanging;
  const calling = new AbortController();
  const calledOff = expect(runLines(fakeMachine({ hangs: true }), "draw", { seconds: 90, signal: calling.signal })).rejects.toThrow("called off");
  calling.abort(new Error("called off"));
  await calledOff;
  const untouched = fakeMachine();
  await expect(runLines(untouched, "draw", { seconds: 90, signal: calling.signal })).rejects.toThrow("called off");
  expect(untouched.process.createSession).not.toHaveBeenCalled();
  expect(vi.getTimerCount()).toBe(0);
});

test("a command that fails says why", async () => {
  await expect(runLines(fakeMachine({ exitCode: 1, complains: "no such style" }), "draw", { seconds: 5 })).rejects.toThrow(/ended with 1: no such style/);
});

test("a machine that cannot be sent back hides neither the result nor the reason it failed", async () => {
  const complaint = vi.spyOn(console, "error").mockImplementation(() => {});
  const stuck = () => fakeMachine({ deleting: async () => { throw new Error("not deleted"); } });
  expect(await withMachine(renting(stuck()), async () => "a reel")).toBe("a reel");
  await expect(withMachine(renting(stuck()), async () => { throw new Error("the real reason"); })).rejects.toThrow("the real reason");
  expect(complaint).toHaveBeenCalledTimes(2);
});

test("one failure waits for the others to finish", async () => {
  let finished = false;
  const slow = new Promise<void>((resolve) => setTimeout(() => { finished = true; resolve(); }, 10));
  await expect(all([Promise.reject(new Error("first")), slow])).rejects.toThrow("first");
  expect(finished).toBe(true);
});
