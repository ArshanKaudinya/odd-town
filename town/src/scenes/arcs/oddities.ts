/** Stories in which something impossible comes to the street and is treated as a nuisance. */
import type { Color } from "../../../../render/src/colors.ts";
import type { Facing, Piece, Shape, Thing } from "../../../../render/src/story-spec.ts";
import { cross, feel, MINUTES, warm, type Arc } from "../arc.ts";
import { thing } from "../form.ts";

type Trio = readonly [number, number, number];
const solid = (shape: Shape, color: Color, [width, height, depth]: Trio, [x, y, z]: Trio, facing: Facing = "up", tilt = 0, text = ""): Piece => ({ shape, color, width, height, depth, x, y, z, facing, tilt, text });
const disc = (color: Color, size: Trio, spot: Trio) => solid("cylinder", color, size, spot, "front");
const built = (id: string, pieces: Piece[]): Thing => ({ id, base: "custom", color: "natural", text: "", pieces });

const loaf = (id: string) => built(id, [solid("ball", "tan", [0.9, 0.5, 0.5], [0, 0, 0]), ...[-0.2, 0, 0.2].map((x) => solid("box", "brown", [0.05, 0.22, 0.04], [x, 0.2, 0.24], "up", -25))]);
const PRIZE_LOAF = built("bernard", [solid("ball", "tan", [1.1, 0.62, 0.6], [0, 0, 0]), disc("blue", [0.5, 0.5, 0.06], [0, 0.12, 0.32]), solid("box", "cream", [0.36, 0.24, 0.04], [0, 0.25, 0.36], "up", 0, "2ND")]);
const sandwich = (id: string) => built(id, [solid("box", "tan", [0.8, 0.14, 0.6], [0, 0, 0]), solid("box", "yellow", [0.88, 0.08, 0.66], [0, 0.14, 0]), solid("box", "green", [0.84, 0.06, 0.64], [0, 0.22, 0]), solid("box", "tan", [0.8, 0.16, 0.6], [0, 0.28, 0])]);
const STRING = built("string", [solid("ball", "cream", [0.8, 0.8, 0.8], [0, 0, 0]), ...[-30, 10, 50].map((tilt) => solid("box", "tan", [0.62, 0.05, 0.04], [0, 0.38, 0.39], "up", tilt))]);

/** Seen from the pavement a flat hole is a line, so it is drawn as the oval it would be from above. */
const HOLE = built("hole", [disc("grey", [1.48, 0.42, 0.02], [0, 0, 0]), disc("black", [1.34, 0.34, 0.02], [0, 0.04, 0.02])]);
const DOORWAY = built("doorway", [disc("grey", [2.3, 2.7, 0.06], [0, 0, 0]), disc("black", [2.06, 2.46, 0.04], [0, 0.12, 0.05])]);
const HILL = built("hill", [solid("cone", "black", [1.45, 1, 1], [0, 0, 0]), solid("cylinder", "grey", [1.48, 0.06, 1.04], [0, 0, 0])]);

const MOON_PIECES = [disc("cream", [2.4, 2.4, 0.5], [0, 0, 0]), ...([[-0.5, 1.45, 0.5], [0.5, 1.85, 0.32], [0.6, 0.5, 0.42], [-0.3, 0.4, 0.26]] as const).map(([x, y, size]) => disc("tan", [size, size, 0.04], [x, y, 0.26]))];
const MOON = built("moon", MOON_PIECES);
const CRESCENT = built("crescent", [disc("cream", [2.4, 2.4, 0.5], [0, 0, 0]), disc("dark-grey", [2, 2, 0.06], [0.18, 0.2, 0.26])]);
const wool = (z: number): Piece[] => [
  ...[0, 1, 2, 3, 4].map((row) => solid("box", row % 2 ? "pink" : "purple", [2.5, 0.26, 0.4], [0, 0.35 + row * 0.26, z])),
  ...[-1, 1].map((side) => solid("box", "purple", [0.5, 1.2, 0.36], [side * 1.4, 0.45, z], "up", side * 28)),
];
const LOOSE_JUMPER = built("loose", [disc("cream", [0.6, 2.4, 0.5], [0, 0, 0]), ...wool(0.32).map((piece) => ({ ...piece, y: piece.y - 0.1 }))]);
const JUMPER = built("jumper", wool(0));
const DRESSED_MOON = built("dressed", [...MOON_PIECES.slice(0, 3), ...wool(0.32).map((piece) => ({ ...piece, y: piece.y - 0.1 }))]);

