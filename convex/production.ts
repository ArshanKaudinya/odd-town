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
import { fetchOnto, storeFrom } from "./moving";
import { isAt, tryFields } from "./tries";
import { videos } from "./videos";
import { narrate } from "./voice";
import { UnreadableError } from "./voice/unreadable";

const JOINING_SECONDS = 240;
const CHECKING_SECONDS = 90;

/** Does work that stores this many files, under names it is given. If anything fails, whatever was stored is deleted. */
const withNewFiles = async <T>(ctx: ActionCtx, reelId: Id<"reels">, count: number, work: (keys: string[]) => Promise<T>) => {
  const keys = Array.from({ length: count }, () => crypto.randomUUID() as string);
  try {
    return await work(keys);
  } catch (error) {
    await ctx.runMutation(internal.kept.handedOverInVain, { reelId, videos: keys });
    throw error;
  }
};

/** What an earlier try worked from. If it is not there any more, the voice is recorded again. */
const productionOf = async ({ production }: NonNullable<Doc<"reels">["recording"]>): Promise<Production | null> => {
  const response = await fetch(await videos.getUrl(production), { signal: AbortSignal.timeout(TRANSFER_SECONDS * 1000) });
  if (response.ok) return response.json();
  if (response.status !== 404) throw new Error(`reading ${production} answered ${response.status}`);
  console.warn(`recording again: ${production} is gone`);
  return null;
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
    const store = (production: Production, key: string) => videos.store(ctx, Buffer.from(JSON.stringify(production)), { key, type: "application/json" });

    const kept = recording && (await productionOf(recording));
    if (kept && JSON.stringify(kept.story) === JSON.stringify(story)) return void (await report(kept, recording));
    if (kept) {
      /** A review changed what is seen. What is said is never changed without throwing the recording away. */
      const production = { story, timing: timingOf(story, kept.timing.lines) };
      return withNewFiles(ctx, reelId, 1, async ([key]) => {
        await store(production, key!);
        await report(production, { production: key!, voice: recording.voice });
      });
    }
    try {
      const { timing, voice } = layOut(story, await narrate(story.lines.map(({ text }) => text), narrator, { deepgram: env.DEEPGRAM_API_KEY, assemblyai: env.ASSEMBLYAI_API_KEY }));
      const production = { story, timing };
      await withNewFiles(ctx, reelId, 2, async ([key, voiceKey]) => {
        await all([store(production, key!), videos.store(ctx, Buffer.from(voice.buffer), { key: voiceKey!, type: "application/octet-stream" })]);
        await report(production, { production: key!, voice: voiceKey! });
      });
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
        goOnIf(await withNewFiles(ctx, reelId, 2, async ([video, coverKey]) => {
          const hasCover = await withMachine(client, async (machine) => {
            let cover: string | undefined;
            await fetchOnto(machine, [{ key: recording.production, file: `${HOME}/production.json` }]);
            await runLines(machine, `node src/render-chunk.ts ${style} ${HOME}/production.json ${from} ${from + frames} ${HOME}/chunk.mp4`, { seconds: DRAWING_SECONDS, signal, onLine: async (line) => {
              const progress: ChunkProgress = JSON.parse(line);
              cover = progress.cover;
              await show(chunkId, progress);
            } });
            await storeFrom(ctx, machine, [{ key: video!, file: `${HOME}/chunk.mp4`, type: "video/mp4" }, ...(cover ? [{ key: coverKey!, file: cover, type: "image/jpeg" }] : [])]);
            return cover !== undefined;
          }, recording.image);
          return ctx.runMutation(internal.studio.chunkDrawn, { chunkId, video: video!, cover: hasCover ? coverKey : undefined });
        }));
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
    const { recording, chunks, cover } = wanted;
    const pieces = chunks.map((key, i) => ({ key, file: `${HOME}/chunk-${i}.mp4` }));
    const cacheControl = "public, max-age=31536000, immutable";
    await whileWanted(ctx, attempt, "finishing", (signal) => withNewFiles(ctx, attempt.reelId, 2, async ([videoKey, posterKey]) => {
      await withMachines((client) => withMachine(client, async (machine) => {
        await fetchOnto(machine, [
          { key: recording.production, file: `${HOME}/production.json` },
          { key: recording.voice, file: `${HOME}/voice.pcm` },
          ...pieces,
          ...(cover ? [{ key: cover, file: `${HOME}/cover.jpg` }] : []),
        ]);
        await runLines(machine, `node src/finish-reel.ts ${cover ? `--cover ${HOME}/cover.jpg ` : ""}${HOME}/production.json ${HOME}/voice.pcm ${HOME}/reel.mp4 ${HOME}/poster.jpg ${pieces.map(({ file }) => file).join(" ")}`, { seconds: JOINING_SECONDS, signal });
        await runLines(machine, `node src/check-reel.ts ${HOME}/production.json ${HOME}/reel.mp4`, { seconds: CHECKING_SECONDS, signal, onLine: async (line) => console.log(line) });
        await storeFrom(ctx, machine, [
          { key: videoKey!, file: `${HOME}/reel.mp4`, type: "video/mp4", cacheControl },
          { key: posterKey!, file: `${HOME}/poster.jpg`, type: "image/jpeg", cacheControl },
        ]);
      }, recording.image));
      await ctx.runMutation(internal.studio.finished, { ...attempt, videoKey: videoKey!, posterKey: posterKey! });
    }));
  },
});
