"use node";
import { Daytona, type DaytonaV0Client } from "@daytona/sdk";
import type { Sandbox } from "@daytona/sdk/v0";
import { v } from "convex/values";
import type { ChunkProgress } from "../render/src/chunk-progress.ts";
import { layOut } from "../render/src/narration.ts";
import { frameCount } from "../render/src/production.ts";
import { internal } from "./_generated/api";
import { env, internalAction } from "./_generated/server";
import { videos } from "./videos";
import { narrate } from "./voice";

/** Daytona's starting plan allows 10 CPUs and 10 GiB at once. Eight leaves room for a machine that is still being deleted. */
const MACHINES = 8;
/** Convex stops an action after ten minutes. If that happens mid-reel, Daytona clears the machines away itself. */
const IDLE_MINUTES = 10;
const HOME = "/render/job";
const SESSION = "work";

const withMachine = async <T>(client: DaytonaV0Client, work: (machine: Sandbox) => Promise<T>) => {
  const machine = await client.create({ snapshot: env.RENDER_IMAGE, ephemeral: true, autoStopInterval: IDLE_MINUTES });
  try {
    return await work(machine);
  } finally {
    await machine.delete();
  }
};

/** Runs a command and hands over its output line by line, in order. */
const runLines = async (machine: Sandbox, command: string, onLine: (line: string) => Promise<void>) => {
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

const twice = async <T>(work: () => Promise<T>) => {
  try {
    return await work();
  } catch (error) {
    console.warn("trying once more after:", error);
    return work();
  }
};
/** Lets every machine finish and clean up before reporting that one of them failed. */
const all = async <T>(jobs: readonly Promise<T>[]) => {
  const results = await Promise.allSettled(jobs);
  const failure = results.find((result) => result.status === "rejected");
  if (failure) throw failure.reason;
  return results.map((result) => (result as PromiseFulfilledResult<T>).value);
};

export const produceReel = internalAction({
  args: { reelId: v.id("reels") },
  handler: async (ctx, { reelId }) => {
    const reel = await ctx.runQuery(internal.reels.read, { reelId });
    if (!reel?.story) throw new Error("this reel has no story");
    const { story, style, narrator } = reel;

    await ctx.runMutation(internal.reels.advance, { reelId, stage: "recording" });
    const spoken = await narrate(story.lines.map(({ text }) => text), narrator, { deepgram: env.DEEPGRAM_API_KEY, assemblyai: env.ASSEMBLYAI_API_KEY });
    const { timing, voice } = layOut(story, spoken);
    const production = { story, timing };
    const productionJson = Buffer.from(JSON.stringify(production));

    const frames = frameCount(production);
    const bounds = Array.from({ length: MACHINES + 1 }, (_, i) => Math.round((i * frames) / MACHINES));
    const shares = bounds.slice(1).map((to, i) => ({ from: bounds[i]!, to }));
    await ctx.runMutation(internal.reels.startDrawing, { reelId, chunkFrames: shares.map(({ from, to }) => to - from), lineStarts: timing.lines.map(({ start }) => start) });

    const daytona = new Daytona({ apiKey: env.DAYTONA_API_KEY });
    try {
      const chunks = await all(shares.map(({ from, to }, chunk) => twice(() => withMachine(daytona.v0, async (machine) => {
        await machine.fs.uploadFile(productionJson, `${HOME}/production.json`);
        await runLines(machine, `node src/render-chunk.ts ${style} ${HOME}/production.json ${from} ${to} ${HOME}/chunk.mp4`, async (line) => {
          const { frame, framesDone, preview }: ChunkProgress = JSON.parse(line);
          const picture = await ctx.storage.store(new Blob([Buffer.from(preview, "base64")], { type: "image/jpeg" }));
          await ctx.runMutation(internal.reels.framesDrawn, { reelId, chunk, framesDone, frame, picture });
        });
        return machine.fs.downloadFile(`${HOME}/chunk.mp4`);
      }))));

      await ctx.runMutation(internal.reels.advance, { reelId, stage: "finishing" });
      const { video, poster } = await twice(() => withMachine(daytona.v0, async (machine) => {
        const names = chunks.map((_, i) => `${HOME}/chunk-${i}.mp4`);
        await machine.fs.uploadFiles([
          { source: productionJson, destination: `${HOME}/production.json` },
          { source: Buffer.from(voice.buffer), destination: `${HOME}/voice.pcm` },
          ...chunks.map((chunk, i) => ({ source: chunk, destination: names[i]! })),
        ]);
        await runLines(machine, `node src/finish-reel.ts ${HOME}/production.json ${HOME}/voice.pcm ${HOME}/reel.mp4 ${HOME}/poster.jpg ${names.join(" ")}`, async () => {});
        await runLines(machine, `node src/check-reel.ts ${HOME}/production.json ${HOME}/reel.mp4`, async (line) => console.log(line));
        const [video, poster] = await all([machine.fs.downloadFile(`${HOME}/reel.mp4`), machine.fs.downloadFile(`${HOME}/poster.jpg`)]);
        return { video: video!, poster: poster! };
      }));
      const [videoKey, posterKey] = await all([
        videos.store(ctx, video, { type: "video/mp4", cacheControl: "public, max-age=31536000, immutable" }),
        videos.store(ctx, poster, { type: "image/jpeg", cacheControl: "public, max-age=31536000, immutable" }),
      ]);
      await ctx.runMutation(internal.reels.finished, { reelId, videoKey: videoKey!, posterKey: posterKey! });
    } finally {
      await daytona.close();
    }
  },
});
