/** The town comes loose and floats out to sea, and everybody looks to the one pirate they have, who is afraid of water. */
import { feel, warm } from "../scenes/arc.ts";
import type { Saga } from "./saga.ts";
import { act, all, arrive, become, built, burst, change, chapter, choice, disc, ending, leave, move, paint, prop, readyMade, say, sky, solid, task, wear, weather, type Newcomer } from "./writing.ts";

const WHALE: Newcomer = { id: "wilhelmina", species: "shark", height: 1.6, build: { girth: 1, head: 0.6, legs: -0.8 }, paint: { skin: "navy", belly: "light-blue", top: "navy", legs: "navy", hat: "pink" }, eyes: "sleepy", hat: "bow", garments: [{ kind: "necklace", color: "white" }] };
const GULL: Newcomer = { id: "inspector-beak", species: "bird", height: 0.95, paint: { skin: "white", belly: "white", top: "navy", legs: "orange", hat: "navy" }, eyes: "angry", hat: "cap", garments: [{ kind: "tie", color: "yellow" }] };

const SAIL = built("great-sail", [solid("cylinder", "brown", [0.36, 7.4, 0.36], [0, 0, 0]), ...[0, 1, 2, 3, 4].map((row) => solid("box", row % 2 ? "white" : "pink", [5.4 - row * 0.5, 0.95, 0.14], [0, 1.8 + row * 0.95, 0.24])), solid("box", "purple", [1.1, 0.6, 0.06], [0.6, 6.7, 0])]);
const WHEEL = built("ships-wheel", [
  solid("box", "brown", [0.7, 1.2, 0.7], [0, 0, 0]), disc("tan", [2.4, 2.4, 0.2], [0, 1, 0.4]), disc("light-blue", [1.8, 1.8, 0.06], [0, 1.3, 0.49]), disc("gold", [0.5, 0.5, 0.2], [0, 1.95, 0.52]),
  ...[0, 60, 120].map((tilt) => solid("box", "brown", [0.16, 3, 0.12], [0, 0.7, 0.54], { tilt })), solid("box", "gold", [1.3, 0.34, 0.08], [0, 0.4, 0.4], { text: "SUNDAYS" }),
]);
const ANCHOR = built("anchor", [solid("box", "dark-grey", [0.5, 3.4, 0.4], [0, 0.4, 0]), solid("box", "dark-grey", [2, 0.4, 0.4], [0, 2.9, 0]), solid("cylinder", "dark-grey", [0.9, 0.9, 0.3], [0, 3.7, 0], { facing: "front" }), solid("box", "dark-grey", [2.8, 0.5, 0.4], [0, 0, 0]), ...[-1.4, 1.4].map((x) => solid("cone", "dark-grey", [0.7, 1, 0.4], [x, 0.3, 0])), solid("box", "gold", [1.4, 0.4, 0.08], [0, 1.4, 0.22], { text: "WE LIVE HERE" })]);
const PLUG = built("plug", [solid("cylinder", "black", [2.2, 0.8, 2.2], [0, 0, 0]), solid("cylinder", "grey", [1.6, 0.3, 1.6], [0, 0.8, 0]), disc("gold", [0.9, 0.9, 0.2], [0, 1, 0]), ...[0, 1, 2, 3].map((i) => solid("ball", "light-grey", [0.4, 0.5, 0.4], [0, 1.85 + i * 0.45, 0]))]);
const ROPE = built("knitted-rope", [...[0, 1, 2, 3, 4, 5, 6].map((i) => solid("ball", i % 2 ? "pink" : "lavender", [0.9, 0.6, 0.6], [-2.4 + i * 0.8, 0, 0]))]);
const BARRIER = built("sea-barrier", [solid("box", "white", [0.7, 1.8, 0.7], [-2.2, 0, 0]), ...[0, 1, 2, 3, 4].map((i) => solid("box", i % 2 ? "white" : "red", [0.9, 0.3, 0.16], [-1.6 + i * 0.9, 1.3, 0.1])), solid("box", "navy", [1.8, 0.5, 0.08], [0.2, 0.75, 0.2], { text: "SEA CLOSED" })]);

const HORIZON = "There is something on the horizon. What now, Captain?";
const HORIZON_CHOICES = [
  choice("Land on it", "It is round and grey and there is room for a picnic.", "picnic"),
  choice("Wave at it", "It has a cap, a whistle and a list of questions.", "inspector"),
] as const;
const WAY_HOME = "We need to go home. How?";
const WAY_HOME_CHOICES = [
  choice("Ask for a tow", "Agnes has a rope, but somebody has to lean out and tie it on.", "tow"),
  choice("Somebody dives", "There is a plug down there. Everybody looks at the pirate.", "dive"),
] as const;
const IN_SIGHT = "Home is in sight! How do we leave it?";
const IN_SIGHT_CHOICES = [
  choice("Drop the anchor", "Home is where it was, and it should stay there.", "home"),
  choice("Sail on Sundays", "Six days a town, and one day a ship.", "sundays"),
] as const;

