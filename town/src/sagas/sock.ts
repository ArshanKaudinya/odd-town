/** One sock of every pair has gone, and the only one left at the scene is put on trial. */
import { cross, feel, warm } from "../scenes/arc.ts";
import type { Saga } from "./saga.ts";
import { act, all, arrive, built, burst, change, chapter, choice, disc, ending, move, paint, prop, readyMade, say, sky, solid, task, wear, weather, type Newcomer } from "./writing.ts";

const sockShape = (id: string, main: "red" | "teal", trim: "yellow" | "pink") => built(id, [
  solid("box", main, [0.8, 1.7, 0.6], [0, 0, 0]), solid("box", main, [1, 0.7, 0.6], [0.65, 0, 0]), solid("ball", trim, [0.72, 0.7, 0.62], [1.1, 0, 0]), ...[0.8, 1.2].map((y) => solid("box", trim, [0.82, 0.16, 0.62], [0, y, 0.01])), solid("box", trim, [0.9, 0.24, 0.68], [0, 1.65, 0]),
]);
const LEFT_SOCK = sockShape("left-sock", "red", "yellow");
const RIGHT_SOCK = sockShape("right-sock", "teal", "pink");
const SOCK: Newcomer = { id: "the-sock", species: "thing", madeOf: "left-sock", height: 1.1, paint: { skin: "red", top: "red", legs: "yellow" }, eyes: "big" };
const OTHER_SOCK: Newcomer = { id: "the-other-sock", species: "thing", madeOf: "right-sock", height: 1.1, paint: { skin: "teal", top: "teal", legs: "pink" }, eyes: "sparkly" };

const LOOSE_SOCK = built("loose-sock", [solid("box", "lavender", [0.34, 0.7, 0.26], [0, 0, 0]), solid("box", "lavender", [0.5, 0.3, 0.26], [0.25, 0, 0]), solid("box", "white", [0.38, 0.14, 0.3], [0, 0.66, 0])]);
const COURT = built("court", [solid("box", "brown", [3.6, 1.7, 1], [0, 0, 0]), solid("box", "dark-brown", [3.9, 0.16, 1.2], [0, 1.7, 0]), solid("box", "gold", [1.8, 0.5, 0.08], [0, 0.7, 0.54], { text: "SILENCE" }), ...[-1.7, 1.7].map((x) => solid("ball", "gold", [0.4, 0.4, 0.4], [x, 1.86, 0]))]);
const MACHINE = built("machine", [
  solid("box", "white", [3.4, 3.8, 2.4], [0, 0, 0]), solid("box", "light-grey", [3.42, 0.7, 2.42], [0, 3.1, 0]), disc("dark-grey", [2.4, 2.4, 0.2], [0, 0.4, 1.2]), disc("light-blue", [1.9, 1.9, 0.12], [0, 0.65, 1.32]),
  ...[-1.2, -0.8].map((x) => disc("red", [0.28, 0.28, 0.16], [x, 3.3, 1.24])), solid("box", "navy", [1.4, 0.4, 0.08], [0.7, 3.25, 1.24], { text: "HUNGRY" }),
]);
const SOCK_LINE = built("sock-line", [
  ...[-2.6, 2.6].map((x) => solid("cylinder", "brown", [0.2, 3.2, 0.2], [x, 0, 0])), solid("box", "cream", [5.2, 0.06, 0.06], [0, 3, 0]),
  ...(["red", "teal", "yellow", "purple"] as const).flatMap((color, i) => [-0.24, 0.24].map((side) => solid("box", color, [0.32, 0.9, 0.12], [-1.9 + i * 1.25 + side, 2.12, 0]))), solid("box", "gold", [1.7, 0.4, 0.08], [0, 1.75, 0.06], { text: "ALL IN PAIRS" }),
]);

const MISSING = "The defence rests. So where are the other socks?";
const MISSING_CHOICES = [
  choice("Search the town", "Officer Stoop will look in every drawer, and is looking forward to it.", "search"),
  choice("Follow the sock", "It has slipped out by the back, and it seems to know the way.", "follow"),
] as const;
const FOUND = "It was the washing machine all along. What now?";
const FOUND_CHOICES = [
  choice("Put it on trial", "It is large and white and has a great deal to answer for.", "confession"),
  choice("Climb inside", "Somebody has to go and see. It is only a small door.", "inside"),
] as const;
const VERDICT = "The town is the jury. What is the verdict?";
const VERDICT_CHOICES = [
  choice("Back in pairs", "Every sock goes home to the other one.", "pairs"),
  choice("Odd is legal", "From today nobody on the street has to match.", "odd"),
] as const;

