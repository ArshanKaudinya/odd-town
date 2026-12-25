/** A small grey moth is eating the colours of the town, because nobody ever looks at a moth twice. Every ending gives back whatever was eaten on the way there. */
import { feel, warm } from "../scenes/arc.ts";
import type { Saga } from "./saga.ts";
import { act, all, arrive, built, burst, change, chapter, choice, disc, ending, leave, move, paint, prop, readyMade, say, sky, solid, task, wear, weather, type Newcomer } from "./writing.ts";

const MAUD: Newcomer = { id: "maud", species: "monster", height: 0.6, build: { girth: 0.5, head: 0.4, legs: -0.5, ears: 0.8 }, paint: { skin: "light-grey", belly: "white", top: "light-grey", legs: "grey" }, eyes: "big", garments: [{ kind: "wings", color: "light-grey" }] };

const RAINBOW_CAKE = built("rainbow-cake", [...(["purple", "blue", "teal", "green", "yellow", "orange", "red"] as const).map((color, i) => solid("cylinder", color, [2.8 - i * 0.28, 0.42, 2.8 - i * 0.28], [0, i * 0.42, 0])), solid("ball", "pink", [0.5, 0.5, 0.5], [0, 2.94, 0])]);
const NET = built("moth-net", [solid("cylinder", "brown", [0.16, 3, 0.16], [0, 0, 0], { tilt: -12 }), disc("white", [1.8, 1.8, 0.1], [0.3, 2.7, 0]), solid("cone", "cream", [1.5, 1.3, 1.2], [0.3, 1.6, -0.2], { tilt: 180 })]);
const COCOON = built("cocoon", [
  solid("ball", "light-grey", [2.2, 3.8, 2], [0, 0.2, 0]), ...(["red", "yellow", "teal", "purple", "orange"] as const).map((color, i) => solid("cylinder", color, [1.6 + Math.sin((i + 1) * 0.55) * 0.5, 0.16, 1.5 + Math.sin((i + 1) * 0.55) * 0.42], [0, 0.8 + i * 0.6, 0], { tilt: i % 2 ? 8 : -8 })), solid("cone", "grey", [0.6, 0.8, 0.6], [0, 3.8, 0]),
]);
const PETAL = built("dab", [solid("ball", "orange", [0.4, 0.2, 0.4], [0, 0, 0]), solid("ball", "teal", [0.4, 0.2, 0.4], [0.32, 0, 0]), solid("ball", "pink", [0.4, 0.2, 0.4], [0.16, 0.12, 0.1])]);
const PAINT_POTS = built("paint-pots", [...(["red", "yellow", "blue", "purple", "green"] as const).flatMap((color, i) => [solid("cylinder", "light-grey", [0.8, 0.8, 0.8], [-1.8 + i * 0.9, 0, 0]), solid("cylinder", color, [0.7, 0.1, 0.7], [-1.8 + i * 0.9, 0.8, 0])])]);
const NIGHT_LIGHT = built("night-light", [solid("cylinder", "dark-grey", [1.2, 0.3, 1.2], [0, 0, 0]), solid("cylinder", "dark-grey", [0.24, 3.2, 0.24], [0, 0.3, 0]), solid("ball", "yellow", [1.3, 1.3, 1.3], [0, 3.4, 0]), solid("cone", "white", [1.8, 0.7, 1.8], [0, 4.5, 0]), solid("box", "gold", [1.6, 0.4, 0.08], [0, 1.4, 0.16], { text: "FOR MAUD" })]);
const MAUD_STATUE = built("maud-in-stone", [solid("cylinder", "grey", [1.8, 0.8, 1.8], [0, 0, 0]), solid("ball", "purple", [0.7, 1.7, 0.7], [0, 0.8, 0]), ...[-1, 1].flatMap((side) => [solid("ball", side > 0 ? "yellow" : "pink", [1.7, 1.5, 0.24], [side * 1, 1.6, -0.1], { tilt: side * 20 }), solid("ball", side > 0 ? "red" : "teal", [1.2, 1, 0.24], [side * 0.8, 0.9, -0.1], { tilt: side * -20 })]), solid("ball", "purple", [0.7, 0.7, 0.7], [0, 2.4, 0])]);

