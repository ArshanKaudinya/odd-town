import type { Color } from "../../render/src/colors.ts";
import type { Character } from "../../render/src/story-spec.ts";
import { readHouse, type House } from "./house.ts";
import { lookFrom, readLook, type Look } from "./look.ts";
import { number, record } from "./reading.ts";

export interface Resident {
  readonly id: string; readonly name: string; readonly look: Look;
  /** What they do all day, as it follows "the". */ readonly job: string;
  /** How they take things. See `voices.ts`. */ readonly voice?: string;
  /** What their house looks like, for those who built one. */ readonly house?: House;
  readonly home: string; readonly work: string;
  /** What they want more than anything, as it follows "wants". */ readonly want: string;
  /** What everybody knows them for, as a whole sentence. */ readonly known: string;
  /** When they get up and go to bed, in hours. Past midnight counts on from 24. */ readonly wakes: number; readonly sleeps: number;
}

const look = (id: string, looks: Partial<Character>): Character => ({
  id, species: "person", madeOf: "", skin: "skin-light", top: "blue", legs: "navy", hair: "short", hairColor: "dark-brown",
  hat: "none", face: "none", outfit: "plain", accent: "red", height: 1, ...looks,
});
const animal = (species: Character["species"], fur: Color, looks: Partial<Character>): Partial<Character> => ({ species, skin: fur, hair: "none", ...looks });

type Sketch = Omit<Resident, "id" | "look"> & { readonly looks: Partial<Character> };
const SKETCHES: Record<string, Sketch> = {
  odile: {
    name: "Odile", job: "baker", home: "bakery", work: "bakery", want: "to win a bread prize that nobody is giving out",
    known: "She names every loaf and says goodbye when it is sold.", wakes: 4.5, sleeps: 21.5,
    looks: animal("bear", "brown", { top: "white", legs: "brown", hat: "chef", outfit: "apron", accent: "pink", height: 1.12 }),
  },
  gus: {
    name: "Gus", job: "hardware man", home: "hardware", work: "hardware", want: "eleven centimetres of pavement back",
    known: "He measures things that did not ask.", wakes: 6, sleeps: 23,
    looks: { skin: "skin-tan", top: "yellow", legs: "blue", hair: "messy", hairColor: "grey", face: "moustache", outfit: "overalls", accent: "blue", height: 0.98 },
  },
  mayor: {
    name: "Mayor Plum", job: "mayor", home: "townhall", work: "townhall", want: "a statue, ideally of someone very like him",
    known: "He was the only one who came to the election.", wakes: 8, sleeps: 24,
    looks: animal("cat", "dark-grey", { top: "purple", legs: "black", hat: "top-hat", outfit: "sash", accent: "gold", height: 0.92 }),
  },
  nell: {
    name: "Nell", job: "reporter", home: "paper", work: "paper", want: "one story that is true and interesting at the same time",
    known: "She has printed four corrections of the same correction.", wakes: 6.5, sleeps: 25,
    looks: animal("fox", "orange", { top: "green", legs: "dark-grey", face: "glasses", outfit: "coat", accent: "tan" }),
  },
  dot: {
    name: "Dot", job: "lemonade seller", home: "cottage", work: "stand", want: "to own the street by the summer",
    known: "She is eight and has never lost a negotiation.", wakes: 7, sleeps: 20.5,
    looks: { skin: "skin-brown", top: "red", legs: "navy", hair: "ponytail", hairColor: "black", hat: "none", outfit: "stripes", accent: "yellow", height: 0.66 },
  },
  kevin: {
    name: "Kevin", job: "accountant", home: "flat", work: "bank", want: "to be invited to something",
    known: "He is a robot. Nobody has told him.", wakes: 6, sleeps: 22,
    looks: animal("robot", "light-grey", { top: "light-blue", legs: "grey", outfit: "tie", accent: "red" }),
  },
  bertrand: {
    name: "Bertrand", job: "café owner", home: "cafe", work: "cafe", want: "to be told he is warm",
    known: "He is a fridge and takes it personally.", wakes: 7, sleeps: 24.5,
    looks: { species: "thing", madeOf: "fridge", skin: "white", legs: "dark-grey", height: 1 },
  },
  stoop: {
    name: "Officer Stoop", job: "police force", home: "station", work: "station", want: "to solve the case of her own missing sandwich",
    known: "The sandwich case is now in its ninth year.", wakes: 7, sleeps: 23.5,
    looks: animal("dog", "tan", { top: "navy", legs: "navy", hat: "cap", outfit: "belt", accent: "navy", height: 1.02 }),
  },
  ivo: {
    name: "Ivo", job: "retired pirate", home: "boathouse", work: "boathouse", want: "nobody to notice he is afraid of water",
    known: "He drinks his tea with his eyes shut.", wakes: 9, sleeps: 26,
    looks: animal("frog", "green", { top: "dark-red", legs: "brown", hat: "pirate", face: "eyepatch", outfit: "belt", accent: "black", height: 0.88 }),
  },
  agnes: {
    name: "Agnes", job: "knitter", home: "cottage", work: "cottage", want: "to know everything first",
    known: "She has never been wrong, only early.", wakes: 5.5, sleeps: 22,
    looks: { skin: "skin-light", top: "lavender", legs: "purple", hair: "bun", hairColor: "white", face: "glasses", outfit: "dress", accent: "pink", height: 0.86 },
  },
  tobias: {
    name: "Tobias", job: "postman", home: "flat", work: "post", want: "a letter of his own",
    known: "He reads the postcards aloud, with voices.", wakes: 5, sleeps: 21.5,
    looks: animal("bird", "light-blue", { top: "blue", legs: "dark-grey", hat: "cap", outfit: "backpack", accent: "brown", height: 0.9 }),
  },
  lorna: {
    name: "Lorna", job: "newest neighbour", home: "tower", work: "tower", want: "to be taken for a local",
    known: "She says she is from two towns over. Her car has no wheels and hovers.", wakes: 10, sleeps: 28,
    looks: animal("alien", "lime", { top: "teal", legs: "navy", outfit: "cape", accent: "purple" }),
  },
};
export const RESIDENTS: readonly Resident[] = Object.entries(SKETCHES).map(([id, { looks, ...sketch }]) => ({ id, ...sketch, look: lookFrom(look(id, looks)) }));
/** Reads somebody from the store, whether they were made before there were looks or since. */
export const readResident = (value: unknown): Resident => {
  const { id, name, job, voice, house, home, work, want, known, wakes, sleeps, look: worn } = record(value);
  return {
    id: String(id), name: String(name), look: readLook(worn), job: String(job), home: String(home), work: String(work), want: String(want), known: String(known), wakes: number(wakes, 7), sleeps: number(sleeps, 23),
    ...(typeof voice === "string" && { voice }), ...(house !== undefined && { house: readHouse(house) }),
  };
};

const TITLES = new Set(["Officer", "Mayor", "Lord", "Lady", "Sir", "Dame", "King", "Queen", "Prince", "Princess", "Captain", "Doctor", "Dr", "Mr", "Mrs", "Ms", "Miss", "The", "Little", "Big"]);
/** What to call somebody for short. On their own, titles could be anybody. */
export const shortName = (name: string) => { const [first = name, second] = name.split(" "); return second && TITLES.has(first) ? `${first} ${second}` : first; };
/** A name made from an id, for whoever comes along with an idea. */
export const nameFrom = (id: string) => id.split("-").map((word) => word.replace(/^./, (letter) => letter.toUpperCase())).join(" ");