export const SOCK_SAGA: Saga = {
  id: "sock", title: "The Great Sock Trial", opening: "arrest", chapters: {
    arrest: chapter({
      heading: "A crime with feet in it", told: "one sock of every pair went missing and Officer Stoop arrested the one that was left",
      task: task("{goal} witnesses have to say that they saw nothing", ["shrug", "think", "salute", "secret"], "The police has a very long list of people who saw nothing."),
      whispers: ["somebody out there has a hundred left feet", "the sock has done this before, in Paris", "Gus is wearing a glove on one foot and will not discuss it"],
      cast: ["gus", "stoop", "agnes"], newcomers: [SOCK], things: [LEFT_SOCK], feelings: [feel("stoop", "the-sock", -2), feel("gus", "the-sock", -1)],
      steps: [
        all("look-down", "shocked"), say("gus", "angry", "One sock. Out of every pair. On the whole street."),
        arrive("the-sock"), burst("the-sock", "exclamation"), all("point", "angry"),
        move("stoop", "the-sock", "run"), say("stoop", "delighted", "Nobody move! It is a crime with feet in it!"),
        act("the-sock", "shiver", "scared"), change("the-sock", "size", -1),
        say("the-sock", "scared", "I can explain. I am only half of the story."),
        say("agnes", "sly", "Size nine. Left foot. Guilty heel."),
        sky("storm"), all("look-up", "scared"),
      ],
    }, "Every trial needs a lawyer. Who speaks for the sock?",
    choice("Dot, for a fee", "She has never lost, and she has seen the sock's savings.", "dot"),
    choice("Kevin, with charts", "He has prepared forty of them, and they are about feet.", "kevin"),
    choice("The sock itself", "It has never been asked how it feels.", "sock")),

    dot: chapter({
      heading: "No more questions", told: "Dot defended a sock and got the police to doubt their own feet",
      task: task("{goal} gasps are wanted in court, at the right moments", ["faint", "panic", "clap", "facepalm"], "The jury has had to lie down, and Dot is charging them for it."),
      whispers: ["Dot is paid in left shoes", "the judge has been bought and is worth four coins", "Officer Stoop is now a suspect"],
      cast: ["mayor", "stoop", "dot"], newcomers: [SOCK], things: [COURT, LEFT_SOCK], feelings: [...cross("stoop", "dot"), feel("the-sock", "dot", 2)],
      steps: [
        prop("court", "drop-in"), wear("mayor", { on: [{ kind: "robe", color: "black" }] }), say("mayor", "delighted", "Silence! Oh, that felt wonderful. Silence!"),
        arrive("the-sock"), say("stoop", "proud", "Exhibit one. It smells of foot."),
        move("dot", "stoop", "walk"), say("dot", "calm", "So do you, Officer. Where were you on wash day?"),
        burst("stoop", "question"), act("stoop", "look-down", "worried"), all("laugh", "delighted"),
        change("dot", "size", 3), say("dot", "proud", "Everybody here owns a foot. Lock up the lot."),
        all("panic", "scared"), burst("the-sock", "hearts"),
      ],
    }, MISSING, ...MISSING_CHOICES),

    kevin: chapter({
      heading: "Chart nine", told: "Kevin defended a sock with forty charts and proved that the mayor did it",
      task: task("{goal} naps have to be stayed awake through, starting with chart ten", ["sleep", "yawn", "think"], "Somebody was awake for each of the forty charts, in turns."),
      whispers: ["Kevin's charts have been arrested", "the mayor has three feet and one is secret", "the sock is doing Kevin's taxes"],
      cast: ["mayor", "kevin", "nell"], newcomers: [SOCK], things: [COURT, readyMade("chart", "board", "white", "FEET: 2"), LEFT_SOCK], feelings: [feel("mayor", "kevin", -1), feel("the-sock", "kevin", 2)],
      steps: [
        prop("court", "drop-in"), wear("mayor", { on: [{ kind: "robe", color: "black" }] }), arrive("the-sock"),
        prop("chart", "slide-in"), say("kevin", "proud", "Chart nine. The number of feet, over time."),
        prop("chart", "grow"), burst("kevin", "sparks"), say("nell", "shocked", "It goes up! Whose are they?"),
        say("kevin", "calm", "Whoever has no sock missing did it. That is maths."),
        all("point", "shocked"), burst("mayor", "exclamation"),
        say("mayor", "scared", "I do not wear any! I am a cat!"),
        act("mayor", "sulk", "angry"), all("clap", "delighted"),
      ],
    }, MISSING, ...MISSING_CHOICES),

    sock: chapter({
      heading: "We were a pair", told: "the sock told the court how it lost the other one and the judge wept on his robe",
      task: task("{goal} good cries have to be had, out of respect", ["cry", "hug", "faint"], "There is not a dry handkerchief left, and one was a sock."),
      whispers: ["the sock was once in love with a mitten", "the mayor cried so hard that he shrank", "the sock has sold its story and it is short"],
      cast: ["mayor", "agnes", "stoop"], newcomers: [SOCK], things: [COURT, LEFT_SOCK], feelings: [feel("mayor", "the-sock", 2), feel("agnes", "the-sock", 2)],
      steps: [
        prop("court", "drop-in"), wear("mayor", { on: [{ kind: "robe", color: "black" }] }), arrive("the-sock"),
        say("the-sock", "sad", "We were a pair. We did everything together. Mostly walking."),
        sky("night"), weather("bubbles"), say("the-sock", "sad", "Then came a wash day. I came out alone."),
        all("cry", "sad"), burst("the-sock", "question"),
        say("mayor", "sad", "Strike that out. I have cried on the evidence."),
        move("agnes", "the-sock", "walk"), say("agnes", "calm", "I shall knit you a friend, dear."),
        say("the-sock", "calm", "Thank you. I would like the same one."), act("stoop", "cry", "sad"),
      ],
    }, MISSING, ...MISSING_CHOICES),

    search: chapter({
      heading: "Every drawer in town", told: "Officer Stoop searched every drawer and it rained socks",
      task: task("{goal} pairs of ankles have to be shown to the police", ["twist", "handstand", "cartwheel", "photo"], "Everybody's ankles have been looked at, and two were remarkable."),
      whispers: ["Ivo wears nine socks and none of them on a foot", "Odile has a drawer of retired buns", "the police found a drawer that led to another street"],
      cast: ["stoop", "ivo", "bertrand"], things: [LOOSE_SOCK, MACHINE], feelings: [feel("ivo", "stoop", -1), feel("bertrand", "stoop", 1)],
      steps: [
        move("stoop", "ivo", "sneak"), say("stoop", "sly", "This is a search. It is also lunch time."),
        change("ivo", "pile", 4, "loose-sock"), all("point", "shocked"), say("ivo", "worried", "They keep my hat warm. That is all I will say."),
        weather("things", "loose-sock"), all("panic", "shocked"), say("bertrand", "worried", "They are coming from upstairs. We have no upstairs."),
        prop("machine", "drop-in"), burst("machine", "smoke"), prop("machine", "shake"),
        say("stoop", "shocked", "It has a crust in the door. Washed! That is evidence!"),
        act("stoop", "cry", "sad"), all("look-up", "scared"),
      ],
    }, FOUND, ...FOUND_CHOICES),

    follow: chapter({
      heading: "It knows the way", told: "the whole town crept after a sock at night and it led them to a washing machine",
      task: task("{goal} people have to tiptoe, because the sock hears everything", ["tiptoe", "moonwalk", "secret"], "The sock has not looked round once, and it does not have to know."),
      whispers: ["the machine has no plug and never had one", "it hums the names of the missing", "Kevin asked it to dance and it was on spin"],
      cast: ["stoop", "kevin", "nell"], newcomers: [SOCK], things: [MACHINE, LEFT_SOCK], feelings: [feel("kevin", "the-sock", 1), feel("stoop", "the-sock", 1)],
      steps: [
        sky("night"), arrive("the-sock"), move("the-sock", "round", "sneak"), move("stoop", "round", "sneak"),
        say("stoop", "calm", "Quiet. We are being the police.", "whisper"),
        prop("machine", "drop-in"), all("fall-over", "shocked"), weather("bubbles"),
        say("the-sock", "scared", "That is it. It takes one from every pair."),
        prop("machine", "shake"), burst("machine", "notes"),
        say("kevin", "calm", "It hums when nobody is with it. I know that one."),
        say("nell", "sly", "Large white witness. Refuses to open."),
      ],
    }, FOUND, ...FOUND_CHOICES),

    confession: chapter({
      heading: "How does it plead?", told: "the washing machine confessed that it only wanted something warm that stayed",
      task: task("{goal} kind words have to be said to a washing machine", ["secret", "hug", "sorry", "sing"], "The washing machine has stopped shaking and only drips."),
      whispers: ["the machine is sorry and has said so in foam", "it is a cousin of Bertrand and the family is upset", "the machine wants to be a lighthouse"],
      cast: ["mayor", "agnes", "bertrand"], newcomers: [SOCK, OTHER_SOCK], things: [MACHINE, LEFT_SOCK, RIGHT_SOCK], feelings: [...warm("the-sock", "the-other-sock"), feel("bertrand", "agnes", 1)],
      steps: [
        prop("machine", "slide-in"), say("mayor", "angry", "Machine! How do you plead?"),
        prop("machine", "shake"), burst("machine", "splash"), say("bertrand", "sad", "I speak a little of it. We are both white goods."),
        say("bertrand", "sad", "It only wanted something warm that would stay."),
        all("cry", "sad"), say("agnes", "calm", "Nobody ever asked it to supper, I expect."), arrive("the-other-sock"), arrive("the-sock"),
        move("the-sock", "the-other-sock", "run"), burst("the-sock", "hearts"),
        say("the-other-sock", "delighted", "You have been darned! It suits you."), all("cheer", "delighted"),
      ],
    }, VERDICT, ...VERDICT_CHOICES),

    inside: chapter({
      heading: "It is only a small door", told: "Lorna climbed into a washing machine and found all the odd socks dancing",
      task: task("{goal} dances will teach us what the socks are doing in there", ["disco", "twist", "breakdance", "waltz"], "The socks have made room, and somebody has lost a shoe."),
      whispers: ["it is bigger inside and has a mayor", "Lorna was elected queen of it", "time goes round in there at forty degrees"],
      cast: ["lorna", "gus"], newcomers: [SOCK, OTHER_SOCK], things: [LEFT_SOCK, RIGHT_SOCK, MACHINE], feelings: [...warm("the-sock", "the-other-sock"), feel("lorna", "the-other-sock", 2)],
      steps: [
        prop("machine", "pop-in"), sky("underwater"), weather("bubbles"), arrive("the-other-sock"), change("the-other-sock", "copies", 4), all("dance", "delighted"),
        say("gus", "shocked", "There are two hundred! And they have a band!"),
        arrive("the-sock"), move("the-sock", "the-other-sock", "run"), burst("the-sock", "hearts"),
        say("the-other-sock", "worried", "We did not think anybody would miss just one."),
        say("the-sock", "sad", "I went to trial for you."),
        say("lorna", "delighted", "Everybody here is odd. I have never felt so local."),
        act("lorna", "dance", "delighted"),
      ],
    }, VERDICT, ...VERDICT_CHOICES),

    pairs: ending({
      heading: "Sentenced to one drawer", told: "the judge sentenced two socks to the same drawer for life",
      whispers: ["the wedding was on Tuesday and Gus gave away the left one", "one pair turned out to be three", "the machine comes to supper on Sundays"],
      cast: ["mayor", "stoop", "agnes"], newcomers: [SOCK, OTHER_SOCK], things: [SOCK_LINE, LEFT_SOCK, RIGHT_SOCK], keeps: ["sock-line"], feelings: [...warm("the-sock", "the-other-sock"), feel("agnes", "the-sock", 2)],
      steps: [
        prop("sock-line", "drop-in"), arrive("the-sock"), arrive("the-other-sock"),
        say("mayor", "proud", "I sentence you both to one drawer. For life."),
        burst("the-sock", "hearts"), burst("the-other-sock", "hearts"), all("cheer", "delighted"), weather("confetti"),
        wear("mayor", { off: ["robe"], on: [{ kind: "medal", color: "gold" }] }),
        say("agnes", "calm", "They can have mine. It has lavender in it."),
        paint("cottage", { wall: "lavender", door: "red", yard: "washing-line" }),
        say("stoop", "proud", "Case closed! My first! What do I do now?"),
        burst("stoop", "fireworks"), all("dance", "delighted"),
      ],
    }),

    odd: ending({
      heading: "Odd is legal", told: "it became legal not to match and Officer Stoop was the first to try it",
      whispers: ["matching is now a crime and carries a fine", "the machine has been made a judge", "Gus wears two left feet by choice"],
      cast: ["mayor", "stoop", "odile", "gus"], newcomers: [SOCK], things: [MACHINE, LEFT_SOCK], keeps: ["machine"], settles: ["the-sock"], feelings: [feel("mayor", "the-sock", 2), feel("stoop", "the-sock", 2)],
      steps: [
        prop("machine", "slide-in"), arrive("the-sock"), say("mayor", "proud", "Not guilty! From today, nobody has to match!"),
        wear("mayor", { off: ["robe"], paint: { sleeves: "yellow", hat: "red" } }), burst("mayor", "confetti"),
        wear("stoop", { paint: { shoes: "pink", sleeves: "light-blue" } }), say("stoop", "delighted", "One boot is off duty."),
        wear("odile", { on: [{ kind: "gloves", color: "teal" }] }), wear("gus", { paint: { sleeves: "red", shoes: "yellow" } }),
        paint("station", { wall: "yellow", roof: "purple", door: "red", trim: "teal" }),
        say("gus", "worried", "I feel one centimetre off. I quite like it."),
        say("the-sock", "happy", "I would like to stay. I am a whole story."),
        burst("the-sock", "fireworks"), all("dance", "delighted"),
      ],
    }),
  },
};
