/** A second Oddtown moves in over the road. It is the same in every way, except that it says please. */
import { feel, warm } from "../scenes/arc.ts";
import type { Saga } from "./saga.ts";
import { act, all, arrive, built, burst, change, chapter, choice, ending, leave, move, paint, prop, readyMade, say, sky, solid, task, wear, weather, type Newcomer } from "./writing.ts";

const PEAR: Newcomer = { id: "mayor-pear", species: "cat", height: 0.95, paint: { skin: "white", belly: "cream", top: "lime", legs: "light-grey", hat: "lime" }, eyes: "sparkly", hat: "top-hat", garments: [{ kind: "sash", color: "cream" }] };
const KELVIN: Newcomer = { id: "kelvin", species: "robot", height: 1, paint: { skin: "cream", top: "lime", legs: "light-grey" }, eyes: "round", garments: [{ kind: "bow-tie", color: "teal" }] };

const GATE = built("gate", [...[-2.4, 2.4].flatMap((x) => [solid("box", "white", [0.5, 3.4, 0.5], [x, 0, 0]), solid("ball", "lime", [0.8, 0.9, 0.8], [x, 3.4, 0])]), solid("box", "lime", [5, 0.9, 0.24], [0, 2.7, 0.1], { text: "ODDTOWN PLEASE" })]);
const FINISH = built("finish", [...[-2.2, 2.2].map((x) => solid("cylinder", "red", [0.24, 3.2, 0.24], [x, 0, 0])), solid("box", "white", [4.6, 0.8, 0.12], [0, 2.6, 0], { text: "FIRST" }), solid("box", "red", [4.4, 0.14, 0.05], [0, 1, 0])]);
const CUPBOARD = built("cupboard", [solid("box", "white", [2.4, 3.6, 1.2], [0, 0.2, 0]), solid("box", "lime", [2.7, 0.3, 1.4], [0, 3.8, 0]), ...[-0.6, 0.6].map((x) => solid("box", "cream", [1.1, 3, 0.08], [x, 0.5, 0.62])), ...[-0.14, 0.14].map((x) => solid("ball", "gold", [0.16, 0.16, 0.16], [x, 1.9, 0.68])), solid("box", "red", [1.9, 0.5, 0.08], [0, 2.5, 0.7], { text: "PLEASE DO NOT" })]);
const RUDE_WORD = built("rude-word", [solid("box", "red", [1.1, 0.6, 0.1], [0, 0.2, 0], { text: "BOTHER!" }), solid("cone", "red", [0.3, 0.3, 0.1], [-0.3, 0, 0], { tilt: 180 })]);
const JOINT_SIGN = built("joint-sign", [...[-1.9, 1.9].map((x) => solid("cylinder", "brown", [0.26, 3.4, 0.26], [x, 0, 0])), solid("box", "purple", [4.4, 0.9, 0.2], [0, 2.4, 0.1], { text: "ODDTOWN" }), solid("box", "lime", [3, 0.6, 0.2], [0, 1.7, 0.1], { text: "AND PLEASE" }), solid("ball", "gold", [0.6, 0.6, 0.6], [0, 3.3, 0])]);

const SHARING = "They would like to share the square. What do we say?";
const SHARING_CHOICES = [
  choice("Swap for a day", "Their mayor runs our town until supper, and he has brought a duster.", "swap"),
  choice("Race for the name", "The winner is Oddtown. The other one is something else.", "race"),
] as const;
const SECRET = "Something in the polite town is rattling. What now?";
const SECRET_CHOICES = [
  choice("Open the cupboard", "They have asked us very nicely not to.", "cupboard"),
  choice("Push them together", "Gus knows how to join two things. He has a clamp.", "joined"),
] as const;
const LAST = "Two towns, and only one name. How does this end?";
const LAST_CHOICES = [
  choice("Be one town", "One sign, two mayors, and somebody new in the flats.", "one"),
  choice("Stay neighbours", "They go home, and take something of ours with them.", "apart"),
] as const;

