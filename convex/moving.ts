"use node";
/** Lets machines fetch and store files themselves. Convex only hands out the links, because everything it sends counts towards its monthly traffic. */
import type { Sandbox } from "@daytona/sdk/v0";
import type { Move, StoredAs } from "../render/src/storage.ts";
import type { ActionCtx } from "./_generated/server";
import { all, HOME, runLines, TRANSFER_SECONDS } from "./machines";
import { videos } from "./videos";

interface Placed { readonly key: string; readonly file: string }

/** The list goes there as a file, because commands end up in error messages. */
const moveFiles = async (machine: Sandbox, moves: readonly Move[]) => {
  const list = `${HOME}/moves.json`;
  await machine.fs.uploadFile(Buffer.from(JSON.stringify(moves)), list, TRANSFER_SECONDS);
  await runLines(machine, `node src/move-files.ts ${list}`, { seconds: TRANSFER_SECONDS });
};

export const fetchOnto = async (machine: Sandbox, files: readonly Placed[]) =>
  moveFiles(machine, await all(files.map(async ({ key, file }) => ({ file, link: await videos.getUrl(key) }))));

export const storeFrom = async (ctx: ActionCtx, machine: Sandbox, files: readonly (Placed & StoredAs)[]) => {
  await moveFiles(machine, await all(files.map(async ({ key, file, ...storedAs }) => ({ file, link: (await videos.generateUploadUrl(key)).url, storedAs }))));
  await all(files.map(({ key }) => videos.syncMetadata(ctx, key)));
};
