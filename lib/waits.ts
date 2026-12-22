/** How long things take, measured on real reels. */
import { lengthOf, roundsOf, stepsOf, type Options, type WritingStep } from "../convex/options.ts";
import { FPS } from "../render/src/timing.ts";

export const WRITING_STEP_CARDS: Record<WritingStep, { readonly name: string; readonly seconds: number }> = {
  research: { name: "Looking things up", seconds: 20 },
  angles: { name: "Trying five angles", seconds: 55 },
  draft: { name: "Writing the script", seconds: 55 },
  tableRead: { name: "Reading it aloud", seconds: 90 },
  staging: { name: "Planning the shots", seconds: 100 },
};
const REVIEW_SECONDS = 150;
/** Recording and sound take the same time for any reel. Drawing follows its length. */
const RECORDING_AND_SOUND_SECONDS = 50;
const DRAWING_SECONDS_PER_SECOND = 7;
/** Models and machines are sometimes slow, never this much faster. */
const SLOWEST = 1.5;

const inWords = (seconds: number) => {
  const [least, most] = [Math.max(1, Math.round(seconds / 60)), Math.max(1, Math.ceil((seconds * SLOWEST) / 60))];
  return least === most ? `about ${least} ${least === 1 ? "minute" : "minutes"}` : `${least} to ${most} minutes`;
};
const secondsOf = (steps: readonly WritingStep[]) => steps.reduce((sum, step) => sum + WRITING_STEP_CARDS[step].seconds, 0);

export const minutesToFinish = (steps: readonly WritingStep[]) => inWords(secondsOf(steps));
export const minutesToWrite = (options: Options) => minutesToFinish(stepsOf(options));
export const minutesToMake = (options: Options) => inWords(roundsOf(options) * REVIEW_SECONDS + RECORDING_AND_SOUND_SECONDS + lengthOf(options).seconds * DRAWING_SECONDS_PER_SECOND);
const capitalised = (text: string) => text[0]!.toUpperCase() + text.slice(1);
export const minutesToReview = (options: Options) => capitalised(inWords(roundsOf(options) * REVIEW_SECONDS));
/** Goes by the recording once there is one, because a pasted script has its own length. */
export const minutesToDraw = (options: Options, frames?: number) => capitalised(inWords((frames ? frames / FPS : lengthOf(options).seconds) * DRAWING_SECONDS_PER_SECOND));
