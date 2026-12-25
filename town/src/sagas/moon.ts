/** The moon hands in her notice, because from up there she can see everybody go in to supper. */
import { feel, warm } from "../scenes/arc.ts";
import type { Saga } from "./saga.ts";
import { act, all, arrive, built, burst, change, chapter, choice, disc, ending, move, paint, prop, readyMade, say, sky, solid, task, wear, weather, type Newcomer } from "./writing.ts";

const MOONFACE = built("moonface", [disc("cream", [1.6, 1.6, 0.5], [0, 0, 0]), ...([[-0.45, 1.1, 0.3], [0.5, 1.15, 0.2], [0.55, 0.3, 0.26], [-0.5, 0.25, 0.16]] as const).map(([x, y, size]) => disc("tan", [size, size, 0.04], [x, y, 0.26]))]);
const MOON: Newcomer = { id: "the-moon", species: "thing", madeOf: "moonface", height: 1.3, paint: { skin: "cream", top: "cream", legs: "light-grey" }, eyes: "sleepy" };
const TIDE: Newcomer = { id: "the-tide", species: "monster", height: 1.5, build: { girth: 0.8, arms: 0.4 }, paint: { skin: "blue", belly: "light-blue", top: "blue", legs: "navy" }, eyes: "big", garments: [{ kind: "scarf", color: "white" }] };

const MOON_BUN = built("moon-bun", [solid("ball", "cream", [0.7, 0.45, 0.7], [0, 0, 0]), disc("tan", [0.2, 0.2, 0.04], [0.1, 0.14, 0.34])]);
const TALL_LAMP = built("tall-lamp", [solid("cylinder", "dark-grey", [0.9, 0.3, 0.9], [0, 0, 0]), solid("cylinder", "dark-grey", [0.22, 4.6, 0.22], [0, 0.3, 0]), solid("box", "dark-grey", [1.6, 0.18, 0.18], [0.6, 4.8, 0]), solid("cone", "gold", [0.9, 0.6, 0.9], [1.2, 4.3, 0])]);
const SUPPER_TABLE = built("supper-table", [
  solid("box", "white", [5.4, 0.12, 1.4], [0, 0.85, 0]), solid("box", "light-blue", [5.5, 0.4, 0.06], [0, 0.55, 0.72]), ...[-2.4, 2.4].map((x) => solid("box", "brown", [0.2, 0.85, 1.1], [x, 0, 0])),
  solid("cylinder", "dark-red", [0.9, 0.6, 0.9], [0, 0.97, 0]), ...[-2, -1.1, 1.1, 2].map((x) => solid("cylinder", "cream", [0.5, 0.1, 0.5], [x, 0.97, 0.2])), solid("ball", "tan", [0.8, 0.45, 0.45], [1.5, 0.97, -0.3]),
]);
const MOON_LADDER = built("moon-ladder", [...[-0.6, 0.6].map((x) => solid("box", "brown", [0.16, 7.6, 0.16], [x, 0, 0])), ...[0, 1, 2, 3, 4, 5, 6, 7].map((rung) => solid("box", "tan", [1.3, 0.12, 0.14], [0, 0.5 + rung * 0.95, 0.04])), solid("box", "gold", [1.6, 0.5, 0.08], [0, 2.1, 0.16], { text: "SOUP UP" })]);
const PLUM_LAMP = built("plum-lamp", [
  solid("box", "dark-grey", [1.6, 0.5, 1.2], [0, 0, 0]), solid("cylinder", "dark-grey", [0.3, 3, 0.3], [0, 0.5, 0]), disc("yellow", [2.2, 2.2, 0.5], [0, 3.4, 0]),
  ...[-0.7, 0.7].map((x) => solid("cone", "yellow", [0.7, 0.8, 0.4], [x, 5.2, 0])), ...[-0.4, 0.4].map((x) => disc("black", [0.26, 0.4, 0.05], [x, 4.5, 0.26])), solid("box", "black", [0.7, 0.1, 0.05], [0, 4, 0.26]),
  solid("cylinder", "gold", [1.4, 0.14, 0.9], [0, 5.5, 0.1]), solid("cylinder", "gold", [0.9, 0.9, 0.7], [0, 5.6, 0.1]),
]);

const EMPTY_SKY = "The sky has a gap where the moon was. What now?";
const SKY_CHOICES = [
  choice("Wait and see", "Nobody does anything, and somebody very wet comes looking for her.", "tide"),
  choice("Hire a new moon", "Dot puts up a poster and holds auditions on the square.", "vacancy"),
] as const;

