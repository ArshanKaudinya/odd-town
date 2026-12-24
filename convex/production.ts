"use node";
/** The three kinds of work it takes to make a reel. `studio.ts` decides when each is done. */
import { v } from "convex/values";
import type { ChunkProgress } from "../render/src/chunk-progress.ts";
import { layOut, timingOf } from "../render/src/narration.ts";
import { frameCount, type Production } from "../render/src/production.ts";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import { env, internalAction, type ActionCtx } from "./_generated/server";
import { DRAWING_SECONDS, PATIENCE_SECONDS } from "./drawing";
import { all, HOME, runLines, TRANSFER_SECONDS, whileWanted, withMachine, withMachines } from "./machines";
import { isAt, tryFields } from "./tries";
import { videos } from "./videos";
import { narrate } from "./voice";
import { UnreadableError } from "./voice/unreadable";

const JOINING_SECONDS = 240;
const CHECKING_SECONDS = 90;

class GoneError extends Error {}
const fetched = async (key: string) => {
  const response = await fetch(await videos.getUrl(key), { signal: AbortSignal.timeout(TRANSFER_SECONDS * 1000) });
  if (response.status === 404) throw new GoneError(`${key} is gone`);
  if (!response.ok) throw new Error(`reading ${key} answered ${response.status}`);
  return Buffer.from(await response.arrayBuffer());
};

interface NewFile { readonly data: Buffer; readonly type: string; readonly cacheControl?: string }
/** Stores files and reports their names. They are named beforehand, so if anything fails, whatever was stored can be deleted. */
const handOver = async <T>(ctx: ActionCtx, reelId: Id<"reels">, files: readonly NewFile[], report: (keys: string[]) => Promise<T>) => {
  const keys = files.map(() => crypto.randomUUID() as string);
  try {
    await all(files.map(({ data, ...options }, i) => videos.store(ctx, data, { key: keys[i]!, ...options })));
    return await report(keys);
  } catch (error) {
    await ctx.runMutation(internal.kept.handedOverInVain, { reelId, videos: keys });
    throw error;
  }
};

/** What an earlier try worked from. If it is not there any more, the voice is recorded again. */
const productionOf = async ({ production }: NonNullable<Doc<"reels">["recording"]>): Promise<Production | null> => {
  try {
    return JSON.parse((await fetched(production)).toString());
  } catch (error) {
    if (!(error instanceof GoneError)) throw error;
    console.warn("recording again:", error.message);
    return null;
  }
};

export const recordVoice = internalAction({
  args: tryFields,
  handler: async (ctx, attempt) => {
    const { reelId } = attempt;
    const reel = await ctx.runQuery(internal.reels.read, { reelId });
    if (!isAt(reel, attempt, "recording") || !reel.story) return;
    const { story, narrator, recording } = reel;
    const report = (production: Production, files: { production: string; voice: string }) => ctx.runMutation(internal.studio.voiceRecorded, {
      ...attempt, recording: { ...files, image: env.RENDER_IMAGE }, frames: frameCount(production), lineStarts: production.timing.lines.map(({ start }) => start),
    });
    const asFile = (production: Production): NewFile => ({ data: Buffer.from(JSON.stringify(production)), type: "application/json" });

    const kept = recording && (await productionOf(recording));
    if (kept && JSON.stringify(kept.story) === JSON.stringify(story)) return void (await report(kept, recording));
    if (kept) {
      /** A review changed what is seen. What is said is never changed without throwing the recording away. */
      const production = { story, timing: timingOf(story, kept.timing.lines) };
      return void (await handOver(ctx, reelId, [asFile(production)], ([key]) => report(production, { production: key!, voice: recording.voice })));
    }
    try {
      const { timing, voice } = layOut(story, await narrate(story.lines.map(({ text }) => text), narrator, { deepgram: env.DEEPGRAM_API_KEY, assemblyai: env.ASSEMBLYAI_API_KEY }));
      const production = { story, timing };
      await handOver(ctx, reelId, [asFile(production), { data: Buffer.from(voice.buffer), type: "application/octet-stream" }], ([key, voice]) => report(production, { production: key!, voice: voice! }));
    } catch (error) {
      if (!(error instanceof UnreadableError)) throw error;
      console.warn(reelId, error.message);
      await ctx.runMutation(internal.studio.narratorGaveUp, attempt);
    }
  },
});

