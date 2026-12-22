"use node";
/** The three kinds of work it takes to make a reel. `studio.ts` decides when each is done. */
import { NonRetryableError } from "@convex-dev/workpool";
import { v } from "convex/values";
import type { ChunkProgress } from "../render/src/chunk-progress.ts";
import { layOut } from "../render/src/narration.ts";
import { frameCount } from "../render/src/production.ts";
import { internal } from "./_generated/api";
import { env, internalAction } from "./_generated/server";
import { all, HOME, runLines, withMachine, withMachines } from "./machines";
import { videos } from "./videos";
import { narrate } from "./voice";

const fetched = async (key: string) => {
  const response = await fetch(await videos.getUrl(key));
  if (!response.ok) throw new Error(`reading ${key} answered ${response.status}`);
  return Buffer.from(await response.arrayBuffer());
};

export const recordVoice = internalAction({
  args: { reelId: v.id("reels") },
  handler: async (ctx, { reelId }) => {
    const reel = await ctx.runQuery(internal.reels.read, { reelId });
    if (!reel?.story) throw new Error("this reel has no story");
    const { story, narrator } = reel;
    const spoken = await narrate(story.lines.map(({ text }) => text), narrator, { deepgram: env.DEEPGRAM_API_KEY, assemblyai: env.ASSEMBLYAI_API_KEY });
    const { timing, voice } = layOut(story, spoken);
    const production = { story, timing };
    const [productionKey, voiceKey] = await all([
      videos.store(ctx, Buffer.from(JSON.stringify(production)), { type: "application/json" }),
      videos.store(ctx, Buffer.from(voice.buffer), { type: "application/octet-stream" }),
    ]);
    await ctx.runMutation(internal.studio.voiceRecorded, {
      reelId, recording: { production: productionKey!, voice: voiceKey! }, frames: frameCount(production), lineStarts: timing.lines.map(({ start }) => start),
    });
  },
});

export const drawChunk = internalAction({
  args: { chunkId: v.id("chunks") },
  handler: async (ctx, { chunkId }) => {
    const wanted = await ctx.runQuery(internal.studio.chunkToDraw, { chunkId });
    if (!wanted) return;
    const { from, to, style } = wanted;
    const production = await fetched(wanted.production);
    const drawn = await withMachines((client) => withMachine(client, async (machine) => {
      await machine.fs.uploadFile(production, `${HOME}/production.json`);
      await runLines(machine, `node src/render-chunk.ts ${style} ${HOME}/production.json ${from} ${to} ${HOME}/chunk.mp4`, async (line) => {
        const { frame, framesDone, preview }: ChunkProgress = JSON.parse(line);
        const picture = await ctx.storage.store(new Blob([Buffer.from(preview, "base64")], { type: "image/jpeg" }));
        if (!(await ctx.runMutation(internal.studio.framesDrawn, { chunkId, framesDone, frame, picture }))) throw new NonRetryableError("this stretch is no longer wanted");
      });
      return machine.fs.downloadFile(`${HOME}/chunk.mp4`);
    }));
    await ctx.runMutation(internal.studio.chunkDrawn, { chunkId, video: await videos.store(ctx, drawn, { type: "video/mp4" }) });
  },
});

export const finishReel = internalAction({
  args: { reelId: v.id("reels") },
  handler: async (ctx, { reelId }) => {
    const { recording, chunks } = await ctx.runQuery(internal.studio.piecesOf, { reelId });
    const [production, voice, ...pieces] = await all([recording.production, recording.voice, ...chunks].map(fetched));
    const { video, poster } = await withMachines((client) => withMachine(client, async (machine) => {
      const names = pieces.map((_, i) => `${HOME}/chunk-${i}.mp4`);
      await machine.fs.uploadFiles([
        { source: production!, destination: `${HOME}/production.json` },
        { source: voice!, destination: `${HOME}/voice.pcm` },
        ...pieces.map((piece, i) => ({ source: piece, destination: names[i]! })),
      ]);
      await runLines(machine, `node src/finish-reel.ts ${HOME}/production.json ${HOME}/voice.pcm ${HOME}/reel.mp4 ${HOME}/poster.jpg ${names.join(" ")}`, async () => {});
      await runLines(machine, `node src/check-reel.ts ${HOME}/production.json ${HOME}/reel.mp4`, async (line) => console.log(line));
      const [video, poster] = await all([machine.fs.downloadFile(`${HOME}/reel.mp4`), machine.fs.downloadFile(`${HOME}/poster.jpg`)]);
      return { video: video!, poster: poster! };
    }));
    const cacheControl = "public, max-age=31536000, immutable";
    const [videoKey, posterKey] = await all([videos.store(ctx, video, { type: "video/mp4", cacheControl }), videos.store(ctx, poster, { type: "image/jpeg", cacheControl })]);
    await ctx.runMutation(internal.studio.finished, { reelId, videoKey: videoKey!, posterKey: posterKey! });
  },
});
