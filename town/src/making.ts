/** What people can choose from when they make a resident or have it do something. Closed lists, because a word filter alone cannot keep a public street safe. */
import type { Mood } from "../../render/src/story-spec.ts";
import { RESIDENTS } from "./residents.ts";
import { isSafe } from "./safety.ts";

export const JOBS = ["beekeeper", "umbrella salesman", "piano tuner", "ghost hunter", "plumber", "moon expert", "hat maker", "snail racer", "retired spy", "cheese judge", "librarian", "inventor", "goalkeeper", "cloud painter", "sandwich artist", "clock mender", "opera singer", "weather guesser", "button collector", "gardener", "magician", "professional napper", "lighthouse keeper", "dentist", "map maker", "pigeon trainer", "astronaut on holiday", "soup critic", "bus driver", "dragon dentist"] as const;
export const WANTS = ["to win at something, anything", "a quiet afternoon", "to be famous by Friday", "to find the other sock", "a dog that likes them back", "to know what is behind the last door", "one more biscuit", "to be thanked", "to invent something useful", "to see the sea", "a bigger house", "to be the tallest", "an apology", "to remember why they came here", "to throw a party people come to", "to dance without being watched", "a rival", "to be taken seriously", "to fly, a little", "the recipe"] as const;
export const VOICES = ["grumbler", "optimist", "stickler", "dreamer", "showoff", "worrier", "bargainer", "expert", "sleeper", "rival", "romantic", "inventor"] as const;
export type Voice = (typeof VOICES)[number];
export const HOURS = { "early bird": [5, 21], "ordinary": [7, 23], "night owl": [11, 27] } as const satisfies Record<string, readonly [number, number]>;
export type Rhythm = keyof typeof HOURS;

export interface Saying { readonly text: string; readonly mood: Mood }
const sayings = (mood: Mood, ...texts: string[]): Saying[] => texts.map((text) => ({ text, mood }));
export const SAYINGS: readonly Saying[] = [
  ...sayings("happy", "Good morning, everyone.", "I live here now.", "Nice hat.", "What a street.", "I brought snacks."),
  ...sayings("delighted", "This is the best day.", "I did it!", "Everybody look!", "We should do this again.", "Party at my house."),
  ...sayings("angry", "Who did this?", "That was my spot.", "I am writing a letter.", "Nobody asked me.", "This is not over."),
  ...sayings("shocked", "Did you see that?", "It moved.", "That was not there yesterday.", "Oh no.", "Since when?"),
  ...sayings("worried", "Is anybody else hearing that?", "I left something on.", "We should go inside.", "I have a bad feeling.", "Do not look behind you."),
  ...sayings("sly", "I know something.", "You saw nothing.", "It was me.", "Follow me.", "Tell no one."),
  ...sayings("sad", "I miss my old house.", "Nobody came.", "It was a good sandwich.", "Can somebody help?", "Goodbye, then."),
  ...sayings("proud", "I meant to do that.", "I am very good at this.", "You are welcome.", "Mine is bigger.", "I was here first."),
];

const PLAIN_NAME = /^\p{Lu}\p{Ll}{1,11}( \p{Lu}\p{Ll}{1,11})?$/u;
const TAKEN = new Set(RESIDENTS.flatMap(({ name }) => [name, ...name.split(" ")]).map((name) => name.toLowerCase()));
/** What is wrong with a name, in words for whoever typed it, or nothing. */
export const nameProblem = (name: string): string | undefined => {
  if (!PLAIN_NAME.test(name)) return "A name is one or two words of up to 12 letters, each starting with a capital.";
  if (!isSafe(name) || !isSafe(name.replace(" ", ""))) return "Pick a different name.";
  if (TAKEN.has(name.toLowerCase())) return "Somebody on Main Street has that name already.";
  return undefined;
};
export const signProblem = (sign: string): string | undefined => (/^[A-Z]{1,9}( [A-Z]{1,9})?$/.test(sign) && sign.length <= 10 && isSafe(sign) && isSafe(sign.replace(" ", "")) ? undefined : "A sign is up to 10 capital letters.");

export const LONGEST_WISH = 200;
