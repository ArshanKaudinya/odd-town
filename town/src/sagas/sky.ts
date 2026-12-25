/** The mayor sells the sky to pay for a statue, and the buyer folds it up and takes it away. */
import { feel, warm } from "../scenes/arc.ts";
import type { Saga } from "./saga.ts";
import { act, all, arrive, become, built, burst, change, chapter, choice, disc, ending, leave, move, paint, prop, readyMade, say, sky, solid, task, wear, weather, type Newcomer } from "./writing.ts";

const NOUGHT: Newcomer = { id: "mister-nought", species: "person", height: 1.5, build: { girth: -0.7, legs: 0.6 }, paint: { skin: "light-grey", hair: "dark-grey", top: "grey", legs: "dark-grey", hat: "dark-grey" }, eyes: "sleepy", hair: "short", hat: "bowler", face: "monocle", garments: [{ kind: "suit", color: "grey" }] };

const FOLDED_SKY = built("folded-sky", [solid("box", "light-blue", [2.4, 0.5, 1.6], [0, 0, 0]), solid("box", "blue", [2.3, 0.4, 1.5], [0, 0.5, 0]), solid("box", "light-blue", [2.4, 0.4, 1.6], [0, 0.9, 0]), solid("ball", "white", [0.9, 0.4, 0.3], [-0.4, 0.95, 0.75]), solid("box", "grey", [0.25, 1.36, 1.7], [0.6, 0, 0]), solid("box", "cream", [0.7, 0.4, 0.06], [-0.6, 0.1, 0.82], { text: "SKY 1 OF 1" })]);
const BLUE_DRIP = built("blue-drip", [solid("ball", "light-blue", [0.5, 0.5, 0.5], [0, 0, 0]), solid("cone", "light-blue", [0.4, 0.5, 0.4], [0, 0.35, 0])]);
const COUNTER = built("counter-one", [solid("box", "grey", [4.2, 1.1, 1], [0, 0, 0]), solid("box", "dark-grey", [4.4, 0.12, 1.2], [0, 1.1, 0]), ...[-1.9, 1.9].map((x) => solid("box", "dark-grey", [0.14, 1.9, 0.14], [x, 1.2, 0])), solid("box", "cream", [4.2, 0.6, 0.1], [0, 3, 0], { text: "FLOOR ONE" })]);
const FORM = built("form", [solid("box", "white", [0.8, 0.12, 0.6], [0, 0, 0]), solid("box", "red", [0.2, 0.06, 0.2], [0.2, 0.12, 0.1])]);
const SUITCASE = built("suitcase", [solid("box", "grey", [2.8, 1.8, 1], [0, 0, 0]), solid("box", "light-blue", [2.86, 0.14, 1.06], [0, 1.2, 0]), solid("box", "dark-grey", [0.9, 0.3, 0.2], [0, 1.8, 0]), solid("box", "cream", [1, 0.4, 0.06], [-0.6, 0.4, 0.52], { text: "NOT A SKY" })]);
const SPEECH = built("speech", [solid("cylinder", "cream", [0.8, 4.4, 0.8], [0, 3, 0], { facing: "side" }), solid("box", "white", [4, 3.4, 0.06], [0, 0, 0.1]), ...[0.5, 1, 1.5, 2].map((y) => solid("box", "grey", [3.2, 0.1, 0.04], [0, y, 0.15])), solid("box", "white", [3, 0.6, 0.05], [0, 2.4, 0.15], { text: "CITIZENS!" })]);
const SCISSORS = built("scissors", [...[-1, 1].flatMap((side) => [solid("box", "light-grey", [0.3, 3, 0.12], [side * 0.3, 1, 0], { tilt: side * 14 }), disc("red", [0.9, 0.9, 0.2], [side * 0.6, 0, 0])]), disc("dark-grey", [0.3, 0.3, 0.3], [0, 1.4, 0])]);
const WINDOW = built("big-window", [
  solid("box", "light-blue", [3, 3.4, 0.08], [0, 0.4, 0]), solid("box", "white", [3.6, 0.3, 0.5], [0, 0.1, 0]), solid("box", "white", [3.4, 0.25, 0.3], [0, 3.8, 0]), ...[-1.6, 0, 1.6].map((x) => solid("box", "white", [0.22, 3.7, 0.3], [x, 0.2, 0])), solid("box", "white", [3.2, 0.18, 0.3], [0, 2, 0]),
  solid("ball", "white", [1, 0.5, 0.14], [-0.7, 2.8, 0.06]), solid("box", "gold", [1.6, 0.36, 0.08], [0, 0.06, 0.28], { text: "HIS VIEW" }),
]);
const STATUE = built("statue", [
  solid("box", "grey", [1.8, 1.1, 1.4], [0, 0, 0]), solid("box", "gold", [1.4, 0.4, 0.06], [0, 0.35, 0.72], { text: "ROUGHLY PLUM" }), ...[-0.25, 0.25].map((x) => solid("cylinder", "light-grey", [0.32, 0.8, 0.32], [x, 1.1, 0])),
  solid("cone", "light-grey", [1.4, 1.5, 1], [0, 1.6, 0]), solid("ball", "light-grey", [1, 1, 0.9], [0, 2.7, 0]), solid("ball", "light-grey", [0.4, 0.9, 0.4], [-0.62, 2.5, -0.2], { tilt: -20 }), solid("cylinder", "purple", [1.1, 0.12, 1], [0, 3.55, 0]), solid("cylinder", "purple", [0.7, 0.8, 0.7], [0, 3.6, 0]), solid("cylinder", "yellow", [0.4, 0.5, 0.4], [0.8, 2.1, 0.3]),
]);

