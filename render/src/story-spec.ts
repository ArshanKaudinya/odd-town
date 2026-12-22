/**
 * What a script writer may ask for. A story brings its own characters, places and things, described with closed sets
 * of words, simple solids and movement written as beats. It never contains code, so any story that passes `storyProblems` can be filmed.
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

/** How a beat gets to where it is going. */
export const PACES = ["snap", "quick", "smooth", "slow", "springy", "heavy"] as const;
type Range = readonly [number, number];
/** Everything on a body a story can move, and how far. "near" is the side of whoever or whatever they are facing, and plus always means towards them. */
export const BODY_PARTS = {
  "near-arm-forward": [-60, 170], "near-arm-out": [-30, 170], "near-elbow": [0, 150], "far-arm-forward": [-60, 170], "far-arm-out": [-30, 170], "far-elbow": [0, 150],
  "near-leg": [-60, 100], "far-leg": [-60, 100], crouch: [0, 100], stretch: [-40, 50],
  lean: [-45, 70], tip: [-100, 100], turn: [-180, 180], "head-turn": [-90, 90], "head-tilt": [-40, 40], "head-nod": [-35, 45],
  sideways: [-3, 3], forward: [-2, 1.5], up: [0, 2.5], size: [30, 250], tremble: [0, 100],
  "look-sideways": [-100, 100], "look-up": [-100, 100], brows: [-100, 120], "eyes-open": [0, 130], "mouth-open": [0, 100],
} as const satisfies Record<string, Range>;
export const THING_PARTS = { sideways: [-4, 4], forward: [-2, 1.5], up: [0, 5], turn: [-720, 720], tip: [-180, 180], size: [0, 300], tremble: [0, 100] } as const satisfies Record<string, Range>;
export const CAMERA_PARTS = { zoom: [50, 220], orbit: [-70, 70], height: [-12, 55], roll: [-20, 20], sideways: [-2, 2], up: [-1, 2], shake: [0, 100] } as const satisfies Record<string, Range>;
export const partsOf = <Part extends string>(parts: Record<Part, unknown>) => Object.keys(parts) as Part[];
export type Pace = (typeof PACES)[number];
export type BodyPart = keyof typeof BODY_PARTS;
export type ThingPart = keyof typeof THING_PARTS;
export type CameraPart = keyof typeof CAMERA_PARTS;
/** From the word `at`, a part moves to `to`. With `repeats`, it goes there and back that many times a second instead of staying. */
export interface Beat<Part extends string> { readonly at: number; readonly part: Part; readonly to: number; readonly pace: Pace; readonly repeats: number }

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
  /** What they say, shown in a bubble. Stories written before there were bubbles leave it out. */
  readonly says?: string;
  readonly effect: Effect;
  /** What a pile on their head is made of, or empty. */
  readonly pileOf: string;
  readonly level: number; readonly levelAfter: number;
  /** What the face changes to on the hit word. Left out when it stays the same. */
  readonly moodAfter?: Mood;
  /** Movement written for this moment, played over the action. */
  readonly beats?: Beat<BodyPart>[];
}
export interface Exhibit {
  readonly thing: string; readonly motion: Motion;
  /** The second exhibit may rest on the first. */
  readonly onTop: boolean;
  readonly beats?: Beat<ThingPart>[];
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
  readonly camera?: Beat<CameraPart>[];
}
export interface Line { readonly text: string; readonly highlight: string; readonly shots: Shot[] }
export interface Story { readonly title: string; readonly characters: Character[]; readonly things: Thing[]; readonly places: Place[]; readonly lines: Line[] }

