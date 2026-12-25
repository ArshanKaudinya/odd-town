/** What people start from when they make their character and have it do things. Whatever is on these lists is known to be fit for the street; anything else that is typed has to be judged first. */
import type { Mood, ReadyMade } from "../../render/src/story-spec.ts";
import { RESIDENTS } from "./residents.ts";
import { isSafe, plain } from "./safety.ts";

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

/** What fits in a hand. */
export const HOLDS = ["cake", "letter", "umbrella", "trophy", "heart", "gift", "coin", "key", "hammer", "broom", "book", "phone", "cup", "egg", "microphone", "pizza", "bottle"] as const satisfies readonly ReadyMade[];

const listed = (words: string) => words.trim().split(/\s+/);
export const FIRST_NAMES = listed(`
  Abel Ada Alma Amos Anya Archie Asha Basil Bea Benno Bess Biscuit Blossom Bo Bramble Bruno Button Cato Cedric Clem Clover Coco Cosmo Custard Daisy Dara Dilys Dolly Duke Ebba Edie Elio Elsie Enzo Etta Ezra
  Farid Fern Fitz Flo Freya Fudge Ginger Greta Hattie Hazel Hector Hugo Ida Ines Ira Iris Isko Jasper Jem Jojo Juno Kofi Kiki Lars Leif Lena Lottie Lulu Mabel Maple Marlo Maya Milo Mimi Minnow Moss Muffin
  Nico Nils Nora Noodle Olive Omar Opal Orla Oscar Otis Otto Pablo Pearl Pebble Percy Petra Pickle Pip Poppy Priya Quill Radish Ravi Remy Rhubarb Rita Rolo Rosa Ruby Rufus Sage Saffron Sami Sid Sol Sprout Stella Sven
  Tansy Tavi Teddy Thea Tilly Toto Truffle Tully Turnip Uma Umber Vera Vito Waffle Walter Wanda Willa Winnie Wren Yara Yuki Yusuf Zelda Zeno Ziggy Zola`);
export const LAST_NAMES = listed(`
  Acorn Appleby Barnacle Bellweather Birdwhistle Bramblewood Breadcrumb Bumble Buttercup Candlewick Cartwheel Cloudberry Cobblestone Crumpet Dandelion Dewdrop Doorbell Featherstone Fernsby Fiddlesticks Figgins Flannel Fogg
  Gingersnap Goodweather Gooseberry Hatstand Haystack Hedgerow Honeycomb Humdinger Jellybean Kettle Ladle Lampshade Lanternby Lollop Marigold Marmalade Marzipan Meadows Merryweather Mittens Mumbles Nutmeg Oddfellow Oatcake
  Paperclip Parsnip Pepperpot Periwinkle Picklewick Pinwheel Plumtree Pocket Porridge Puddle Pumpernickel Quackers Quimby Rainwater Riddle Rumpus Sandcastle Saucepan Scribbles Shoelace Skylark Snowdrop Sparrow Spindle Sprocket
  Stopwatch Swallowtail Tambourine Teacup Thimble Thistledown Tiddlywink Toadstool Toffee Trombone Tumbleweed Twiddle Umbrella Velvet Waddle Wellington Whistle Wigglesworth Windmill Wobbleton Woolly Yesterday Zigzag`);
export const SIGNS = listed("HATS PIANOS SOUP SOCKS MAPS KEYS CLOCKS BEES BUNS CHEESE PICKLES KITES LAMPS SPOONS BOOKS PAINT SHOES TEA JAM PIES TOYS WOOL ROPES BELLS DRUMS PLANTS PUZZLES BUTTONS UMBRELLAS SNAILS ROBOTS MAGIC MOON LOST FOUND QUIET ODDS ENDS HOME MUSEUM LIBRARY DENTIST GARAGE STUDIO THEATRE NOODLES WAFFLES ADVICE REPAIRS SECRETS");
const TAKEN = new Set(RESIDENTS.flatMap(({ name }) => [name, ...name.split(" ")]).map((name) => name.toLowerCase()));
export const LONGEST_NAME = 24;
const NAME = /^\p{L}[\p{L}\p{M}'’. -]*[\p{L}\p{M}.]$/u;
/** The same name, however it is typed. */
export const plainName = (name: string) => plain(name).replace(/[^a-z]+/g, " ").trim();
/** What is wrong with a name, in words for whoever typed it, or nothing. Whether it is kind is for the judge. */
export const nameProblem = (name: string): string | undefined => {
  if (name.length < 2) return "A name needs at least two letters.";
  if (name.length > LONGEST_NAME) return `That name is too long for a letter box. ${LONGEST_NAME} letters at most.`;
  if (!NAME.test(name) || !plainName(name)) return "Letters only, please.";
  if (!isSafe(name)) return "That name is not for the street. Try another.";
  return TAKEN.has(plainName(name)) ? "Somebody on Main Street has that name already." : undefined;
};
/** On the ready-made lists, so nobody has to judge it. */
export const isKnownName = (name: string) => { const [first = "", last, ...more] = name.split(" "); return !more.length && FIRST_NAMES.includes(first) && (last === undefined || LAST_NAMES.includes(last)); };
export const isKnownSign = (sign: string) => sign === "" || SIGNS.includes(sign);
export const isKnownLine = (text: string) => SAYINGS.some((saying) => saying.text === text);
export const isKnownJob = (job: string) => (JOBS as readonly string[]).includes(job);
export const isKnownWant = (want: string) => (WANTS as readonly string[]).includes(want);

export const LONGEST_JOB = 30;
export const LONGEST_WANT = 60;
export const LONGEST_LINE = 80;
export const LONGEST_WISH = 240;
