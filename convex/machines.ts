"use node";
/** Rented machines that hold the renderer. */
import { Daytona, type DaytonaV0Client } from "@daytona/sdk";
import type { Sandbox } from "@daytona/sdk/v0";
import { env } from "./_generated/server";

/** Convex stops an action after ten minutes. If that happens midway, Daytona clears the machines away itself. */
const IDLE_MINUTES = 10;
const SESSION = "work";
export const HOME = "/render/job";

export const withMachines = async <T>(work: (client: DaytonaV0Client) => Promise<T>) => {
  const daytona = new Daytona({ apiKey: env.DAYTONA_API_KEY });
  try {
    return await work(daytona.v0);
  } finally {
    await daytona.close();
  }
};

export const withMachine = async <T>(client: DaytonaV0Client, work: (machine: Sandbox) => Promise<T>) => {
  const machine = await client.create({ snapshot: env.RENDER_IMAGE, ephemeral: true, autoStopInterval: IDLE_MINUTES });
  try {
    return await work(machine);
  } finally {
    await machine.delete();
  }
};

/** Runs a command and hands over its output line by line, in order. */
export const runLines = async (machine: Sandbox, command: string, onLine: (line: string) => Promise<void>) => {
  await machine.process.createSession(SESSION);
  const { cmdId } = await machine.process.executeSessionCommand(SESSION, { command: `cd /render && ${command}`, runAsync: true });
  let output = "";
  let errors = "";
  let handled = Promise.resolve();
  await machine.process.getSessionCommandLogs(SESSION, cmdId, (text) => {
    const lines = (output + text).split("\n");
    output = lines.pop()!;
    for (const line of lines) handled = handled.then(() => onLine(line));
    handled.catch(() => {});
  }, (text) => { errors += text; });
  await handled;
  const { exitCode } = await machine.process.getSessionCommand(SESSION, cmdId);
  await machine.process.deleteSession(SESSION);
  if (exitCode !== 0) throw new Error(`"${command.slice(0, 60)}" ended with ${exitCode ?? "no exit code"}: ${errors.slice(-1500)}`);
};

export const twice = async <T>(work: () => Promise<T>) => {
  try {
    return await work();
  } catch (error) {
    console.warn("trying once more after:", error);
    return work();
  }
};
/** Lets every machine finish and clean up before reporting that one of them failed. */
export const all = async <T>(jobs: readonly Promise<T>[]) => {
  const results = await Promise.allSettled(jobs);
  const failure = results.find((result) => result.status === "rejected");
  if (failure) throw failure.reason;
  return results.map((result) => (result as PromiseFulfilledResult<T>).value);
};
