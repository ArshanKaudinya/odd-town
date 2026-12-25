/** Everything people outside the town do to it. The town is worked out from these and nothing else, so they are all that is ever stored or sent. */
import type { Action, Hat, Mood, Outfit, ReadyMade } from "../../render/src/story-spec.ts";
import type { Color } from "../../render/src/colors.ts";
import type { Happening } from "./happening.ts";
import type { Resident } from "./residents.ts";

/** What people can have their own resident do. */
export type Order =
  | { readonly do: "go"; readonly x: number }
  | { readonly do: "act"; readonly action: Action; readonly mood: Mood; readonly holds?: ReadyMade }
  | { readonly do: "say"; readonly text: string; readonly mood: Mood }
  | { readonly do: "meet"; readonly other: string }
  | { readonly do: "wear"; readonly hat: Hat; readonly outfit: Outfit; readonly top: Color }
  | { readonly do: "rest" };

export type TownEvent = { readonly id: string; readonly at: number } & (
  | { readonly kind: "idea"; readonly idea: Happening }
  | { readonly kind: "arrival"; readonly resident: Resident }
  | { readonly kind: "departure"; readonly who: string }
  | { readonly kind: "order"; readonly who: string; readonly order: Order }
);

/** People of an idea set out this long before it starts. */
export const HURRY = 5;
export const ideaEvent = (idea: Happening): TownEvent => ({ id: idea.id, at: idea.from - HURRY, kind: "idea", idea });
export const inTurn = (events: readonly TownEvent[]): TownEvent[] => [...events].sort((a, b) => a.at - b.at || (a.id < b.id ? -1 : 1));
