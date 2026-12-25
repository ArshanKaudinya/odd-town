/** What can be played on the street: a short list of steps, one after another. The town's own scenes, viewers' ideas and the chapters of its story are written in the same form. */
import type { Action, Effect, Mood, Motion, Sky, Thing } from "../../render/src/story-spec.ts";
import type { HouseChange } from "./house.ts";
import type { Look, LookChange } from "./look.ts";

export const WEATHERS = ["clear", "rain", "snow", "leaves", "petals", "confetti", "stars", "bubbles", "fog", "things"] as const;
export const BURSTS = ["hearts", "stars", "confetti", "smoke", "notes", "fireworks", "sparks", "splash", "poof", "question", "exclamation", "anger", "zzz", "money"] as const;
export const GAITS = ["walk", "run", "hop", "sneak", "fly", "roll"] as const;
/** Where somebody goes within a scene, besides up to somebody or something in it. "round" is a lap and back. */
export const WAYS = ["left", "right", "middle", "front", "back", "round"] as const;
export type Weather = (typeof WEATHERS)[number];
export type Burst = (typeof BURSTS)[number];
export type Gait = (typeof GAITS)[number];

export type Step =
  | { readonly kind: "say"; readonly who: string; readonly text: string; readonly mood: Mood; readonly action?: Action }
  | { readonly kind: "act"; readonly who: string; readonly action: Action; readonly mood: Mood }
  | { readonly kind: "all"; readonly action: Action; readonly mood: Mood }
  | { readonly kind: "arrive" | "leave"; readonly who: string }
  /** `to` is somebody, a thing, or one of `WAYS`. */
  | { readonly kind: "move"; readonly who: string; readonly to: string; readonly gait: Gait }
  | { readonly kind: "thing"; readonly thing: string; readonly motion: Motion }
  | { readonly kind: "change"; readonly who: string; readonly effect: Effect; readonly level: number; readonly pileOf: string }
  /** They look different from here on. How long it stays that way is up to `makeovers.ts`. */
  | { readonly kind: "wear"; readonly who: string; readonly change: LookChange }
  /** They have another name or another job from here on. */
  | { readonly kind: "become"; readonly who: string; readonly name?: string; readonly job?: string }
  /** `place` is the id of a lot or a plot. */
  | { readonly kind: "paint"; readonly place: string; readonly change: HouseChange }
  /** With "things", it is `of` that falls from the sky. */
  | { readonly kind: "weather"; readonly weather: Weather; readonly of: string }
  /** `at` is somebody or a thing. */
  | { readonly kind: "burst"; readonly at: string; readonly burst: Burst }
  | { readonly kind: "sky"; readonly sky: Sky };

export interface Script { readonly cast: readonly string[]; readonly things: readonly Thing[]; readonly newcomers: readonly Look[]; readonly steps: readonly Step[] }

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
    case "move": return step.to === "round" ? 2.8 : 1.7;
    case "thing": return 2.2;
    case "change": case "wear": case "paint": return 2;
    case "become": return 1.6;
    case "weather": return 1.8;
    case "burst": return 1.1;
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
