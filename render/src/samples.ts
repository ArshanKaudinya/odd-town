/** Hand-written stories, each a different kind of reel: examples for the script writer, the reels behind the style cards, and our test set. */
import type { Action, Beat, CastMember, Character, Exhibit, Framing, Line, Mood, Motion, Pace, Piece, Place, Row, Shot, Story, Thing, ThingPart } from "./story-spec.ts";

const character = (id: string, looks: Partial<Character>): Character => ({
  id, species: "person", madeOf: "", skin: "skin-tan", top: "blue", legs: "navy", hair: "none", hairColor: "dark-brown",
  hat: "none", face: "none", outfit: "plain", accent: "red", height: 1, ...looks,
});
const piece = (shape: Piece["shape"], color: Piece["color"], [width, height, depth]: [number, number, number], [x, y, z]: [number, number, number], extras: Partial<Pick<Piece, "facing" | "tilt" | "text">> = {}): Piece =>
  ({ shape, color, width, height, depth, x, y, z, facing: "up", tilt: 0, text: "", ...extras });
const built = (id: string, ...pieces: Piece[]): Thing => ({ id, base: "custom", color: "natural", text: "", pieces });
const readyMade = (id: string, base: Thing["base"], color: Thing["color"], text = ""): Thing => ({ id, base, color, text, pieces: [] });
const place = (id: string, setting: Omit<Place, "id" | "things">, things: Partial<Record<Row, string[]>>): Place =>
  ({ id, ...setting, things: Object.entries(things).flatMap(([row, names]) => names.map((thing) => ({ thing, row: row as Row }))) });
const plays = (who: string, action: Action, mood: Mood, extras: Partial<CastMember> = {}): CastMember => ({ who, action, mood, holds: "", effect: "none", pileOf: "", level: 0, levelAfter: 0, ...extras });
const shows = (thing: string, motion: Motion = "still", onTop = false, beats: Beat<ThingPart>[] = []): Exhibit => ({ thing, motion, onTop, beats });
const beat = <Part extends string>(at: number, part: Part, to: number, pace: Pace = "quick", repeats = 0): Beat<Part> => ({ at, part, to, pace, repeats });
const shot = (startWord: number, where: string, framing: Framing, hitWord: number, extras: Partial<Pick<Shot, "camera" | "cast" | "exhibits" | "sticker" | "crowd">>): Shot => ({ startWord, place: where, framing, hitWord, cast: [], exhibits: [], sticker: "", crowd: false, ...extras });
const line = (text: string, highlight: string, ...shots: Shot[]): Line => ({ text, highlight, shots });

