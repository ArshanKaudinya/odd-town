import type { Shot, Story } from "./story-spec.ts";
import { FPS, type Timing } from "./timing.ts";

/** Everything needed to draw a reel: what happens, and when each word is spoken. */
export interface Production { readonly story: Story; readonly timing: Timing }

export interface TimedShot {
  readonly index: number; readonly line: number; readonly shot: Shot;
  readonly from: number; readonly until: number; readonly hitAt: number;
}

/** Cuts land just before the word, so the picture is already there when it is heard. */
const CUT_LEAD = 0.07;

export const frameCount = ({ timing }: Production) => Math.round(timing.duration * FPS);

/** When a word of a shot's line is said. The first one counts from the cut, so the picture never waits for it. */
export const secondsIn = ({ timing }: Production) => ({ line, shot, from }: TimedShot, word: number) => {
  const { words } = timing.lines[line]!;
  return word <= shot.startWord ? from : words[Math.min(word, words.length - 1)]!.start;
};

export const timedShots = ({ story, timing }: Production): TimedShot[] => {
  const starts = story.lines.flatMap(({ shots }, line) => shots.map((shot) => {
    const { words } = timing.lines[line]!;
    return { line, shot, from: words[shot.startWord]!.start - CUT_LEAD, hitAt: words[shot.hitWord]!.start };
  }));
  return starts.map((start, index) => ({ ...start, index, from: index ? start.from : 0, until: starts[index + 1]?.from ?? timing.duration }));
};
