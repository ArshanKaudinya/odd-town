/** Everything people outside the town do to it. The town is worked out from these and nothing else, so they are all that is ever stored or sent. */
import type { Action, Mood } from "../drawing/vocabulary.ts";
import type { Happening } from "./happening.ts";
import type { HouseChange } from "./house.ts";
import type { LookChange } from "./look.ts";
import type { Resident } from "./residents.ts";
import type { FurnitureId, Room } from "./room.ts";
import type { WareId } from "./shop.ts";
import type { Ground } from "./street.ts";
import type { Chapter } from "./story.ts";

/** What people can have their own character do. */
export type Order =
  | ({ readonly do: "go" } & Ground)
  | { readonly do: "act"; readonly action: Action; readonly mood: Mood }
  | { readonly do: "say"; readonly text: string; readonly mood: Mood }
  | { readonly do: "meet"; readonly other: string }
  /** One of `DEEDS`. Without `other`, it is done with whoever is nearest. */
  | { readonly do: "deed"; readonly deed: string; readonly other?: string; /** From now on, whenever they have a moment. */ readonly always?: boolean }
  /** One of `CHATS`. */
  | { readonly do: "chat"; readonly other: string; readonly chat: string }
  /** From when people typed what they said: what somebody said to somebody, and what that one had to say to it. */
  | { readonly do: "talk"; readonly other: string; readonly text: string; readonly mood: Mood; readonly reply: string; readonly feels: Mood; /** How it changes what the other one thinks of them. */ readonly warmth: number }
  /** To a question that another person's character asked. */
  | { readonly do: "answer"; readonly other: string; readonly yes: boolean }
  | { readonly do: "wear"; readonly change: LookChange }
  | { readonly do: "build"; readonly change: HouseChange }
  | { readonly do: "buy"; readonly ware: WareId }
  /** They have run the race along Main Street. */
  | { readonly do: "sprint"; readonly seconds: number }
  /** They have picked up one of the golden socks of a day. */
  | { readonly do: "sock"; readonly day: number; readonly nth: number }
  /** They have done the next step of an odd job. */
  | { readonly do: "job"; readonly job: string; readonly step: number; /** The answer they gave on the way, if it is one to remember. */ readonly chose?: number }
  /** All that they have caught so far, the nth time that something came over the town. */
  | { readonly do: "caught"; readonly nth: number; readonly total: number }
  | { readonly do: "acquire"; readonly furniture: FurnitureId }
  /** All of the room behind their door, once they are done with it. */
  | { readonly do: "furnish"; readonly room: Room }
  /** Goes to stand at one of the signs on the square. */
  | { readonly do: "vote"; readonly choice: number }
  | { readonly do: "rest" };

export interface Stood extends Ground { readonly who: string; /** When they last walked off by hand. Whatever began before that goes on without them. */ readonly left: number }

export type TownEvent = { readonly id: string; readonly at: number } & (
  | { readonly kind: "idea"; readonly idea: Happening }
  | { readonly kind: "arrival"; readonly resident: Resident }
  | { readonly kind: "departure"; readonly who: string }
  | { readonly kind: "order"; readonly who: string; readonly order: Order; /** Where people were who are walked about by hand, which the town can not work out. */ readonly stood?: readonly Stood[] }
  | { readonly kind: "chapter"; readonly chapter: Chapter }
);

/** People of an idea set out this long before it starts. */
export const HURRY = 5;
export const ideaEvent = (idea: Happening): TownEvent => ({ id: idea.id, at: idea.from - HURRY, kind: "idea", idea });
export const inTurn = (events: readonly TownEvent[]): TownEvent[] => [...events].sort((a, b) => a.at - b.at || (a.id < b.id ? -1 : 1));
