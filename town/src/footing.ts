/** How somebody who is walked about by hand is told to everybody else: where they were at a moment, and which way they were going. In metres on the map. */
import type { Action, Mood } from "../drawing/vocabulary.ts";
import type { MoveName } from "./moves.ts";
import { FASTEST_OF_ALL, type BelongingId } from "./shop.ts";

export interface Gesture { readonly label: string; readonly seconds: number; readonly mood: Mood; readonly action?: Action; readonly move?: MoveName; readonly says?: string; /** Metres off the ground, and without stopping. */ readonly leaps?: number; /** Only for whoever owns it, who has it in hand meanwhile. */ readonly toy?: BelongingId; /** How tall it leaves them, as a share of what they are, and for how many seconds. */ readonly shrinks?: { readonly to: number; readonly lasts: number } }
/** What anybody can do or say in passing. It is seen at once, and leaves nothing on the record. */
export const GESTURES = {
  hello: { label: "Hello", seconds: 3, mood: "delighted", action: "wave", says: "Hello!" },
  "over-here": { label: "Over here", seconds: 3.4, mood: "delighted", action: "wave", says: "Over here!" },
  "follow-me": { label: "Follow me", seconds: 3.4, mood: "happy", action: "present", says: "Follow me!" },
  "wait-for-me": { label: "Wait for me", seconds: 3.4, mood: "worried", action: "wave", says: "Wait for me!" },
  yes: { label: "Yes", seconds: 2.6, mood: "happy", action: "nod", says: "Yes!" },
  no: { label: "No", seconds: 2.6, mood: "calm", action: "refuse", says: "No." },
  "nice-hat": { label: "Nice outfit", seconds: 3.4, mood: "delighted", action: "clap", says: "Nice outfit!" },
  "want-to-dance": { label: "Shall we dance", seconds: 3.4, mood: "sly", move: "bow", says: "Shall we dance?" },
  "thank-you": { label: "Thank you", seconds: 3, mood: "happy", move: "curtsy", says: "Thank you!" },
  sorry: { label: "Sorry", seconds: 3, mood: "sad", action: "look-down", says: "Sorry!" },
  bye: { label: "Bye", seconds: 3, mood: "happy", action: "wave", says: "Bye for now!" },
  dance: { label: "Dance", seconds: 8, mood: "delighted", move: "disco-point" },
  jump: { label: "Jump", seconds: 0.62, mood: "delighted", action: "cheer", leaps: 0.85 },
  laugh: { label: "Laugh", seconds: 4, mood: "delighted", action: "laugh" },
  cheer: { label: "Cheer", seconds: 4, mood: "delighted", action: "cheer" },
  backflip: { label: "Backflip", seconds: 2.4, mood: "proud", move: "backflip" },
  sit: { label: "Sit down", seconds: 600, mood: "calm", action: "sit" },
  pop: { label: "Pop confetti", seconds: 1.6, mood: "delighted", move: "offer", toy: "confetti-popper" },
  bubbles: { label: "Blow bubbles", seconds: 3, mood: "calm", move: "offer", toy: "bubble-wand" },
  squirt: { label: "Squirt", seconds: 1.1, mood: "sly", action: "point", toy: "water-pistol" },
  rockets: { label: "Fireworks", seconds: 2.6, mood: "delighted", action: "cheer", toy: "pocket-fireworks" },
  shine: { label: "Shine", seconds: 4.8, mood: "proud", action: "stand", toy: "pocket-lighthouse" },
  biscuit: { label: "Eat a biscuit", seconds: 2, mood: "delighted", move: "eat-up", toy: "biscuits", shrinks: { to: 0.4, lasts: 45 } },
  /** Their hand is empty as soon as the door stands on the ground. */
  "small-door": { label: "Open the door", seconds: 0.5, mood: "sly", action: "look-down", toy: "pocket-door" },
  magnet: { label: "Hold up the magnet", seconds: 2.8, mood: "delighted", action: "look-up", toy: "sock-magnet" },
  "count-sheep": { label: "Count sheep", seconds: 5.2, mood: "calm", action: "nod", toy: "spare-sheep" },
  "wave-up": { label: "Wave at the sky", seconds: 4.4, mood: "delighted", action: "wave", toy: "other-glove" },
} as const satisfies Readonly<Record<string, Gesture>>;
export type GestureId = keyof typeof GESTURES;
export const GESTURE_IDS = Object.keys(GESTURES) as readonly GestureId[];
/** What somebody does with something they own. */
export const gestureWith = (belonging: BelongingId) => GESTURE_IDS.find((id) => gestureCalled(id)?.toy === belonging);
export const gestureCalled = (id: string): Gesture | undefined => (Object.hasOwn(GESTURES, id) ? GESTURES[id as GestureId] : undefined);

export interface Footing {
  readonly x: number; readonly z: number; /** Metres a second. */ readonly vx: number; readonly vz: number; /** 0 looks to the front, a quarter turn to the right. */ readonly heading: number;
  /** When they were last set off by hand, so that everybody knows whether they walked out of something. */ readonly left: number;
  /** How high they fly or are on their way to, in metres above the streets. Without it, they are on the ground or on their way there. */ readonly up?: number;
  /** `nth` tells one from the same again. */ readonly gesture?: { readonly id: string; readonly nth: number };
}
/** `at` is when the town heard of it, in its own seconds. */
export interface KnownFooting extends Footing { readonly who: string; readonly at: number; /** Which page walks them. */ readonly page: string }

export const FASTEST = 7.6;
export const FASTEST_EVER = FASTEST * FASTEST_OF_ALL;
/** Metres above the streets, over every roof and hill. Nobody flies higher. */
export const CEILING = 42;
/** Metres along the town, to either side of the middle of the picture, in which everything is heard at once. */
export const HEARD_WITHIN = 45;
/** Seconds. After that, whoever has not been heard of stands still, and later is gone. */
export const [TRUSTED_FOR, GONE_AFTER] = [4, 90];
/** So many who are walked near each other tell and ask only every so many seconds. Otherwise every turn of anybody would be a call to everybody. */
export const CROWD = { from: 8, heardEvery: 1 } as const;
export const trustedFor = (seconds: number) => Math.min(TRUSTED_FOR, Math.max(0, seconds));
/** Where they must be by now. */
export const expectedAt = ({ x, z, vx, vz }: Pick<Footing, "x" | "z" | "vx" | "vz">, seconds: number): { readonly x: number; readonly z: number } => { const gone = trustedFor(seconds); return { x: x + vx * gone, z: z + vz * gone }; };
