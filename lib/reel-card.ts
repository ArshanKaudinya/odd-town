import { fetchQuery } from "convex/nextjs";
import type { FunctionReturnType } from "convex/server";
import { setTimeout as pause } from "node:timers/promises";
import { cache } from "react";
import { api } from "@/convex/_generated/api";

export type ReelCard = NonNullable<FunctionReturnType<typeof api.reels.card>>;

/** A page or a link preview is better off without its reel than late. */
const PATIENCE_MS = 1500;

/** What anyone may know about a reel, looked up once for the page and its link preview. Null when there is no such reel, undefined when nobody answered in time. */
export const reelCard = cache(async (address: string): Promise<ReelCard | null | undefined> => {
  try {
    return await Promise.race([fetchQuery(api.reels.card, { address }), pause(PATIENCE_MS, undefined, { ref: false })]);
  } catch (error) {
    console.error("could not look up a reel for its first view:", error);
    return undefined;
  }
});
