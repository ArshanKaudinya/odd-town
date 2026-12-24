/** How long things take, measured on real reels. */
import { MACHINES, SECONDS_PER_FRAME, START_SECONDS, stretchesOf } from "../convex/drawing.ts";
import { lengthOf, roundsOf, stepsOf, type Options, type WritingStep } from "../convex/options.ts";
import type { Style } from "../render/src/style-names.ts";
import { FPS } from "../render/src/timing.ts";

export const WRITING_STEP_CARDS: Record<WritingStep, { readonly name: string; readonly seconds: number }> = {
  research: { name: "Looking things up", seconds: 20 },
  angles: { name: "Trying five angles", seconds: 55 },
  draft: { name: "Writing the script", seconds: 55 },
  tableRead: { name: "Reading it aloud", seconds: 90 },
  staging: { name: "Planning the shots", seconds: 100 },
};
const REVIEW_SECONDS = 150;
/** Recording and sound take the same time for any reel. */
const RECORDING_AND_SOUND_SECONDS = 50;
/** The machines draw side by side, a round at a time, and each round lasts as long as its longest stretch. */
const drawingSeconds = (style: Style, frames: number) => {
  const stretches = stretchesOf(style, frames);
  const longest = Math.max(...stretches.map((stretch) => stretch.frames));
  return (stretches.length / MACHINES) * (START_SECONDS + longest * SECONDS_PER_FRAME[style]);
};
/** Models and machines are sometimes slow, never this much faster. */
const SLOWEST = 1.5;

const inWords = (seconds: number) => {
  const [least, most] = [Math.max(1, Math.round(seconds / 60)), Math.max(1, Math.ceil((seconds * SLOWEST) / 60))];
  return least === most ? `about ${least} ${least === 1 ? "minute" : "minutes"}` : `${least} to ${most} minutes`;
};
const secondsOf = (steps: readonly WritingStep[]) => steps.reduce((sum, step) => sum + WRITING_STEP_CARDS[step].seconds, 0);

export const minutesToFinish = (steps: readonly WritingStep[]) => inWords(secondsOf(steps));
export const minutesToWrite = (options: Options) => minutesToFinish(stepsOf(options));
const framesIn = (options: Options) => lengthOf(options).seconds * FPS;
export const minutesToMake = (options: Options, style: Style) => inWords(roundsOf(options) * REVIEW_SECONDS + RECORDING_AND_SOUND_SECONDS + drawingSeconds(style, framesIn(options)));
const capitalised = (text: string) => text[0]!.toUpperCase() + text.slice(1);
export const minutesToReview = (options: Options) => capitalised(inWords(roundsOf(options) * REVIEW_SECONDS));
/** Goes by the recording once there is one, because a pasted script has its own length. */
export const minutesToDraw = (options: Options, style: Style, frames = framesIn(options)) => capitalised(inWords(drawingSeconds(style, frames)));
