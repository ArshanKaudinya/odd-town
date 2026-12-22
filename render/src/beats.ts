/** Plays movement a story wrote for itself: one part of a body, a thing or the camera at a time, each starting on a spoken word. */
import { clamp, lerp, smooth } from "./geometry.ts";
import type { Beat, Pace } from "./story-spec.ts";

const PACES: Record<Pace, (since: number) => number> = {
  snap: (since) => smooth(since / 0.12),
  quick: (since) => smooth(since / 0.3),
  smooth: (since) => smooth(since / 0.65),
  slow: (since) => smooth(since / 1.6),
  springy: (since) => (since <= 0 ? 0 : 1 - Math.exp(-7 * since) * Math.cos(16 * since)),
  heavy: (since) => (since < 0.45 ? clamp(since / 0.45) ** 3 : 1 - Math.sin((since - 0.45) * 18) * 0.08 * Math.exp(-(since - 0.45) * 9)),
};

/** Where a part is now. `resting` is where it would be without any beats, so later beats can start from wherever earlier ones left it. */
export const partAt = <Part extends string>(beats: readonly Beat<Part>[], part: Part, resting: number, sinceWord: (word: number) => number) =>
  beats.reduce((value, beat) => {
    if (beat.part !== part) return value;
    const since = sinceWord(beat.at);
    if (since <= 0) return value;
    const there = beat.repeats > 0 ? 0.5 - 0.5 * Math.cos(2 * Math.PI * beat.repeats * since) : PACES[beat.pace](since);
    return lerp(value, beat.to, there);
  }, resting);
