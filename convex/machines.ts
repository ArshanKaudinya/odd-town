"use node";
/** Rented machines that hold the renderer. */
import { Daytona, type DaytonaV0Client } from "@daytona/sdk";
import type { Sandbox } from "@daytona/sdk/v0";
import { internal } from "./_generated/api";
import { env, type ActionCtx } from "./_generated/server";
import { PATIENCE_SECONDS } from "./drawing";
import type { Stage, Try } from "./tries";

/** Convex stops an action after ten minutes. If that happens midway, Daytona clears the machines away itself. */
const IDLE_MINUTES = 10;
const RENTING_SECONDS = 60;
const RETURNING_SECONDS = 30;
/** For moving one file to or from a machine, or one of its commands being accepted. */
export const TRANSFER_SECONDS = 60;
const SESSION = "work";
export const HOME = "/render/job";

/** Clearing up may fail without hurting anybody, so it never hides how the work itself went. */
const tidily = async (what: string, clearUp: () => Promise<unknown>) => {
  try {
    await clearUp();
  } catch (error) {
    console.error(`${what} was not cleared up:`, error);
  }
};

export const withMachines = async <T>(work: (client: DaytonaV0Client) => Promise<T>) => {
  const daytona = new Daytona({ apiKey: env.DAYTONA_API_KEY });
  try {
    return await work(daytona.v0);
  } finally {
    await tidily("the connection to Daytona", () => daytona.close());
  }
};

/** Waits until the machine is really gone, because the next round needs its place. A reel that is under way stays with the image it was begun on. */
export const withMachine = async <T>(client: Pick<DaytonaV0Client, "create">, work: (machine: Sandbox) => Promise<T>, image = env.RENDER_IMAGE) => {
  const machine = await client.create({ snapshot: image, ephemeral: true, autoStopInterval: IDLE_MINUTES }, { timeout: RENTING_SECONDS });
  try {
    return await work(machine);
  } finally {
    await tidily("a machine", () => machine.delete(RETURNING_SECONDS, true));
  }
};

/** Waits for some work until told to stop. The work itself cannot be stopped, so whatever comes of it after that is ignored. */
const unlessStopped = <T>(signal: AbortSignal, work: () => Promise<T>) => new Promise<T>((resolve, reject) => {
  const stop = () => reject(signal.reason);
  if (signal.aborted) return stop();
  signal.addEventListener("abort", stop, { once: true });
  work().then(resolve, reject).finally(() => signal.removeEventListener("abort", stop));
});

interface Command {
  /** After this long, something must be wrong. */
  readonly seconds: number;
  /** For giving up earlier, for instance because the reel is gone. */
  readonly signal?: AbortSignal;
  /** Gets the output line by line, in order. A line it refuses ends the wait at once. */
  readonly onLine?: (line: string) => Promise<void>;
}
export const runLines = async ({ process }: Pick<Sandbox, "process">, command: string, { seconds, signal, onLine = async () => {} }: Command) => {
  const name = `"${command.slice(0, 60)}"`;
  const stopping = new AbortController();
  const stopped = signal ? AbortSignal.any([signal, stopping.signal]) : stopping.signal;
  const clock = setTimeout(() => stopping.abort(new Error(`${name} took longer than ${Math.round(seconds)} seconds`)), seconds * 1000);
  const wait = <T>(work: () => Promise<T>) => unlessStopped(stopped, work);
  try {
    await wait(() => process.createSession(SESSION));
    const { cmdId } = await wait(() => process.executeSessionCommand(SESSION, { command: `cd /render && ${command}`, runAsync: true }));
    let output = "";
    let errors = "";
    let handled = Promise.resolve();
    const handle = async (line: string) => { if (!stopped.aborted) await onLine(line); };
    await wait(() => process.getSessionCommandLogs(SESSION, cmdId, (text) => {
      const lines = (output + text).split("\n");
      output = lines.pop()!;
      for (const line of lines) handled = handled.then(() => handle(line));
      handled.catch((error) => stopping.abort(error));
    }, (text) => { errors += text; }));
    await wait(() => handled);
    const { exitCode } = await wait(() => process.getSessionCommand(SESSION, cmdId));
    if (exitCode !== 0) throw new Error(`${name} ended with ${exitCode ?? "no exit code"}: ${errors.slice(-1500)}`);
    await wait(() => process.deleteSession(SESSION));
  } finally {
    clearTimeout(clock);
  }
};

const LOOK_EVERY_MS = 15_000;
/** Works for as long as a reel is waiting for it, and gives null once nobody is. The signal also says when to give up. */
export const whileWanted = async <T>(ctx: ActionCtx, attempt: Try, stage: Stage, work: (signal: AbortSignal) => Promise<T>) => {
  const dropping = new AbortController();
  const look = async () => {
    /** Not getting an answer is no reason to stop. */
    const wanted = await ctx.runQuery(internal.tries.isWanted, { ...attempt, stage }).catch(() => true);
    if (!wanted) dropping.abort(new Error("this reel is no longer wanted"));
  };
  const looking = setInterval(look, LOOK_EVERY_MS);
  try {
    return await work(AbortSignal.any([dropping.signal, AbortSignal.timeout(PATIENCE_SECONDS * 1000)]));
  } catch (error) {
    if (dropping.signal.aborted) return null;
    throw error;
  } finally {
    clearInterval(looking);
  }
};

/** Lets every job finish and clean up before reporting that one of them failed. */
export const all = async <T>(jobs: readonly Promise<T>[]) => {
  const results = await Promise.allSettled(jobs);
  const failure = results.find((result) => result.status === "rejected");
  if (failure) throw failure.reason;
  return results.map((result) => (result as PromiseFulfilledResult<T>).value);
};
