/** What an odd job is made of: short stretches of play, each of one of a few kinds, and what is said on the way. */
import type { GestureId } from "./footing.ts";
import type { PlaceId } from "./places.ts";
import type { Burst } from "./script.ts";

/** In metres on the map. */
export interface Spot { readonly x: number; readonly z: number }
/** What lies, floats or walks about for the odd jobs. */
export const TOKENS = ["firefly", "key", "doorbell", "cloud", "slipper", "mushroom", "minutes", "sheet", "watering-can", "leaf", "word", "dark", "flower", "glove", "hand", "sheep"] as const;
export type Token = (typeof TOKENS)[number];
/** Somebody who is only heard, so many metres above the ground. */
export interface Voice extends Spot { readonly name: string; readonly up: number }
/** Something that stands in town, whatever is about of that kind, or a voice. */
export type Speaker = PlaceId | Token | Voice;
export type Line = readonly [by: Speaker, text: string];

/** What comes along with them from then on. */
export interface Company { readonly token: Token; readonly count: number; readonly how: "follows" | "beside" | "overhead" }
export interface Standing extends Spot { readonly token: Token }
export interface Answer { readonly label: string; /** What their own character does as they say it. */ readonly does: GestureId; readonly says: readonly Line[]; readonly pops?: Burst }

interface Told {
  readonly told: string; readonly hint: string;
  /** One after the other while it goes on, and once it is over. */ readonly chatter?: readonly Line[]; readonly ends?: readonly Line[];
  readonly brings?: Company; /** Whatever no longer comes along afterwards. */ readonly leaves?: readonly Token[];
  /** What stands about as long as it goes on. */ readonly beside?: readonly Standing[]; /** What stands there from then on, until the job is done. */ readonly grows?: readonly Standing[];
  readonly pops?: Burst;
}
/** Walk into all of them, in any order. The first one says the first line, wherever it is. */
interface Gather extends Told { readonly kind: "gather"; readonly token: Token; readonly spots: readonly Spot[]; readonly says?: readonly Line[] }
/** Be at every spot once. Each has something of its own to say. */
interface Visit extends Told { readonly kind: "visit"; readonly spots: readonly Spot[]; readonly token?: Token; readonly says?: readonly (readonly Line[])[] }
/** There is one of it, and it is off to the next spot whenever somebody comes near, or only if they come running. At the last one it gives up. */
interface Chase extends Told { readonly kind: "chase"; readonly token: Token; readonly spots: readonly Spot[]; readonly startledBy: "anybody" | "runners"; /** One for every time it is off. */ readonly says: readonly (readonly Line[])[] }
/** Stand still there for so long, and it comes to them, or something is said so many seconds later. */
interface Wait extends Told { readonly kind: "wait"; readonly spot: Spot; readonly seconds: number; readonly comes?: readonly Standing[]; readonly says?: readonly (readonly [after: number, line: Line])[]; /** They dig all the while. */ readonly digs?: boolean }
/** It does the opposite of what they do: it stays when they come, and comes when they go. */
interface Coax extends Told { readonly kind: "coax"; readonly token: Token; readonly from: Spot; readonly refuses: readonly Line[]; /** Once it has refused. */ readonly then: { readonly told: string; readonly hint: string; readonly to: Spot } }
/** It is after them until they get there. */
interface Tag extends Told { readonly kind: "tag"; readonly token: Token; readonly from: Spot; readonly to: Spot; /** One for every time it has them. */ readonly says: readonly Line[] }
/** What they carry spills whenever they run, and something grows there. */
interface Carry extends Told { readonly kind: "carry"; readonly to: Spot; readonly spills: Token; readonly says: readonly Line[] }
/** Get there while somebody sleeps. Whoever moves while there is no snoring is heard, and that is all that happens to them. */
interface Creep extends Told { readonly kind: "creep"; readonly to: Spot; /** How it snores, and what it says to whoever moves in between. */ readonly snores: readonly Line[]; readonly stirs: readonly Line[]; /** While it does not. */ readonly hush: { readonly told: string; readonly hint: string } }
/** Get there the quick way, which comes past this spot. Whoever takes another gets there, too. */
interface Ride extends Told { readonly kind: "ride"; readonly past: Spot; readonly to: Spot; /** On the way. */ readonly says: readonly Line[] }
/** Every answer is a good one. */
interface Ask extends Told { readonly kind: "ask"; readonly spot: Spot; readonly answers: readonly Answer[]; /** The town remembers which one it was. */ readonly isKept?: boolean }
export type Beat = Gather | Visit | Chase | Wait | Coax | Tag | Carry | Creep | Ride | Ask;

/** Wherever somebody has to stand for it. */
export const spotsOf = (beat: Beat): readonly Spot[] => {
  switch (beat.kind) {
    case "gather": case "visit": case "chase": return beat.spots;
    case "wait": case "ask": return [beat.spot];
    case "coax": return [beat.from, beat.then.to];
    case "tag": return [beat.from, beat.to];
    case "carry": case "creep": return [beat.to];
    case "ride": return [beat.past, beat.to];
  }
};
/** What comes along once these are over, one after the other. */
export const companyAfter = (beats: readonly Beat[]): readonly Company[] => beats.reduce<readonly Company[]>((all, { brings, leaves = [] }) => [...all.filter(({ token }) => token !== brings?.token && !leaves.includes(token)), ...(brings ? [brings] : [])], []);