export const NEIGHBOURS_SAGA: Saga = {
  id: "neighbours", title: "The politer Oddtown", opening: "arrival", chapters: {
    arrival: chapter({
      heading: "Oddtown, please", told: "a second Oddtown moved in across the road and apologised for the noise",
      task: task("{goal} hands have to be shaken before the kettle goes cold", ["handshake", "wave", "high-five"], "Everybody has shaken hands with somebody who said sorry first."),
      whispers: ["we are the copy and they are the real one", "they iron their pavement", "their Kevin has more buttons than ours"],
      cast: ["mayor", "gus"], newcomers: [PEAR, KELVIN], things: [GATE], feelings: [feel("mayor", "mayor-pear", -1), feel("mayor-pear", "mayor", 1)],
      steps: [
        prop("gate", "drop-in"), all("look-up", "shocked"), arrive("mayor-pear"), arrive("kelvin"),
        say("mayor-pear", "happy", "Good morning. We are Oddtown. Is that convenient?"),
        say("mayor", "angry", "We are Oddtown. We were here first. And louder."),
        say("mayor-pear", "delighted", "Quite right. And what a marvellous hat."),
        burst("mayor", "hearts"), change("mayor", "size", 2), burst("kelvin", "notes"),
        say("gus", "scared", "Their pavement is straight. All of it."),
        act("gus", "fall-over", "shocked"), all("whisper", "worried"),
      ],
    }, "How do we answer a politer town?",
    choice("Be even politer", "It cannot be hard. They do it all day.", "politer"),
    choice("Be much ruder", "Ivo has been saving some up since his days at sea.", "ruder"),
    choice("Pay a visit", "Kevin goes over with a cake, and meets somebody with his elbows.", "visit")),

    politer: chapter({
      heading: "After you", told: "both towns were so polite that nobody moved for four hours",
      task: task("{goal} apologies have to be made, whoever is to blame", ["sorry", "bow", "handshake"], "We are ahead by one sorry, and they have apologised for it."),
      whispers: ["the mayor is still bowing and cannot get up", "somebody was thanked so hard that he fell over", "it is now rude to breathe first"],
      cast: ["odile", "mayor", "agnes"], newcomers: [PEAR], feelings: [feel("mayor", "mayor-pear", 1), feel("odile", "mayor-pear", -1)],
      steps: [
        arrive("mayor-pear"), all("look-down", "calm"), say("odile", "proud", "Your bread is extremely... square."),
        burst("mayor-pear", "hearts"), change("mayor-pear", "big-head", 3),
        say("mayor-pear", "delighted", "And yours is so brave. After you."),
        change("mayor", "big-head", 4), say("mayor", "happy", "No, no. After you."),
        all("stand", "calm"), sky("sunset"), all("shiver", "tired"), sky("night"),
        say("agnes", "tired", "It has been four hours. Somebody be rude, please."),
      ],
    }, SHARING, ...SHARING_CHOICES),

    ruder: chapter({
      heading: "Your street smells of soap", told: "Ivo insulted the polite town for an hour and they thanked him for his honesty",
      task: task("{goal} proper scenes have to be made, to show them how it is done", ["tantrum", "sulk", "facepalm", "fight"], "The polite town has asked for lessons on Thursdays."),
      whispers: ["Ivo has been invited to insult their children's school", "the word adequate can break a window", "the storm was one of Gus's opinions"],
      cast: ["ivo", "dot"], newcomers: [PEAR], feelings: [...warm("ivo", "mayor-pear"), feel("dot", "mayor-pear", 1)],
      steps: [
        arrive("mayor-pear"), move("ivo", "mayor-pear", "run"), say("ivo", "angry", "Your street smells of soap!", "point"),
        burst("mayor-pear", "hearts"), say("mayor-pear", "delighted", "How kind of you to notice."),
        say("dot", "sly", "Now you do one. It is only fair."),
        act("mayor-pear", "shiver", "worried"), say("mayor-pear", "scared", "Your hat is... adequate."),
        sky("storm"), burst("ivo", "anger"), all("fall-over", "shocked"),
        wear("ivo", { paint: { hat: "dark-red" } }), say("ivo", "sad", "I have been to nine seas. Nobody ever said adequate."),
        act("mayor-pear", "cry", "sad"),
      ],
    }, SHARING, ...SHARING_CHOICES),

    visit: chapter({
      heading: "He has my elbows", told: "Kevin met Kelvin, who is a robot, and did not see what that had to do with him",
      task: task("{goal} robots have to be danced so that Kelvin feels at home", ["robot-dance", "moonwalk", "disco"], "Kelvin says that he has never felt so normal. Kevin says the same."),
      whispers: ["Kevin has a brother and he is a toaster", "Kelvin's mother was a lift", "the two of them can receive the radio"],
      cast: ["kevin", "lorna"], newcomers: [KELVIN], things: [readyMade("visiting-cake", "cake", "pink")], feelings: [...warm("kevin", "kelvin"), feel("lorna", "kevin", 1)],
      steps: [
        prop("visiting-cake", "slide-in"), arrive("kelvin"), move("kelvin", "kevin", "walk"),
        act("kevin", "wave", "happy"), act("kelvin", "wave", "happy"),
        say("kevin", "delighted", "He has my elbows!"),
        say("kelvin", "happy", "I am a robot. And what are you?"),
        all("panic", "shocked"), say("kevin", "calm", "An accountant. How interesting for you."),
        say("lorna", "worried", "He took that very well.", "whisper"),
        burst("kelvin", "notes"), all("dance", "delighted"),
        say("kelvin", "happy", "Would you care to come to supper?"),
        burst("kevin", "fireworks"),
      ],
    }, SHARING, ...SHARING_CHOICES),

    swap: chapter({
      heading: "I have only tidied", told: "the polite mayor ran Oddtown for a day and straightened all of it",
      task: task("{goal} things have to be made untidy again before anybody trips over nothing", ["pie", "tantrum", "chicken-dance", "bounce"], "The street looks lived in again, and the polite mayor needs a chair."),
      whispers: ["he has alphabetised the pigeons", "Gus cried on a shelf because it did not need him", "our mayor was over there shouting at a hedge"],
      cast: ["gus", "dot", "stoop"], newcomers: [PEAR], feelings: [feel("gus", "mayor-pear", -1), feel("stoop", "mayor-pear", 1)],
      steps: [
        arrive("mayor-pear"), paint("hardware", { wall: "cream", roof: "lime", sign: "NAILS, PLEASE" }), paint("station", { wall: "cream", roof: "lime", yard: "topiary" }), paint("post", { wall: "cream", roof: "lime", yard: "flowers" }),
        say("mayor-pear", "happy", "I have only tidied a little."),
        wear("stoop", { on: [{ kind: "bow-tie", color: "lime" }] }), say("stoop", "delighted", "Three people confessed. To things I had not asked."),
        say("gus", "scared", "Everything is level. What am I for?"),
        act("gus", "cry", "sad"), all("look-down", "sad"),
        say("dot", "sly", "What is that noise in your cupboard?"),
        burst("mayor-pear", "exclamation"), say("mayor-pear", "scared", "What cupboard?"),
      ],
    }, SECRET, ...SECRET_CHOICES),

    race: chapter({
      heading: "No, you first", told: "two towns raced for a name and one of them kept holding the ribbon open",
      task: task("{goal} races have to be run in case the first one counted", ["race", "cartwheel", "moonwalk"], "Oddtown has won at least one of them, by losing slower."),
      whispers: ["Dot came first, second and fourth", "the finishing line has moved out", "third place was a hedge and it was gracious"],
      cast: ["stoop", "tobias", "dot"], newcomers: [PEAR], things: [FINISH, readyMade("cup", "trophy", "gold")], feelings: [...warm("tobias", "mayor-pear"), feel("stoop", "dot", -1)],
      steps: [
        prop("finish", "drop-in"), arrive("mayor-pear"), say("stoop", "angry", "On your marks! Stop apologising to the mark!"),
        all("run", "delighted"), move("tobias", "round", "run"), move("mayor-pear", "finish", "walk"),
        say("mayor-pear", "happy", "After you. I insist."),
        say("tobias", "worried", "I cannot win. He is holding it open for me."),
        change("dot", "copies", 3), move("dot", "finish", "run"), prop("finish", "tip-over"),
        prop("cup", "pop-in"), say("dot", "proud", "I came first, second and fourth."),
        burst("mayor-pear", "smoke"),
      ],
    }, SECRET, ...SECRET_CHOICES),

    cupboard: chapter({
      heading: "Please do not", told: "Dot opened the cupboard where the polite town kept its temper",
      task: task("{goal} fair fights will use up the temper that got out", ["fight", "box", "arm-wrestle", "karate"], "The temper is all gone, and everybody feels much better for it."),
      whispers: ["there was a very small shouting man inside", "one of the words got out and bit a lamp post", "Agnes has a cupboard like that and it is full"],
      cast: ["dot", "mayor", "agnes"], newcomers: [PEAR], things: [CUPBOARD, RUDE_WORD], feelings: [...warm("mayor", "mayor-pear"), feel("mayor-pear", "dot", 1)],
      steps: [
        prop("cupboard", "slide-in"), arrive("mayor-pear"), prop("cupboard", "shake"),
        say("mayor-pear", "scared", "Please do not open that. It is where we keep our tempers."),
        move("dot", "cupboard", "sneak"), burst("cupboard", "anger"), weather("things", "rude-word"), all("panic", "shocked"),
        wear("mayor-pear", { eyes: "angry", paint: { top: "red", hat: "red" } }), change("mayor-pear", "size", 3),
        say("mayor-pear", "angry", "Your hat is far too tall!"),
        say("mayor", "delighted", "He shouted at me! Like a friend!"),
        say("mayor-pear", "delighted", "That was wonderful. May I do another?"),
        say("agnes", "calm", "Take your time, dear. Get it all out."),
      ],
    }, LAST, ...LAST_CHOICES),

    joined: chapter({
      heading: "Gus has a clamp", told: "Gus pushed two towns together and got his eleven centimetres back",
      task: task("{goal} dances for two will help the two towns settle", ["waltz", "disco", "high-five"], "The crack down the middle has closed, and somebody has planted it."),
      whispers: ["there are two Tuesdays a week now", "the join runs through Bertrand", "both mayors now share one shadow"],
      cast: ["gus", "mayor", "bertrand"], newcomers: [PEAR], things: [readyMade("big-hammer", "hammer", "red")], feelings: [feel("gus", "mayor-pear", 3), ...warm("mayor", "mayor-pear")],
      steps: [
        prop("big-hammer", "drop-in"), say("gus", "calm", "Everybody hold on to something of their own."),
        all("fall-over", "shocked"), burst("big-hammer", "smoke"), arrive("mayor-pear"),
        paint("cafe", { style: "teapot", wall: "lime", roof: "purple", sign: "COLD, PLEASE" }), paint("townhall", { wall: "lime", roof: "purple", door: "gold" }),
        wear("mayor", { pattern: { kind: "halves", color: "lime" } }), wear("mayor-pear", { pattern: { kind: "halves", color: "purple" } }),
        say("bertrand", "delighted", "I have a spout! I look like something hot!"),
        say("mayor-pear", "happy", "There were eleven centimetres over. Does anybody need them?"),
        burst("gus", "fireworks"), act("gus", "cry", "delighted"),
        say("gus", "delighted", "I am not crying. I am settling."),
      ],
    }, LAST, ...LAST_CHOICES),

    one: ending({
      heading: "Oddtown and Please", told: "two towns became one and agreed to be rude politely",
      whispers: ["the town now has to be said twice", "Kelvin has shown Kevin a plug and he was offended", "the polite half apologises for the other half by letter"],
      cast: ["mayor", "kevin"], newcomers: [PEAR, KELVIN], things: [JOINT_SIGN], keeps: ["joint-sign"], settles: ["kelvin"], feelings: [...warm("mayor", "mayor-pear"), ...warm("kevin", "kelvin")],
      steps: [
        prop("joint-sign", "drop-in"), arrive("mayor-pear"), arrive("kelvin"),
        say("mayor", "proud", "One town! Shouting until noon, thanking after!"),
        say("mayor-pear", "delighted", "Oh, bother! In the nicest way."),
        wear("mayor", { on: [{ kind: "sash", color: "lime" }] }), wear("mayor-pear", { on: [{ kind: "sash", color: "purple" }] }),
        weather("confetti"), say("kelvin", "happy", "Kevin, may I live opposite you?"),
        burst("kevin", "hearts"), say("kevin", "delighted", "We could be invited to each other's."),
        paint("flat", { wall: "lime", door: "teal", sign: "K AND K" }), all("dance", "delighted"), burst("joint-sign", "fireworks"),
      ],
    }),

    apart: ending({
      heading: "Thank you, and bother", told: "the politer town went home shouting and left its gate behind",
      whispers: ["they have moved two towns over, next to Lorna's mother", "they left because of the thanking", "you can hear them at night, being furious and happy"],
      cast: ["mayor", "ivo", "agnes"], newcomers: [PEAR], things: [GATE], keeps: ["gate"], feelings: [...warm("mayor", "mayor-pear"), feel("ivo", "mayor-pear", 2)],
      steps: [
        arrive("mayor-pear"), prop("gate", "slide-in"), say("mayor-pear", "sad", "We are off. You have been perfectly awful."),
        burst("mayor", "hearts"), say("mayor", "sad", "And you have been a pest. Come back soon."),
        wear("mayor-pear", { hat: "pirate" }), say("ivo", "proud", "It is my spare. Shout in it."),
        wear("mayor", { paint: { hat: "lime" } }), all("wave", "sad"),
        leave("mayor-pear"), weather("petals"),
        say("agnes", "calm", "He said thank you to the road."),
        burst("gate", "fireworks"), all("cheer", "delighted"),
      ],
    }),
  },
};
