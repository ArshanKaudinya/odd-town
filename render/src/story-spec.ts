/**
 * What a script writer may ask for. A story brings its own characters, places and things, described with closed sets
 * of words and simple solids. It never contains animation code, so any story that passes `storyProblems` can be filmed.
 */
import type { Color } from "./colors.ts";

export const SPECIES = ["person", "cat", "dog", "fox", "rabbit", "bear", "mouse", "pig", "cow", "monkey", "bird", "frog", "shark", "dinosaur", "robot", "alien", "monster", "thing"] as const;
export const HAIR = ["none", "short", "messy", "ponytail", "long", "bob", "bun", "curly", "mohawk"] as const;
export const HATS = ["none", "cap", "beanie", "chef", "top-hat", "crown", "pirate", "wizard", "cowboy", "hard-hat", "party", "halo", "headphones", "nightcap", "space-helmet"] as const;
export const FACE_WEAR = ["none", "glasses", "sunglasses", "eyepatch", "beard", "moustache", "mask"] as const;
export const OUTFITS = ["plain", "apron", "tie", "suit", "coat", "dress", "stripes", "overalls", "belt", "sash", "cape", "backpack", "armour"] as const;

export const SHAPES = ["box", "ball", "cylinder", "cone", "roof"] as const;
export const FACINGS = ["up", "front", "side"] as const;

export const SKIES = ["day", "sunset", "night", "storm", "space", "underwater"] as const;
export const GROUNDS = ["grass", "sand", "snow", "stone", "dirt", "road", "wood", "tiles", "carpet", "metal", "water", "moon"] as const;
export const BACKDROPS = ["none", "town", "city", "hills", "mountains", "forest", "desert", "sea"] as const;
export const ROWS = ["beside", "behind", "far", "wall", "above"] as const;

export const READY_MADE = [
  "tree", "pine", "palm", "bush", "flowers", "cactus", "rock", "house", "shop", "tower", "tent", "fence", "street-lamp", "signpost", "bench",
  "table", "desk", "chair", "sofa", "bed", "shelf", "counter", "fridge", "lamp", "plant", "window", "picture", "clock", "board",
  "crate", "barrel", "chest", "car", "bus", "bicycle", "boat", "ship", "plane", "rocket", "cloud", "sun", "moon", "planet", "campfire",
  "book", "phone", "laptop", "cup", "plate", "cake", "pizza", "coin", "money-bag", "gift", "ball", "trophy", "light-bulb", "heart", "bottle", "microphone",
] as const;

/** The ready-made things that hang; every other one needs a floor. */
export const WALL_THINGS: readonly ReadyMade[] = ["window", "picture", "clock", "board"];

export const ACTIONS = [
  "stand", "talk", "walk-in", "walk", "run", "whisper", "shrug", "point", "present", "cheer", "wave", "clap", "dance", "jump",
  "panic", "shiver", "think", "look-up", "look-down", "nod", "refuse", "laugh", "cry", "sulk", "push", "work", "eat", "sit", "sleep", "fall-over", "swim",
] as const;
export const MOODS = ["happy", "calm", "delighted", "proud", "sly", "shocked", "worried", "scared", "sad", "angry", "tired"] as const;
export const EFFECTS = ["none", "big-head", "size", "float", "copies", "pile"] as const;
export const MOTIONS = ["still", "pop-in", "drop-in", "slide-in", "tip-over", "fall-off", "fly-away", "grow", "shrink", "spin", "bounce", "shake", "break", "vanish"] as const;
export const FRAMINGS = ["wide", "medium", "close", "low", "high", "giant"] as const;

