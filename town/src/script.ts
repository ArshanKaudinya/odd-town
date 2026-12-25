/** What can be played on the street: a short list of steps, one after another. The town's own scenes and viewers' ideas are written in the same form. */
import type { Action, Character, Effect, Mood, Motion, Sky, Thing } from "../../render/src/story-spec.ts";

export type Step =
  | { readonly kind: "say"; readonly who: string; readonly text: string; readonly mood: Mood; readonly action?: Action }
  | { readonly kind: "act"; readonly who: string; readonly action: Action; readonly mood: Mood }
  | { readonly kind: "all"; readonly action: Action; readonly mood: Mood }
  | { readonly kind: "arrive" | "leave"; readonly who: string }
  | { readonly kind: "thing"; readonly thing: string; readonly motion: Motion }
  | { readonly kind: "change"; readonly who: string; readonly effect: Effect; readonly level: number; readonly pileOf: string }
  | { readonly kind: "sky"; readonly sky: Sky };

export interface Script { readonly cast: readonly string[]; readonly things: readonly Thing[]; readonly newcomers: readonly Character[]; readonly steps: readonly Step[] }

const wordsIn = (text: string) => text.trim().split(/\s+/).length;
/** Long enough to read a bubble at an easy pace. */
export const readingSeconds = (text: string) => 1.1 + wordsIn(text) * 0.33;
const ARRIVING = 1.6;

export const secondsOf = (step: Step): number => {
  switch (step.kind) {
    case "say": return readingSeconds(step.text);
    case "act": return 1.8;
    case "all": return 2.4;
    case "arrive": case "leave": return ARRIVING;
    case "thing": return 2.2;
    case "change": return 2;
    case "sky": return 1.6;
  }
};
/** Everybody finds their place before the first step, and the last one is held for a moment. */
export const OPENING = 0.8;
export const HOLDING = 1.8;

export interface Cue { readonly step: Step; readonly from: number; readonly until: number }
export const cuesOf = (steps: readonly Step[]): Cue[] => {
  let from = OPENING;
  return steps.map((step) => { const cue = { step, from, until: from + secondsOf(step) }; from = cue.until; return cue; });
};
export const lengthOf = (steps: readonly Step[]) => OPENING + steps.reduce((sum, step) => sum + secondsOf(step), 0) + HOLDING;