const BUTTON = built("button", [disc("blue", [2.6, 2.6, 0.3], [0, 0, 0]), disc("light-blue", [2, 2, 0.06], [0, 0.3, 0.17]), ...[-0.32, 0.32].flatMap((x) => [0.82, 1.46].map((y) => disc("black", [0.32, 0.32, 0.04], [x, y, 0.21])))]);
const sock = (id: string, main: Color, trim: Color) => built(id, [
  solid("box", main, [1.1, 2.7, 0.7], [0, 0, 0]), solid("box", main, [1.3, 0.95, 0.7], [0.95, 0, 0]), solid("ball", trim, [0.95, 0.95, 0.72], [1.6, 0, 0]),
  ...[1.1, 1.6, 2.1].map((y) => solid("box", trim, [1.12, 0.24, 0.72], [0, y, 0.01])), solid("box", trim, [1.24, 0.3, 0.8], [0, 2.6, 0]),
]);
const PEG = built("peg", [...[-1, 1].map((side) => solid("box", "tan", [0.34, 3.2, 0.5], [side * 0.26, 0, 0], "up", side * -3)), solid("box", "grey", [1.1, 0.22, 0.6], [0, 1.7, 0])]);
const BLOOMERS = built("bloomers", [
  solid("box", "red", [3.3, 0.4, 0.7], [0, 2.6, 0]), solid("box", "white", [3.2, 0.9, 0.6], [0, 1.75, 0]),
  ...[-1, 1].flatMap((side) => [solid("box", "white", [1.6, 1.8, 0.6], [side * 0.98, 0.14, 0], "up", side * 9), solid("box", "red", [1.8, 0.22, 0.7], [side * 1.13, 0, 0], "up", side * 9)]),
  ...([[-1.2, 2.05], [-0.3, 1.9], [0.5, 2.1], [1.2, 1.85], [-1.3, 1], [-0.75, 0.5], [0.8, 1.05], [1.4, 0.55]] as const).map(([x, y]) => disc("red", [0.34, 0.34, 0.04], [x, y, 0.32])),
]);
/** The finger is at the left end of the hand, so that as a second thing it comes down in the middle. */
const HAND = built("hand", [
  solid("ball", "skin-tan", [1, 1, 1], [0, 0, 0]), solid("cylinder", "skin-tan", [1, 3.8, 1], [0, 0.5, 0]), disc("peach", [0.56, 0.7, 0.06], [0, 0.16, 0.5]), ...[1.7, 1.86].map((y) => solid("box", "brown", [0.56, 0.04, 0.04], [0, y, 0.5])),
  solid("box", "skin-tan", [3.4, 2.4, 1.2], [1.2, 4, 0]), ...[1, 1.85, 2.6].map((x) => solid("ball", "skin-tan", [0.95, 1.5, 1], [x, 3.4, 0.3])),
]);
const NOTE = built("note", [solid("box", "cream", [4.2, 3.4, 0.08], [0, 0, 0]), solid("box", "white", [3.9, 1, 0.04], [0, 2.1, 0.05], "up", 0, "SOCKS PLEASE"), solid("box", "light-blue", [0.7, 0.24, 0.06], [0, 3.28, 0.06])]);
const FORTUNE = built("fortune", [disc("gold", [3, 3, 0.4], [0, 0, 0]), disc("yellow", [2.4, 2.4, 0.06], [0, 0.3, 0.22]), solid("box", "brown", [0.34, 1.4, 0.05], [0, 0.8, 0.27])]);
const STATUETTE = built("statuette", [
  solid("box", "dark-grey", [0.8, 0.24, 0.5], [0, 0, 0]), solid("box", "gold", [0.4, 0.42, 0.26], [0, 0.24, 0]), solid("box", "yellow", [0.5, 0.08, 0.04], [0, 0.4, 0.14], "up", 40),
  solid("box", "gold", [0.6, 0.44, 0.36], [0, 0.62, 0]), ...[-1, 1].flatMap((side) => [solid("cone", "gold", [0.18, 0.2, 0.12], [side * 0.22, 1.04, 0]), disc("black", [0.09, 0.12, 0.03], [side * 0.14, 0.82, 0.18])]), solid("box", "black", [0.1, 0.05, 0.03], [0, 0.74, 0.18]),
  solid("cylinder", "yellow", [0.56, 0.05, 0.4], [0, 1.06, 0.02]), solid("cylinder", "yellow", [0.34, 0.32, 0.3], [0, 1.1, 0.02]),
]);