export type Species = (typeof SPECIES)[number];
export type Hair = (typeof HAIR)[number];
export type Hat = (typeof HATS)[number];
export type FaceWear = (typeof FACE_WEAR)[number];
export type Outfit = (typeof OUTFITS)[number];
export type Shape = (typeof SHAPES)[number];
export type Facing = (typeof FACINGS)[number];
export type Sky = (typeof SKIES)[number];
export type Ground = (typeof GROUNDS)[number];
export type Backdrop = (typeof BACKDROPS)[number];
export type Row = (typeof ROWS)[number];
export type ReadyMade = (typeof READY_MADE)[number];
export type Action = (typeof ACTIONS)[number];
export type Mood = (typeof MOODS)[number];
export type Effect = (typeof EFFECTS)[number];
export type Motion = (typeof MOTIONS)[number];
export type Framing = (typeof FRAMINGS)[number];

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
export interface Thing { readonly id: string; readonly base: ReadyMade | "custom"; readonly color: Color | "natural"; readonly text: string; readonly pieces: Piece[] }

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

export interface Placement { readonly thing: string; readonly row: Row }
export interface Place {
  readonly id: string; readonly indoors: boolean; readonly sky: Sky; readonly ground: Ground;
  readonly wall: Color; readonly backdrop: Backdrop;
  /** Left to right within each row. */
  readonly things: Placement[];
}

export interface CastMember {
  readonly who: string; readonly action: Action; readonly mood: Mood;
  /** A thing in their hand, or empty. */
  readonly holds: string;
  readonly effect: Effect;
  /** What a pile on their head is made of, or empty. */
  readonly pileOf: string;
  readonly level: number; readonly levelAfter: number;
}
export interface Exhibit {
  readonly thing: string; readonly motion: Motion;
  /** The second exhibit may rest on the first. */
  readonly onTop: boolean;
}
export interface Shot {
  readonly startWord: number; readonly place: string; readonly framing: Framing;
  readonly cast: CastMember[];
  /** Things on stage with the cast, as large as the people so nobody can miss them. */
  readonly exhibits: Exhibit[];
  /** The word on which effects, motions and the sticker land. */
  readonly hitWord: number;
  readonly sticker: string;
  readonly crowd: boolean;
}
export interface Line { readonly text: string; readonly highlight: string; readonly shots: Shot[] }
export interface Story { readonly title: string; readonly characters: Character[]; readonly things: Thing[]; readonly places: Place[]; readonly lines: Line[] }

export const LIMITS = {
  title: 40, lines: [5, 12], words: [30, 95], wordsPerLine: 18, shotsPerLine: 3, castPerShot: 3, exhibitsPerShot: 2, sticker: 12,
  characters: 4, things: 8, places: 4, placements: 10, pieces: 14, thingSize: 8, text: 14, height: [0.6, 1.4],
} as const;
export const MAX_LEVEL = 4;
export const minimumLevel = (effect: Effect) => (effect === "size" ? -2 : 0);

export const wordsOf = (text: string) => text.trim().split(/\s+/).filter(Boolean);
const isReadyMade = (name: string): name is ReadyMade => (READY_MADE as readonly string[]).includes(name);
/** The thing a story means by a name: one of its own, or a ready-made one as it comes. */
export const thingNamed = (story: Pick<Story, "things">, name: string): Thing | undefined =>
  story.things.find(({ id }) => id === name) ?? (isReadyMade(name) ? { id: name, base: name, color: "natural", text: "", pieces: [] } : undefined);

const within = (value: number, [low, high]: readonly [number, number]) => Number.isFinite(value) && value >= low && value <= high;
const REACH = 0.15;
const touching = (a: Piece, b: Piece) =>
  Math.abs(a.x - b.x) <= (a.width + b.width) / 2 + REACH && Math.abs(a.z - b.z) <= (a.depth + b.depth) / 2 + REACH
  && a.y <= b.y + b.height + REACH && b.y <= a.y + a.height + REACH;
/** Pieces that hang in the air, joined to nothing. */
const loosePieces = (pieces: readonly Piece[]) => {
  const joined = new Set<Piece>(pieces.slice(0, 1));
  for (const piece of joined) for (const other of pieces) if (touching(piece, other)) joined.add(other);
  return pieces.filter((piece) => !joined.has(piece));
};