export const MOON_SAGA: Saga = {
  id: "moon", title: "The moon takes a room", opening: "lands", chapters: {
    lands: chapter({
      heading: "The moon comes down", told: "the moon handed in her notice and asked Agnes what supper was",
      task: task("{goal} hands have to show the moon round before it gets dark", ["wave", "handshake", "high-five", "hug"], "The moon knows everybody by name, and gets most of them right."),
      whispers: ["the moon has left the sky over money", "the moon was only ever lodging up there", "there are two moons and this is the rude one"],
      cast: ["stoop", "agnes"], newcomers: [MOON], things: [MOONFACE], feelings: warm("agnes", "the-moon"),
      steps: [
        sky("night"), arrive("the-moon"), all("look-up", "shocked"), burst("the-moon", "poof"),
        say("stoop", "angry", "You cannot stop there. You are the moon.", "point"),
        say("the-moon", "tired", "I was the moon. I have handed in my notice."),
        weather("stars"),
        say("agnes", "proud", "I said so at breakfast. Nobody looked up."),
        move("the-moon", "agnes", "walk"),
        say("the-moon", "sad", "Every night I watch you all go in to supper."),
        say("the-moon", "worried", "What is supper?", "whisper"),
        burst("the-moon", "question"), act("agnes", "clap", "delighted"),
      ],
    }, "Where does the moon spend her first night?",
    choice("In the bakery", "Odile makes up a bed for her among the loaves.", "bakery"),
    choice("With Bertrand", "The fridge knows what it is like to be cold and lit from inside.", "bertrand"),
    choice("On a lamp post", "Gus finds her a sensible job, with screws.", "lamp")),

    bakery: chapter({
      heading: "She rose overnight", told: "the moon slept beside the sourdough and had risen to four metres by morning",
      task: task("{goal} star jumps have to shake the crumbs off the moon", ["star-jump", "bounce", "twist", "spin"], "The moon is back to three metres and only a little floury."),
      whispers: ["Odile has baked the moon", "the moon was undercooked and had to go back in", "the bakery is now a planet"],
      cast: ["odile", "gus"], newcomers: [MOON], things: [MOONFACE, MOON_BUN], feelings: [feel("odile", "the-moon", 2)],
      steps: [
        arrive("the-moon"), say("odile", "worried", "She slept beside the sourdough. I should have said something."),
        change("the-moon", "size", 3), burst("the-moon", "poof"), all("panic", "shocked"),
        say("gus", "shocked", "Four metres ten. She was one metre thirty at bedtime."),
        say("the-moon", "delighted", "I am full! And it is only Tuesday."),
        weather("things", "moon-bun"), paint("bakery", { roof: "cream", wall: "lavender", sign: "MOON BUNS" }),
        say("odile", "proud", "They glow. It is either her or the butter.", "present"),
        all("eat", "delighted"),
      ],
    }, EMPTY_SKY, ...SKY_CHOICES),

    bertrand: chapter({
      heading: "Two cold lights", told: "the moon told Bertrand he was practically a stove and he went pink",
      task: task("{goal} hugs have to warm the square, now that two cold things live on it", ["hug", "campfire", "waltz"], "Bertrand and the moon have both stopped humming in the cold."),
      whispers: ["Bertrand and the moon are engaged", "Bertrand has swallowed the moon and it shows", "the café is only open at full moon"],
      cast: ["bertrand", "nell"], newcomers: [MOON], things: [MOONFACE], feelings: warm("bertrand", "the-moon"),
      steps: [
        sky("night"), arrive("the-moon"), move("the-moon", "bertrand", "walk"),
        say("bertrand", "sad", "I should warn you. People say I am cold."),
        say("the-moon", "calm", "I spent four billion years in space. You are a stove."),
        wear("bertrand", { paint: { skin: "peach" } }), burst("bertrand", "hearts"), change("bertrand", "float", 2), all("clap", "delighted"),
        say("bertrand", "delighted", "A stove! Somebody paint that on the front!"),
        paint("cafe", { wall: "peach", roof: "dark-red", sign: "WARM CUTS" }),
        say("nell", "sly", "Can I print it, or is it too nice to be true?"),
        all("dance", "happy"),
      ],
    }, EMPTY_SKY, ...SKY_CHOICES),

    lamp: chapter({
      heading: "A sensible job", told: "Gus screwed the moon to a lamp post and Dot charged for the light",
      task: task("{goal} evening songs will let the moon know when her shift ends", ["sing", "serenade", "air-guitar"], "The moon clocks off on time and hums the last one on the way in."),
      whispers: ["the moon now takes coins", "the moon is held on with chewing gum", "Gus has the sun in his shed as a spare"],
      cast: ["gus", "dot", "stoop"], newcomers: [MOON], things: [MOONFACE, TALL_LAMP], feelings: [feel("the-moon", "gus", -1), feel("dot", "the-moon", 1)],
      steps: [
        prop("tall-lamp", "drop-in"), arrive("the-moon"), say("gus", "proud", "Three screws. She will not wobble."),
        move("the-moon", "tall-lamp", "hop"), change("the-moon", "float", 4), sky("night"), burst("the-moon", "sparks"),
        say("the-moon", "tired", "This is the same job. It is only lower."),
        say("dot", "sly", "Moonlight, two coins a minute. Shade is extra."),
        all("dance", "delighted"), wear("stoop", { face: "sunglasses" }),
        say("stoop", "sad", "I can see everything now. Still no sandwich."),
        prop("tall-lamp", "tip-over"), act("the-moon", "sulk", "sad"),
      ],
    }, EMPTY_SKY, ...SKY_CHOICES),

    tide: chapter({
      heading: "The tide wants a word", told: "the tide walked up the street asking which door was the moon's",
      task: task("{goal} dry places have to be found before the tide sits down", ["handstand", "rest", "tiptoe", "bounce"], "Nobody has wet feet except those who wanted them."),
      whispers: ["the sea has moved in with a suitcase", "the tide owes the moon a great deal of money", "Ivo is hiding on a roof and says it is a mast"],
      cast: ["ivo", "dot"], newcomers: [TIDE, MOON], things: [MOONFACE], feelings: [feel("ivo", "the-tide", -1), ...warm("the-tide", "the-moon")],
      steps: [
        weather("rain"), arrive("the-tide"), burst("the-tide", "splash"), all("panic", "scared"),
        say("the-tide", "worried", "Excuse me. I follow the moon. Which door is hers?"),
        say("ivo", "scared", "Nobody move. It can smell a pirate."),
        move("ivo", "back", "run"), arrive("the-moon"),
        say("the-moon", "shocked", "Did you follow me all the way here?"),
        say("the-tide", "sad", "Twice a day, since always. It is the only walk I know."),
        change("the-tide", "size", 2), paint("boathouse", { style: "ship", wall: "teal", roof: "white" }),
        say("dot", "proud", "Wet feet, three coins. Dry feet, nine."),
      ],
    }, "The tide will not leave without her. What does the town do?",
    choice("Supper for both", "Odile lays one long table and nobody is allowed to be a force of nature at it.", "supper"),
    choice("A different moon", "The mayor offers himself, because everybody would have to look up.", "plum")),

    vacancy: chapter({
      heading: "Wanted: one moon", told: "Dot held auditions for a new moon and the mayor came as one",
      task: task("{goal} people have to stand in for the moon until there is one", ["stargaze", "yoga", "spin", "photo"], "The gap in the sky has been filled with neighbours, one after another."),
      whispers: ["Kevin came second, behind a lamp", "the job comes with a car and no floor", "the last moon was let go for being late"],
      cast: ["dot", "kevin", "mayor"], things: [readyMade("poster", "board", "navy", "MOON WANTED")], feelings: [feel("kevin", "dot", 1), feel("mayor", "dot", 1)],
      steps: [
        prop("poster", "drop-in"), say("dot", "calm", "Round, bright, good with heights. Next!"),
        move("kevin", "middle", "walk"), change("kevin", "big-head", 4), burst("kevin", "sparks"),
        say("kevin", "proud", "I have prepared a glow."),
        say("dot", "sly", "Lovely head. Can you do a half?"),
        act("kevin", "sulk", "sad"), move("mayor", "poster", "hop"), wear("mayor", { on: [{ kind: "cape", color: "gold" }] }), burst("mayor", "stars"),
        say("mayor", "delighted", "At last! A job where everybody must look up!", "present"),
        all("look-up", "worried"),
      ],
    }, "Who should have the sky?",
    choice("The mayor", "He has brought his own cape and his own applause.", "plum"),
    choice("The old moon", "Somebody lays a table and asks her what she would go back for.", "supper")),

    supper: chapter({
      heading: "The moon's first supper", told: "the moon and the tide came to supper and Ivo held the tide's cup",
      task: task("{goal} jokes have to be laughed at so that the moon stays for pudding", ["laugh", "clap", "cheer", "tickle"], "The moon has laughed, and the whole street was lit up by it."),
      whispers: ["the tide drank the soup, the tea and the pond", "the moon ate the table", "Ivo and the sea are now cousins"],
      cast: ["odile", "agnes", "ivo"], newcomers: [MOON, TIDE], things: [SUPPER_TABLE, MOONFACE], feelings: [...warm("ivo", "the-tide"), feel("the-moon", "odile", 2)],
      steps: [
        prop("supper-table", "slide-in"), arrive("the-moon"), arrive("the-tide"),
        say("odile", "proud", "There is soup. And this is Rosalind. She is a loaf.", "present"),
        all("eat", "happy"), sky("sunset"),
        say("the-moon", "happy", "So this is what all the yellow windows were."),
        say("the-tide", "worried", "I have only ever eaten sandcastles."),
        act("ivo", "shiver", "scared"), say("ivo", "calm", "Sit by me. I will hold your cup."),
        burst("the-tide", "hearts"), wear("the-moon", { on: [{ kind: "scarf", color: "pink" }] }),
        say("agnes", "proud", "I knitted it in March. I had a feeling."),
      ],
    }, "She has had supper. What does the moon do now?",
    choice("Goes up, with soup", "She takes her old job back, and supper goes up to her every evening.", "ladder"),
    choice("Stays for good", "She moves in, and somebody else has to shine.", "stays")),

    plum: chapter({
      heading: "Mayor Plum goes up", told: "the mayor was the moon for one night and read out a speech of forty pages",
      task: task("{goal} yawns will tell the mayor that it is bedtime", ["yawn", "sleep", "sulk"], "The mayor has skipped to the last page of his speech."),
      whispers: ["the mayor is stuck up there and it is his hat", "the mayor has been made of cheese all along", "the stars have asked to be moved"],
      cast: ["gus", "mayor", "nell"], newcomers: [MOON], things: [MOONFACE], feelings: [feel("gus", "mayor", -1), feel("the-moon", "mayor", 1)],
      steps: [
        sky("night"), say("gus", "calm", "Knees bent. Think of something light."),
        change("mayor", "float", 4), burst("mayor", "smoke"), wear("mayor", { on: [{ kind: "cape", color: "gold" }] }), all("look-up", "delighted"),
        say("mayor", "delighted", "You are all looking! Every one of you!"),
        weather("stars"), say("mayor", "proud", "And now my speech. Page one of forty."),
        all("sleep", "tired"), say("nell", "tired", "The old one never talked."),
        arrive("the-moon"), say("the-moon", "worried", "Does he do this every night?"),
      ],
    }, "The mayor shines. He also talks. What now?",
    choice("Swap them back", "The moon goes home, on one condition, and it is soup.", "ladder"),
    choice("A quieter mayor", "Gus makes a brass one that shines and says nothing.", "stays")),

    ladder: ending({
      heading: "Soup goes up at seven", told: "the moon went home with a pot of soup and left her ladder down",
      whispers: ["the moon only went back for the quiet", "there is a second supper up there and it is better", "the moon is Odile's oldest loaf"],
      cast: ["odile", "stoop", "mayor"], newcomers: [MOON], things: [MOON_LADDER, MOONFACE], keeps: ["moon-ladder"], feelings: [feel("odile", "the-moon", 2), feel("stoop", "the-moon", 1)],
      steps: [
        prop("moon-ladder", "drop-in"), arrive("the-moon"),
        say("odile", "sad", "Supper goes up at seven. Send the bowl back."),
        burst("the-moon", "hearts"), say("the-moon", "happy", "I will leave the light on for you."),
        move("the-moon", "moon-ladder", "walk"), change("the-moon", "float", 4), sky("night"), wear("mayor", { paint: { hat: "gold" }, off: ["cape"] }), all("wave", "sad"),
        weather("stars"), say("stoop", "calm", "I feel watched. I do not mind it."),
        paint("bakery", { yard: "telescope" }), burst("moon-ladder", "fireworks"),
      ],
    }),

    stays: ending({
      heading: "The moon moves in", told: "the moon moved in for good and Gus put a brass mayor up in her place",
      whispers: ["the new moon has whiskers", "the tide follows the mayor about now", "the moon snores and the whole coast moves"],
      cast: ["gus", "mayor", "agnes"], newcomers: [MOON], things: [PLUM_LAMP, MOONFACE], keeps: ["plum-lamp"], settles: ["the-moon"], feelings: [...warm("agnes", "the-moon"), feel("mayor", "gus", 2)],
      steps: [
        prop("plum-lamp", "drop-in"), say("gus", "proud", "One moon, brass. The sea has agreed to follow it."),
        sky("night"), burst("plum-lamp", "sparks"), wear("mayor", { paint: { hat: "gold" }, off: ["cape"] }),
        say("mayor", "delighted", "It is a statue! And they have to look up at it!"),
        all("look-up", "delighted"), arrive("the-moon"), wear("the-moon", { hat: "nightcap", on: [{ kind: "robe", color: "lavender" }] }),
        say("agnes", "calm", "Slippers by the door. Supper is at seven."),
        paint("cottage", { roof: "navy", door: "gold", yard: "telescope" }),
        say("the-moon", "happy", "I can see the sky from my window. It manages."),
        burst("the-moon", "fireworks"), all("dance", "delighted"),
      ],
    }),
  },
};
