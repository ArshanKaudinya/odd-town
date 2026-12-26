/** What the written help is made of. */
import type { PlaceId } from "../../town/src/places.ts";
import type { Neighbour } from "../town-words.ts";

export const TOPICS = {
  start: "Getting started", moving: "Walking and looking", character: "Your character", people: "People", doing: "Doing things", places: "Places", money: "Money",
  odd: "Odd jobs and events", secrets: "Secrets and visitors", story: "The town’s story", town: "The town", screen: "Sound and screen", safety: "Safe and private",
} as const;
export type Topic = keyof typeof TOPICS;
/** Parts of the page, and what stands on a button that opens one. */
export const PARTS = {
  things: "See everything to do", finds: "Open the book of finds", map: "Open the map", story: "Open the story", clothes: "Change clothes", shop: "Open the shop", house: "Change the house", inside: "Go into your house", gossip: "Hear the gossip", history: "Look back", lessons: "Show me round again",
} as const;
export type Part = keyof typeof PARTS;
/** Something to press under an answer. */
export type Press =
  | { readonly kind: "deed"; readonly id: string; /** Whoever was named in the question. */ readonly other?: Neighbour }
  | { readonly kind: "place"; readonly id: PlaceId }
  | { readonly kind: "open"; readonly part: Part }
  | { readonly kind: "read"; readonly id: string };
export const deed = (id: string): Press => ({ kind: "deed", id });
export const place = (id: PlaceId): Press => ({ kind: "place", id });
export const open = (part: Part): Press => ({ kind: "open", part });
export const read = (id: string): Press => ({ kind: "read", id });

export interface Answer { readonly id: string; readonly question: string; readonly answer: string; readonly presses: readonly Press[] }
export interface Article extends Answer { readonly topic: Topic; /** Other ways in which people ask for it. */ readonly asks: readonly string[] }
export type Written = Omit<Article, "topic">;