/** How far `from` must move along one axis for its span to reach the span of `to`. */
const reachAcross = (from: readonly [number, number], to: readonly [number, number]) => (from[0] > to[1] ? to[1] - from[0] : from[1] < to[0] ? to[0] - from[1] : 0);
const spansOf = (p: Piece) => [[p.x - p.width / 2, p.x + p.width / 2], [p.y, p.y + p.height], [p.z - p.depth / 2, p.z + p.depth / 2]] as const;
/** Slides every floating piece the shortest way until it meets the rest of its thing. */
const joinedUp = (pieces: readonly Piece[]): Piece[] => {
  const settled = [...pieces];
  for (let loose = loosePieces(settled); loose.length; loose = loosePieces(settled)) {
    const joined = settled.filter((piece) => !loose.includes(piece));
    const moves = loose.flatMap((piece) => joined.map((to) => {
      const [a, b] = [spansOf(piece), spansOf(to)];
      const [x, y, z] = [reachAcross(a[0], b[0]), reachAcross(a[1], b[1]), reachAcross(a[2], b[2])];
      return { piece, x, y, z, distance: Math.hypot(x, y, z) };
    }));
    const { piece, x, y, z } = moves.reduce((best, move) => (move.distance < best.distance ? move : best));
    settled[settled.indexOf(piece)] = { ...piece, x: piece.x + x, y: piece.y + y, z: piece.z + z };
  }
  return settled;
};

const nearest = (value: number, low: number, high: number) => Math.min(high, Math.max(low, Math.round(value) || 0));
/** Stands a thing on the floor and centres it, wherever its writer put it. */
const grounded = (pieces: Piece[]): Piece[] => {
  if (!pieces.length) return pieces;
  const middle = (low: (p: Piece) => number, high: (p: Piece) => number) => (Math.min(...pieces.map(low)) + Math.max(...pieces.map(high))) / 2;
  const [x, z] = [middle((p) => p.x - p.width / 2, (p) => p.x + p.width / 2), middle((p) => p.z - p.depth / 2, (p) => p.z + p.depth / 2)];
  const floor = Math.min(...pieces.map((p) => p.y));
  return pieces.map((p) => ({ ...p, x: p.x - x, y: p.y - floor, z: p.z - z }));
};
const hangs = (story: Story, name: string) => {
  const base = thingNamed(story, name)?.base;
  return base === undefined || base === "custom" || WALL_THINGS.includes(base);
};
/** Settles slips that have only one sensible reading, so a writer is only sent back for real problems. */
export const tidied = (story: Story): Story => ({
  ...story,
  things: story.things.map((thing) => ({ ...thing, pieces: thing.base === "custom" ? grounded(joinedUp(thing.pieces)) : [] })),
  characters: story.characters.map((c) => ({ ...c, height: Math.min(LIMITS.height[1], Math.max(LIMITS.height[0], c.height)), madeOf: c.species === "thing" ? c.madeOf : "" })),
  places: story.places.map((place) => ({
    ...place, backdrop: place.sky === "underwater" && place.backdrop === "sea" ? "none" : place.backdrop,
    things: place.things.slice(0, LIMITS.placements).map(({ thing, row }) => ({ thing, row: row === "wall" && !(place.indoors && hangs(story, thing)) ? "behind" : row })),
  })),
  lines: story.lines.map((line) => {
    const words = wordsOf(line.text).length;
    return {
      ...line,
      shots: line.shots.map((shot, s) => {
        const startWord = s ? shot.startWord : 0;
        const exhibits = shot.exhibits.slice(0, LIMITS.exhibitsPerShot).map((exhibit, e): Exhibit => {
          const onTop = exhibit.onTop && e === 1;
          return { ...exhibit, onTop, motion: exhibit.motion === "fall-off" && !onTop ? "tip-over" : exhibit.motion };
        });
        const indoors = story.places.find(({ id }) => id === shot.place)?.indoors;
        return {
          ...shot, startWord, exhibits, hitWord: nearest(shot.hitWord, startWord, (line.shots[s + 1]?.startWord ?? words) - 1),
          framing: shot.framing === "giant" && (indoors || !shot.cast.length) ? "low" : shot.framing,
          cast: shot.cast.slice(0, LIMITS.castPerShot).map((member) => {
            const effect = member.effect === "pile" && !member.pileOf ? "none" : member.effect;
            const level = (value: number) => (effect === "none" ? 0 : nearest(value, minimumLevel(effect), MAX_LEVEL));
            return { ...member, effect, level: level(member.level), levelAfter: level(member.levelAfter) };
          }),
        };
      }),
    };
  }),
});

