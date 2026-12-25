/** An egg the size of a van is delivered to the whole street, and takes to the one person nobody ever invites. */
import { feel, warm } from "../scenes/arc.ts";
import type { Saga } from "./saga.ts";
import { act, all, arrive, become, built, burst, change, chapter, choice, disc, ending, leave, move, paint, prop, readyMade, say, sky, solid, task, wear, weather, type Newcomer } from "./writing.ts";

const SPOTS = [[-0.8, 2.2, 0.5], [0.5, 2.7, 0.4], [0.9, 1.3, 0.55], [-0.3, 1.1, 0.4], [-0.9, 0.8, 0.3]] as const;
const EGG = built("egg", [solid("ball", "cream", [2.9, 3.7, 2.7], [0, 0, 0]), ...SPOTS.map(([x, y, size]) => solid("ball", "teal", [size, size, 0.3], [x, y, 1.12 - Math.abs(x) * 0.3]))]);
const WALKING_EGG: Newcomer = { id: "the-egg", species: "thing", madeOf: "egg", height: 1.4, paint: { skin: "cream", top: "cream", legs: "lime" }, eyes: "big" };
const PIP: Newcomer = { id: "pip", species: "dinosaur", height: 0.5, build: { head: 0.7, legs: -0.3 }, paint: { skin: "lime", belly: "cream", top: "lime", legs: "lime" }, eyes: "sparkly" };
const MOTHER: Newcomer = { id: "mrs-ovington", species: "dinosaur", height: 1.6, build: { girth: 0.5 }, paint: { skin: "teal", belly: "cream", top: "purple", legs: "teal" }, eyes: "sleepy", hat: "flower-crown", garments: [{ kind: "necklace", color: "white" }] };

const EGG_CAKE = built("egg-cake", [solid("cylinder", "pink", [2, 0.7, 2], [0, 0, 0]), solid("cylinder", "white", [1.5, 0.6, 1.5], [0, 0.7, 0]), solid("ball", "cream", [0.6, 0.8, 0.6], [0, 1.3, 0]), solid("box", "teal", [1.3, 0.3, 0.06], [0, 0.2, 1], { text: "NOT YET BORN" })]);
const POSTCARD = built("postcard", [solid("box", "white", [0.9, 0.6, 0.04], [0, 0, 0]), solid("box", "red", [0.18, 0.2, 0.02], [0.3, 0.34, 0.03]), solid("box", "light-blue", [0.4, 0.05, 0.02], [-0.15, 0.2, 0.03])]);
const HALF_SHELL = built("half-shell", [solid("cylinder", "tan", [1.8, 0.2, 1.8], [0, 0, 0]), solid("cylinder", "cream", [2.8, 1, 2.6], [0, 0.2, 0]), ...[-1.1, -0.55, 0, 0.55, 1.1].map((x) => solid("cone", "cream", [0.6, 0.6, 0.5], [x, 1.2, 1])), disc("teal", [0.5, 0.5, 0.06], [-0.5, 0.45, 1.3]), solid("box", "gold", [1.1, 0.3, 0.06], [0.5, 0.5, 1.32], { text: "SIT IN ME" })]);

const KNOCKING = "Something is knocking from the inside. What do you do?";
const KNOCKING_CHOICES = [
  choice("Knock back", "Somebody answers it, politely, and it takes that as a yes.", "feet"),
  choice("Find its mother", "Nell puts up a notice, and far too many people apply.", "notice"),
] as const;
const CHOSEN = "It has chosen Kevin. What does the town do?";
const CHOSEN_CHOICES = [
  choice("Throw a party", "There will be a cake, and there will be invitations.", "party"),
  choice("Look up", "There is a very large shadow, and somebody should ask it what it wants.", "shadow"),
] as const;
const HATCHING = "It is hatching! Who should it see first?";
const HATCHING_CHOICES = [
  choice("Kevin", "He did the sums, so he should get the first look.", "one"),
  choice("Everybody at once", "The whole town stands in front of it and says hello.", "many"),
] as const;

