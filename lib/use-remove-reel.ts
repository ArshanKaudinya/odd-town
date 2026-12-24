"use client";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { unsavedScript } from "./unsaved-script";

/** Deletes a reel for good, with whatever this tab still remembers of it. */
export const useRemoveReel = () => {
  const remove = useMutation(api.reels.remove);
  return async (visitor: string, reelId: Id<"reels">) => {
    await remove({ visitor, reelId });
    unsavedScript.forget(reelId);
  };
};