const QUIET = "She has stopped eating and gone very quiet. What now?";
const QUIET_CHOICES = [
  choice("Leave her be", "She is wrapping herself in something, and Agnes knows good stitching.", "cocoon"),
  choice("Ask what is wrong", "Nell has a pencil, and Lorna knows about not fitting in.", "asked"),
] as const;
const LOOKED_AT = "She only wants to be looked at. How do we do that?";
const LOOKED_AT_CHOICES = [
  choice("Let her hatch", "Whatever comes out will be wearing everything she ate.", "hatch"),
  choice("Paint her", "Everybody brings one pot and gives up a little of their own.", "painted"),
] as const;
const ALL_IN_MAUD = "All our colours are on Maud. What happens to them?";
const ALL_IN_MAUD_CHOICES = [
  choice("Shake them loose", "They come down where they like, on whoever is under them.", "mixed"),
  choice("Swap for a light", "She gives them all back, for the one thing a moth really wants.", "light"),
] as const;

export const COLOURS_SAGA: Saga = {
  id: "colours", title: "Somebody is eating the colours", opening: "tie", chapters: {
    tie: chapter({
      heading: "Does anybody like my tie?", told: "a small grey moth ate the red off Kevin's tie and called it cherry",
      task: task("{goal} pictures have to be taken while there is still some colour", ["photo", "catwalk", "flex"], "Every colour has been written down, in case she comes to that one."),
      whispers: ["Kevin is fading and has been for years", "the red has gone on holiday without us", "the moth is a very small tax collector"],
      cast: ["kevin", "dot"], newcomers: [MAUD], feelings: [feel("dot", "maud", -2), feel("kevin", "maud", -1)],
      steps: [
        say("kevin", "proud", "Good morning. Does anybody like my tie?"), arrive("maud"), move("maud", "kevin", "fly"),
        wear("kevin", { on: [{ kind: "tie", color: "grey" }] }), burst("kevin", "poof"), all("panic", "shocked"),
        move("maud", "dot", "fly"), wear("dot", { paint: { top: "grey" } }), say("dot", "angry", "That was my red! It had years left in it!"),
        paint("post", { wall: "grey", roof: "dark-grey" }), wear("maud", { paint: { skin: "red", top: "red" } }),
        say("maud", "delighted", "Cherry. With a little post office at the end."),
        burst("maud", "hearts"), say("kevin", "sad", "So she liked it."),
      ],
    }, "What do you do with a moth that eats red?",
    choice("Bake her a cake", "Seven layers, and Odile has named every one of them.", "cake"),
    choice("Catch her", "Officer Stoop has a net, and a uniform in a very tasty blue.", "net"),
    choice("Hide every colour", "The whole town stands still and pretends to be a pavement.", "hide")),

    cake: chapter({
      heading: "Seven layers", told: "Odile baked a moth a cake of seven colours and it gave her the hiccups",
      task: task("{goal} hiccups have to be frightened away", ["panic", "zombie", "tickle", "faint"], "The hiccups are gone. They were lilac, and one of them got away."),
      whispers: ["the blue layer was called Frederick and had plans", "she hiccuped a cloud and it was plaid", "Bertrand ate a slice and sees in pink"],
      cast: ["odile", "bertrand"], newcomers: [MAUD], things: [RAINBOW_CAKE, PETAL], feelings: [...warm("odile", "maud"), feel("bertrand", "maud", 1)],
      steps: [
        prop("rainbow-cake", "slide-in"), arrive("maud"), say("odile", "proud", "Seven layers. The blue one is called Frederick."),
        move("maud", "rainbow-cake", "fly"), act("maud", "eat", "delighted"), prop("rainbow-cake", "shrink"),
        wear("maud", { paint: { skin: "orange", top: "teal", legs: "purple" }, pattern: { kind: "stripes", color: "yellow" } }), change("maud", "size", 3),
        say("maud", "worried", "Excuse me. Hic."), burst("maud", "confetti"), weather("things", "dab"), all("panic", "delighted"),
        paint("cafe", { wall: "orange", roof: "teal", trim: "pink" }), say("bertrand", "shocked", "She has hiccuped on me. I look like summer!"),
      ],
    }, QUIET, ...QUIET_CHOICES),

    net: chapter({
      heading: "A very tasty blue", told: "Officer Stoop chased a moth with a net and lost her uniform's blue",
      task: task("{goal} leaps and bounds are needed at the other end of the net", ["backflip", "star-jump", "race", "cartwheel"], "She has been nearly caught several times, and seems to enjoy it."),
      whispers: ["the police are now see-through", "Officer Stoop has arrested the net", "the blue was navy and she had it with cream"],
      cast: ["stoop", "tobias"], newcomers: [MAUD], things: [NET], feelings: [feel("stoop", "maud", -2), feel("tobias", "stoop", 1)],
      steps: [
        prop("moth-net", "drop-in"), arrive("maud"), say("stoop", "angry", "Stop! In the name of what I am wearing!"),
        move("maud", "round", "fly"), move("stoop", "round", "run"), all("run", "delighted"),
        prop("moth-net", "tip-over"), burst("stoop", "poof"), wear("stoop", { paint: { top: "grey", legs: "grey", hat: "grey" } }),
        wear("maud", { paint: { skin: "navy", top: "navy" }, on: [{ kind: "wings", color: "blue" }] }), say("maud", "happy", "Blueberry! And something about a sandwich."),
        act("stoop", "cry", "sad"), say("stoop", "sad", "She tasted my case."),
        say("tobias", "calm", "You look like a very serious cloud."),
      ],
    }, QUIET, ...QUIET_CHOICES),

    hide: chapter({
      heading: "We are all pavement", told: "the whole town pretended to be grey and the moth thought that nobody was home",
      task: task("{goal} people have to look as dull as they can", ["yawn", "shrug", "rest", "chess"], "The street is so dull that a pigeon fell asleep over it."),
      whispers: ["the town was sold as gravel for an hour", "Ivo has always been a stone and it is a relief", "Gus was the pavement and enjoyed it"],
      cast: ["mayor", "ivo", "gus"], newcomers: [MAUD], things: [readyMade("grey-rock", "rock", "grey")], feelings: [feel("mayor", "maud", 1), feel("ivo", "maud", 1)],
      steps: [
        weather("fog"), prop("grey-rock", "drop-in"), all("stand", "calm"),
        say("ivo", "calm", "I am a stone. A handsome one.", "whisper"), say("gus", "proud", "I am pavement. I have trained for this.", "whisper"),
        arrive("maud"), move("maud", "round", "walk"), say("maud", "sad", "Hello? Is nobody home?"),
        act("maud", "cry", "sad"), burst("maud", "question"), say("mayor", "sad", "I cannot bear it. She needs an audience."),
        weather("clear"), move("mayor", "maud", "walk"), all("wave", "happy"),
      ],
    }, QUIET, ...QUIET_CHOICES),

    cocoon: chapter({
      heading: "A very good stitch", told: "Kevin gave a sleeping moth the blue off his own shirt, because she looked cold",
      task: task("{goal} quiet things have to be done so that she can sleep", ["yoga", "tiptoe", "rest", "sleep"], "She has not stirred, and she is a little less grey."),
      whispers: ["there is a second Kevin growing in there", "Agnes has asked the cocoon for the pattern", "it hums, and it is in tune with the fridge"],
      cast: ["agnes", "kevin"], newcomers: [MAUD], things: [COCOON], feelings: [feel("kevin", "maud", 3), feel("agnes", "maud", 1), feel("agnes", "kevin", 1)],
      steps: [
        sky("night"), arrive("maud"), say("maud", "tired", "I am full, and it did not help."),
        prop("cocoon", "drop-in"), leave("maud"), all("whisper", "shocked"),
        say("agnes", "proud", "I know good knitting. That is good knitting."),
        prop("cocoon", "shake"), say("kevin", "worried", "It is shivering. It can have my blue."),
        wear("kevin", { paint: { top: "grey" } }), burst("cocoon", "hearts"), prop("cocoon", "grow"), weather("stars"),
        say("kevin", "calm", "I was not using it for anything special."),
      ],
    }, LOOKED_AT, ...LOOKED_AT_CHOICES),

    asked: chapter({
      heading: "Nobody looks twice", told: "the moth told Nell that people say oh, a butterfly, and then say oh",
      task: task("{goal} people have to be looked at twice, so that she sees how it is done", ["catwalk", "bow", "photo", "flex"], "Everybody has been looked at twice, and most of them blushed."),
      whispers: ["the moth was once a famous curtain", "Lorna and the moth write to each other already", "Nell printed it in grey and nobody could read it"],
      cast: ["nell", "lorna"], newcomers: [MAUD], things: [readyMade("front-page", "board", "white", "JUST A MOTH")], feelings: [...warm("lorna", "maud"), feel("nell", "maud", 2)],
      steps: [
        prop("front-page", "drop-in"), arrive("maud"), say("nell", "calm", "For the paper. Why our colours?"),
        act("maud", "look-down", "sad"), say("maud", "sad", "People say: oh, a butterfly! Then they look again."),
        say("maud", "sad", "And then they only say: oh."), all("cry", "sad"),
        move("lorna", "maud", "walk"), say("lorna", "calm", "I am also not what they thought. You get used to it."),
        burst("maud", "hearts"), wear("lorna", { hair: "none", hat: "antlers", paint: { hat: "lime" } }),
        say("lorna", "proud", "There. Now we both have feelers."), all("clap", "delighted"),
      ],
    }, LOOKED_AT, ...LOOKED_AT_CHOICES),

    hatch: chapter({
      heading: "Everything at once", told: "the moth hatched as big as a house in every colour there is",
      task: task("{goal} dances will show her what wings are for", ["twist", "spin", "chicken-dance", "disco"], "Maud has flown once round the clock and only took a little of it."),
      whispers: ["she is so bright that the bank had to shut its eyes", "she flapped once and it was Friday", "Gus counted nineteen colours and two were new"],
      cast: ["stoop", "gus"], newcomers: [MAUD], things: [COCOON], feelings: [feel("stoop", "maud", 1), feel("gus", "maud", 1)],
      steps: [
        prop("cocoon", "drop-in"), prop("cocoon", "shake"), prop("cocoon", "break"), burst("cocoon", "confetti"),
        arrive("maud"), wear("maud", { paint: { skin: "purple", belly: "yellow", top: "pink", legs: "teal" }, eyes: "sparkly", pattern: { kind: "spots", color: "yellow" }, on: [{ kind: "wings", color: "orange" }] }),
        change("maud", "size", 4), all("look-up", "delighted"), say("maud", "shocked", "Is this too much?"),
        say("gus", "delighted", "Nineteen colours! Two of them are new!"),
        weather("petals"), paint("station", { wall: "yellow", roof: "pink", door: "teal" }),
        say("stoop", "shocked", "The station is yellow. People will come in on purpose."),
      ],
    }, ALL_IN_MAUD, ...ALL_IN_MAUD_CHOICES),

    painted: chapter({
      heading: "One pot each", told: "everybody painted a bit of Maud and nobody could agree about her left wing",
      task: task("{goal} hands have to hold still what everybody is painting", ["handshake", "high-five", "hug", "rest"], "Nobody agrees about the wing, but the paint is dry."),
      whispers: ["the mayor painted himself on her back", "her left wing is still in committee", "Agnes did the feet and will not discuss them"],
      cast: ["mayor", "gus", "agnes"], newcomers: [MAUD], things: [PAINT_POTS], feelings: [feel("maud", "mayor", 2), feel("maud", "gus", 1), feel("maud", "agnes", 1)],
      steps: [
        prop("paint-pots", "slide-in"), arrive("maud"), say("mayor", "proud", "Take my purple. Some of my purple."),
        wear("maud", { paint: { skin: "purple", top: "purple" } }), say("gus", "calm", "Hold still. I am doing the spots by ruler."),
        wear("maud", { pattern: { kind: "spots", color: "yellow" }, paint: { belly: "yellow" } }), wear("maud", { on: [{ kind: "wings", color: "orange" }], paint: { legs: "teal" } }),
        say("agnes", "happy", "And something nice for the face."), wear("maud", { face: "blush", eyes: "sparkly" }),
        move("maud", "round", "fly"), all("look-up", "delighted"), say("maud", "delighted", "They looked twice! I counted!"),
        burst("maud", "fireworks"),
      ],
    }, ALL_IN_MAUD, ...ALL_IN_MAUD_CHOICES),

    mixed: ending({
      heading: "Not where they were", told: "Maud shook herself and every colour came down on the wrong person",
      whispers: ["Kevin's tie glows when he is praised", "the old red is living in a tomato", "Maud has done the next town in checks"],
      cast: ["kevin", "dot", "stoop"], newcomers: [MAUD], things: [PETAL, MAUD_STATUE], keeps: ["maud-in-stone"], feelings: [feel("kevin", "maud", 2), feel("dot", "maud", 2), feel("stoop", "maud", 1)],
      steps: [
        arrive("maud"), move("maud", "round", "fly"), burst("maud", "confetti"), weather("things", "dab"),
        wear("kevin", { on: [{ kind: "tie", color: "yellow" }], paint: { top: "light-blue" } }), say("kevin", "delighted", "It is yellow! I have become a yellow tie person!"),
        wear("dot", { paint: { top: "purple" } }), say("dot", "proud", "Purple. That is a price rise."),
        wear("stoop", { paint: { top: "teal", legs: "navy", hat: "orange" } }), say("stoop", "calm", "I will be easier to find. So will I."),
        paint("post", { wall: "yellow", roof: "teal", door: "purple", yard: "flowers" }), prop("maud-in-stone", "drop-in"),
        leave("maud"), all("cheer", "delighted"),
      ],
    }),

    light: ending({
      heading: "Leave a light on", told: "Maud gave all the colours back for a lamp of her own and people come to look at her",
      whispers: ["the lamp is in love with her and flickers", "Maud keeps one spot of red under her wing", "she is the sun's understudy"],
      cast: ["kevin", "dot", "stoop"], newcomers: [MAUD], things: [NIGHT_LIGHT], keeps: ["night-light"], settles: ["maud"], feelings: [...warm("kevin", "maud"), feel("dot", "maud", 1)],
      steps: [
        sky("night"), prop("night-light", "drop-in"), arrive("maud"), say("maud", "shocked", "Is that for me? It is not even a colour."),
        burst("maud", "confetti"), wear("kevin", { on: [{ kind: "tie", color: "red" }], paint: { top: "light-blue" } }), wear("dot", { paint: { top: "red" } }), wear("stoop", { paint: { top: "navy", legs: "navy", hat: "gold" } }),
        paint("post", { wall: "red", roof: "dark-red", door: "gold" }),
        wear("maud", { paint: { skin: "white", top: "white", legs: "light-grey" }, on: [{ kind: "wings", color: "white" }] }), move("maud", "night-light", "fly"), all("look-up", "delighted"),
        say("dot", "calm", "Two coins to look twice."), say("kevin", "happy", "Good evening. I like your wings."),
      ],
    }),
  },
};
