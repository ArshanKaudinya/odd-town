/** Moves files between this machine and storage, through links that each allow one thing with one file for a short while. */
import { readFile, writeFile } from "node:fs/promises";
import { basename } from "node:path";
import { setTimeout as pause } from "node:timers/promises";

/** How storage hands a file out again. */
export interface StoredAs { readonly type: string; readonly cacheControl?: string }
/** Goes to storage if it says how it is stored, and comes from there otherwise. */
export interface Move { readonly file: string; readonly link: string; readonly storedAs?: StoredAs }

const TRIES = 3;
const PAUSE_MS = 1000;
const TRY_MS = 25_000;

class RefusedError extends Error {}
const isPassing = (status: number) => status >= 500 || status === 408 || status === 429;

const send = async (file: string, { type, cacheControl }: StoredAs): Promise<RequestInit> => ({
  method: "PUT", body: await readFile(file), headers: { "Content-Type": type, ...(cacheControl && { "Cache-Control": cacheControl }) },
});
const attempt = async ({ file, link, storedAs }: Move) => {
  const response = await fetch(link, { ...(storedAs && (await send(file, storedAs))), signal: AbortSignal.timeout(TRY_MS) });
  if (!response.ok) throw new (isPassing(response.status) ? Error : RefusedError)(`storage answered ${response.status} for ${basename(file)}`);
  if (!storedAs) await writeFile(file, Buffer.from(await response.arrayBuffer()));
};

/** The links are as good as keys while they last, so no message may contain one. */
export const move = async (file: Move, pauseMs = PAUSE_MS) => {
  for (let tries = 1; ; tries++) {
    try {
      return await attempt(file);
    } catch (error) {
      if (error instanceof RefusedError || tries === TRIES) throw error;
      await pause(pauseMs * tries);
    }
  }
};
