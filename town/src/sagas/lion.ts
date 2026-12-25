/** A circus comes to the square with the bravest lion in the world, who would rather not. */
import { feel, warm } from "../scenes/arc.ts";
import type { Saga } from "./saga.ts";
import { act, all, arrive, become, built, burst, change, chapter, choice, ending, leave, move, paint, prop, readyMade, say, sky, solid, task, wear, weather, type Newcomer } from "./writing.ts";

const ZAZA: Newcomer = { id: "madame-zaza", species: "person", height: 1.25, paint: { skin: "skin-brown", hair: "black", top: "red", legs: "black", hat: "red" }, eyes: "round", hair: "curly", hat: "top-hat", garments: [{ kind: "coat", color: "red" }, { kind: "medal", color: "gold" }] };
const LEOPOLD: Newcomer = { id: "leopold", species: "cat", height: 1.5, build: { girth: 0.6, head: 0.5, arms: 0.3, ears: -0.6 }, paint: { skin: "gold", belly: "cream", hair: "brown", top: "gold", legs: "gold" }, eyes: "big", hair: "afro" };

const TENT = built("big-top", [
  ...[-2, -1, 0, 1, 2].map((i) => solid("box", i % 2 ? "white" : "red", [1.1, 2.6, 3.4], [i * 1.1, 0, 0])), solid("cone", "red", [6.6, 2.4, 4.4], [0, 2.6, 0]), solid("cylinder", "brown", [0.16, 1.2, 0.16], [0, 4.8, 0]), solid("box", "yellow", [0.9, 0.5, 0.06], [0.5, 5.4, 0]),
  solid("box", "black", [1.5, 1.9, 0.1], [0, 0, 1.72]), solid("box", "gold", [2.8, 0.6, 0.1], [0, 2, 1.8], { text: "LION INSIDE" }),
]);
const LOAF = built("shy-loaf", [solid("ball", "tan", [1.8, 1.1, 1], [0, 0, 0]), ...[-0.4, 0, 0.4].map((x) => solid("box", "brown", [0.1, 0.4, 0.08], [x, 0.5, 0.44], { tilt: -25 }))]);
const DRUM = built("podium", [solid("cylinder", "red", [2.2, 0.9, 2.2], [0, 0, 0]), solid("cylinder", "gold", [2.4, 0.16, 2.4], [0, 0.9, 0]), ...[-0.7, 0, 0.7].map((x) => solid("cone", "yellow", [0.5, 0.6, 0.1], [x, 0.14, 1.08 - Math.abs(x) * 0.35]))]);
const POLE = built("tent-pole", [solid("cylinder", "brown", [0.4, 6.4, 0.4], [0, 0, 0]), solid("ball", "gold", [0.8, 0.8, 0.8], [0, 6.4, 0]), ...[2, 3.4, 4.8].map((y) => solid("cylinder", "red", [0.46, 0.5, 0.46], [0, y, 0]))]);
const ONE_CHAIR = readyMade("one-chair", "chair", "red");
const LIBRARY = built("library-tent", [
  ...[-2, -1, 0, 1, 2].map((i) => solid("box", i % 2 ? "cream" : "teal", [1, 2.4, 3], [i, 0, 0])), solid("cone", "teal", [6, 2.2, 4], [0, 2.4, 0]), ...(["red", "yellow", "purple", "blue"] as const).map((color, i) => solid("box", color, [0.24, 0.9, 0.5], [1.3 + i * 0.27, 0, 1.75])), solid("box", "black", [1.3, 1.8, 0.1], [-0.4, 0, 1.52]), solid("box", "gold", [2.6, 0.55, 0.1], [0, 1.85, 1.62], { text: "SHH. LIBRARY" }),
]);

const TONIGHT = "The show is tonight and every seat is sold. What now?";
const TONIGHT_CHOICES = [
  choice("Practise the roar", "Ivo knows a thing or two about looking brave.", "practice"),
  choice("Another lion", "Somebody else could wear the hair. The mayor has offered twice.", "understudy"),
] as const;
const DRUMS = "The drums are rolling. How does he go on?";
const DRUMS_CHOICES = [
  choice("Everybody goes on", "The whole town gets in the ring and the lion gets a seat.", "ring"),
  choice("One seat only", "All the chairs go, except one, and Kevin gets it.", "seat"),
] as const;
const AFTER = "He did it! What should Leopold be now?";
const AFTER_CHOICES = [
  choice("A star", "He goes on tour, and the town has to wear something for it.", "star"),
  choice("A quiet neighbour", "There is a job on the square for somebody who whispers.", "neighbour"),
] as const;