export const EGG_SAGA: Saga = {
  id: "egg", title: "An egg nobody ordered", opening: "delivery", chapters: {
    delivery: chapter({
      heading: "Somebody has to sign", told: "Tobias delivered an enormous egg and it leaned towards Kevin",
      task: task("{goal} soft voices have to tell the egg that it is welcome", ["sing", "secret", "serenade", "wave"], "The egg has stopped shivering and leans towards whoever talks."),
      whispers: ["Tobias laid it himself on his round", "the egg is for eating and so are we", "the egg is a house for one very round person"],
      cast: ["tobias", "odile", "kevin"], things: [EGG], feelings: warm("kevin", "tobias"),
      steps: [
        act("tobias", "point", "proud"), prop("egg", "drop-in"), all("fall-over", "shocked"),
        say("tobias", "proud", "One egg, for the whole street. Somebody has to sign."),
        say("odile", "sly", "That is four hundred omelettes."),
        prop("egg", "shake"), burst("egg", "exclamation"),
        say("kevin", "worried", "You frightened it. May I stand next to it?"),
        move("kevin", "egg", "walk"), prop("egg", "bounce"), burst("egg", "hearts"),
        say("kevin", "delighted", "It leaned. It leaned towards me."),
        all("clap", "happy"),
      ],
    }, "How do you look after an egg that size?",
    choice("Sit on it", "Everybody takes a turn of twenty minutes on top.", "sitting"),
    choice("Read to it", "It gets a bedtime story, though nobody agrees on which.", "reading"),
    choice("Roll it home", "Gus pushes gently, and then there is a slope.", "rolling")),

    sitting: chapter({
      heading: "Twenty minutes each", told: "Kevin kept a giant egg warm by doing sums on top of it",
      task: task("{goal} hugs will keep the egg warm while Kevin rests his sums", ["hug", "campfire", "sleep", "rest"], "The egg is as warm as a loaf, and Odile says that is right."),
      whispers: ["Bertrand froze the egg and it is now an ice cream", "Kevin has gone broody", "the egg can multiply"],
      cast: ["gus", "bertrand", "kevin"], things: [EGG], feelings: [feel("gus", "kevin", 1), feel("kevin", "bertrand", 1)],
      steps: [
        prop("egg", "slide-in"), say("gus", "calm", "Twenty minutes each. Knees at ninety degrees."),
        move("bertrand", "egg", "hop"), change("bertrand", "float", 3), weather("snow"), prop("egg", "shake"),
        say("bertrand", "sad", "It is shivering. It is me. It is always me."),
        move("kevin", "egg", "hop"), say("kevin", "calm", "I get quite hot when I do sums."),
        change("kevin", "float", 4), weather("clear"), all("look-up", "delighted"),
        say("kevin", "delighted", "Seven times eight! Nine times twelve!"),
        prop("egg", "grow"),
      ],
    }, KNOCKING, ...KNOCKING_CHOICES),

    reading: chapter({
      heading: "Column C", told: "the whole town read to an egg and it liked Kevin's table of figures best",
      task: task("{goal} letters have to be found, because the egg has finished the books", ["post", "secret", "think"], "The egg has heard everybody's post and wants to know what happens next."),
      whispers: ["the egg can read and is ahead of us", "the egg has asked for a library card", "the egg is writing something about Ivo"],
      cast: ["nell", "ivo", "kevin"], things: [EGG], feelings: [feel("nell", "kevin", 1), feel("ivo", "nell", -1)],
      steps: [
        sky("sunset"), prop("egg", "slide-in"), say("nell", "proud", "Page one. Nothing happened, say locals."),
        burst("egg", "zzz"), say("ivo", "proud", "Give it a whale! A whale the size of Thursday!"),
        weather("bubbles"), prop("egg", "spin"), all("panic", "scared"),
        say("kevin", "calm", "Now a quiet one. Table four, column B."),
        weather("clear"), all("sleep", "tired"), burst("egg", "hearts"),
        say("kevin", "delighted", "It wants to know what happens in column C.", "whisper"),
      ],
    }, KNOCKING, ...KNOCKING_CHOICES),

    rolling: chapter({
      heading: "Round on all sides", told: "the egg rolled through the hardware shop and Gus admired the hole",
      task: task("{goal} races will teach the egg to look where it is going", ["race", "cartwheel", "moonwalk"], "The egg can stop now, and Gus has put his door back."),
      whispers: ["the egg was on the run from another town", "Officer Stoop has arrested a hill", "Gus rolled it on purpose, to make a window"],
      cast: ["gus", "stoop", "kevin"], things: [EGG], feelings: [feel("stoop", "gus", -1), feel("kevin", "gus", 1)],
      steps: [
        say("gus", "calm", "Gently. It is round on all sides."),
        prop("egg", "slide-in"), prop("egg", "spin"), all("panic", "shocked"),
        move("gus", "round", "run"), move("stoop", "round", "run"),
        say("stoop", "angry", "Halt! Whatever you are! Halt, breakfast!"),
        burst("egg", "smoke"), paint("hardware", { style: "igloo", wall: "cream", sign: "ROUND NAILS" }),
        say("gus", "proud", "It went through my shop. The hole is perfect."),
        move("kevin", "egg", "run"), prop("egg", "bounce"),
        say("kevin", "calm", "It stopped. I only asked it to."),
        burst("egg", "hearts"),
      ],
    }, KNOCKING, ...KNOCKING_CHOICES),

    feet: chapter({
      heading: "Two feet and no face", told: "the egg grew feet, ran round the square and called Kevin its mother",
      task: task("{goal} steps have to be shown to two feet that have never seen one", ["twist", "chicken-dance", "waltz", "disco"], "The egg can dance, and it only treads on some of us."),
      whispers: ["the egg wears a size forty-six", "the feet belong to somebody else and he wants them back", "Kevin was an egg until last year"],
      cast: ["gus", "kevin", "dot"], newcomers: [WALKING_EGG], things: [EGG], feelings: [feel("kevin", "the-egg", 3), feel("dot", "the-egg", 1)],
      steps: [
        arrive("the-egg"), burst("the-egg", "poof"), all("panic", "shocked"),
        say("gus", "shocked", "It has feet. Size forty-six."),
        move("the-egg", "round", "run"), say("dot", "sly", "Every egg on this square needs a licence."),
        wear("the-egg", { on: [{ kind: "boots", color: "red" }] }), move("the-egg", "kevin", "hop"),
        act("the-egg", "fall-over", "shocked"), burst("the-egg", "stars"),
        say("the-egg", "worried", "Mother?"),
        burst("kevin", "exclamation"), say("kevin", "delighted", "I will need a bigger diary."),
      ],
    }, CHOSEN, ...CHOSEN_CHOICES),

    notice: chapter({
      heading: "Mother wanted", told: "half the town claimed to be the egg's mother and the egg picked Kevin",
      task: task("{goal} pictures have to be taken for the poster of the egg", ["photo", "catwalk", "bow"], "Everybody for miles knows what the egg looks like. It looks like an egg."),
      whispers: ["the mayor has laid eggs before, but smaller", "Kevin hums in his sleep and so do eggs", "Odile's mother was also an egg"],
      cast: ["mayor", "nell", "kevin"], things: [EGG, readyMade("wanted", "board", "yellow", "MOTHER WANTED")], feelings: [feel("mayor", "kevin", -1), feel("nell", "kevin", 1)],
      steps: [
        prop("wanted", "drop-in"), prop("egg", "slide-in"),
        say("mayor", "proud", "I am its mother. Where is the photographer?"),
        prop("egg", "shake"), burst("egg", "anger"), act("mayor", "fall-over", "shocked"),
        say("nell", "calm", "It wants somebody who hums. Who hums?"),
        all("point", "shocked"), say("kevin", "worried", "I do not hum. That is my breathing."),
        move("kevin", "egg", "walk"), burst("egg", "notes"), prop("egg", "bounce"),
        say("kevin", "delighted", "It is humming back."),
      ],
    }, CHOSEN, ...CHOSEN_CHOICES),

    party: chapter({
      heading: "You are invited", told: "Kevin got the first invitation of his life, and it was from an egg",
      task: task("{goal} dances have to be danced, or it is not a party but a queue", ["twist", "disco", "waltz", "breakdance"], "It is a real party. Kevin has a chart of who danced with whom."),
      whispers: ["the egg has invited everybody but Gus", "the cake is also an egg and there is trouble", "Kevin has framed the envelope and moved into it"],
      cast: ["tobias", "kevin", "agnes", "odile"], things: [EGG, EGG_CAKE], feelings: [...warm("kevin", "tobias"), feel("kevin", "agnes", 1)],
      steps: [
        prop("egg-cake", "slide-in"), say("tobias", "delighted", "Kevin. This one has your name on it.", "present"),
        burst("kevin", "exclamation"), say("kevin", "delighted", "You are invited, it says. I have read it nine times."),
        act("kevin", "cry", "delighted"), weather("confetti"), wear("kevin", { hat: "party" }),
        prop("egg", "drop-in"), all("dance", "delighted"),
        say("agnes", "proud", "I knitted for all sizes. It has three sleeves."),
        prop("egg", "shake"), burst("egg", "sparks"),
        say("odile", "shocked", "Stand back! It is done in the middle!"),
      ],
    }, HATCHING, ...HATCHING_CHOICES),

    shadow: chapter({
      heading: "Left with a neighbour", told: "the egg's enormous mother came to collect it and Kevin showed her his chart",
      task: task("{goal} deep bows will show the egg's mother that we have manners", ["bow", "salute", "tiptoe", "wave"], "The egg's mother has stopped leaning on the bakery."),
      whispers: ["she is a cousin of the town hall", "she ate the hill on the way here", "Tobias has been posting eggs to the wrong street for years"],
      cast: ["kevin", "tobias"], newcomers: [MOTHER], things: [EGG], feelings: [...warm("kevin", "mrs-ovington"), feel("mrs-ovington", "tobias", -1)],
      steps: [
        sky("storm"), arrive("mrs-ovington"), change("mrs-ovington", "size", 4), all("panic", "scared"),
        say("mrs-ovington", "angry", "I ordered one egg to be left with a neighbour."),
        prop("egg", "slide-in"), move("kevin", "egg", "run"),
        say("kevin", "scared", "I am the neighbour. I kept it warm. I kept a chart."),
        prop("egg", "bounce"), burst("egg", "hearts"),
        say("mrs-ovington", "shocked", "It is on your side. It has never met a side before."),
        sky("day"), say("tobias", "worried", "There was a card with it. I read it aloud. To nobody."),
        say("mrs-ovington", "calm", "I am between houses. Could you keep it a little longer?"),
      ],
    }, HATCHING, ...HATCHING_CHOICES),

    one: ending({
      heading: "Seven times eight", told: "the egg hatched and Pip's first words were a sum that Kevin was fond of",
      whispers: ["Pip has already found a mistake at the bank", "Kevin laid the next one himself", "Pip is the mayor's boss and is forty"],
      cast: ["kevin", "nell"], newcomers: [PIP], things: [EGG], settles: ["pip"], feelings: [...warm("kevin", "pip"), feel("nell", "kevin", 1)],
      steps: [
        prop("egg", "slide-in"), prop("egg", "shake"), prop("egg", "break"), arrive("pip"), burst("pip", "confetti"),
        say("pip", "happy", "Seven times eight is fifty-six."),
        act("kevin", "cry", "delighted"), wear("pip", { on: [{ kind: "tie", color: "red" }] }),
        say("nell", "shocked", "True and interesting. I need to sit down."),
        say("pip", "happy", "Will you come to supper? It is at your house."),
        say("kevin", "delighted", "I accept. I will bring the house."),
        become("kevin", "accountant and parent"), paint("flat", { wall: "lime", sign: "PIP AND KEVIN", yard: "trampoline" }),
        all("cheer", "delighted"),
      ],
    }),

    many: ending({
      heading: "There were nine of him", told: "the egg hatched into nine of the same Pip and they flew away waving",
      whispers: ["each of them took one of Gus's rulers", "there are eight left and one is dressed as Dot", "the postcard was addressed to the wrong Tobias"],
      cast: ["gus", "kevin", "tobias"], newcomers: [PIP], things: [EGG, HALF_SHELL, POSTCARD], keeps: ["half-shell"], feelings: [feel("kevin", "pip", 2), ...warm("tobias", "pip")],
      steps: [
        prop("egg", "slide-in"), all("wave", "delighted"), prop("egg", "break"), arrive("pip"), change("pip", "copies", 4),
        say("gus", "worried", "Nine. Stand still, please, and be counted."),
        move("pip", "round", "fly"),
        say("kevin", "sad", "Wear something warm! Write to us!"),
        leave("pip"), weather("things", "postcard"),
        say("tobias", "delighted", "This one is to me. It says: hello, Tobias."),
        burst("tobias", "hearts"), prop("half-shell", "drop-in"), all("cheer", "delighted"),
      ],
    }),
  },
};