/** Every reason this story could not be filmed, in words a writer can act on. */
export const storyProblems = (story: Story): string[] => {
  const problems: string[] = [];
  const say = (ok: boolean, message: string) => { if (!ok) problems.push(message); };
  const count = (what: string, n: number, low: number, high: number) => say(n >= low && n <= high, `${what}: use ${low} to ${high}; there are ${n}.`);
  const known = (where: string, name: string) => say(thingNamed(story, name) !== undefined, `${where}: there is no thing called "${name}". Add it to things or use a ready-made name.`);

  say(story.title.length > 0 && story.title.length <= LIMITS.title, `The title needs 1 to ${LIMITS.title} characters.`);
  count("characters", story.characters.length, 0, LIMITS.characters);
  count("things", story.things.length, 0, LIMITS.things);
  count("places", story.places.length, 1, LIMITS.places);
  count("lines", story.lines.length, ...LIMITS.lines);
  count("words in total", story.lines.reduce((sum, line) => sum + wordsOf(line.text).length, 0), ...LIMITS.words);
  for (const group of ["characters", "things", "places"] as const) {
    const ids = story[group].map(({ id }) => id);
    say(new Set(ids).size === ids.length && ids.every(Boolean), `Every one of the ${group} needs its own id.`);
  }

  for (const { id, base, text, pieces } of story.things) {
    const at = `Thing "${id}"`;
    say(text.length <= LIMITS.text, `${at}: its text is longer than ${LIMITS.text} characters.`);
    if (base !== "custom") { say(pieces.length === 0, `${at} is ready-made, so its pieces must be empty.`); continue; }
    count(`${at} pieces`, pieces.length, 1, LIMITS.pieces);
    pieces.forEach((piece, p) => {
      const where = `${at}, piece ${p + 1}`;
      say([piece.width, piece.height, piece.depth].every((size) => within(size, [0.01, LIMITS.thingSize])), `${where}: width, height and depth must be 0.01 to ${LIMITS.thingSize} metres.`);
      say(within(piece.x, [-LIMITS.thingSize / 2, LIMITS.thingSize / 2]) && within(piece.z, [-LIMITS.thingSize / 2, LIMITS.thingSize / 2]) && within(piece.y, [0, LIMITS.thingSize]), `${where} is too far from the middle, or below the floor.`);
      say(within(piece.tilt, [-180, 180]), `${where}: tilt must be -180 to 180 degrees.`);
      say(piece.text.length <= LIMITS.text, `${where}: its text is longer than ${LIMITS.text} characters.`);
    });
    for (const loose of loosePieces(pieces)) say(false, `${at}: piece ${pieces.indexOf(loose) + 1} floats in the air. Move it so it touches the others.`);
  }

  for (const { id, species, madeOf, height } of story.characters) {
    say(within(height, LIMITS.height), `Character "${id}": height must be ${LIMITS.height[0]} to ${LIMITS.height[1]}.`);
    if (species === "thing") known(`Character "${id}", madeOf`, madeOf);
  }
  for (const { id, indoors, things } of story.places) {
    count(`Place "${id}" things`, things.length, 0, LIMITS.placements);
    for (const { thing, row } of things) {
      known(`Place "${id}"`, thing);
      say(row !== "wall" || indoors, `Place "${id}": only indoor places have a wall to hang "${thing}" on.`);
    }
  }

  story.lines.forEach((line, l) => {
    const at = `Line ${l + 1}`;
    const words = wordsOf(line.text).length;
    count(`${at} words`, words, 1, LIMITS.wordsPerLine);
    count(`${at} shots`, line.shots.length, 1, LIMITS.shotsPerLine);
    line.shots.forEach((shot, s) => {
      const where = `${at}, shot ${s + 1}`;
      const next = line.shots[s + 1]?.startWord ?? words;
      const place = story.places.find(({ id }) => id === shot.place);
      say(s > 0 || shot.startWord === 0, `${where} must start at word 0.`);
      say(Number.isInteger(shot.startWord) && shot.startWord < next, `${where} must start before the next shot and inside the line.`);
      say(Number.isInteger(shot.hitWord) && shot.hitWord >= shot.startWord && shot.hitWord < next, `${where}: hitWord ${shot.hitWord} must fall between ${shot.startWord} and ${next - 1}.`);
      say(place !== undefined, `${where}: there is no place called "${shot.place}".`);
      say(shot.cast.length + shot.exhibits.length > 0, `${where} shows nothing: give it a cast member or an exhibit.`);
      count(`${where} cast`, shot.cast.length, 0, LIMITS.castPerShot);
      count(`${where} exhibits`, shot.exhibits.length, 0, LIMITS.exhibitsPerShot);
      say(new Set(shot.cast.map(({ who }) => who)).size === shot.cast.length, `${where} lists a character twice.`);
      say(shot.framing !== "giant" || (place?.indoors === false && shot.cast.length > 0), `${where}: the giant framing needs an outdoor place and a character.`);
      say(shot.sticker.length <= LIMITS.sticker, `${where}: the sticker is longer than ${LIMITS.sticker} characters.`);
      shot.exhibits.forEach(({ thing, motion, onTop }, e) => {
        known(`${where} exhibits`, thing);
        say(!onTop || e === 1, `${where}: only the second exhibit can be onTop, resting on the first.`);
        say(motion !== "fall-off" || onTop, `${where}: "fall-off" is for an exhibit that is onTop of another.`);
      });
      for (const { who, holds, effect, pileOf, level, levelAfter } of shot.cast) {
        say(story.characters.some(({ id }) => id === who), `${where}: there is no character called "${who}".`);
        if (holds) known(`${where}, ${who} holds`, holds);
        if (effect === "pile") known(`${where}, ${who} pileOf`, pileOf);
        const range = [minimumLevel(effect), effect === "none" ? 0 : MAX_LEVEL] as const;
        say([level, levelAfter].every((n) => Number.isInteger(n) && within(n, range)), `${where}: with effect "${effect}", the levels of ${who} must be whole numbers from ${range[0]} to ${range[1]}.`);
      }
    });
  });
  return problems;
};

/** Keeps a line's shots in step with its words after someone rewrites the text. */
export const rewriteLine = (line: Line, text: string): Line => {
  const before = Math.max(1, wordsOf(line.text).length);
  const after = Math.max(1, wordsOf(text).length);
  const shots: Shot[] = [];
  for (const shot of line.shots) {
    const startWord = Math.round((shot.startWord * after) / before);
    if (shots.length && startWord <= shots.at(-1)!.startWord) continue;
    if (startWord >= after) continue;
    shots.push({ ...shot, startWord });
  }
  return {
    text, highlight: text.toLowerCase().includes(line.highlight.toLowerCase()) ? line.highlight : "",
    shots: shots.map((shot, i) => {
      const last = (shots[i + 1]?.startWord ?? after) - 1;
      return { ...shot, hitWord: Math.min(last, Math.max(shot.startWord, Math.round((shot.hitWord * after) / before))) };
    }),
  };
};
