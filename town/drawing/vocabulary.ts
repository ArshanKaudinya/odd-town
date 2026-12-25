/** The closed sets of words that people, things and what they do are described with, and the solids that things are put together from. */
import type { Color } from "./colors.ts";

export const SPECIES = ["person", "cat", "dog", "fox", "rabbit", "bear", "mouse", "pig", "cow", "monkey", "bird", "frog", "shark", "dinosaur", "robot", "alien", "monster", "thing"] as const;
export const HAIR = ["none", "short", "messy", "ponytail", "long", "bob", "bun", "curly", "mohawk"] as const;
export const HATS = ["none", "cap", "beanie", "chef", "top-hat", "crown", "pirate", "wizard", "cowboy", "hard-hat", "party", "halo", "headphones", "nightcap", "space-helmet"] as const;
export const FACE_WEAR = ["none", "glasses", "sunglasses", "eyepatch", "beard", "moustache", "mask"] as const;
export const OUTFITS = ["plain", "apron", "tie", "suit", "coat", "dress", "stripes", "overalls", "belt", "sash", "cape", "backpack", "armour"] as const;

export const SHAPES = ["box", "ball", "cylinder", "cone", "roof"] as const;
export const FACINGS = ["up", "front", "side"] as const;

export const SKIES = ["day", "sunset", "night", "storm", "space", "underwater"] as const;
export const READY_MADE = [
  "tree", "pine", "palm", "bush", "flowers", "cactus", "rock", "house", "shop", "tower", "tent", "fence", "street-lamp", "signpost", "bench",
  "table", "desk", "chair", "sofa", "bed", "shelf", "counter", "fridge", "lamp", "plant", "window", "picture", "clock", "board",
  "crate", "barrel", "chest", "car", "bus", "bicycle", "boat", "ship", "plane", "rocket", "cloud", "sun", "moon", "planet", "campfire",
  "book", "phone", "laptop", "cup", "plate", "cake", "pizza", "coin", "money-bag", "gift", "ball", "trophy", "light-bulb", "heart", "bottle", "microphone",
  "glass", "vase", "bowl", "pan", "egg", "spoon", "broom", "hammer", "key", "letter", "umbrella", "tv", "door", "bathtub", "stove", "ladder",
] as const;

export const ACTIONS = [
  "stand", "talk", "walk-in", "walk", "run", "whisper", "shrug", "point", "present", "cheer", "wave", "clap", "dance", "jump",
  "panic", "shiver", "think", "look-up", "look-down", "nod", "refuse", "laugh", "cry", "sulk", "push", "work", "eat", "sit", "sleep", "fall-over", "swim",
] as const;
export const MOODS = ["happy", "calm", "delighted", "proud", "sly", "shocked", "worried", "scared", "sad", "angry", "tired"] as const;
export const EFFECTS = ["none", "big-head", "size", "float", "copies", "pile"] as const;
export const MOTIONS = ["still", "pop-in", "drop-in", "slide-in", "tip-over", "fall-off", "fly-away", "grow", "shrink", "spin", "bounce", "shake", "break", "vanish"] as const;
export type Species = (typeof SPECIES)[number];
type Hair = (typeof HAIR)[number];
type Hat = (typeof HATS)[number];
type FaceWear = (typeof FACE_WEAR)[number];
type Outfit = (typeof OUTFITS)[number];
export type Shape = (typeof SHAPES)[number];
export type Facing = (typeof FACINGS)[number];
export type Sky = (typeof SKIES)[number];
export type ReadyMade = (typeof READY_MADE)[number];
export type Action = (typeof ACTIONS)[number];
export type Mood = (typeof MOODS)[number];
export type Effect = (typeof EFFECTS)[number];
export type Motion = (typeof MOTIONS)[number];

/** One solid, given as the box it fills, in metres. x and z are its centre; y is its underside, measured from the floor. z grows towards the viewer. */
export interface Piece {
  readonly shape: Shape; readonly color: Color;
  readonly width: number; readonly height: number; readonly depth: number;
  readonly x: number; readonly y: number; readonly z: number;
  /** Where the long axis of a cylinder, cone or roof points. */
  readonly facing: Facing;
  /** Degrees, turning anticlockwise as the viewer sees it. */
  readonly tilt: number;
  /** Written across the front, or empty. */
  readonly text: string;
}
/** An object of the story: a ready-made one in the story's own colour and words, or one built from pieces. */
export interface Thing { readonly id: string; readonly base: ReadyMade | "custom"; readonly color: Color | "natural"; readonly text: string; readonly pieces: Piece[]; /** Whether a fall shatters it. Left out, a ready-made thing behaves as it would in life. */ readonly breaks?: boolean }

export interface Character {
  readonly id: string; readonly species: Species;
  /** For the species "thing": which thing has come alive. Otherwise empty. */
  readonly madeOf: string;
  readonly skin: Color; readonly top: Color; readonly legs: Color;
  readonly hair: Hair; readonly hairColor: Color;
  readonly hat: Hat; readonly face: FaceWear; readonly outfit: Outfit;
  /** Colour of the hat and of the outfit's extra parts. */
  readonly accent: Color;
  /** 1 is a grown-up. */
  readonly height: number;
}

const isReadyMade = (name: string): name is ReadyMade => (READY_MADE as readonly string[]).includes(name);
/** What is meant by a name: one of these things, or a ready-made one as it comes. */
export const thingNamed = (things: readonly Thing[], name: string): Thing | undefined =>
  things.find(({ id }) => id === name) ?? (isReadyMade(name) ? { id: name, base: name, color: "natural", text: "", pieces: [] } : undefined);
