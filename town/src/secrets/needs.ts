/** What a secret waits for, as data: the town checks it, and the page can tell from it what is still to be done. */
import type { Keepsake } from "../keepsakes.ts";
import type { Life } from "../lives.ts";
import type { PlaceId } from "../places.ts";
import type { Weather } from "../script.ts";

export type Need =
  /** One of these was the very last thing they did. The first is the one to suggest. */
  | { readonly kind: "after"; readonly deeds: readonly [string, ...string[]] }
  /** They did all of these a moment ago, in any order. */
  | { readonly kind: "soon"; readonly deeds: readonly string[] }
  /** It is so many times in a row that they do it, with this one. */
  | { readonly kind: "row"; readonly times: number }
  | { readonly kind: "holding"; readonly what: Keepsake }
  | { readonly kind: "at"; readonly place: PlaceId }
  | { readonly kind: "with"; readonly who: string }
  /** Whoever has asked the weather machine for weather does not have to wait for the rain. */
  | { readonly kind: "rain" }
  /** At once for whoever has yet to find it, and after that only now and then, so that the ordinary deed is still to be had. */
  | { readonly kind: "seldom" };

export const after = (...deeds: readonly [string, ...string[]]): Need => ({ kind: "after", deeds });
export const soonAfter = (...deeds: readonly string[]): Need => ({ kind: "soon", deeds });
export const inARow = (times: number): Need => ({ kind: "row", times });
export const holding = (what: Keepsake): Need => ({ kind: "holding", what });
export const at = (place: PlaceId): Need => ({ kind: "at", place });
export const withWhom = (who: string): Need => ({ kind: "with", who });
export const RAIN: Need = { kind: "rain" };
export const SELDOM_AGAIN: Need = { kind: "seldom" };

/** Whoever goes after a secret, as far as it matters to one. */
export interface Seeker {
  readonly life: Pick<Life, "done" | "holds" | "coins">; /** The deeds they did just before this one, the latest last. */ readonly before: readonly string[];
  /** What they stand at. */ readonly place?: PlaceId; readonly weather?: Weather;
}
const MAKES_RAIN = "weather-lever";
const EVERY = 3;
const last = ({ before }: Seeker) => before.at(-1) ?? "";
const inARowSoFar = ({ before }: Seeker, deed: string) => { const from = before.findLastIndex((one) => one !== deed); return before.length - 1 - from; };

export const isMet = (need: Need, seeker: Seeker, { find, deed, them }: { readonly find: string; readonly deed: string; readonly them?: string }): boolean => {
  const { life, before, place, weather } = seeker;
  switch (need.kind) {
    case "after": return need.deeds.includes(last(seeker));
    case "soon": return need.deeds.every((one) => before.includes(one));
    case "row": return inARowSoFar(seeker, deed) >= need.times - 1;
    case "holding": return life.holds?.id === need.what;
    case "at": return place === need.place;
    case "with": return them === need.who;
    case "rain": return weather === "rain" || last(seeker) === MAKES_RAIN;
    case "seldom": return !life.done[find] || (life.done[deed] ?? 0) % EVERY === EVERY - 1;
  }
};

/** Something to do on the way to a secret. */
export type Step = { readonly kind: "deed"; readonly deed: string; readonly other?: string } | { readonly kind: "go"; readonly place: PlaceId };
const asDeed = (deed: string): Step => ({ kind: "deed", deed });
const stepsOf = (need: Need, deed: string): readonly Step[] => {
  switch (need.kind) {
    case "after": return [asDeed(need.deeds[0])];
    case "soon": return need.deeds.map(asDeed);
    case "row": return Array.from({ length: need.times - 1 }, () => asDeed(deed));
    case "holding": return [asDeed(`hold-${need.what}`)];
    case "at": return [{ kind: "go", place: need.place }];
    case "rain": return [asDeed(MAKES_RAIN)];
    case "with": case "seldom": return [];
  }
};
/** Everything there is to do for a secret from nothing, the deed that turns into it last. */
export const recipeOf = ({ deeds: [deed], needs }: { readonly deeds: readonly [string, ...string[]]; readonly needs: readonly Need[] }): readonly Step[] => {
  const who = needs.find((need) => need.kind === "with")?.who;
  return [...needs.flatMap((need) => stepsOf(need, deed)), { kind: "deed", deed, ...(who && { other: who }) }];
};
const isBehind = (need: Need, seeker: Seeker, step: Step, i: number, deed: string): boolean => {
  if (need.kind === "soon") return step.kind === "deed" && seeker.before.includes(step.deed);
  if (need.kind === "row") return i < inARowSoFar(seeker, deed);
  return need.kind === "holding" || need.kind === "at" || need.kind === "after" || need.kind === "rain" ? isMet(need, seeker, { find: "", deed }) : true;
};
/** How many of the steps are done already. The next one is the first that is not. */
export const stepsDone = ({ deeds: [deed], needs }: { readonly deeds: readonly [string, ...string[]]; readonly needs: readonly Need[] }, seeker: Seeker): number => {
  const steps = needs.flatMap((need) => stepsOf(need, deed).map((step, i) => isBehind(need, seeker, step, i, deed)));
  const next = steps.indexOf(false);
  return next < 0 ? steps.length : next;
};