export const LION_SAGA: Saga = {
  id: "lion", title: "One very shy lion", opening: "tent", chapters: {
    tent: chapter({
      heading: "Two coins to faint", told: "the bravest lion in the world came to town and hid behind Kevin",
      task: task("{goal} friendly waves will get the lion out from behind Kevin", ["wave", "bow", "tiptoe"], "The lion has come out as far as the ears."),
      whispers: ["the lion is two cats in a coat", "the lion has eaten a town and is sorry", "Kevin is a lion tamer and never mentioned it"],
      cast: ["dot", "kevin"], newcomers: [ZAZA, LEOPOLD], things: [TENT], feelings: warm("kevin", "leopold"),
      steps: [
        prop("big-top", "drop-in"), weather("confetti"), arrive("madame-zaza"),
        say("madame-zaza", "proud", "The bravest lion in the world! Two coins to faint!", "present"),
        arrive("leopold"), all("cheer", "delighted"), act("leopold", "shiver", "scared"),
        say("leopold", "scared", "Are they all looking?"),
        move("leopold", "kevin", "run"), change("leopold", "size", -2), burst("leopold", "poof"),
        say("kevin", "delighted", "Nobody has ever hidden behind me before."),
        say("dot", "angry", "I paid two coins and I am still standing."), all("whisper", "worried"),
      ],
    }, "How do you help a very shy lion?",
    choice("Dress him up", "If he looks like a local, nobody will look twice.", "disguise"),
    choice("Look the other way", "He might be marvellous, if only nobody saw it.", "away"),
    choice("Find a quiet job", "Odile needs somebody to sit with the dough.", "dough")),

    disguise: chapter({
      heading: "How to be a local", told: "Lorna taught a lion to pass for a local and he complained about the rain so well that it came",
      task: task("{goal} grumbles have to show the lion how it is done here", ["sulk", "shrug", "facepalm", "yawn"], "The lion can complain about anything, and has started on the benches."),
      whispers: ["Leopold has lived here for thirty years", "the new neighbour has a tail and is a dentist", "Lorna has a manual for it and it is translated"],
      cast: ["lorna", "agnes"], newcomers: [LEOPOLD], feelings: [...warm("lorna", "leopold"), feel("agnes", "leopold", 1)],
      steps: [
        arrive("leopold"), wear("leopold", { hat: "bucket", face: "moustache", on: [{ kind: "coat", color: "tan" }], paint: { hat: "teal" } }),
        say("lorna", "proud", "Lean on something. Then complain about the weather."),
        act("leopold", "nod", "worried"), say("leopold", "sad", "Rain. On a Tuesday. Typical."),
        weather("rain"), all("nod", "delighted"), say("agnes", "calm", "He has lived here for years. Next to the thing."),
        burst("leopold", "hearts"), act("leopold", "shiver", "worried"),
        say("leopold", "worried", "I think I am going to sneeze."),
        burst("leopold", "smoke"), all("fall-over", "shocked"),
        say("lorna", "shocked", "At home we call that a launch."),
      ],
    }, TONIGHT, ...TONIGHT_CHOICES),

    away: chapter({
      heading: "Nobody saw a thing", told: "the lion did the best show ever given and the whole town had its back turned",
      task: task("{goal} people have to be busy with something else, and look it", ["chess", "fish", "think", "rest"], "The lion has done his whole show twice, because nobody was looking."),
      whispers: ["the lion flew twice round the bank", "Gus peeped and now he only speaks in centimetres", "it was a very loud sandwich"],
      cast: ["stoop", "gus", "nell"], newcomers: [LEOPOLD], feelings: [feel("leopold", "stoop", 1), feel("nell", "leopold", 2)],
      steps: [
        say("stoop", "angry", "Backs to the lion! Anybody who peeps is arrested!"), all("look-up", "calm"),
        arrive("leopold"), move("leopold", "round", "fly"), burst("leopold", "fireworks"),
        change("leopold", "copies", 3), burst("leopold", "stars"), weather("petals"),
        say("gus", "scared", "I heard him land. He landed three times."),
        change("leopold", "copies", 0), act("leopold", "jump", "delighted"),
        say("leopold", "delighted", "And then through the hoop! Did nobody see?"),
        all("refuse", "sad"), say("nell", "sad", "Best thing I never saw. Front page."),
      ],
    }, TONIGHT, ...TONIGHT_CHOICES),

    dough: chapter({
      heading: "He sits with the dough", told: "the lion whispered to a loaf and it rose to the size of a car",
      task: task("{goal} whispers will help the loaves rise as well as he does it", ["secret", "yawn", "sleep", "tiptoe"], "Odile has sold every loaf, and each of them is very calm."),
      whispers: ["the loaf roars if you cut it", "Odile has promised the lion half the bakery", "the lion was bread all along"],
      cast: ["odile", "bertrand"], newcomers: [LEOPOLD], things: [LOAF], feelings: warm("odile", "leopold"),
      steps: [
        arrive("leopold"), prop("shy-loaf", "pop-in"), wear("leopold", { hat: "chef", on: [{ kind: "apron", color: "pink" }] }),
        say("odile", "calm", "Her name is Constance. She will not rise for anybody."),
        move("leopold", "shy-loaf", "sneak"), say("leopold", "calm", "Take your time. I would not come out either.", "whisper"),
        burst("shy-loaf", "hearts"), prop("shy-loaf", "grow"), all("look-up", "shocked"), prop("shy-loaf", "bounce"),
        say("odile", "shocked", "Four times the size! What did you say to her?"),
        act("bertrand", "cry", "delighted"), say("bertrand", "sad", "Would he whisper something to me?"),
        paint("bakery", { wall: "gold", roof: "brown", sign: "LION'S LOAF" }),
      ],
    }, TONIGHT, ...TONIGHT_CHOICES),

    practice: chapter({
      heading: "A small roar first", told: "Ivo told the lion what he was afraid of and the lion roared the leaves off the trees",
      task: task("{goal} loud things have to be done so that a roar is nothing special", ["headbang", "karate", "sing", "tantrum"], "The lion has roared, said sorry, and roared again."),
      whispers: ["Ivo is afraid of soup", "the roar went to sea and came back with a fish", "the station lost its roof and Officer Stoop has charged the wind"],
      cast: ["ivo", "kevin"], newcomers: [LEOPOLD], feelings: warm("ivo", "leopold"),
      steps: [
        arrive("leopold"), say("ivo", "calm", "I have been scared for forty years. I wear a hat at it."),
        wear("leopold", { hat: "pirate" }), burst("leopold", "sparks"), act("leopold", "talk", "worried"),
        say("leopold", "worried", "Rr. Sorry. Was that too much?"), burst("leopold", "question"),
        say("kevin", "delighted", "I felt it in my knee. Do another!"),
        change("leopold", "big-head", 4), burst("leopold", "exclamation"), weather("leaves"), all("fall-over", "shocked"),
        paint("station", { roof: "lime", sign: "ROOF WANTED" }),
        say("leopold", "delighted", "That was in there the whole time!"),
      ],
    }, DRUMS, ...DRUMS_CHOICES),

    understudy: chapter({
      heading: "The other lion", told: "the mayor stood in for a lion and the real one laughed for the first time in years",
      task: task("{goal} turns have to fill the show in case there is no lion", ["juggle", "cartwheel", "backflip", "handstand"], "There is a whole evening's show, and it is not even about lions."),
      whispers: ["the mayor has eaten Dot, who was not on the menu", "the mayor's mane is a rug and the rug wants it back", "there were three lions and one was the piano"],
      cast: ["mayor", "tobias"], newcomers: [ZAZA, LEOPOLD], things: [DRUM], feelings: [...warm("mayor", "leopold"), feel("madame-zaza", "mayor", -1)],
      steps: [
        prop("podium", "drop-in"), arrive("madame-zaza"), arrive("leopold"),
        wear("mayor", { hair: "afro", paint: { hair: "orange" }, off: ["sash"] }), move("mayor", "podium", "hop"), change("mayor", "size", 3),
        say("mayor", "proud", "Citizens, I am a savage beast! Meow!"),
        all("stand", "calm"), say("tobias", "worried", "Do we run? I would like to be polite."),
        burst("leopold", "notes"), act("leopold", "laugh", "delighted"),
        say("madame-zaza", "shocked", "Eleven years. I have never heard him laugh."),
        wear("mayor", { hair: "none", on: [{ kind: "sash", color: "orange" }] }),
        say("leopold", "happy", "It goes from lower down. Shall I show you?"),
      ],
    }, DRUMS, ...DRUMS_CHOICES),

    ring: chapter({
      heading: "Everybody goes on", told: "the whole town was the circus and the lion only got up to catch the tent pole",
      task: task("{goal} circus tricks will share out the looking", ["juggle", "cartwheel", "spin", "backflip"], "With so much to look at, nobody is looking at Leopold in particular."),
      whispers: ["Bertrand is still up there, being applauded", "Gus balanced the bank on his chin", "the pole fell because it was bored"],
      cast: ["gus", "bertrand"], newcomers: [ZAZA, LEOPOLD], things: [POLE, readyMade("plate-pile", "plate", "light-blue")], feelings: [feel("gus", "leopold", 2), feel("bertrand", "leopold", 2)],
      steps: [
        prop("tent-pole", "drop-in"), arrive("leopold"), act("leopold", "sit", "happy"), arrive("madame-zaza"),
        change("gus", "pile", 4, "plate-pile"), change("bertrand", "float", 4), all("clap", "delighted"),
        say("bertrand", "delighted", "I am on the high wire! There is no wire!"),
        prop("tent-pole", "shake"), prop("tent-pole", "tip-over"),
        say("leopold", "angry", "Everybody down!"), burst("leopold", "exclamation"), all("fall-over", "shocked"),
        say("leopold", "shocked", "Oh. Was that me?"),
      ],
    }, AFTER, ...AFTER_CHOICES),

    seat: chapter({
      heading: "A full house of one", told: "Kevin was the whole audience and the lion was not shy at all",
      task: task("{goal} rounds of very quiet clapping are wanted from outside the tent", ["clap", "bow", "cheer"], "The lion has heard it through the canvas and only hid for a moment."),
      whispers: ["Kevin clapped so hard that he lost a bolt", "Kevin was given the ticket by mistake and framed it", "there was a second seat and nobody will say who sat there"],
      cast: ["kevin", "agnes"], newcomers: [ZAZA, LEOPOLD], things: [ONE_CHAIR, DRUM], feelings: [...warm("kevin", "leopold"), feel("madame-zaza", "kevin", 2)],
      steps: [
        prop("one-chair", "pop-in"), arrive("madame-zaza"), say("madame-zaza", "calm", "Tonight, for one gentleman only. You are invited."),
        burst("kevin", "exclamation"), move("kevin", "one-chair", "walk"), sky("night"), prop("podium", "drop-in"), arrive("leopold"),
        move("leopold", "podium", "hop"), burst("leopold", "fireworks"), weather("stars"),
        say("kevin", "delighted", "Again! That is what the audience thinks!"),
        say("agnes", "calm", "We are all behind the hedge. He need not know."),
        all("whisper", "delighted"),
      ],
    }, AFTER, ...AFTER_CHOICES),

    star: ending({
      heading: "Leopold the Loud", told: "Leopold went on tour with his eyes open and left the town his podium",
      whispers: ["Leopold is playing the moon next week", "the mayor stands on the podium at night and says meow", "they took Gus's ladder and it is famous now"],
      cast: ["kevin", "dot", "mayor"], newcomers: [ZAZA, LEOPOLD], things: [DRUM], keeps: ["podium"], feelings: [feel("kevin", "leopold", 2), feel("dot", "madame-zaza", 1)],
      steps: [
        prop("podium", "drop-in"), arrive("madame-zaza"), arrive("leopold"), move("leopold", "podium", "hop"),
        say("leopold", "proud", "You may all look now."), burst("leopold", "fireworks"), all("fall-over", "delighted"),
        say("dot", "delighted", "I fainted! That is two coins well spent."),
        wear("kevin", { hat: "top-hat", paint: { hat: "red" } }), say("madame-zaza", "happy", "A hat, for the audience."),
        wear("mayor", { on: [{ kind: "medal", color: "gold" }] }), say("leopold", "happy", "If it gets loud, I shall think of your back."),
        leave("leopold"), all("wave", "sad"),
      ],
    }),

    neighbour: ending({
      heading: "The quietest job there is", told: "Leopold became a librarian and nobody has ever dared to bring a book back late",
      whispers: ["the library has one book and it is about Leopold", "you can hear him purr through two walls", "Agnes reads in there and is winning"],
      cast: ["agnes", "nell"], newcomers: [LEOPOLD], things: [LIBRARY], keeps: ["library-tent"], settles: ["leopold"], feelings: [...warm("agnes", "leopold"), feel("nell", "leopold", 1)],
      steps: [
        prop("library-tent", "drop-in"), arrive("leopold"), wear("leopold", { face: "glasses", on: [{ kind: "scarf", color: "teal" }] }),
        say("agnes", "calm", "Eleven books, please. I know how they end."),
        say("leopold", "happy", "Take them. Nobody needs to see me stamp them."),
        all("cheer", "delighted"), burst("leopold", "exclamation"), say("leopold", "angry", "Quiet!"),
        all("fall-over", "shocked"), say("nell", "delighted", "That is the bravest shush I ever heard."),
        become("leopold", "librarian"), weather("petals"), paint("paper", { wall: "teal", yard: "topiary", sign: "THE SHH" }),
        burst("library-tent", "fireworks"),
      ],
    }),
  },
};
