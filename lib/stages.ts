import type { Doc } from "@/convex/_generated/dataModel";
import { PRODUCT } from "./product";

export type Stage = Doc<"reels">["stage"];
export const STAGE_NAMES: Record<Stage, string> = {
  writing: "Writing the script", script: "Script ready", reviewing: "Reviewing the shots", queued: "Waiting its turn", recording: "Recording the voice",
  drawing: "Drawing", finishing: "Adding sound", done: "Finished", failed: "Needs another go",
};
const IN_THE_STUDIO: ReadonlySet<Stage> = new Set(["reviewing", "recording", "drawing", "finishing"]);
const NOTHING_TO_WAIT_FOR: ReadonlySet<Stage> = new Set(["script", "done"]);

interface Progress { readonly stage: Stage; /** Unknown until `progress` has answered, and if it fails. */ readonly framesDone?: number; readonly frames?: number }
export const stageNote = ({ stage, framesDone, frames }: Progress) =>
  stage === "drawing" && frames && framesDone !== undefined ? `${STAGE_NAMES.drawing}, ${framesDone} of ${frames}` : STAGE_NAMES[stage];
export const isBeingMade = ({ stage }: { stage: Stage }) => IN_THE_STUDIO.has(stage);

const SHORT_NAMES: Record<Stage, string> = { ...STAGE_NAMES, reviewing: "Reviewing", recording: "Recording" };
/** The same in a word or two, for places as narrow as a phone's top bar or a browser tab. */
export const shortStageNote = ({ stage, framesDone, frames }: Progress) =>
  stage === "drawing" && frames && framesDone !== undefined ? `${SHORT_NAMES.drawing} ${Math.floor((framesDone / frames) * 100)}%` : SHORT_NAMES[stage];

/** Progress comes first, because a tab shows only the first few letters. */
export const tabTitle = ({ title, ...progress }: Progress & { readonly title: string }) =>
  `${NOTHING_TO_WAIT_FOR.has(progress.stage) ? "" : `${shortStageNote(progress)}: `}${title} | ${PRODUCT.name}`;

interface Stopping { readonly name: string; readonly keeps: string }
const STOP_MAKING = "Stop making it";
const COUNTED = "Starting it again counts as another reel.";
/** The stages somebody can stop, and what they still have afterwards. */
export const STOPPING: Partial<Record<Stage, Stopping>> = {
  writing: { name: "Stop writing", keeps: "Your idea stays. What is written so far is lost." },
  reviewing: { name: STOP_MAKING, keeps: `Your script stays. ${COUNTED}` },
  queued: { name: STOP_MAKING, keeps: "Your script stays, and this reel loses its place in the queue." },
  recording: { name: STOP_MAKING, keeps: `Your script stays. ${COUNTED}` },
  drawing: { name: STOP_MAKING, keeps: `Your script, the voice and every finished stretch stay. ${COUNTED}` },
  finishing: { name: STOP_MAKING, keeps: `Your script, the voice and every picture stay. ${COUNTED}` },
};
