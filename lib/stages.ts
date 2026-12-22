import type { Doc } from "@/convex/_generated/dataModel";

export type Stage = Doc<"reels">["stage"];
export const STAGE_NAMES: Record<Stage, string> = {
  writing: "Writing the script", script: "Script ready", reviewing: "Reviewing the shots", queued: "Waiting its turn", recording: "Recording the voice",
  drawing: "Drawing", finishing: "Adding sound", done: "Finished", failed: "Needs another go",
};
const IN_THE_STUDIO: ReadonlySet<Stage> = new Set(["reviewing", "recording", "drawing", "finishing"]);

interface Progress { readonly stage: Stage; readonly framesDone: number; readonly frames?: number }
export const stageNote = ({ stage, framesDone, frames }: Progress) =>
  stage === "drawing" && frames ? `${STAGE_NAMES.drawing}, ${framesDone} of ${frames}` : STAGE_NAMES[stage];
export const isBeingMade = ({ stage }: { stage: Stage }) => IN_THE_STUDIO.has(stage);