/** Watches over a whole round of machines at once, because waiting is what an action costs. Every stretch is kept as soon as it is drawn, so a second try only draws the ones that are missing. */
export const drawRound = internalAction({
  args: { ...tryFields, round: v.number() },
  handler: async (ctx, args) => {
    const wanted = await ctx.runQuery(internal.studio.stretchesToDraw, args);
    if (!wanted) return;
    const { style, recording, stretches } = wanted;
    const { reelId } = args;
    const production = await fetched(recording.production);
    const stopping = new AbortController();
    const signal = AbortSignal.any([stopping.signal, AbortSignal.timeout(PATIENCE_SECONDS * 1000)]);
    let dropped = false;
    /** One stretch turned away means that all of them are. */
    const goOnIf = (stillWanted: boolean) => {
      if (stillWanted) return;
      dropped = true;
      stopping.abort(new Error("this reel is no longer wanted"));
      signal.throwIfAborted();
    };
    const show = async (chunkId: Id<"chunks">, { frame, framesDone, preview }: ChunkProgress) => {
      const picture = await ctx.storage.store(new Blob([Buffer.from(preview, "base64")], { type: "image/jpeg" }));
      const shown = await ctx.runMutation(internal.studio.framesDrawn, { chunkId, framesDone, frame, picture }).catch(async (error) => {
        await ctx.runMutation(internal.kept.handedOverInVain, { reelId, pictures: [picture] });
        throw error;
      });
      goOnIf(shown);
    };
    try {
      await withMachines((client) => all(stretches.map(async ({ chunkId, from, frames }) => {
        const files = await withMachine(client, async (machine) => {
          let cover: string | undefined;
          await machine.fs.uploadFile(production, `${HOME}/production.json`, TRANSFER_SECONDS);
          await runLines(machine, `node src/render-chunk.ts ${style} ${HOME}/production.json ${from} ${from + frames} ${HOME}/chunk.mp4`, { seconds: DRAWING_SECONDS, signal, onLine: async (line) => {
            const progress: ChunkProgress = JSON.parse(line);
            cover = progress.cover;
            await show(chunkId, progress);
          } });
          const video: NewFile = { data: await machine.fs.downloadFile(`${HOME}/chunk.mp4`, TRANSFER_SECONDS), type: "video/mp4" };
          return cover ? [video, { data: await machine.fs.downloadFile(cover, TRANSFER_SECONDS), type: "image/jpeg" }] : [video];
        }, recording.image);
        goOnIf(await handOver(ctx, reelId, files, ([video, cover]) => ctx.runMutation(internal.studio.chunkDrawn, { chunkId, video: video!, cover })));
      })));
    } catch (error) {
      if (!dropped) throw error;
    }
  },
});

export const finishReel = internalAction({
  args: tryFields,
  handler: async (ctx, attempt) => {
    const wanted = await ctx.runQuery(internal.studio.piecesOf, attempt);
    if (!wanted) return;
    const { recording, chunks, cover: coverKey } = wanted;
    const [[production, voice, ...pieces], cover] = await Promise.all([all([recording.production, recording.voice, ...chunks].map(fetched)), coverKey && fetched(coverKey)]);
    const joined = await whileWanted(ctx, attempt, "finishing", (signal) => withMachines((client) => withMachine(client, async (machine) => {
      const names = pieces.map((_, i) => `${HOME}/chunk-${i}.mp4`);
      await machine.fs.uploadFiles([
        { source: production!, destination: `${HOME}/production.json` },
        { source: voice!, destination: `${HOME}/voice.pcm` },
        ...pieces.map((piece, i) => ({ source: piece, destination: names[i]! })),
        ...(cover ? [{ source: cover, destination: `${HOME}/cover.jpg` }] : []),
      ], TRANSFER_SECONDS);
      await runLines(machine, `node src/finish-reel.ts ${cover ? `--cover ${HOME}/cover.jpg ` : ""}${HOME}/production.json ${HOME}/voice.pcm ${HOME}/reel.mp4 ${HOME}/poster.jpg ${names.join(" ")}`, { seconds: JOINING_SECONDS, signal });
      await runLines(machine, `node src/check-reel.ts ${HOME}/production.json ${HOME}/reel.mp4`, { seconds: CHECKING_SECONDS, signal, onLine: async (line) => console.log(line) });
      const [video, poster] = await all([machine.fs.downloadFile(`${HOME}/reel.mp4`, TRANSFER_SECONDS), machine.fs.downloadFile(`${HOME}/poster.jpg`, TRANSFER_SECONDS)]);
      return { video: video!, poster: poster! };
    }, recording.image)));
    if (!joined) return;
    const { video, poster } = joined;
    const cacheControl = "public, max-age=31536000, immutable";
    await handOver(ctx, attempt.reelId, [{ data: video, type: "video/mp4", cacheControl }, { data: poster, type: "image/jpeg", cacheControl }], ([videoKey, posterKey]) =>
      ctx.runMutation(internal.studio.finished, { ...attempt, videoKey: videoKey!, posterKey: posterKey! }));
  },
});
