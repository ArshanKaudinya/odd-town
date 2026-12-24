import type { ReelCard } from "./reel-card";

/** What a finished reel shows before anything else about it is known. */
export interface FinishedCard extends Pick<ReelCard, "title" | "style"> { readonly video: string; readonly cover?: string; readonly seconds: number }

export const finishedCard = ({ stage, title, style, video, cover, seconds }: ReelCard): FinishedCard | null =>
  stage === "done" && video && seconds ? { title, style, video, cover: cover ?? undefined, seconds } : null;
