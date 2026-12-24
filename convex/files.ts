/** Permanent addresses for finished reels. Storage links expire, so each visit is sent on to a fresh one. */
import { GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { v } from "convex/values";
import { internal } from "./_generated/api";
import type { Doc } from "./_generated/dataModel";
import { env, httpAction, internalQuery } from "./_generated/server";
import { videos } from "./videos";

/** Long enough to outlast a page somebody leaves open. */
const LINK_SECONDS = 24 * 60 * 60;
/** A finished cover never changes, and its link still has half its life left when a browser last uses the answer it kept. */
const COVER_KEPT_SECONDS = LINK_SECONDS / 2;

export const linksTo = ({ _id, videoKey, posterKey }: Doc<"reels">) => {
  const address = `${env.CONVEX_SITE_URL}/reels/${_id}`;
  return {
    video: videoKey ? `${address}/video` : null,
    download: videoKey ? `${address}/download` : null,
    poster: posterKey ? `${address}/poster` : null,
  };
};

export const stored = internalQuery({
  args: { address: v.string() },
  handler: async (ctx, { address }) => {
    const id = ctx.db.normalizeId("reels", address);
    const reel = id && (await ctx.db.get("reels", id));
    return reel ? { title: reel.story?.title ?? "reel", videoKey: reel.videoKey, posterKey: reel.posterKey } : null;
  },
});

export const serveReelFile = httpAction(async (ctx, request) => {
  const [address = "", file = ""] = new URL(request.url).pathname.split("/").slice(2);
  const reel = await ctx.runQuery(internal.files.stored, { address });
  const key = new Map([["video", reel?.videoKey], ["download", reel?.videoKey], ["poster", reel?.posterKey]]).get(file);
  if (!reel || !key) return new Response("There is no such file.", { status: 404 });
  const name = `filename*=UTF-8''${encodeURIComponent(`${reel.title}.mp4`)}`;
  const link = await getSignedUrl(videos.client, new GetObjectCommand({
    Bucket: env.R2_BUCKET, Key: key, ResponseContentDisposition: file === "download" ? `attachment; ${name}` : undefined,
  }), { expiresIn: LINK_SECONDS });
  return new Response(null, { status: 302, headers: { Location: link, "Cache-Control": file === "poster" ? `public, max-age=${COVER_KEPT_SECONDS}` : "no-store" } });
});