export const ODDITIES: readonly Arc[] = [
  {
    id: "honest-sky", rests: 35 * MINUTES, instalments: [
      {
        title: "Bernadette", cast: ["odile", "gus"], told: "the sky went black because Gus was polite about a loaf", feelings: cross("odile", "gus"), things: [loaf("bernadette")],
        whispers: ["the sky knows when you are being polite", "the sky has tried Odile's bread", "the sky is on a diet"],
        play: `
          + bernadette pop-in
          odile proud present: This is Bernadette. Be honest.
          gus happy: She is delicious.
          ^ storm
          * gus look-up worried
          gus worried: She is a little dry.
          ^ day
          odile angry: Go on. I can still see a cloud.
          gus sad: I have used one to hold a door.
          odile sad: And now I need sunglasses.`,
      },
      {
        title: "Assisting the police", cast: ["stoop", "ivo", "agnes"], told: "Officer Stoop used the weather as a witness and Ivo rained on himself", feelings: [feel("stoop", "ivo", 1)],
        whispers: ["the sky has joined the police", "the sky is taking statements", "Ivo was arrested by a cloud"],
        play: `
          stoop proud: The sky works for me now. Ivo, did you eat my sandwich?
          ivo worried: No.
          * everyone look-up calm
          stoop sad: Not a drop. And you were a real pirate?
          ivo proud: The terror of the nine seas!
          ^ storm
          * ivo panic scared
          ivo scared: One sea! A lake! It was a pond, and I had the hat!
          ^ day
          agnes calm: So the hat is real.`,
      },
      {
        title: "The new park", cast: ["mayor", "nell"], told: "the rain would not stop until the mayor described the new park properly", feelings: [feel("mayor", "nell", -1), feel("nell", "mayor", 1)],
        play: `
          nell sly: Tell our readers about the new park.
          mayor proud present: It is magnificent.
          ^ storm
          mayor worried: It is a field.
          nell calm: Still raining.
          mayor sad: It is a sign about a field.
          * nell look-up sly
          mayor tired: The sign is on order.
          ^ day
          * nell clap delighted`,
      },
      {
        title: "Two towns over", cast: ["lorna", "gus"], told: "Lorna said where she was from and the sky filled with planets", feelings: warm("lorna", "gus"),
        whispers: ["there are planets two towns over", "two towns over has no lid"],
        play: `
          gus calm: Where did you say you moved here from?
          lorna happy: Two towns over!
          ^ space
          * everyone look-up shocked
          gus angry: Not one street lamp. Their council should be ashamed.
          lorna worried: We have written to them.
          gus proud: Good. Write again.
          * lorna look-up sad
          * lorna wave happy`,
      },
      {
        title: "Rain for the lemons", cast: ["dot", "kevin"], told: "Dot needed rain and Kevin could not say anything he did not believe", things: [thing("lemons", "plant")], feelings: [feel("dot", "kevin", 1)],
        whispers: ["Kevin is waterproof", "Dot sells the rain by the lie"],
        play: `
          + lemons slide-in
          dot calm: They need rain. Say something that is not true.
          kevin happy: I am a person.
          * dot look-up tired
          dot calm: Say that people love your stories about tax.
          kevin delighted: People love my stories about tax!
          dot tired: You are no good at this. You mean everything.
          dot happy: My lemonade is made with real lemons.
          ^ storm
          + lemons grow`,
      },
      {
        title: "Not a word", cast: ["tobias", "nell", "gus", "odile"], told: "nobody spoke for two days until Tobias read out a postcard and flooded the street", feelings: [feel("odile", "tobias", -1), feel("gus", "tobias", -1)], things: [thing("card", "letter", "light-blue")],
        whispers: ["Tobias read out the sea", "Tobias has been told to read more quietly, under water"],
        play: `
          * everyone wave happy
          nell happy whisper: Two days without a word. Not one cloud.
          + card pop-in
          tobias proud: Dear all. The hotel is lovely.
          ^ storm
          odile angry: Tobias!
          tobias worried: There is a bit more. The children are no trouble.
          ^ underwater
          * everyone swim shocked`,
      },
      {
        title: "Warm", cast: ["bertrand", "odile", "dot"], told: "Dot told Bertrand the truth and the sky turned gold", feelings: [feel("bertrand", "dot", 3), feel("dot", "bertrand", 1)],
        play: `
          bertrand sad: Would somebody please tell me that I am warm?
          odile worried: You are very wa...
          ^ storm
          dot calm: You are a fridge. You are freezing.
          ^ day
          * bertrand cry sad
          dot calm: We bring coats. We come every day anyway.
          ^ sunset
          * everyone look-up delighted
          * bertrand dance delighted`,
      },
    ],
  },
  {
    id: "agreeable-mayor", rests: 45 * MINUTES, instalments: [
      {
        title: "Quite right", cast: ["mayor", "kevin"], told: "the mayor grew every time Kevin agreed with him", feelings: warm("mayor", "kevin"),
        whispers: ["the mayor is taller when he is right", "the mayor is being inflated by an accountant"],
        play: `
          mayor calm: I have always said that Tuesday follows Monday.
          kevin happy nod: I agree.
          ~ mayor size 1
          * mayor look-down shocked
          mayor sly: I am also in favour of doors.
          kevin delighted: So am I!
          ~ mayor size 2
          mayor delighted: Kevin, are you busy for the rest of the week?
          * kevin jump delighted`,
      },
      {
        title: "Limits for hedges", cast: ["mayor", "gus"], told: "Gus disagreed with the mayor until he fitted under a table", feelings: cross("mayor", "gus"),
        whispers: ["Gus has shortened the mayor", "the mayor is now sold by the metre"],
        play: `
          ~ mayor size 3
          gus calm: Four metres. The limit for a hedge is two.
          mayor proud: I am not a hedge.
          gus angry: I disagree.
          ~ mayor size 1
          * gus look-up sly
          gus happy: I disagree with the hat as well.
          ~ mayor size -2
          mayor worried: Could somebody fetch Kevin? Quickly?`,
      },
      {
        title: "The committee for yes", cast: ["mayor", "kevin", "nell"], told: "Kevin agreed that the mayor was spending the park money on hats", feelings: [feel("mayor", "nell", -1), feel("nell", "kevin", 1)],
        play: `
          ~ mayor size 1
          mayor proud: Kevin now says yes to everything.
          kevin happy: Yes.
          nell sly: Did the park money go on hats?
          kevin happy nod: Yes.
          ~ mayor size 3
          mayor angry: Stop agreeing with me!
          kevin delighted: Whatever you say.
          ~ mayor size 4
          * nell look-up delighted`,
      },
      {
        title: "Seats in the shade", cast: ["mayor", "dot", "bertrand"], told: "Dot sold seats in the mayor's shadow and then began to grow herself", feelings: [feel("bertrand", "mayor", 1), ...cross("mayor", "dot")],
        whispers: ["Dot is bigger than the mayor", "Dot is growing in his shade like a mushroom"],
        play: `
          ~ mayor size 4
          bertrand delighted: I have not been this cool since the shop.
          dot proud: Two coins for the shadow. Three behind the knee.
          mayor angry: That is my shadow!
          dot calm: You left it on my side of the street.
          * mayor look-down worried
          dot sly: One coin in ten for you. Agreed?
          mayor calm: Agreed.
          ~ dot size 3
          * dot look-down delighted`,
      },
      {
        title: "Mild", cast: ["agnes", "odile", "gus"], told: "Agnes and Odile agreed about the weather until they blocked the road", feelings: warm("agnes", "odile"),
        whispers: ["two women have been agreeing since breakfast", "Odile can see the sea and says it is fine"],
        play: `
          agnes happy: Mild, for the time of year.
          odile happy nod: Very mild.
          ~ agnes size 2
          agnes happy: But fresh in the shade.
          ~ odile size 2
          gus angry: You are standing on eleven centimetres of pavement!
          agnes calm: He is right, you know.
          odile calm nod: He is.
          ~ gus size 4
          gus worried: I can hardly see it from here.`,
      },
      {
        title: "Life-size", cast: ["mayor", "dot", "nell"], told: "the mayor shrank until the town could afford him in gold", feelings: [feel("mayor", "dot", 2)], things: [STATUETTE], keeps: ["statuette"],
        whispers: ["the mayor has been cast in gold and is much quieter", "the gold one signs the letters"],
        play: `
          ~ mayor size 4
          mayor sad: It is cold up here, and nobody brings the biscuits high enough.
          dot calm: Then you were wrong about being big.
          ~ mayor size 1
          nell sly: And about the hats.
          ~ mayor size -2
          mayor worried: That is slightly too far.
          dot sly: What does a statue cost at that size?
          + statuette drop-in
          * mayor cheer delighted`,
      },
    ],
  },
  {
    id: "gravity", rests: 25 * MINUTES, instalments: [
      {
        title: "A very ordinary hammer", cast: ["gus", "odile"], told: "Gus dropped a hammer and it went up", things: [thing("hammer", "hammer")],
        whispers: ["things fall up outside the hardware shop", "Gus is throwing tools at the moon"],
        play: `
          + hammer pop-in
          gus proud: Solid steel. You can drop it all day.
          + hammer fly-away
          * odile look-up calm
          odile calm: How long does it usually take?
          ~ gus float 1
          gus worried: Odile, how far is my pavement?
          odile calm: About a loaf.
          ~ gus float 3
          odile calm: Three loaves.`,
      },
      {
        title: "Annual leave", cast: ["mayor", "kevin", "nell"], told: "gravity left a sign saying it was taking the afternoon off", things: [thing("notice", "signpost", "yellow", "BACK AT FIVE")],
        whispers: ["gravity has walked out", "gravity has a sister in the country", "gravity was seen lying on a beach, lightly"],
        play: `
          + notice drop-in
          nell delighted: It is signed by gravity!
          mayor angry: Who said that it could have the afternoon off?
          kevin calm: It has never missed a day. I have done the sum.
          nell worried: How many afternoons is it owed?
          kevin worried: All of them.
          ~ mayor float 2
          ~ kevin float 3
          mayor worried: Then we thank it warmly and ask for nothing.`,
      },
      {
        title: "The heaviest person here", cast: ["bertrand", "agnes", "lorna"], told: "everybody tied themselves to Bertrand because he was too heavy to float", feelings: [feel("bertrand", "agnes", 1), feel("bertrand", "lorna", 1)],
        whispers: ["Bertrand is holding the street down", "without Bertrand we would all be in the next county"],
        play: `
          ~ agnes float 3
          agnes calm: Bertrand, dear, I have tied my wool to your handle.
          ~ lorna float 2
          lorna happy: I am tied to your other handle.
          bertrand worried: I am sorry. I have always been heavy.
          agnes happy: Do not lose a gram.
          * bertrand stand proud
          bertrand delighted: Then I had better have a second lunch.`,
      },
      {
        title: "Tobias takes the stairs", cast: ["tobias", "agnes"], told: "Tobias found out what his wings were for", feelings: warm("tobias", "agnes"),
        whispers: ["Tobias has been a bird this whole time", "there may be others"],
        play: `
          ~ tobias float 2
          tobias delighted: Look at me! I am in the air!
          agnes calm: You are a bird, dear.
          tobias calm: I have always taken the stairs.
          agnes sly: And what are those on your sides?
          * tobias look-down shocked
          tobias worried: I thought they were for sorting.
          ~ tobias float 4
          * tobias cheer delighted`,
      },
      {
        title: "The sea without water", cast: ["ivo", "dot"], told: "Ivo swam in the air until he was not sure how deep up was", things: [thing("anchor", "rock", "grey")], feelings: [feel("ivo", "dot", 1)],
        whispers: ["Ivo has swum past the chimneys", "Ivo has discovered a new up"],
        play: `
          ~ ivo float 2
          * ivo swim delighted
          ivo proud: This is how I would have done the sea. Dry.
          ~ dot pile 3 anchor
          dot calm: Anchors. Three coins.
          ivo happy: A pirate needs no anchor!
          ~ ivo float 4
          ^ space
          * ivo look-up worried
          ivo scared: How deep is it, going this way?`,
      },
      {
        title: "Five o'clock", cast: ["gus", "kevin", "odile", "mayor"], told: "gravity came back at five and so did the hammer", things: [thing("hammer", "hammer"), thing("notice", "signpost", "yellow", "BACK AT FIVE")],
        play: `
          + notice pop-in
          ~ gus float 3
          ~ mayor float 2
          kevin calm: It is one minute to five.
          odile worried: Should they not come down first?
          mayor calm: It will surely ease us in.
          ~ gus none 0
          ~ mayor none 0
          * everyone fall-over shocked
          + hammer drop-in
          odile calm: So that is how long it takes.`,
      },
    ],
  },
  {
    id: "many-dots", rests: 50 * MINUTES, instalments: [
      {
        title: "The usual, please", cast: ["odile", "dot"], told: "Dot came in for a bun and there were four of her", feelings: [feel("odile", "dot", -1)],
        whispers: ["there are four Dots", "one of them is nice, and they are looking for her"],
        play: `
          odile happy: Good morning, Dot. One bun?
          dot calm: Two.
          ~ dot copies 1
          * odile look-down shocked
          odile worried: And which of you is paying?
          dot sly point: Her.
          ~ dot copies 2
          dot calm: Four buns. She is still paying.`,
      },
      {
        title: "Competition", cast: ["dot", "tobias"], told: "the Dots undercut one another until the lemonade was free", feelings: [feel("tobias", "dot", 1)],
        whispers: ["Dot has ruined Dot", "Dot is suing for the biscuit"],
        play: `
          ~ dot copies 2
          tobias happy: How much is a lemonade?
          dot calm: Two coins.
          dot sly: One coin, over here.
          dot angry: Free. With a biscuit.
          tobias delighted: I will have that one!
          * dot sulk angry
          tobias worried: You have just lost to yourself.
          * dot think calm
          dot proud: I have also won.`,
      },
      {
        title: "Head count", cast: ["kevin", "dot"], told: "Kevin tried to count the Dots while there were still more coming", feelings: [feel("kevin", "dot", 2)],
        whispers: ["Dot has nine birthdays", "every day will be Dot's birthday by spring"],
        play: `
          ~ dot copies 2
          kevin happy: Four children. An easy sum.
          ~ dot copies 3
          kevin calm: Six.
          ~ dot copies 4
          * kevin panic worried
          kevin worried: Could you stop while I am adding?
          dot sly: Nine Dots. Nine birthdays. You are invited to all of them.
          * kevin cry delighted`,
      },
      {
        title: "A landslide", cast: ["mayor", "dot", "nell"], told: "nine Dots outvoted the mayor and he wept with joy at the turnout", feelings: [feel("mayor", "dot", 1)],
        whispers: ["the town is run by nine children", "the lemonade is in charge"],
        play: `
          mayor proud: We will now vote on a tax on lemonade.
          mayor calm wave: All in favour? One.
          nell calm: And against?
          ~ dot copies 4
          * dot wave sly
          nell delighted: Nine to one!
          * mayor look-down shocked
          mayor delighted: Ten people. Ten people came!
          * mayor cry delighted`,
      },
      {
        title: "Who broke the jug", cast: ["agnes", "dot"], told: "Agnes caught the one Dot who had broken the jug", things: [thing("jug", "vase", "light-blue")],
        play: `
          + jug pop-in
          ~ dot copies 4
          + jug break
          agnes calm: Which of you did that?
          dot calm: Dot did.
          agnes calm: Then Dot goes to bed without cake.
          dot worried: Which cake?
          agnes sly point: That one. The other eight did not ask.`,
      },
      {
        title: "The last one", cast: ["dot", "kevin"], told: "Dot bought out all the other Dots and the last one wanted Thursdays", feelings: warm("dot", "kevin"),
        whispers: ["the wrong Dot stayed", "the real Dot is at the seaside with one coin"],
        play: `
          ~ dot copies 4
          dot calm: One coin each, and you go home.
          ~ dot copies 3
          dot angry: Two coins.
          ~ dot copies 1
          kevin calm: One left. What is she asking for?
          dot tired: Half the stand, and Thursdays.
          ~ dot none 0
          kevin worried: Which one are you?
          dot sly: The one with Thursdays.`,
      },
    ],
  },
  {
    id: "hole", rests: 40 * MINUTES, instalments: [
      {
        title: "It was outside the bank", cast: ["gus", "tobias"], told: "Gus lowered forty metres of string into a hole and it came back wound", things: [HOLE, STRING],
        whispers: ["there is a hole and it is tidy", "the hole does ironing"],
        play: `
          + hole slide-in
          gus calm: That was outside the bank yesterday.
          tobias worried: Is it deep?
          gus proud: I put forty metres of string in. It kept the string.
          * tobias look-down worried
          + string drop-in
          * gus look-down shocked
          gus shocked: It has wound it.
          tobias calm: Give it your shed.`,
      },
      {
        title: "Second opinion", cast: ["odile", "kevin"], told: "Odile threw a loaf into the hole and it came back with second prize", things: [HOLE, loaf("plain"), PRIZE_LOAF],
        whispers: ["Odile lost to somebody in a hole", "the winner was a scone"],
        play: `
          + hole pop-in
          + plain drop-in
          odile sad: Goodbye, Bernard. You came out flat.
          + plain vanish
          kevin calm: He did not make a sound.
          + bernard drop-in
          odile delighted: A ribbon! Bernard has won a prize!
          kevin happy: It says second.
          * odile look-down shocked
          odile angry: Who else is baking down there?`,
      },
      {
        title: "Wrong sandwich", cast: ["stoop", "nell"], told: "Officer Stoop asked the hole for her sandwich and it sent up a pile of wrong ones", things: [HOLE, sandwich("cheese")],
        whispers: ["the hole confessed", "the hole confessed to cheese"],
        play: `
          + hole pop-in
          stoop angry: This is the police. Send up the sandwich.
          + cheese drop-in
          nell delighted: Nine years, and that was all it took!
          * stoop look-down sad
          stoop calm: That is cheese. Mine was ham.
          ~ stoop pile 2 cheese
          stoop angry: Ham!
          ~ stoop pile 4 cheese
          * stoop cry tired`,
      },
      {
        title: "Dear Hole", cast: ["tobias", "lorna"], told: "Tobias wrote to the hole and it asked him politely to stop", things: [HOLE, thing("reply", "letter", "yellow")], feelings: [feel("tobias", "lorna", 1)],
        whispers: ["Tobias has a friend underground", "they are thinking of meeting halfway"],
        play: `
          tobias proud: I wrote to it. Dear Hole, how are you?
          + hole slide-in
          * tobias look-down worried
          + reply drop-in
          * tobias jump delighted
          lorna happy: What does it say?
          tobias happy: Dear Tobias. No more bread, please.
          * tobias cry delighted
          tobias delighted: It said please.`,
      },
      {
        title: "Declared open", cast: ["mayor", "agnes", "gus"], told: "the mayor declared the hole closed and it closed", things: [HOLE, DOORWAY], feelings: [feel("mayor", "agnes", -1)],
        whispers: ["the mayor can close holes by talking", "he has tried it on the bank"],
        play: `
          + hole pop-in
          mayor proud present: I declare this hole open.
          agnes calm: It was open when we got here.
          mayor angry: Then I declare it closed!
          + hole vanish
          * everyone look-down shocked
          mayor delighted: I have never had one work before!
          gus worried: Where did you send it?
          + doorway drop-in`,
      },
      {
        title: "Somebody's mother", cast: ["lorna", "bertrand", "ivo"], told: "Lorna's mother sent supper through the hole", feelings: [...warm("lorna", "ivo"), feel("bertrand", "lorna", 1)], things: [DOORWAY, built("supper", [solid("cylinder", "grey", [1.3, 0.12, 0.9], [0, 0, 0]), solid("ball", "lime", [1.1, 0.6, 0.8], [0, 0.1, 0]), ...[-0.3, 0, 0.3].map((x) => solid("cone", "purple", [0.16, 0.42, 0.16], [x, 0.58, 0]))])],
        whispers: ["Lorna's mother lives in the wall", "she thinks we are all too thin"],
        play: `
          + doorway slide-in
          bertrand calm: Somebody has stood it up. There is a lovely draught.
          ^ space
          lorna shocked: Oh no. It is my mother.
          * lorna look-down worried
          lorna worried: She says that I look thin. In front of everybody.
          + supper pop-in
          ivo calm: Mine did that. Smaller hole.
          * everyone eat happy`,
      },
      {
        title: "Filling it in", cast: ["gus", "odile", "stoop"], told: "Gus could not fill the hole so he turned it over", things: [HOLE, thing("crate", "crate"), HILL], keeps: ["hill"],
        whispers: ["Gus owns a hill", "the hill is only a hole showing off", "something is living on top"],
        play: `
          + hole pop-in
          + crate drop-in
          + crate vanish
          gus tired: Two hundred crates. It is still empty.
          stoop sly: Have you tried the other way up?
          + hole vanish
          + hill pop-in
          * gus stand proud
          odile worried: What do we call it now?
          gus delighted: Extra pavement.`,
      },
    ],
  },
  {
    id: "moon-stays", rests: 60 * MINUTES, instalments: [
      {
        title: "No stopping", cast: ["stoop", "nell"], told: "the moon parked on the street and Officer Stoop let it sleep", things: [MOON],
        whispers: ["the moon has moved in", "the moon is behind with the rent"],
        play: `
          + moon drop-in
          stoop angry: You cannot leave that there.
          nell shocked: Stoop, that is the moon!
          stoop calm: It is the moon, parked.
          * nell look-up worried
          nell sad: Look at it. It has worked nights all its life.
          * stoop look-up sad
          stoop calm whisper: It can stay until it wakes up.
          * everyone nod calm`,
      },
      {
        title: "High tide", cast: ["ivo", "gus", "bertrand"], told: "the tide followed the moon into the street and Ivo called it a meadow", things: [MOON],
        whispers: ["the sea came to visit the moon", "the sea has left a towel"],
        play: `
          ivo worried: Why is my doorstep wet?
          gus calm: The sea follows the moon about. Like a dog.
          + moon slide-in
          * ivo shiver scared
          ^ underwater
          * everyone swim shocked
          bertrand delighted: I have never felt so light!
          ivo scared: I am in a meadow. It is a very wet meadow.`,
      },
      {
        title: "Under guard", cast: ["stoop", "odile"], told: "most of the moon went missing while Officer Stoop was guarding it", things: [CRESCENT, MOON],
        whispers: ["somebody is eating the moon", "somebody is eating the moon with butter"],
        play: `
          + moon slide-in
          odile worried: It was rounder on Monday.
          stoop proud: From now on I am guarding it myself.
          * stoop stand proud
          + moon vanish
          + crescent pop-in
          odile calm: It does this every month.
          stoop sly: Every month? Then we are dealing with a professional.`,
      },
      {
        title: "Made to measure", cast: ["agnes", "kevin"], told: "Agnes knitted the moon a jumper and it no longer fitted", things: [LOOSE_JUMPER, JUMPER], feelings: warm("agnes", "kevin"),
        whispers: ["the moon has lost its figure", "the sun has asked for a cardigan"],
        play: `
          + jumper pop-in
          agnes proud: I measured it on Monday. It was round.
          kevin happy: Shall I bring it over?
          + jumper vanish
          + loose slide-in
          * agnes look-up shocked
          kevin worried: There seems to be some wool left over.
          agnes calm: The jumper is right. The moon is early.`,
      },
      {
        title: "The new moon", cast: ["mayor", "lorna", "tobias"], told: "the mayor unveiled a moon nobody could see and Tobias walked into it",
        whispers: ["the new moon is invisible and has sharp corners", "the mayor ordered it from a catalogue"],
        play: `
          ^ night
          mayor proud present: I give you the new moon!
          tobias worried: There is nothing there.
          lorna calm: It is a new one. They start like that.
          * tobias push calm
          * tobias fall-over shocked
          mayor delighted: You see? Excellent quality.
          * mayor push proud
          * mayor fall-over shocked
          lorna calm: It has rolled over.`,
      },
      {
        title: "Goodbye, Barbara", cast: ["odile", "agnes", "stoop", "ivo"], told: "Odile told the moon to rise and it went home in a jumper", things: [DRESSED_MOON], feelings: [...warm("odile", "agnes"), feel("ivo", "odile", 1)],
        whispers: ["the moon is wearing a jumper", "the moon has asked for a hat"],
        play: `
          ^ night
          + dressed pop-in
          agnes proud: It fits. I said that it would.
          stoop sad: How do we get it back up there?
          odile calm: You leave it somewhere warm, and you let it rise.
          ivo worried: And it takes the sea with it?
          * odile cry sad
          odile sad: Goodbye, Barbara.
          + dressed fly-away
          * everyone wave happy`,
      },
    ],
  },
  {
    id: "big-washing", rests: 70 * MINUTES, instalments: [
      {
        title: "A loose button", cast: ["agnes", "gus"], told: "a button bigger than Gus fell out of the sky", things: [BUTTON], keeps: ["button"],
        whispers: ["somebody up there is coming undone", "it is the sky's top button"],
        play: `
          + button drop-in
          gus calm: Two metres sixty. That is a lot of litter.
          agnes calm: You do not throw away a good button.
          gus worried: Where do you keep it?
          agnes calm: In a jar.
          * gus think worried
          * agnes look-up worried
          agnes sad: Somebody will be feeling the draught.`,
      },
      {
        title: "They come in twos", cast: ["kevin", "bertrand"], told: "two enormous socks landed and they did not match", things: [sock("spare", "green", "yellow"), sock("first", "red", "white")],
        whispers: ["it is raining socks", "the sky has lost a foot"],
        play: `
          + first drop-in
          bertrand delighted: It is wool! I could live in the heel!
          kevin calm: In my experience there will be another.
          * everyone look-up worried
          + first shake
          + spare drop-in
          * kevin look-up shocked
          kevin sad: That is not the other one.`,
      },
      {
        title: "The man upstairs", cast: ["gus", "mayor", "nell"], told: "Gus worked out that whoever lived above them was sixty metres tall", things: [PEG],
        whispers: ["there is a giant upstairs", "he is only renting"],
        play: `
          + peg drop-in
          gus proud: From the peg, I make the owner sixty metres tall.
          mayor worried: And he lives directly above us?
          + peg tip-over
          * everyone look-up worried
          mayor shocked: Then he can see the top of my hat!
          nell calm: So can I, from the office. The price is still on it.
          * mayor panic shocked`,
      },
      {
        title: "Eyes down", cast: ["stoop", "mayor", "dot"], told: "a giant's bloomers landed and Officer Stoop forbade anybody to look up", things: [BLOOMERS], feelings: [feel("mayor", "dot", -1)],
        whispers: ["it is against the law to look up", "the birds have been told"],
        play: `
          * everyone look-up happy
          + bloomers drop-in
          mayor proud: At last. The town has a flag.
          stoop shocked: Mayor, it has elastic.
          stoop scared: From this moment, nobody looks up!
          * everyone look-down scared
          mayor worried: For how long?
          stoop scared: Until he finds his other pair.
          dot sly present: Tent for hire. Sleeps forty.`,
      },
      {
        title: "Noon", cast: ["odile", "ivo", "tobias"], told: "a finger came down from the sky and took one of Odile's loaves", things: [loaf("harold"), HAND], feelings: [feel("ivo", "tobias", -1)],
        whispers: ["Odile has a very big customer", "he pointed, which is rude at that size"],
        play: `
          ^ night
          tobias worried: It is noon. Is that his shadow?
          ivo scared whisper: He is bending over. Everybody be a rock.
          + harold pop-in
          * everyone stand scared
          + hand drop-in
          + harold vanish
          + hand vanish
          ^ day
          odile delighted: He chose Harold!`,
      },
      {
        title: "A note from upstairs", cast: ["tobias", "dot", "agnes"], told: "the giant asked for his socks and Dot said the tent was booked", things: [NOTE], feelings: [feel("agnes", "dot", -1)],
        whispers: ["the giant has lovely handwriting", "Dot has asked him to put it in writing, smaller"],
        play: `
          + note drop-in
          * tobias jump delighted
          tobias proud: Socks, please! He writes very clearly.
          agnes happy: I have darned them both. It took nine sheep.
          dot calm: He can have the socks. The tent is booked until August.
          ^ night
          * everyone look-up scared
          dot worried: I could do July.`,
      },
      {
        title: "One coin", cast: ["dot", "kevin", "agnes"], told: "the giant paid Dot with one coin and Kevin said it was one coin", things: [BLOOMERS, FORTUNE], feelings: cross("dot", "kevin"),
        whispers: ["the bank owes Dot a coin the size of the bank", "Kevin is painting one"],
        play: `
          + bloomers slide-in
          + bloomers fly-away
          agnes happy: Mind the elastic, dear!
          + fortune drop-in
          * dot cry delighted
          kevin happy: I will put that down as one coin.
          dot shocked: Look at the size of it!
          kevin calm: A coin is a coin.
          dot sly: Then I will have it back tomorrow. In that size.
          * kevin panic worried`,
      },
    ],
  },
];
