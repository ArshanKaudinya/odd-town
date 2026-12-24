/** What a reel in the making has so far: its recorded voice, the stretches that are drawn, and small pictures of them. */
import { v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import { internalMutation, type MutationCtx, type QueryCtx } from "./_generated/server";
import { videos } from "./videos";

/** More than the longest script gives in the slowest style. `drawing.test.ts` checks both. */
export const CHUNKS_AT_MOST = 64;
export const PREVIEWS_AT_MOST = 200;

export const chunksOf = (ctx: QueryCtx, reelId: Id<"reels">) =>
  ctx.db.query("chunks").withIndex("by_reel_and_index", (q) => q.eq("reelId", reelId)).take(CHUNKS_AT_MOST);
export const previewsOf = (ctx: QueryCtx, reelId: Id<"reels">) =>
  ctx.db.query("previews").withIndex("by_reel_and_frame", (q) => q.eq("reelId", reelId)).take(PREVIEWS_AT_MOST);

/** A picture may be gone already, when a report was refused and its sender never heard. */
export const discardPictures = async (ctx: MutationCtx, pictures: readonly Id<"_storage">[] = []) => {
  for (const picture of pictures) if (await ctx.db.system.get("_storage", picture)) await ctx.storage.delete(picture);
};
export const discardVideos = async (ctx: MutationCtx, keys: readonly (string | undefined)[]) => {
  for (const key of keys) if (key) await videos.deleteObject(ctx, key);
};

export const discardStretches = async (ctx: MutationCtx, reelId: Id<"reels">) => {
  for (const { _id, video, cover } of await chunksOf(ctx, reelId)) {
    await ctx.db.delete("chunks", _id);
    await discardVideos(ctx, [video, cover]);
  }
  for (const { _id, picture } of await previewsOf(ctx, reelId)) {
    await ctx.db.delete("previews", _id);
    await discardPictures(ctx, [picture]);
  }
};
/** What a reel remembers of its work once `discardWork` has thrown it away. */
export const WITHOUT_WORK = { recording: undefined, frames: undefined, lineStarts: undefined, resumed: undefined };
export const discardWork = async (ctx: MutationCtx, { _id, recording }: Doc<"reels">) => {
  await discardStretches(ctx, _id);
  await discardVideos(ctx, [recording?.production, recording?.voice]);
};

/** Gives every stretch that is not drawn yet a new id, so that a machine still drawing the old one is turned away. */
export const withdrawUndrawn = async (ctx: MutationCtx, reelId: Id<"reels">) => {
  for (const { _id, index, from, frames, video } of await chunksOf(ctx, reelId)) {
    if (video) continue;
    await ctx.db.delete("chunks", _id);
    await ctx.db.insert("chunks", { reelId, index, from, frames, framesDone: 0 });
  }
};

/** Deletes files that were stored for a reel but never became part of it. Asking first matters: a report can arrive although its sender was told it failed. */
export const discardUnused = async (ctx: MutationCtx, reelId: Id<"reels">, { videos: keys = [], pictures = [] }: { videos?: readonly string[]; pictures?: readonly Id<"_storage">[] }) => {
  const reel = await ctx.db.get("reels", reelId);
  const used = new Set<string | undefined>([
    reel?.recording?.production, reel?.recording?.voice, reel?.videoKey, reel?.posterKey, ...(reel?.testPictures ?? []),
    ...(await chunksOf(ctx, reelId)).flatMap(({ video, cover }) => [video, cover]), ...(await previewsOf(ctx, reelId)).map(({ picture }) => picture),
  ]);
  await discardVideos(ctx, keys.filter((key) => !used.has(key)));
  await discardPictures(ctx, pictures.filter((picture) => !used.has(picture)));
};
export const handedOverInVain = internalMutation({
  args: { reelId: v.id("reels"), videos: v.optional(v.array(v.string())), pictures: v.optional(v.array(v.id("_storage"))) },
  handler: (ctx, { reelId, ...files }) => discardUnused(ctx, reelId, files),
});