export const SAMPLES = {
  "cats-and-tables": {
    title: "Why Cats Knock Things Over",
    characters: [
      character("cat", { species: "cat", skin: "orange", top: "orange", legs: "orange", height: 0.8 }),
      character("owner", { skin: "skin-brown", top: "teal", legs: "dark-grey", hair: "curly", hairColor: "black", face: "glasses" }),
    ],
    things: [
      readyMade("mug", "cup", "blue"), readyMade("report", "board", "natural", "DAY 1"),
      built("mouse-toy", piece("ball", "light-grey", [0.7, 0.45, 0.5], [0, 0, 0]), piece("ball", "pink", [0.26, 0.26, 0.1], [-0.2, 0.32, 0.05]), piece("cylinder", "pink", [0.5, 0.06, 0.06], [0.55, 0.12, 0], { facing: "side" }), piece("ball", "black", [0.1, 0.1, 0.1], [-0.35, 0.18, 0.05])),
    ],
    places: [
      place("kitchen", { indoors: true, sky: "day", ground: "tiles", wall: "light-blue", backdrop: "none" }, { wall: ["window", "clock"], behind: ["fridge", "counter"], beside: ["plant"] }),
      place("lab", { indoors: true, sky: "day", ground: "metal", wall: "lavender", backdrop: "none" }, { wall: ["report"], behind: ["desk"], beside: ["shelf"] }),
      place("savanna", { indoors: false, sky: "sunset", ground: "grass", wall: "cream", backdrop: "hills" }, { behind: ["bush", "rock"] }),
    ],
    lines: [
      line("Your cat is not clumsy.", "not clumsy", shot(0, "kitchen", "medium", 3, { cast: [plays("cat", "stand", "sly")], exhibits: [shows("table"), shows("mug", "still", true)] })),
      line("Your cat is running an experiment.", "experiment", shot(0, "lab", "wide", 5, { cast: [plays("cat", "present", "proud", { holds: "book" })], sticker: "SCIENCE" })),
      line("Step one, push the mug.", "push the mug", shot(0, "kitchen", "medium", 3, { cast: [plays("cat", "stand", "calm", { says: "Oops.", moodAfter: "sly", beats: [
          beat(0, "look-sideways", -90, "slow"), beat(0, "near-arm-forward", 75, "slow"), beat(0, "lean", 14, "slow"), beat(3, "near-arm-out", 60, "snap"), beat(4, "near-arm-forward", 5, "smooth"), beat(4, "near-arm-out", 5, "smooth"), beat(4, "lean", -6, "smooth"), beat(4, "look-up", 90, "smooth")] })], exhibits: [shows("table"), shows("mug", "fall-off", true)] })),
      line("Step two, watch you scream.", "scream", shot(0, "kitchen", "close", 4, { camera: [beat(4, "zoom", 135, "snap"), beat(4, "shake", 80, "snap")], cast: [plays("owner", "stand", "tired", { moodAfter: "shocked", beats: [
          beat(2, "crouch", 35, "smooth"), beat(4, "crouch", 0, "snap"), beat(4, "stretch", 22, "springy"), beat(4, "near-arm-out", 125, "springy"), beat(4, "far-arm-out", 125, "springy"), beat(4, "tremble", 70, "snap"), beat(4, "mouth-open", 100, "snap")] })] })),
      line("In the wild, a paw tap checks if dinner is alive.", "dinner is alive", shot(0, "savanna", "low", 5, { cast: [plays("cat", "push", "calm")], exhibits: [shows("mouse-toy", "shake")] })),
      line("Your mug never runs. But you always do.", "you always do",
        shot(0, "kitchen", "close", 3, { exhibits: [shows("mug", "still")] }), shot(4, "kitchen", "wide", 7, { cast: [plays("owner", "run", "worried", { holds: "mug" })] })),
      line("So who trained who?", "who trained who", shot(0, "kitchen", "low", 3, { cast: [plays("cat", "sit", "proud", { effect: "size", level: 0, levelAfter: 2 }), plays("owner", "clap", "tired", { says: "Dinner is served." })] })),
    ],
  },
  "dry-captain": {
    title: "The Driest Pirate Alive",
    characters: [
      character("captain", { skin: "skin-light", top: "dark-red", legs: "black", hairColor: "black", hat: "pirate", face: "beard", outfit: "coat", accent: "navy" }),
      character("parrot", { species: "bird", skin: "green", top: "green", legs: "orange", height: 0.6 }),
      character("sailor", { skin: "skin-dark", top: "white", legs: "blue", hair: "short", hairColor: "black", outfit: "stripes", accent: "blue" }),
    ],
    things: [
      readyMade("treasure", "chest", "natural"), readyMade("shore-sign", "signpost", "cream", "NO SWIMMING"),
      built("bathtub", piece("box", "white", [2, 0.7, 1], [0, 0.15, 0]), piece("box", "light-blue", [1.7, 0.06, 0.75], [0, 0.85, 0]), piece("box", "gold", [0.16, 0.45, 0.16], [0.85, 0.85, 0]), piece("box", "gold", [0.4, 0.12, 0.16], [0.7, 1.3, 0]), piece("box", "gold", [0.2, 0.15, 0.7], [-0.8, 0, 0]), piece("box", "gold", [0.2, 0.15, 0.7], [0.8, 0, 0])),
    ],
    places: [
      place("deck", { indoors: false, sky: "day", ground: "wood", wall: "cream", backdrop: "sea" }, { behind: ["barrel", "crate"], beside: ["barrel"] }),
      place("beach", { indoors: false, sky: "day", ground: "sand", wall: "cream", backdrop: "sea" }, { beside: ["palm", "shore-sign"], behind: ["rock"] }),
      place("storm-deck", { indoors: false, sky: "storm", ground: "wood", wall: "cream", backdrop: "sea" }, { behind: ["crate", "barrel"] }),
    ],
    lines: [
      line("Captain Morrow feared nothing.", "feared nothing", shot(0, "deck", "low", 2, { cast: [plays("captain", "stand", "proud"), plays("parrot", "cheer", "delighted")] })),
      line("Except water.", "water", shot(0, "deck", "close", 1, { cast: [plays("captain", "stand", "proud", { moodAfter: "scared", beats: [
          beat(0, "lean", -8, "slow"), beat(1, "look-up", -80, "snap"), beat(1, "head-nod", 20, "snap"), beat(1, "crouch", 45, "heavy"), beat(1, "tremble", 90, "smooth"), beat(1, "near-elbow", 110, "quick"), beat(1, "far-elbow", 110, "quick")] })], sticker: "UH OH" })),
      line("He crossed the sea with his eyes shut.", "eyes shut", shot(0, "storm-deck", "medium", 6, { cast: [plays("captain", "sleep", "scared"), plays("sailor", "look-down", "worried")] })),
      line("He once fought a bathtub, and lost.", "and lost", shot(0, "beach", "wide", 6, { cast: [plays("captain", "fall-over", "shocked")], exhibits: [shows("bathtub", "bounce")] })),
      line("Then the treasure fell overboard.", "overboard", shot(0, "storm-deck", "medium", 3, { cast: [plays("sailor", "panic", "shocked")], exhibits: [shows("treasure", "fly-away")] })),
      line("The crew looked at him. He looked at the parrot.", "parrot",
        shot(0, "storm-deck", "wide", 4, { cast: [plays("captain", "stand", "worried", { beats: [beat(1, "head-turn", 60, "slow"), beat(4, "head-turn", -70, "quick"), beat(4, "look-sideways", -100, "quick"), beat(4, "near-arm-out", 35, "smooth")] }), plays("sailor", "stand", "angry", { beats: [beat(0, "turn", 55, "heavy"), beat(1, "near-elbow", 95), beat(1, "near-arm-out", 45), beat(3, "near-leg", 25, "quick", 3), beat(4, "lean", 16, "slow")] })] }), shot(5, "storm-deck", "close", 9, { cast: [plays("parrot", "refuse", "scared", { says: "Do not look at me." })] })),
      line("The parrot is captain now.", "captain now", shot(0, "deck", "giant", 2, { cast: [plays("parrot", "stand", "proud"), plays("captain", "clap", "sad")] })),
    ],
  },
  "asleep-in-three": {
    title: "Three Ways To Fall Asleep",
    characters: [
      character("sam", { skin: "skin-light", top: "lavender", legs: "purple", hair: "messy", hairColor: "brown", hat: "nightcap", accent: "purple" }),
      character("brain", { species: "thing", madeOf: "brain-lump", skin: "pink", top: "pink", legs: "pink", height: 0.9 }),
    ],
    things: [
      built("brain-lump", piece("ball", "pink", [1.2, 0.95, 1], [0, 0, 0]), piece("ball", "peach", [0.55, 0.4, 0.6], [-0.35, 0.65, 0]), piece("ball", "peach", [0.55, 0.4, 0.6], [0.35, 0.65, 0])),
      readyMade("one", "signpost", "teal", "ONE"), readyMade("two", "signpost", "orange", "TWO"), readyMade("three", "signpost", "purple", "THREE"),
    ],
    places: [
      place("bedroom", { indoors: true, sky: "night", ground: "carpet", wall: "navy", backdrop: "none" }, { wall: ["window", "picture"], behind: ["bed", "shelf"], beside: ["lamp"] }),
      place("dream", { indoors: false, sky: "night", ground: "snow", wall: "cream", backdrop: "mountains" }, { above: ["cloud", "moon", "cloud"] }),
    ],
    lines: [
      line("Three ways to fall asleep faster.", "asleep faster", shot(0, "bedroom", "medium", 3, { cast: [plays("sam", "shrug", "tired")] })),
      line("One. Make the room cold.", "room cold", shot(0, "bedroom", "wide", 4, { cast: [plays("sam", "shiver", "calm")], exhibits: [shows("one", "drop-in")] })),
      line("Two. Put the phone in another room.", "another room", shot(0, "bedroom", "wide", 3, { cast: [plays("sam", "push", "worried")], exhibits: [shows("phone", "fly-away")], sticker: "BYE" })),
      line("Yes, that one too.", "that one too", shot(0, "bedroom", "close", 2, { cast: [plays("sam", "look-down", "sad", { holds: "phone", says: "Five more minutes." })] })),
      line("Three. Tell your brain a boring story.", "boring story", shot(0, "dream", "medium", 5, { cast: [plays("sam", "talk", "calm", { holds: "book" }), plays("brain", "nod", "tired")] })),
      line("Mine is about spreadsheets.", "spreadsheets", shot(0, "dream", "close", 3, { camera: [beat(0, "roll", 6, "slow")], cast: [plays("brain", "sit", "calm", { moodAfter: "tired", beats: [
          beat(0, "eyes-open", 40, "slow"), beat(1, "tip", 18, "slow"), beat(3, "head-nod", 35, "heavy"), beat(3, "eyes-open", 0, "smooth"), beat(3, "stretch", 12, "smooth", 0.6)] })] })),
      line("It has never heard the ending.", "the ending", shot(0, "dream", "wide", 3, { cast: [plays("brain", "sleep", "tired", { effect: "float", level: 1, levelAfter: 3 }), plays("sam", "sleep", "happy")] })),
    ],
  },
  "midnight-bakery": {
    title: "The Bakery That Opens At Midnight",
    characters: [
      character("croissant", { species: "thing", madeOf: "pastry", skin: "tan", top: "tan", legs: "brown", height: 0.8 }),
      character("baker", { skin: "skin-brown", top: "white", legs: "grey", hair: "bun", hairColor: "black", hat: "chef", outfit: "apron", accent: "pink" }),
      character("nurse", { skin: "skin-dark", top: "teal", legs: "teal", hair: "ponytail", hairColor: "black", outfit: "backpack", accent: "navy" }),
    ],
    things: [
      built("pastry", piece("cylinder", "gold", [0.9, 0.8, 0.8], [0, 0, 0], { facing: "side" }), piece("cylinder", "tan", [0.3, 0.66, 0.66], [-0.5, 0.02, 0], { facing: "side" }), piece("cylinder", "tan", [0.3, 0.66, 0.66], [0.5, 0.02, 0], { facing: "side" }), piece("cone", "gold", [0.4, 0.5, 0.5], [-0.82, 0.04, 0], { facing: "side", tilt: 180 }), piece("cone", "gold", [0.4, 0.5, 0.5], [0.82, 0.04, 0], { facing: "side" })),
      readyMade("bakery", "shop", "pink", "CRUMBS"), readyMade("open-sign", "board", "red", "OPEN 12 TO 6"), readyMade("till", "counter", "pink", "CRUMBS"),
    ],
    places: [
      place("street", { indoors: false, sky: "night", ground: "road", wall: "cream", backdrop: "city" }, { far: ["bakery"], beside: ["street-lamp", "bench"] }),
      place("shop-floor", { indoors: true, sky: "night", ground: "wood", wall: "peach", backdrop: "none" }, { wall: ["open-sign"], behind: ["till"], beside: ["shelf"] }),
    ],
    lines: [
      line("It is midnight, and you are hungry.", "hungry", shot(0, "street", "wide", 6, { cast: [plays("nurse", "walk-in", "tired")], crowd: true })),
      line("Everything is closed. Except me.", "Except me",
        shot(0, "street", "medium", 2, { cast: [plays("nurse", "shrug", "sad")] }), shot(3, "shop-floor", "close", 4, { cast: [plays("croissant", "wave", "delighted", { says: "Psst. Over here." })] })),
      line("Crumbs is a bakery for night people.", "night people", shot(0, "shop-floor", "wide", 3, { cast: [plays("baker", "present", "proud", { holds: "cake" }), plays("croissant", "dance", "happy")] })),
      line("Nurses. Drivers. Parents of new babies.", "new babies", shot(0, "shop-floor", "medium", 0, { cast: [plays("nurse", "eat", "delighted", { holds: "cup" }), plays("croissant", "cheer", "delighted", { effect: "copies", level: 0, levelAfter: 3 })] })),
      line("Everything comes out of the oven at one.", "at one", shot(0, "shop-floor", "low", 4, { cast: [plays("baker", "stand", "happy", { effect: "pile", pileOf: "pastry", level: 1, levelAfter: 4 })] })),
      line("By two, I am usually gone.", "usually gone", shot(0, "shop-floor", "close", 5, { cast: [plays("croissant", "look-down", "worried")] })),
      line("Crumbs. Come before I am eaten.", "Come before", shot(0, "street", "giant", 1, { cast: [plays("croissant", "wave", "delighted"), plays("nurse", "run", "happy")] })),
    ],
  },
} satisfies Record<string, Story>;
export type SampleName = keyof typeof SAMPLES;
export const isSample = (value: string): value is SampleName => value in SAMPLES;