export const LIMITS = {
  title: 40, lines: [1, 26], words: [5, 180], wordsPerLine: 18, shotsPerLine: 3, castPerShot: 3, exhibitsPerShot: 2, sticker: 12, says: 32, beats: 14, repeats: 12,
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
const held = (value: number, [low, high]: Range) => Math.min(high, Math.max(low, value || 0));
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
/** What a thing looks like to a viewer: two laptops are the same laptop, whatever a story calls them. */
const looksLike = (story: Story, name: string) => { const thing = thingNamed(story, name); return thing && thing.base !== "custom" ? thing.base : name; };
/** The things that some of a cast are made of. */
const aliveIn = (story: Story, cast: readonly CastMember[]) => cast.flatMap(({ who }) => story.characters.filter(({ id, species }) => id === who && species === "thing").map(({ madeOf }) => looksLike(story, madeOf)));
/** What a place would show twice, because a shot there has it on stage, in a hand or alive. */
const onStageIn = (story: Story, place: string) => new Set(story.lines.flatMap(({ shots }) => shots).filter((shot) => shot.place === place)
  .flatMap(({ exhibits, cast }) => [...[...exhibits.map(({ thing }) => thing), ...cast.map(({ holds }) => holds)].filter(Boolean).map((name) => looksLike(story, name)), ...aliveIn(story, cast)]));
/** A bare wall fills half of a tall picture, so every room gets something on it. */
const WALL_DRESSING: readonly Placement[] = [{ thing: "window", row: "wall" }, { thing: "picture", row: "wall" }];

const tidiedBeats = <Part extends string>(beats: readonly Beat<Part>[] = [], ranges: Record<Part, Range>, first: number, last: number): Beat<Part>[] =>
  beats.slice(0, LIMITS.beats).map((beat) => ({ ...beat, at: nearest(beat.at, first, last), to: held(beat.to, ranges[beat.part]), repeats: held(beat.repeats, [0, LIMITS.repeats]) })).sort((a, b) => a.at - b.at);
/** As many whole words as there is room for. */
const fitting = (text: string, most: number) => {
  const words = wordsOf(text);
  while (words.length > 1 && words.join(" ").length > most) words.pop();
  return words.join(" ").slice(0, most);
};
const tidiedPiece = (piece: Piece): Piece => {
  const size = (value: number) => held(value, [0.01, LIMITS.thingSize]);
  return { ...piece, width: size(piece.width), height: size(piece.height), depth: size(piece.depth), tilt: turned(piece.tilt), text: fitting(piece.text, LIMITS.text) };
};
const turned = (degrees: number) => (((degrees + 180) % 360) + 360) % 360 - 180;

const partsOfName = (name: string) => name.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean).map((part) => part.replace(/s$/, ""));
/** Slips such as "coffee-mug" for "mug" or "Desks" for "desk": the known name that says the same, or part of the same. */
const meant = (name: string, known: readonly string[]): string => {
  if (!name || known.includes(name)) return name;
  const said = partsOfName(name);
  const shared = known.map((candidate) => {
    const parts = partsOfName(candidate);
    const [fewer, more] = parts.length < said.length ? [parts, said] : [said, parts];
    return { candidate, words: fewer.length && fewer.every((part) => more.includes(part)) ? fewer.length : 0 };
  });
  const best = shared.reduce((a, b) => (b.words > a.words ? b : a), { candidate: name, words: 0 });
  return best.candidate;
};
/** Every name in a story leads to something, as far as it can be told what was meant. */
const renamed = (story: Story): Story => {
  const [things, people, places] = [[...story.things.map(({ id }) => id), ...READY_MADE], story.characters.map(({ id }) => id), story.places.map(({ id }) => id)];
  const thingFor = (name: string) => meant(name, things);
  return {
    ...story,
    characters: story.characters.map((character) => ({ ...character, madeOf: thingFor(character.madeOf) })),
    places: story.places.map((place) => ({ ...place, things: place.things.map((placement) => ({ ...placement, thing: thingFor(placement.thing) })) })),
    lines: story.lines.map((line) => ({ ...line, shots: line.shots.map((shot) => ({
      ...shot, place: meant(shot.place, places),
      cast: shot.cast.map((member) => ({ ...member, who: meant(member.who, people), holds: thingFor(member.holds), pileOf: thingFor(member.pileOf) })).filter(({ who }, i, all) => all.findIndex((other) => other.who === who) === i),
      exhibits: shot.exhibits.map((exhibit) => ({ ...exhibit, thing: thingFor(exhibit.thing) })),
    })) })),
  };
};

