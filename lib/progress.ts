"use client";
import type { FunctionReturnType } from "convex/server";
import { api } from "@/convex/_generated/api";
import type { ReelSummary } from "./my-reels";
import { framesDrawn } from "./storyboard";
import { useQueryOr } from "./use-query-or";

export type Progress = FunctionReturnType<typeof api.reels.progress>;

/** It changes many times a minute, so ask only while pictures of this reel are on their way. Null if it can’t be had. */
export const useProgress = (address: string, wanted: boolean) => useQueryOr(api.reels.progress, wanted ? { address } : "skip", null);

export const useFramesDone = ({ id, stage }: Pick<ReelSummary, "id" | "stage">) => {
  const progress = useProgress(id, stage === "drawing");
  return progress ? framesDrawn(progress.chunks) : undefined;
};