const MEASURING = "Mr Nought is measuring the ground next. What now?";
const MEASURING_CHOICES = [
  choice("Send in Dot", "She is eight, and she has never lost a negotiation.", "deal"),
  choice("Steal it back", "Ivo was a pirate once, and Officer Stoop has always wanted a crime.", "heist"),
] as const;
const HALF_BACK = "Some of the sky is out. How do we get the rest?";
const HALF_BACK_CHOICES = [
  choice("Offer a swap", "He collects large empty things, and the mayor has one.", "speech"),
  choice("Cut it up", "Everybody gets a piece of sky of their own to look after.", "pieces"),
] as const;
const PUT_BACK = "The sky can go back up. What about Mr Nought?";
const PUT_BACK_CHOICES = [
  choice("Ask him why", "Nobody has asked yet what he wanted a sky for.", "why"),
  choice("Send him a bill", "Dot has added it all up, and it comes to one statue.", "bill"),
] as const;

export const SKY_SAGA: Saga = {
  id: "sky", title: "The mayor sells the sky", opening: "sold", chapters: {
    sold: chapter({
      heading: "One sky, some wear", told: "the mayor sold the sky to pay for a statue and it was folded up and taken away",
      task: task("{goal} good cries have to do for rain while the sky is away", ["cry", "tantrum", "sulk"], "The flowers have been watered by hand, and mostly by eye."),
      whispers: ["the mayor sold the sky and threw in Thursday", "the buyer has already got three seas at home", "the ground goes on Monday"],
      cast: ["mayor", "gus", "nell"], newcomers: [NOUGHT], things: [FOLDED_SKY, readyMade("payment", "money-bag")], feelings: [feel("gus", "mayor", -2), feel("mayor", "mister-nought", 1)],
      steps: [
        arrive("mister-nought"), say("mister-nought", "calm", "One sky, blue, some wear. I will take it."),
        sky("space"), prop("folded-sky", "drop-in"), all("look-up", "shocked"),
        prop("payment", "pop-in"), say("mayor", "proud", "It was only lying there. And I need a statue."),
        say("gus", "angry", "That was a perfectly level sky."),
        prop("folded-sky", "vanish"), leave("mister-nought"),
        say("nell", "worried", "Mayor, where does the weather go now?"),
        burst("mayor", "question"), say("mayor", "worried", "It says here: elsewhere."),
      ],
    }, "There is no sky. What does the town do first?",
    choice("Paint a new one", "Gus has a ladder, and most of a tin of blue.", "painted"),
    choice("Ask for a refund", "Mr Nought has a counter for that, and a queue, and a form.", "refund"),
    choice("Do without", "Lorna says it is perfectly normal, and then explains a bit too much.", "without")),

    painted: chapter({
      heading: "Two coats of blue", told: "Gus painted a new sky and it dripped on everybody, starting with Odile",
      task: task("{goal} jumps will reach the bits that Gus could not", ["star-jump", "bounce", "backflip", "handstand"], "There are no holes left in the new sky, only footprints."),
      whispers: ["the new sky is wallpaper", "Gus painted over the sun and is looking for it", "Odile's bread is blue on the inside too"],
      cast: ["gus", "odile", "agnes"], things: [BLUE_DRIP, readyMade("long-ladder", "ladder")], feelings: [feel("odile", "gus", -2), feel("agnes", "gus", 1)],
      steps: [
        sky("space"), prop("long-ladder", "drop-in"), change("gus", "float", 4),
        say("gus", "proud", "Two coats. Nobody lean on the horizon."), sky("day"), all("cheer", "delighted"),
        weather("things", "blue-drip"), wear("odile", { paint: { top: "light-blue", hat: "light-blue" } }), paint("bakery", { wall: "light-blue", roof: "blue" }),
        say("odile", "angry", "You have dripped on Winifred. She was a white loaf."),
        burst("gus", "splash"), wear("gus", { paint: { hair: "light-blue", face: "light-blue" } }),
        say("agnes", "calm", "I would have knitted one. But nobody asks."),
        sky("space"),
      ],
    }, MEASURING, ...MEASURING_CHOICES),

    refund: chapter({
      heading: "Refunds are on floor nine", told: "the whole town queued to get the sky back and Kevin enjoyed the forms",
      task: task("{goal} letters of complaint have to be sent to floor nine", ["post", "tantrum", "facepalm"], "Floor nine has run out of shelves and has started to listen."),
      whispers: ["the queue is longer than the street", "Kevin has been stamped and is now official", "floor nine is on the other side of the ground"],
      cast: ["kevin", "stoop"], newcomers: [NOUGHT], things: [COUNTER, FORM], feelings: [feel("kevin", "mister-nought", 1), feel("stoop", "mister-nought", -2)],
      steps: [
        sky("space"), prop("counter-one", "slide-in"), arrive("mister-nought"),
        say("mister-nought", "calm", "Refunds are on floor nine. This is floor one."),
        all("sit", "tired"), change("kevin", "pile", 4, "form"),
        say("kevin", "delighted", "There is a form about the form!"),
        say("stoop", "angry", "I am arresting this counter."), move("stoop", "counter-one", "run"), prop("counter-one", "tip-over"), burst("counter-one", "smoke"),
        say("kevin", "calm", "Clause nine. He bought the sky. Not the clouds."),
        act("mister-nought", "shrug", "worried"), all("clap", "happy"),
      ],
    }, MEASURING, ...MEASURING_CHOICES),

    without: chapter({
      heading: "Life without a lid", told: "the town tried living without a sky and Tobias nearly left through the top",
      task: task("{goal} people have to be held down before they float off", ["hug", "handshake", "arm-wrestle", "rest"], "Everybody is still here. Tobias has been tied to the post box."),
      whispers: ["Tobias has delivered a letter to a star", "Lorna's car is not a car", "the birds are walking and are not happy about it"],
      cast: ["tobias", "lorna", "bertrand"], feelings: [...warm("lorna", "tobias"), feel("bertrand", "lorna", 1)],
      steps: [
        sky("space"), change("tobias", "float", 4), all("look-up", "shocked"),
        say("tobias", "scared", "There is no top! I keep going!"),
        say("lorna", "happy", "Nobody has one where I — two towns over."),
        change("bertrand", "float", 3), say("bertrand", "worried", "I weigh two hundred kilos. This is not right."),
        wear("lorna", { hat: "space-helmet", on: [{ kind: "jetpack", color: "purple" }] }), move("lorna", "tobias", "fly"),
        say("lorna", "proud", "I had this lying about. For cycling."),
        change("tobias", "float", 0), change("bertrand", "float", 0), burst("tobias", "poof"),
        say("tobias", "tired", "I would like a lid, please."),
      ],
    }, MEASURING, ...MEASURING_CHOICES),

    deal: chapter({
      heading: "Dot sits down", told: "Dot sold Mr Nought a lemonade for nine hundred coins and all the clouds",
      task: task("{goal} straight faces have to be kept while Dot does business", ["think", "shrug", "yoga", "chess"], "Mr Nought suspects nothing, and has bought a second lemonade."),
      whispers: ["Dot owns the clouds and rents them by the hour", "Mr Nought has shrunk and lives in a cup", "Dot is really forty-six"],
      cast: ["dot", "mayor"], newcomers: [NOUGHT], things: [readyMade("small-table", "table"), readyMade("lemonade", "glass", "yellow"), readyMade("a-cloud", "cloud", "white")], feelings: [feel("mister-nought", "dot", -1), feel("mayor", "dot", 1)],
      steps: [
        prop("small-table", "drop-in"), arrive("mister-nought"), say("mister-nought", "proud", "I have never lost a negotiation."),
        prop("lemonade", "pop-in"), say("dot", "calm", "Nor have I. Lemonade?"),
        act("mister-nought", "eat", "calm"), say("dot", "sly", "That is nine hundred coins. The cup is extra."),
        change("mister-nought", "size", -2), change("dot", "size", 3), all("cheer", "delighted"),
        say("mister-nought", "scared", "I could offer you a cloud."),
        prop("a-cloud", "drop-in"), act("mayor", "clap", "shocked"), say("dot", "proud", "All the clouds. Then we talk about the blue."),
      ],
    }, HALF_BACK, ...HALF_BACK_CHOICES),

    heist: chapter({
      heading: "A crime at last", told: "Ivo and Officer Stoop stole a suitcase and every sunset came out at once",
      task: task("{goal} pairs of quiet feet have to cover for the thieves", ["tiptoe", "secret", "faint", "moonwalk"], "Nobody heard a thing, and everybody can prove where they were."),
      whispers: ["Officer Stoop has a mask at home and it is worn out", "the sunsets are loose and one is in the flats", "Ivo opened it with his good eye"],
      cast: ["ivo", "stoop"], newcomers: [NOUGHT], things: [SUITCASE], feelings: [...warm("ivo", "stoop"), feel("mister-nought", "stoop", -1)],
      steps: [
        sky("space"), prop("suitcase", "slide-in"), arrive("mister-nought"), act("mister-nought", "sleep", "tired"),
        move("stoop", "suitcase", "sneak"), say("stoop", "delighted", "This is a crime. I am so happy.", "whisper"),
        move("ivo", "suitcase", "sneak"), prop("suitcase", "shake"), prop("suitcase", "tip-over"),
        sky("sunset"), burst("suitcase", "fireworks"),
        say("ivo", "shocked", "It is all the sunsets! They were packed on top!"),
        say("mister-nought", "angry", "Those were in order of date!"),
        all("run", "delighted"),
      ],
    }, HALF_BACK, ...HALF_BACK_CHOICES),

    speech: chapter({
      heading: "Something large and empty", told: "Mr Nought swapped the sky for the mayor's speech because there was nothing in it",
      task: task("{goal} rounds of applause will keep the mayor talking", ["clap", "cheer", "laugh", "bow"], "The mayor has found another forty pages, and Mr Nought is taking notes."),
      whispers: ["the speech is still going on somewhere", "the speech is so empty that it echoes", "Mr Nought lives in the pause on page nine"],
      cast: ["nell", "mayor"], newcomers: [NOUGHT], things: [SPEECH, FOLDED_SKY], feelings: [...warm("mayor", "mister-nought"), feel("nell", "mayor", 1)],
      steps: [
        arrive("mister-nought"), prop("speech", "drop-in"),
        say("nell", "sly", "He collects large empty things. Mayor, your speech."),
        say("mayor", "proud", "Citizens! Page one of forty!"), prop("speech", "grow"), all("sleep", "tired"),
        burst("mister-nought", "hearts"), say("mister-nought", "delighted", "Enormous. And nothing in it anywhere."),
        act("mister-nought", "clap", "delighted"), say("mayor", "delighted", "Finally, somebody who listens."),
        prop("folded-sky", "slide-in"), say("mister-nought", "calm", "Take the sky. I have no room for both."),
        burst("folded-sky", "confetti"), all("cheer", "delighted"),
      ],
    }, PUT_BACK, ...PUT_BACK_CHOICES),

    pieces: chapter({
      heading: "Eleven centimetres each", told: "Gus cut the sky up fairly and everybody had their own weather",
      task: task("{goal} swaps have to be made until nobody has only drizzle", ["give", "handshake", "sorry", "high-five"], "Every piece of weather is with somebody who likes it."),
      whispers: ["Gus kept the good bit with the sun in it", "it only rains on people who deserve it now", "Dot has bought up all the Tuesdays"],
      cast: ["gus", "bertrand", "dot"], newcomers: [NOUGHT], things: [SCISSORS, FOLDED_SKY], feelings: [feel("bertrand", "gus", 1), feel("mister-nought", "gus", -1)],
      steps: [
        prop("folded-sky", "slide-in"), prop("scissors", "drop-in"), say("gus", "proud", "One piece each. I have measured everybody."),
        prop("folded-sky", "break"), sky("sunset"), weather("snow"),
        say("bertrand", "delighted", "Mine snows! It understands me!"), change("bertrand", "float", 2),
        weather("petals"), say("dot", "sly", "I swapped my drizzle for two sunsets."),
        arrive("mister-nought"), act("mister-nought", "cry", "sad"),
        say("mister-nought", "sad", "I only got the grey bit in the corner."),
        all("look-down", "sad"),
      ],
    }, PUT_BACK, ...PUT_BACK_CHOICES),

    why: ending({
      heading: "Somewhere to look", told: "Mr Nought only wanted something to look at, so Gus built him a window",
      whispers: ["the window opens on last Wednesday", "Mr Nought waves at himself in it", "the sky is still his and he lets us use it"],
      cast: ["agnes", "gus"], newcomers: [NOUGHT], things: [WINDOW], keeps: ["big-window"], settles: ["mister-nought"], feelings: [...warm("agnes", "mister-nought"), feel("mister-nought", "gus", 2)],
      steps: [
        arrive("mister-nought"), sky("day"), say("agnes", "calm", "What did you want a whole sky for, dear?"),
        say("mister-nought", "sad", "My office has no window. I have never seen out."),
        all("cry", "sad"), say("gus", "calm", "Stand back. I will not even charge."),
        prop("big-window", "drop-in"), burst("big-window", "sparks"), sky("sunset"), weather("petals"),
        wear("mister-nought", { paint: { skin: "skin-light", hat: "light-blue" }, off: ["suit"], on: [{ kind: "hoodie", color: "light-blue" }] }),
        say("mister-nought", "delighted", "It is on both sides!"),
        paint("townhall", { wall: "light-blue", trim: "gold", sign: "SKY NOT SOLD" }), burst("mister-nought", "fireworks"),
      ],
    }),

    bill: ending({
      heading: "Roughly Plum", told: "Mr Nought paid for a statue and it had the mayor's hat and everything else of Dot's",
      whispers: ["the statue charges for shade", "the sky belongs to Dot and is due back on Sunday", "the statue came to the election and won"],
      cast: ["dot", "mayor", "gus"], newcomers: [NOUGHT], things: [STATUE, readyMade("payment", "money-bag")], keeps: ["statue"], feelings: [feel("mayor", "gus", 1), feel("mister-nought", "dot", 1), feel("mayor", "dot", -1)],
      steps: [
        sky("day"), arrive("mister-nought"), say("dot", "calm", "Use of the sky, two days. Plus creases."),
        prop("payment", "drop-in"), burst("payment", "money"), leave("mister-nought"),
        prop("statue", "drop-in"), all("look-up", "shocked"),
        say("mayor", "worried", "That is my hat. That is not my ponytail."),
        say("gus", "proud", "Dot paid. I did the hat for free."),
        become("dot", "owner of the sky"), wear("dot", { hat: "crown" }),
        say("mayor", "delighted", "From behind, it is me exactly."),
        burst("statue", "fireworks"),
      ],
    }),
  },
};