/** Settles slips that have only one sensible reading, so a writer is only sent back for real problems. */
export const tidied = (story: Story): Story => settled(renamed(story));
const settled = (story: Story): Story => ({
  ...story,
  things: story.things.map((thing) => ({ ...thing, text: fitting(thing.text, LIMITS.text), pieces: thing.base === "custom" ? grounded(joinedUp(thing.pieces.map(tidiedPiece))) : [] })),
  characters: story.characters.map((c) => ({ ...c, height: Math.min(LIMITS.height[1], Math.max(LIMITS.height[0], c.height)), madeOf: c.species === "thing" ? c.madeOf : "", face: c.face === "mask" && c.species !== "person" ? "none" : c.face })),
  places: story.places.map((place) => {
    const onStage = onStageIn(story, place.id);
    const things = place.things.filter(({ thing }) => !onStage.has(looksLike(story, thing))).slice(0, LIMITS.placements)
      .map(({ thing, row }): Placement => ({ thing, row: row === "wall" && !(place.indoors && hangs(story, thing)) ? "behind" : row }));
    const bare = place.indoors && !things.some(({ row }) => row === "wall") && things.length + WALL_DRESSING.length <= LIMITS.placements;
    return { ...place, backdrop: place.sky === "underwater" && place.backdrop === "sea" ? "none" : place.backdrop, things: bare ? [...things, ...WALL_DRESSING] : things };
  }),
  lines: story.lines.map((line) => {
    const words = wordsOf(line.text).length;
    const shots = line.shots.reduce<Shot[]>((kept, shot) => {
      const startWord = kept.length ? shot.startWord : 0;
      return startWord < words && startWord > (kept.at(-1)?.startWord ?? -1) ? [...kept, { ...shot, startWord }] : kept;
    }, []);
    return {
      ...line,
      shots: shots.map((shot, s) => {
        const { startWord } = shot;
        const lastWord = (shots[s + 1]?.startWord ?? words) - 1;
        const alive = new Set(aliveIn(story, shot.cast));
        const exhibits = shot.exhibits.filter(({ thing }) => !alive.has(looksLike(story, thing))).slice(0, LIMITS.exhibitsPerShot).map((exhibit, e): Exhibit => {
          const onTop = exhibit.onTop && e === 1;
          return { ...exhibit, onTop, beats: tidiedBeats(exhibit.beats, THING_PARTS, startWord, lastWord), motion: exhibit.motion === "fall-off" && !onTop ? "tip-over" : exhibit.motion };
        });
        const speaker = shot.cast.findIndex(({ says }) => says?.trim());
        const shown = new Set([...alive, ...exhibits.map(({ thing }) => looksLike(story, thing))]);
        const indoors = story.places.find(({ id }) => id === shot.place)?.indoors;
        return {
          ...shot, exhibits, camera: tidiedBeats(shot.camera, CAMERA_PARTS, startWord, lastWord), sticker: speaker >= 0 ? "" : fitting(shot.sticker, LIMITS.sticker), hitWord: nearest(shot.hitWord, startWord, lastWord),
          framing: shot.framing === "giant" && (indoors || !shot.cast.length) ? "low" : shot.framing,
          cast: shot.cast.slice(0, LIMITS.castPerShot).map((member, m) => {
            const effect = member.effect === "pile" && !member.pileOf ? "none" : member.effect;
            const level = (value: number) => (effect === "none" ? 0 : nearest(value, minimumLevel(effect), MAX_LEVEL));
            return { ...member, holds: shown.has(looksLike(story, member.holds)) ? "" : member.holds, says: m === speaker ? member.says!.trim() : "", effect, level: level(member.level), levelAfter: level(member.levelAfter), beats: tidiedBeats(member.beats, BODY_PARTS, startWord, lastWord) };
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
      for (const { who, holds, says = "", effect, pileOf, level, levelAfter } of shot.cast) {
        say(story.characters.some(({ id }) => id === who), `${where}: there is no character called "${who}".`);
        if (holds) known(`${where}, ${who} holds`, holds);
        say(says.length <= LIMITS.says, `${where}: what ${who} says is longer than ${LIMITS.says} characters.`);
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
  const moved = <Part extends string>(beats?: Beat<Part>[]) => beats?.map((beat) => ({ ...beat, at: Math.min(after - 1, Math.round((beat.at * after) / before)) }));
  for (const shot of line.shots) {
    const startWord = Math.round((shot.startWord * after) / before);
    if (shots.length && startWord <= shots.at(-1)!.startWord) continue;
    if (startWord >= after) continue;
    shots.push({ ...shot, startWord, camera: moved(shot.camera), cast: shot.cast.map((m) => ({ ...m, beats: moved(m.beats) })), exhibits: shot.exhibits.map((e) => ({ ...e, beats: moved(e.beats) })) });
  }
  return {
    text, highlight: text.toLowerCase().includes(line.highlight.toLowerCase()) ? line.highlight : "",
    shots: shots.map((shot, i) => {
      const last = (shots[i + 1]?.startWord ?? after) - 1;
      return { ...shot, hitWord: Math.min(last, Math.max(shot.startWord, Math.round((shot.hitWord * after) / before))) };
    }),
  };
};
