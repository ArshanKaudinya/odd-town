import { STAGE_NAMES } from "@/lib/stages";
import { STYLE_CARDS } from "@/lib/styles";
import { minutesToFinish } from "@/lib/waits";
import type { Style } from "../../render/src/style-names.ts";
import { FPS } from "../../render/src/timing.ts";
import type { Reel } from "./ReelView";
import { narratorName } from "./ScriptLines";

const REVIEW_STATUS: Record<NonNullable<Reel["review"]>["state"], string> = {
  waiting: "Waiting for a reviewer.",
  picturing: "Drawing a test picture of every shot.",
  mending: "Looking at every shot and fixing the weak ones.",
  done: "The shots are reviewed.",
  failed: "The review broke off, so the first plan is being filmed.",
};

const writingStatus = ({ writing }: Reel) =>
  writing ? `The script is ready in ${minutesToFinish(writing.plan.slice(writing.plan.indexOf(writing.step)))}.` : "Writing the script.";
const reviewStatus = ({ review }: Reel) => (review ? `${review.round > 1 ? "Second look. " : ""}${REVIEW_STATUS[review.state]}` : STAGE_NAMES.reviewing);
const queueStatus = ({ ahead }: Reel) => (ahead ? `Waiting its turn. ${ahead} ${ahead === 1 ? "reel is" : "reels are"} ahead of yours.` : "Waiting its turn. Yours is next.");
/** The owner's version only adds to the one everybody sees, because that one is shown until it is known who is looking. */
export const finishedStatus = ({ seconds, style }: { seconds: number; style: Style }) => `${Math.round(seconds)} seconds, ${STYLE_CARDS[style].name}`;
const doneStatus = (reel: Reel) => finishedStatus({ seconds: reel.frames! / FPS, style: reel.style }) + (reel.mine ? `, read by ${narratorName(reel)}` : "");

const STATUS: Record<Reel["stage"], (reel: Reel) => string> = {
  writing: writingStatus,
  script: ({ mine }) => (mine ? "Your script is ready. Change anything, then make the reel." : STAGE_NAMES.script),
  reviewing: reviewStatus,
  queued: queueStatus,
  recording: () => "Recording the voice. Pictures come next.",
  drawing: () => "Drawing your reel. Frames appear here as they finish.",
  finishing: () => "Adding sound. Every frame is drawn.",
  done: doneStatus,
  failed: () => STAGE_NAMES.failed,
};
/** What is going on with a reel, in a sentence, to show under its title. */
export const statusOf = (reel: Reel) => STATUS[reel.stage](reel);
/** The same, to read out when it changes. */
export const announcementOf = (reel: Reel) => (reel.stage === "done" ? `${STAGE_NAMES.done}. ${statusOf(reel)}` : statusOf(reel));
