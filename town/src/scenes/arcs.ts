/** Stories that go on: each instalment happens once, and the next one knows about it. */
import type { Thing } from "../../../render/src/story-spec.ts";
import type { Feeling } from "../town.ts";
import { thing, type Form } from "./form.ts";
import { play } from "./play.ts";

interface Instalment { readonly title: string; readonly cast: readonly string[]; readonly told: string; readonly whispers?: readonly string[]; readonly things?: readonly Thing[]; readonly keeps?: readonly string[]; readonly feelings?: readonly Feeling[]; readonly play: string }
interface Arc { readonly id: string; readonly rests: number; readonly instalments: readonly Instalment[] }
const feel = (who: string, about: string, by: number): Feeling => ({ who, about, by });
const cross = (a: string, b: string): Feeling[] => [feel(a, b, -1), feel(b, a, -1)];
const warm = (a: string, b: string): Feeling[] => [feel(a, b, 1), feel(b, a, 1)];

const LOAF: Thing = { id: "loaf", base: "custom", color: "natural", text: "", pieces: [{ shape: "ball", color: "tan", width: 0.9, height: 0.5, depth: 0.5, x: 0, y: 0, z: 0, facing: "up", tilt: 0, text: "" }] };

const MINUTES = 60;
const ARCS: readonly Arc[] = [
  {
    id: "pavement", rests: 14 * MINUTES, instalments: [
      {
        title: "Eleven centimetres", cast: ["odile", "gus"], told: "Gus measured the pavement and found the bakery on his side", feelings: cross("odile", "gus"),
        whispers: ["Gus owns eleven centimetres of the bakery", "Gus is moving into the bakery, but only a bit", "Gus and Odile are getting married"],
        play: `
          * gus look-down sly
          gus proud: Your doorstep is eleven centimetres into my pavement.
          odile calm: It has been there for thirty years.
          gus sly: Then it owes me thirty years of rent.
          odile angry: It is a step, Gus.
          gus proud point: It is a tenant.`,
      },
      {
        title: "The line", cast: ["gus", "odile", "stoop"], told: "Gus put a fence across the pavement and Officer Stoop arrested it", feelings: [...cross("odile", "gus"), feel("stoop", "gus", -1)],
        whispers: ["a fence was arrested outside the bakery", "the fence escaped", "the fence is armed"], things: [thing("fence", "fence")], keeps: ["fence"],
        play: `
          + fence drop-in
          gus proud present: That is the border.
          odile shocked: My customers are on the other side!
          gus calm: They will need papers.
          stoop angry: What is this fence doing here?
          gus sly: Standing.
          stoop proud point: Then it can stand trial.`,
      },
      {
        title: "Passports for bread", cast: ["odile", "gus", "dot"], told: "Dot sold passports for crossing the pavement", feelings: [...cross("odile", "gus"), ...warm("dot", "odile")],
        whispers: ["you need a passport to buy bread", "Dot is a country now", "the country of Dot has a navy"], things: [thing("passports", "book", "dark-red", "DOT")],
        play: `
          odile sad: Nobody has crossed for a bun since nine.
          + passports pop-in
          dot sly present: Passports. Two coins. Five if you want to come back.
          gus angry: I did not approve any passports.
          dot calm: Do you have a passport to stand there?
          * gus look-down shocked
          gus worried: How much is the one with coming back?`,
      },
      {
        title: "The apology bun", cast: ["odile", "gus"], told: "Odile gave Gus a bun as an apology and he measured it", feelings: [...warm("odile", "gus")],
        whispers: ["Gus has been bribed with a bun", "the bun was poisoned with raisins"], things: [thing("bun", "cake", "peach")],
        play: `
          odile happy: I made you a bun. Let us stop this.
          + bun pop-in
          * gus look-down worried
          gus calm: It is eleven centimetres.
          odile sly: Is it?
          gus sad: That is the nicest thing anybody has given back to me.
          odile happy: Her name is Margaret. Say goodbye before you eat her.
          gus shocked: I cannot eat Margaret.`,
      },
      {
        title: "Margaret, day two", cast: ["gus", "kevin"], told: "Gus kept the bun called Margaret and built her a shelf", things: [thing("margaret", "cake", "peach"), thing("shelf", "shelf", "tan")], keeps: ["shelf"],
        whispers: ["Gus is living with somebody called Margaret", "Margaret is very quiet and has gone hard", "Margaret wants half the pavement"],
        play: `
          + shelf slide-in
          gus proud: I have built Margaret a shelf.
          kevin happy: Is Margaret a person, like me?
          gus calm: She is a bun.
          kevin worried: Does she know?
          gus sad: Nobody has had the heart.
          * kevin nod sad
          kevin calm: I would want to be told.`,
      },
    ],
  },
  {
    id: "sandwich", rests: 17 * MINUTES, instalments: [
      {
        title: "Year nine", cast: ["stoop", "ivo"], told: "Officer Stoop questioned Ivo about a sandwich from nine years ago", feelings: [feel("stoop", "ivo", -1)],
        whispers: ["Ivo ate a policewoman's sandwich", "Ivo has eaten nine sandwiches and a policewoman"],
        play: `
          stoop sly: Where were you nine years ago, at lunch?
          ivo worried: At sea.
          stoop proud: Which sea?
          * ivo shiver scared
          ivo scared: The dry one.
          stoop sly nod: Do not leave the street.`,
      },
      {
        title: "The reconstruction", cast: ["stoop", "kevin", "agnes"], told: "Kevin played the sandwich in a police reconstruction", feelings: [feel("kevin", "stoop", 2), feel("stoop", "kevin", 1)],
        whispers: ["Kevin confessed to being a sandwich", "Kevin has cheese in him"],
        play: `
          stoop proud: We will act out the crime. Kevin, you are the sandwich.
          kevin delighted cheer: I have been invited to something!
          agnes sly: And I am the thief?
          stoop calm: Nobody said thief. Interesting that you said thief.
          agnes shocked: Everybody says thief!
          stoop angry point: Everybody is under arrest.
          * kevin dance delighted`,
      },
      {
        title: "A crumb", cast: ["stoop", "nell"], told: "Officer Stoop found a crumb and gave it a room at the station", things: [thing("evidence", "chest", "gold")],
        whispers: ["the police are holding a crumb", "the crumb is asking for a lawyer", "the crumb was innocent"],
        play: `
          + evidence pop-in
          stoop proud: The first breakthrough in nine years. A crumb.
          nell delighted: From the sandwich?
          stoop calm: From a biscuit.
          nell worried: So it proves nothing.
          stoop sly: It proves there was a biscuit. And nobody reported one.
          * nell look-up tired`,
      },
      {
        title: "The poster", cast: ["stoop", "tobias"], told: "Officer Stoop put up a wanted poster for a sandwich", things: [thing("poster", "signpost", "yellow", "WANTED: HAM")], keeps: ["poster"], feelings: cross("stoop", "tobias"),
        whispers: ["somebody called Ham is wanted", "Ham is dangerous and travels by post"],
        play: `
          + poster drop-in
          tobias shocked: Wanted, ham. Is he dangerous?
          stoop calm: He is on rye.
          tobias worried: I may have delivered him.
          stoop shocked: When?
          tobias sad: Nine years ago. It said fragile, so I ate it.
          * stoop look-down shocked
          stoop angry: That is also what the last four said.`,
      },
    ],
  },
  {
    id: "statue", rests: 19 * MINUTES, instalments: [
      {
        title: "A modest proposal", cast: ["mayor", "nell"], told: "the mayor asked the street for a statue of nobody in particular",
        whispers: ["the mayor is being turned to stone", "the mayor is hollow"],
        play: `
          mayor proud present: The people have asked me for a statue.
          nell sly: Which people?
          mayor calm: They wish to stay anonymous.
          nell sly: And a statue of whom?
          mayor proud: Nobody in particular. A hat, some whiskers.
          nell tired: You are standing in the pose.
          * mayor stand worried`,
      },
      {
        title: "The first attempt", cast: ["mayor", "gus", "agnes"], told: "Gus delivered the mayor's statue and it was a rock", things: [thing("statue", "rock", "grey")], keeps: ["statue"], feelings: cross("mayor", "gus"),
        whispers: ["the mayor has been replaced by a rock and is doing well", "the rock is thinking of running for mayor", "the rock has better policies"],
        play: `
          + statue drop-in
          gus proud: One statue.
          mayor shocked: That is a rock.
          gus calm: It is you with your eyes closed.
          agnes delighted: It has his chin.
          mayor worried: Has it?
          agnes sly nod: And it listens.`,
      },
      {
        title: "A rival", cast: ["mayor", "dot"], told: "Dot asked the mayor's rock for its opinion and preferred it", feelings: cross("mayor", "dot"),
        whispers: ["the rock is ahead by two votes", "the rock has promised free lemonade"], things: [thing("rock", "rock", "grey")],
        play: `
          + rock still
          dot calm: What will you do about the price of lemonade?
          mayor proud: I will form a committee.
          dot calm: I was talking to the rock.
          * mayor look-down shocked
          dot delighted: It did not promise anything. I trust it.
          mayor angry: It is only silent because it has no ideas!
          dot sly shrug: It is ahead by two votes.`,
      },
    ],
  },
  {
    id: "kevin", rests: 21 * MINUTES, instalments: [
      {
        title: "Somebody should tell him", cast: ["lorna", "kevin", "agnes"], told: "Lorna nearly told Kevin he was a robot", feelings: warm("lorna", "kevin"),
        whispers: ["Kevin is not from the bank", "Kevin is the bank"],
        play: `
          lorna happy: What a fine robot you have here.
          * agnes panic shocked
          kevin happy: Where? I love robots.
          agnes worried: She said rowboat, dear.
          kevin sad: I am afraid of those. Water gives me a rash that sparks.
          lorna sly whisper: Does he not know?
          agnes calm: He has had a busy year.`,
      },
      {
        title: "Kevin's cold", cast: ["kevin", "bertrand"], told: "Kevin thought his fan noise was a cold and Bertrand made him soup", things: [thing("soup", "bowl", "orange")], feelings: warm("kevin", "bertrand"),
        whispers: ["Kevin and Bertrand share a socket", "Bertrand has caught the hum"],
        play: `
          kevin tired: I have a cold. I keep going whirr.
          bertrand worried: I go whirr too. All night.
          kevin delighted: Then it is going around.
          + soup pop-in
          bertrand happy: I made soup. It is cold.
          kevin happy: You are very warm, Bertrand.
          * bertrand cry delighted`,
      },
      {
        title: "A birthday", cast: ["kevin", "odile", "ivo"], told: "Kevin could not remember his birthday, only his serial number", things: [thing("cake", "cake", "light-blue")], feelings: [feel("kevin", "odile", 2), feel("kevin", "ivo", 1)],
        whispers: ["Kevin was born in a box with instructions", "there are two more Kevins in the cellar"],
        play: `
          odile happy: When is your birthday, Kevin?
          kevin calm: I only know my number. Zero zero four.
          ivo shocked: What happened to the first three?
          * kevin think worried
          kevin sad: I always assumed they were older brothers.
          + cake pop-in
          odile happy: Then it is today.
          kevin delighted jump: I have been invited to MY OWN one!`,
      },
    ],
  },
  {
    id: "lemonade", rests: 13 * MINUTES, instalments: [
      {
        title: "Market forces", cast: ["dot", "tobias"], told: "Dot doubled the price of lemonade while Tobias was reaching for his coin",
        play: `
          dot happy: Lemonade. One coin.
          tobias happy: One, please.
          dot calm: Two coins.
          tobias shocked: You just said one!
          dot sly: Demand has doubled. Before you, there was nobody.
          * tobias think worried
          tobias calm: That is actually correct.`,
      },
      {
        title: "Premium", cast: ["dot", "mayor"], told: "Dot sold the mayor an empty glass as premium lemonade", things: [thing("empty", "glass", "white")], feelings: [feel("mayor", "dot", 1)],
        whispers: ["the mayor drinks air", "the mayor has bought all the air"],
        play: `
          dot proud: This one is premium.
          + empty pop-in
          mayor calm: The glass is empty.
          dot sly: Most people cannot see it. Never mind.
          mayor proud: I did not say that I could not see it.
          * mayor eat proud
          mayor worried: Notes of... glass.`,
      },
      {
        title: "A loan", cast: ["dot", "kevin"], told: "Dot borrowed money from the bank to buy the bank", feelings: cross("dot", "kevin"),
        whispers: ["Dot owns the bank", "Dot has sold the bank back to itself", "everybody works for Dot"],
        play: `
          dot calm: I would like to borrow eleven hundred coins.
          kevin happy: What for?
          dot proud: To buy the bank.
          kevin calm: That is all we have. Then you would own the bank.
          dot sly: And you would owe me eleven hundred coins.
          * kevin panic shocked
          kevin worried: The sum is right. Why is the sum right?`,
      },
    ],
  },
  {
    id: "postcards", rests: 16 * MINUTES, instalments: [
      {
        title: "Wish you were here", cast: ["tobias", "agnes"], told: "Tobias read a stranger's holiday postcard aloud, twice", things: [thing("card", "letter", "light-blue")],
        play: `
          + card pop-in
          tobias proud: Dear Mother. The hotel has a goat.
          agnes sly: Is that for you?
          tobias sad: No. It is only addressed to number nine.
          agnes calm: We have no number nine.
          tobias happy: Then nobody can be cross. The goat's name is Philip.
          agnes delighted: Read the bit with Philip again.`,
      },
      {
        title: "A letter for Tobias", cast: ["tobias", "nell", "lorna"], told: "Tobias got his first letter and it was his own", things: [thing("letter", "letter", "pink")], feelings: [feel("lorna", "tobias", 1)],
        whispers: ["Tobias writes to himself", "Tobias has not written back"],
        play: `
          + letter pop-in
          tobias delighted jump: It is for me! It has my name on it!
          nell happy: What does it say?
          tobias calm: Dear Tobias. This is a test of the postal service.
          * nell look-down sad
          lorna worried: Who sent it?
          tobias proud: Me. It took eleven years. We are slow, but we are honest.`,
      },
    ],
  },
  {
    id: "neighbour", rests: 18 * MINUTES, instalments: [
      {
        title: "Very normal", cast: ["lorna", "gus"], told: "Lorna asked Gus for a normal amount of nails",
        whispers: ["Lorna eats nails", "Lorna is building a second Lorna"],
        play: `
          lorna happy: Good daytime. I would like one nail, for eating.
          gus shocked: For eating?
          lorna worried: For hitting. I would like to hit it. As we all do.
          gus proud: How long?
          lorna calm: About an hour.
          * gus think calm
          gus happy: Finally somebody who takes it seriously.`,
      },
      {
        title: "Small talk", cast: ["lorna", "bertrand", "ivo"], told: "Lorna said the weather was in good health",
        play: `
          lorna proud: I have learned small talk. The weather is in good health.
          bertrand calm: It is a bit warm for me.
          lorna happy: And how many legs do you have at the moment?
          ivo shocked: That is a personal question!
          lorna worried: Two. The answer is always two. I had it written down.
          * bertrand look-down worried
          bertrand sad: I had never counted.`,
      },
      {
        title: "Home cooking", cast: ["lorna", "odile"], told: "Lorna baked bread that would not come down", things: [LOAF],
        whispers: ["Lorna's bread has left the planet", "Lorna's bread is watching us"], feelings: warm("lorna", "odile"),
        play: `
          lorna proud: I followed your recipe. It says let it rise.
          + loaf pop-in
          + loaf fly-away
          * odile look-up shocked
          odile worried: It has gone past the roof.
          lorna happy: How high does yours go?
          odile sad: I have been doing it wrong for thirty years.`,
      },
    ],
  },
  {
    id: "pirate", rests: 20 * MINUTES, instalments: [
      {
        title: "A glass of water", cast: ["ivo", "bertrand"], told: "Ivo fainted at a glass of water and called it a sea memory", things: [thing("water", "glass", "light-blue")],
        whispers: ["Ivo lost a fight with a glass", "the glass was unarmed"],
        play: `
          bertrand happy: Your water, captain.
          + water pop-in
          * ivo shiver scared
          ivo worried: Is it... deep?
          bertrand calm: About nine centimetres.
          ivo proud: Ha. I once knew a man who drowned in eight.
          * ivo fall-over scared
          bertrand sad: He did not even say thank you.`,
      },
      {
        title: "The crew", cast: ["ivo", "dot", "stoop"], told: "Ivo recruited Dot for a ship and she asked about the pension", feelings: warm("ivo", "dot"),
        play: `
          ivo proud: I need a crew. Young, brave, cheap.
          dot calm: What does it pay?
          ivo proud: Glory!
          dot sly: Before or after tax?
          stoop angry: Is this piracy?
          ivo scared: It is a rowing club.
          dot proud: It is a rowing club with a pension. I wrote it down.`,
      },
    ],
  },
  {
    id: "corrections", rests: 23 * MINUTES, instalments: [
      {
        title: "Correction", cast: ["nell", "gus"], told: "Nell printed that Gus was dead and then corrected it to tall", feelings: cross("nell", "gus"),
        whispers: ["Gus is dead but tall", "Gus was replaced by a taller Gus"],
        play: `
          gus angry: Your paper says that I am dead.
          nell calm: We corrected it on page nine.
          gus angry: Page nine says that I am tall.
          nell sly: And nobody has complained about that one.
          * gus stand proud
          gus proud: How tall did it say?`,
      },
      {
        title: "Tomorrow's news", cast: ["nell", "agnes", "mayor"], told: "Agnes knew the news before the newspaper did", feelings: [feel("nell", "agnes", -1)],
        play: `
          nell delighted: I have a headline nobody knows yet!
          agnes calm: The mayor fell off his chair.
          nell shocked: How do you know that?
          agnes sly: It is loose. I loosened it this morning.
          mayor shocked: You did what?
          * agnes work happy
          agnes calm: I like to be early.`,
      },
    ],
  },
  {
    id: "loaf", rests: 25 * MINUTES, instalments: [
      {
        title: "Goodbye, Geoffrey", cast: ["odile", "kevin"], told: "Odile could not let go of a loaf called Geoffrey", things: [thing("geoffrey", "gift", "tan")],
        whispers: ["Geoffrey has left Odile", "Geoffrey was seen with butter"],
        play: `
          kevin happy: One loaf, please.
          odile sad: This is Geoffrey. He likes the window.
          kevin calm: I was going to have him with butter.
          * odile cry sad
          odile sad: He would have wanted jam.
          kevin worried: I will just take a look at the menu.`,
      },
      {
        title: "Geoffrey comes back", cast: ["odile", "tobias"], told: "Geoffrey the loaf came back in the post, uneaten", feelings: warm("odile", "tobias"), things: [thing("parcel", "gift", "tan")],
        whispers: ["a loaf has walked home", "Geoffrey has seen things"],
        play: `
          + parcel drop-in
          tobias calm: Returned to sender. Reason given: he looked at me.
          odile delighted cheer: Geoffrey!
          tobias worried: He has gone very hard.
          odile proud: Travel does that.
          * tobias nod sad`,
      },
    ],
  },
  {
    id: "scarf", rests: 27 * MINUTES, instalments: [
      {
        title: "Three sleeves", cast: ["agnes", "bertrand"], told: "Agnes knitted a cardigan with three sleeves for a fridge", feelings: [feel("bertrand", "agnes", 2)],
        whispers: ["Bertrand has grown an arm", "Bertrand is wearing somebody"],
        play: `
          agnes happy: I made you a cardigan. To keep you warm.
          bertrand delighted: Nobody has ever wanted me warm.
          agnes sly: It has three sleeves.
          bertrand calm: Who is the third one for?
          agnes calm: You will need it by Thursday.
          * bertrand panic worried`,
      },
    ],
  },
];

/** The next instalment is played as soon as the people in it have time. */
export const arcs: readonly Form[] = ARCS.map(({ id, rests, instalments }) => ({
  id, rests, weight: 5,
  write: ({ town, free }) => {
    const before = town.log.filter(({ form }) => form === id);
    const next = instalments[before.length];
    if (!next || !next.cast.every((who) => free.some((one) => one.id === who))) return undefined;
    const { title, cast, told, whispers = [], things = [], keeps = [], feelings = [] } = next;
    return { title, told, whispers, feelings, settles: [], because: before.slice(-1).map((scene) => scene.id), keeps: things.filter((one) => keeps.includes(one.id)), script: { cast, things, newcomers: [], steps: play(next.play) } };
  },
}));