export const SEA_SAGA: Saga = {
  id: "sea", title: "Oddtown goes to sea", opening: "loose", chapters: {
    loose: chapter({
      heading: "The pavement is moving", told: "the whole town floated out to sea and Ivo was made captain against his will",
      task: task("{goal} people have to jump on the side that is sticking up", ["star-jump", "bounce", "push-up"], "The town is level, and the soup has stopped leaning."),
      whispers: ["somebody forgot to tie the street up", "Ivo has sunk eleven towns before this one", "the sea came here on holiday and is taking us back"],
      cast: ["gus", "mayor", "ivo"], feelings: [feel("mayor", "ivo", 2), feel("ivo", "mayor", -1)],
      steps: [
        say("gus", "worried", "The pavement is moving. I have pencil marks."),
        sky("storm"), weather("rain"), all("fall-over", "shocked"), burst("gus", "splash"),
        say("mayor", "proud", "We are at sea! We need a captain. Ivo!"),
        all("cheer", "delighted"), burst("ivo", "exclamation"), act("ivo", "shiver", "scared"),
        say("ivo", "scared", "I am retired. From all nine seas."),
        wear("ivo", { on: [{ kind: "medal", color: "gold" }] }), paint("boathouse", { style: "ship", wall: "dark-red", roof: "white", sign: "THE BRIDGE" }),
        sky("day"), say("ivo", "worried", "Which side is the water on?", "whisper"),
      ],
    }, "Your orders, Captain?",
    choice("Hoist a sail", "Agnes has been knitting one, and will not say since when.", "sail"),
    choice("Something heavy", "Everybody looks at Bertrand, and he takes it personally.", "under"),
    choice("Ask a whale", "Ivo once told a story about one. She has heard about it.", "whale")),

    sail: chapter({
      heading: "She had one ready", told: "Agnes hoisted a knitted sail and the town went faster than the post",
      task: task("{goal} puffs of wind have to be made by hand", ["spin", "cartwheel", "sing", "headbang"], "The sail is full, and Agnes has begun a second one."),
      whispers: ["the sail is a cardigan for the town hall", "Ivo steers with his eyes shut and has hit Wednesday", "Tobias is delivering to dolphins"],
      cast: ["agnes", "ivo", "tobias"], things: [SAIL], feelings: [feel("ivo", "agnes", 1), feel("tobias", "ivo", 1)],
      steps: [
        prop("great-sail", "drop-in"), say("agnes", "proud", "I started it in autumn. I had a feeling about autumn."),
        weather("leaves"), prop("great-sail", "grow"), all("run", "shocked"), move("tobias", "round", "fly"),
        say("tobias", "delighted", "The letters are arriving before they are written!"),
        paint("post", { style: "ship", wall: "white", roof: "red" }), wear("ivo", { on: [{ kind: "gloves", color: "black" }] }),
        say("tobias", "worried", "Captain, your eyes are shut."),
        say("ivo", "proud", "It is a technique."), burst("ivo", "sparks"), sky("sunset"),
      ],
    }, HORIZON, ...HORIZON_CHOICES),

    under: chapter({
      heading: "Heavier than it looked", told: "the anchor was so heavy that it took the whole town down with it",
      task: task("{goal} breaths have to be held, and shared out fairly", ["yoga", "think", "sleep"], "There is air enough for everybody, and a little for the sourdough."),
      whispers: ["Bertrand held the sea out with his door", "the fish have asked us to keep it down", "Officer Stoop gave a haddock a parking ticket"],
      cast: ["ivo", "bertrand", "stoop"], things: [ANCHOR], feelings: [...warm("ivo", "bertrand"), feel("stoop", "bertrand", 1)],
      steps: [
        prop("anchor", "drop-in"), all("fall-over", "shocked"), sky("underwater"), weather("bubbles"), all("swim", "scared"),
        say("stoop", "worried", "Captain, there are fish in the station. They are not talking."),
        change("ivo", "float", 3), say("ivo", "scared", "Tell me when it is over. Tell me when it is dry."),
        say("bertrand", "proud", "I am sealed. Come and stand in my light."),
        move("ivo", "bertrand", "walk"), burst("bertrand", "hearts"), prop("anchor", "vanish"), sky("day"),
        say("ivo", "calm", "I kept one eye open. For almost all of it."),
      ],
    }, HORIZON, ...HORIZON_CHOICES),

    whale: chapter({
      heading: "It was all true", told: "the whale from Ivo's story turned up and said he had left out the best part",
      task: task("{goal} songs will keep the whale in a good mood", ["sing", "serenade", "air-guitar"], "The whale knows all the words now, and does the low part."),
      whispers: ["Ivo owes the whale a hill", "the whale is Nell's aunt on the wet side", "the whale swallowed the truth and it was fine"],
      cast: ["ivo", "nell", "dot"], newcomers: [WHALE], feelings: [...warm("ivo", "wilhelmina"), feel("nell", "ivo", 2)],
      steps: [
        weather("rain"), arrive("wilhelmina"), change("wilhelmina", "size", 4), burst("wilhelmina", "splash"), all("panic", "shocked"),
        say("wilhelmina", "calm", "Which of you tells people I came over a hill?"),
        all("point", "scared"), say("ivo", "scared", "I may have made the hill bigger."),
        say("wilhelmina", "delighted", "It was two hills! Nobody ever believes me!"),
        burst("ivo", "fireworks"), say("nell", "shocked", "So it is true. And it is interesting. Both."),
        act("nell", "fall-over", "delighted"), say("dot", "sly", "Hills cost extra."),
      ],
    }, HORIZON, ...HORIZON_CHOICES),

    picnic: chapter({
      heading: "The island sneezed", told: "the town had a picnic on an island and the island asked them to mind the pegs",
      task: task("{goal} fish have to be caught, because the sandwiches went over the side", ["fish", "give", "campfire"], "There is supper for everybody, and the island has asked for some."),
      whispers: ["the island is married and has two rocks", "Gus tried to put up a shelf on her", "Odile left a bun behind and it has a view now"],
      cast: ["odile", "gus"], newcomers: [WHALE], things: [readyMade("picnic-tent", "tent", "yellow"), readyMade("picnic-palm", "palm")], feelings: [feel("wilhelmina", "gus", -1), feel("wilhelmina", "odile", 2)],
      steps: [
        prop("picnic-palm", "pop-in"), prop("picnic-tent", "drop-in"), say("odile", "happy", "Dry land! I have brought everybody. Mostly rolls."),
        all("eat", "delighted"), prop("picnic-tent", "shake"), all("fall-over", "shocked"),
        arrive("wilhelmina"), change("wilhelmina", "size", 4), burst("wilhelmina", "splash"),
        say("wilhelmina", "tired", "I do not mind the picnic. I mind the tent pegs."),
        say("gus", "worried", "They are very good pegs."),
        act("odile", "present", "worried"), say("wilhelmina", "delighted", "Is that rye?"),
      ],
    }, WAY_HOME, ...WAY_HOME_CHOICES),

    inspector: chapter({
      heading: "Boat or town?", told: "a sea inspector asked whether we were a boat or a town and the mayor said yes",
      task: task("{goal} sharp salutes will make us look like a boat", ["salute", "bow", "handshake"], "The inspector has ticked something, and it was not the box he feared."),
      whispers: ["the sea shuts at six and we are still in it", "Kevin has been registered as a lighthouse", "Dot sold the inspector his own whistle"],
      cast: ["mayor", "kevin", "dot"], newcomers: [GULL], things: [BARRIER], feelings: [feel("inspector-beak", "mayor", -1), feel("dot", "inspector-beak", 1), feel("kevin", "inspector-beak", 1)],
      steps: [
        prop("sea-barrier", "drop-in"), arrive("inspector-beak"), all("fall-over", "shocked"),
        say("inspector-beak", "angry", "Boat or town? Boats pay. Towns do not float."),
        say("mayor", "proud", "Yes!"), burst("inspector-beak", "anger"),
        act("kevin", "work", "delighted"), say("kevin", "delighted", "Length of vessel: from the boathouse to Lorna."),
        move("dot", "inspector-beak", "walk"), say("dot", "sly", "Nice whistle. Four coins and you can have it back."),
        burst("dot", "money"), wear("dot", { on: [{ kind: "necklace", color: "light-grey" }] }), prop("sea-barrier", "break"),
        say("inspector-beak", "tired", "Be gone by supper. All of you. And the bank."),
      ],
    }, WAY_HOME, ...WAY_HOME_CHOICES),

    tow: chapter({
      heading: "We know, dear", told: "Ivo told the whole town that he was afraid of water and they had always known",
      task: task("{goal} strong arms have to pull on the rope", ["arm-wrestle", "push-up", "flex", "race"], "The rope has held, and so has everybody's trousers."),
      whispers: ["Ivo is afraid of soup, tea and the letter W", "the knot he tied cannot be undone and has been listed", "the whale is afraid of land and they have talked"],
      cast: ["agnes", "ivo", "dot"], newcomers: [WHALE], things: [ROPE], feelings: [...warm("ivo", "agnes"), feel("dot", "ivo", 2), feel("wilhelmina", "ivo", 2)],
      steps: [
        prop("knitted-rope", "drop-in"), arrive("wilhelmina"), change("wilhelmina", "size", 4),
        say("wilhelmina", "calm", "I can pull. Somebody has to lean out and tie it."),
        all("point", "happy"), act("ivo", "shiver", "scared"), say("ivo", "sad", "I am afraid of water. I always have been."),
        all("nod", "calm"), say("agnes", "calm", "We know, dear. Since the tea."),
        say("dot", "calm", "I will hold your belt. No charge."),
        move("ivo", "wilhelmina", "sneak"), burst("ivo", "splash"), prop("knitted-rope", "bounce"),
        all("cheer", "delighted"),
      ],
    }, IN_SIGHT, ...IN_SIGHT_CHOICES),

    dive: chapter({
      heading: "Wet all the way down", told: "Ivo jumped into the sea on purpose and pulled out the plug",
      task: task("{goal} cheers will tell Ivo which way is up", ["cheer", "clap", "wave"], "Ivo followed the noise, and says that it was very bad and very kind."),
      whispers: ["Ivo lives down there now and has a garden", "the plug was holding the whole coast together", "he met the pond he used to sail on"],
      cast: ["ivo", "stoop"], things: [PLUG], feelings: [feel("stoop", "ivo", 2)],
      steps: [
        say("ivo", "scared", "If I am not back by supper, start with the soup."),
        act("ivo", "jump", "scared"), burst("ivo", "splash"), sky("underwater"), weather("bubbles"), act("ivo", "swim", "shocked"),
        say("ivo", "delighted", "It is wet all the way down! And it is fine!"),
        prop("plug", "pop-in"), move("ivo", "plug", "run"), prop("plug", "fly-away"), all("swim", "delighted"),
        sky("day"), wear("ivo", { on: [{ kind: "swim-ring", color: "orange" }] }),
        say("stoop", "proud", "A pirate. I always said so."),
      ],
    }, IN_SIGHT, ...IN_SIGHT_CHOICES),

    home: ending({
      heading: "Two degrees off", told: "the town came home from the sea and was put back two degrees off",
      whispers: ["we came back to the wrong coast and it is nicer", "the anchor is chocolate and Dot knows", "Ivo took a bath and invited people"],
      cast: ["ivo", "gus", "mayor"], things: [ANCHOR], keeps: ["anchor"], feelings: [feel("mayor", "ivo", 2), feel("gus", "ivo", 1)],
      steps: [
        say("mayor", "proud", "Land! I ordered it myself!"), prop("anchor", "drop-in"), all("fall-over", "shocked"), burst("anchor", "splash"),
        say("gus", "worried", "We are two degrees off. The whole town."),
        act("gus", "think", "calm"), say("gus", "happy", "You can see the sea from here. Leave it."),
        wear("ivo", { paint: { hat: "white" }, on: [{ kind: "swim-ring", color: "orange" }] }), paint("boathouse", { style: "ship", wall: "light-blue", roof: "navy", yard: "pond", sign: "" }),
        say("ivo", "proud", "I have put in a pond. It is up to my knees."),
        all("cheer", "delighted"), weather("confetti"), burst("ivo", "fireworks"),
      ],
    }),

    sundays: ending({
      heading: "A ship on Sundays", told: "it was decided that the town would be a ship on Sundays, with Ivo at the wheel",
      whispers: ["the bank gets seasick and it is on purpose", "on Sundays the bakery is upstairs", "the whale waits outside with her coat on"],
      cast: ["ivo", "mayor", "tobias"], newcomers: [WHALE], things: [WHEEL], keeps: ["ships-wheel"], feelings: [...warm("ivo", "wilhelmina"), feel("mayor", "ivo", 1)],
      steps: [
        prop("ships-wheel", "drop-in"), arrive("wilhelmina"), say("mayor", "proud", "Six days a town! One day a ship!"),
        paint("bank", { style: "ship", wall: "navy", roof: "white", sign: "SEA BANK" }), paint("flat", { style: "ship", wall: "white", roof: "red" }),
        wear("ivo", { on: [{ kind: "coat", color: "navy" }], paint: { hat: "white" } }), become("ivo", "captain on Sundays"),
        move("ivo", "ships-wheel", "walk"), say("tobias", "delighted", "Captain, your eyes are open!"),
        all("cheer", "delighted"), say("ivo", "proud", "One of them. The other is a patch."),
        say("wilhelmina", "happy", "Same time next week. I will bring a hill."),
        leave("wilhelmina"), burst("ships-wheel", "fireworks"),
      ],
    }),
  },
};
