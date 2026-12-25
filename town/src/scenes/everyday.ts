/** What happens on any day: small events that turn into something, because of who they happen to. */
import type { Action, Mood, Motion, ReadyMade, Thing } from "../../../render/src/story-spec.ts";
import type { Color } from "../../../render/src/colors.ts";
import type { Chance } from "../chance.ts";
import type { Resident } from "../residents.ts";
import type { Feeling } from "../town.ts";
import { cross, feel, MINUTES, warm } from "./arc.ts";
import { thing, type Form, type Occasion } from "./form.ts";
import { play } from "./play.ts";
import { VOICES, voiceOf, type Topic } from "./voices.ts";

const LONGEST_LINE = 14;
const LONGEST_TOLD = 110;
/** How often a form may think of something else before it lets another form have the moment. */
const TRIES = 8;

interface Article { readonly base: ReadyMade; readonly noun: string; readonly plural: string }
const object = (base: ReadyMade, plural = `${base}s`, noun: string = base): Article => ({ base, noun, plural });
/** Big enough to be in the way. */
const IN_THE_WAY = [object("chair"), object("bathtub"), object("ladder"), object("barrel"), object("crate"), object("sofa"), object("lamp"), object("plant"), object("tv", "televisions", "television"), object("trophy", "trophies"), object("vase"), object("bicycle"), object("stove"), object("bed"), object("desk"), object("tent"), object("cactus", "cactuses"), object("boat")];
/** Small enough to stack or to swap. */
export const HANDY = [object("cup"), object("plate"), object("bowl"), object("cake"), object("pan"), object("book"), object("ball"), object("gift", "presents", "present"), object("bottle"), object("broom"), object("egg"), object("spoon"), object("hammer"), object("key"), object("laptop"), object("pizza"), object("umbrella")];
const PAINTS = ["red", "yellow", "purple", "green", "blue", "pink", "teal", "white"] as const satisfies readonly Color[];
const COUNTS = ["four", "six", "seven", "nine", "eleven", "thirteen", "nineteen", "twenty-two", "thirty-one", "forty"];

export const withArticle = (words: string) => `${/^[aeiou]/.test(words) ? "an" : "a"} ${words}`;
/** An object in a colour, on its way into a scene. */
export interface Prop { readonly noun: string; readonly plural: string; /** As in "a red chair". */ readonly inFull: string; readonly as: (id: string) => Thing }

interface Slots { readonly thing?: string; readonly name?: string }
const filled = (line: string, { thing: noun = "", name = "" }: Slots) => line.replaceAll("{thing}", noun).replaceAll("{one}", withArticle(noun)).replaceAll("{name}", name);

/** Everything a form needs to put a scene together. */
interface Kit {
  readonly chance: Chance;
  /** One of these, and not one that was heard lately if there is another. */ readonly from: (lines: readonly string[]) => string;
  /** A whole step: what this person, and only this person, would say about it. */ readonly takes: (who: Resident, topic: Topic, slots?: Slots, action?: Action) => string;
  readonly props: (from: readonly Article[], count: number) => Prop[];
  readonly count: () => string;
  /** Above 0 when they like them, below 0 when they do not. */ readonly warmth: (who: Resident, about: Resident) => number;
}
export interface Ending { readonly play: string; readonly told: string; readonly whispers?: readonly string[]; readonly feelings?: readonly Feeling[]; readonly things?: readonly Thing[] }
interface Draft { readonly title: string; readonly before: string; readonly things?: readonly Thing[]; readonly ending: Ending }
export interface Everyday { readonly id: string; readonly minutes: number; readonly weight: number; readonly people: readonly [least: number, most: number]; readonly draw: (kit: Kit, a: Resident, b: Resident, others: readonly Resident[]) => Draft }

const kitFor = ({ town, chance }: Occasion): Kit => {
  const heard = new Set(town.log.flatMap(({ script }) => script.steps.flatMap((step) => (step.kind === "say" ? [step.text] : []))));
  const from = (lines: readonly string[]) => {
    const fresh = lines.filter((line) => !heard.has(line));
    const line = chance.pick(fresh.length ? fresh : lines);
    heard.add(line);
    return line;
  };
  return {
    chance, from,
    takes: (who, topic, slots = {}, action) => {
      const { [topic]: lines, temper } = VOICES[voiceOf(who)];
      const fitting = lines.map((line) => filled(line, slots)).filter((line) => line.split(" ").length <= LONGEST_LINE);
      return `${who.id} ${temper}${action ? ` ${action}` : ""}: ${from(fitting)}`;
    },
    props: (objects, count) => chance.shuffled(objects).slice(0, count).map(({ base, noun, plural }) => {
      const color = chance.pick(PAINTS);
      return { noun, plural, inFull: `a ${color} ${noun}`, as: (id) => thing(id, base, color) };
    }),
    count: () => chance.pick(COUNTS),
    warmth: (who, about) => town.feelings[`${who.id}>${about.id}`] ?? 0,
  };
};

export const everydayForm = ({ id, minutes, weight, people: [least, most], draw }: Everyday): Form => ({
  id, rests: minutes * MINUTES, weight,
  write: (occasion) => {
    const { town, free, chance } = occasion;
    if (free.length < least) return undefined;
    const kit = kitFor(occasion);
    const known = new Set(town.log.map(({ told }) => told));
    for (let attempt = 0; attempt < TRIES; attempt++) {
      const cast = chance.shuffled(free).slice(0, Math.floor(chance.between(least, most + 1)));
      const [a, b, ...others] = cast;
      const { title, before, things = [], ending } = draw(kit, a!, b!, others);
      const { told, whispers = [], feelings = [] } = ending;
      if (known.has(told) || told.length > LONGEST_TOLD) continue;
      return { title, told, whispers, feelings, because: [], keeps: [], settles: [], script: { cast: cast.map((one) => one.id), things: [...things, ...(ending.things ?? [])], newcomers: [], steps: play(`${before}\n${ending.play}`) } };
    }
    return undefined;
  },
});

/** A tower grows on somebody's head, and everybody but them can see it. */
const pile: Everyday = {
  id: "pile", minutes: 16, weight: 2, people: [2, 3],
  draw: ({ chance, from, takes, props, warmth }, a, b, [c = a]) => {
    const [item] = props(HANDY, 1) as [Prop];
    const kind = warmth(a, b) >= 0;
    return {
      title: from(["Something on your head", "Stand very still", "Balance"]), things: [item.as("item")],
      before: `
        + item pop-in
        ${takes(a, "object", { thing: item.noun })}
        ~ ${b.id} pile 1 item
        ${b.id} worried look-up: ${from(["Is there something on my head?", "Did I just get taller?", "Why are you looking above me?", "What did you put up there?", "Why does my hat feel busy?", "My neck has a question."])}
        ${a.id} ${kind ? "calm" : "sly"}: ${from(kind ? ["Nothing that does not suit you.", "Only a little. Stand straight.", "No more than usual.", "Would you like there to be?", "I will tell you when I am finished."] : ["No. That is how you look.", "I would tell you. I would enjoy it.", "Nobody has said anything. To you.", "Finally there is something."])}
        ~ ${b.id} pile 3 item
        ${b.id} worried: ${from([`It feels like ${withArticle(item.noun)}.`, `Is it ${withArticle(item.noun)}?`])}
        ${c.id} calm: ${from([`It is not one ${item.noun}, no.`, `One ${item.noun}? No.`, "It was, a moment ago.", "It was. They have had family over.", "That is how it began."])}
        ~ ${b.id} pile 4 item`,
      ending: chance.pick<() => Ending>([
        () => ({
          play: `
            ${b.id} calm: ${from(["How many?", "Give me a number.", "Be honest. How many is it?"])}
            ${a.id} calm: Eleven.
            ${b.id} proud: ${from(["I can do twelve.", "My mother did fourteen.", "Then why did we stop?", "On this side, or in total?", "Nobody told me I had a gift."])}`,
          told: `${b.name} carried eleven ${item.plural} on one head and asked for more`, whispers: [`${b.name} is storing ${item.plural} for the whole street`, `${b.name} is only ${item.plural} from the neck up`],
        }),
        () => ({
          play: `
            ${b.id} calm: ${from(["Nobody make me laugh.", "Nobody say anything funny.", "Nobody be funny until Thursday."])}
            * everyone stand worried
            ${c.id} worried whisper: ${from(["I have just thought of something funny.", "I know a very good one about a duck.", "I have trousers on that squeak.", "My uncle once sat on a pudding."])}
            * ${b.id} laugh scared
            * ${b.id} fall-over shocked`,
          told: `${b.name} had eleven ${item.plural} up top and ${c.name} said something funny`, whispers: [`laughing is forbidden near ${b.name}`, `${b.name} had to be swept up and is now in a box`],
        }),
        () => ({
          play: `
            * everyone look-up shocked
            ${a.id} calm: ${from(["That is the last one.", "There. Finished."])}
            ${b.id} sad: ${from([`I only came out to buy ${withArticle(item.noun)}.`, `And I do not even own ${withArticle(item.noun)}.`, "And how do I get through my door?"])}`,
          told: `${a.name} finished a tower of ${item.plural} and ${b.name} was underneath it`, whispers: [`${b.name} is holding up a building`, `${b.name} is a building`], feelings: kind ? [feel(b.id, a.id, 0.5)] : [feel(b.id, a.id, -1)],
        }),
      ])(),
    };
  },
};

const NOTES: readonly { readonly text: string; readonly last: (kit: Kit, a: Resident, b: Resident) => string }[] = [
  { text: "DO NOT LOOK UP", last: () => "* everyone look-up scared" },
  { text: "WRONG STREET", last: ({ from }, a) => `${a.id} sad: ${from(["And I had already moved the furniture around in my head.", "I knew it was too good for us."])}` },
  { text: "1 OF 900", last: ({ from }, a, b) => `${a.id} calm: ${from(["That was two.", "Have you got anything on this week?"])}\n * ${b.id} run scared` },
  { text: "FOR NEXT DOOR", last: ({ from }, a, b) => `${b.id} sly whisper: ${from(["Nobody tell next door.", "We are somebody's next door."])}\n * ${a.id} nod sly` },
  { text: "THANK YOU", last: ({ from }, a, b) => `${a.id} worried: ${from(["What did you do?", "What did we give them?"])}\n * ${b.id} shrug worried` },
  { text: "PLEASE SEND BACK", last: ({ from }, a, b) => `* ${a.id} look-up worried\n ${b.id} calm: ${from(["You throw. You have the arm.", "Then somebody has to throw it very hard."])}` },
  { text: "MORE AT SIX", last: ({ from }, a) => `${a.id} worried: ${from(["What time is it?", "Which way is indoors?"])}\n * everyone run scared` },
  { text: "SORRY", last: ({ from }, a) => `${a.id} calm: ${from(["At least they have manners up there.", "They could have said that before."])}` },
];
/** Things come down one after another, and the last one is an explanation that does not help. */
const parcels: Everyday = {
  id: "parcels", minutes: 13, weight: 3, people: [2, 2],
  draw: (kit, a, b) => {
    const { chance, from, takes, props } = kit;
    const [first, second] = props(IN_THE_WAY, 2) as [Prop, Prop];
    const { text, last } = chance.pick(NOTES);
    return {
      title: from(["Delivery", "From above", "Mind your heads"]), things: [first.as("first"), second.as("second"), thing("note", "signpost", "yellow", text)],
      before: `
        * ${a.id} walk calm
        + first drop-in
        ${takes(a, "object", { thing: first.noun })}
        + second drop-in
        ${takes(b, "object", { thing: second.noun })}
        ${a.id} worried look-up: ${from(["Is there usually a third?", "If there is a third, which way do we jump?", "It must be over now.", "I am going to say it. That was the last one."])}
        ${b.id} calm: ${from(["Move a little to the left.", "Do not ask it things.", "Do not say that out loud.", "I would not stand on that spot."])}
        + note drop-in`,
      ending: {
        play: last(kit, a, b),
        told: `${first.inFull} and ${second.inFull} landed by ${a.name} and ${b.name} with a note saying "${text.toLowerCase()}"`,
        whispers: [`${a.name} ordered ${withArticle(first.noun)} from the sky`, `the sky is moving house`, `we are all living under somebody's attic`],
      },
    };
  },
};

/** Two people look at each other for much too long. */
const stare: Everyday = {
  id: "stare", minutes: 12, weight: 2, people: [2, 3],
  draw: ({ chance, from, takes, count, warmth }, a, b, [c]) => {
    const long = count();
    const fond = warmth(a, b) + warmth(b, a);
    const ending = (told: string, played: string, whispers: readonly string[], feelings: readonly Feeling[] = []): Ending => ({ told, play: played, whispers, feelings });
    const always = [
      () => ending(`${a.name} and ${b.name} stared at each other for ${long} minutes and ${b.name} was asleep`, `
        ${a.id} proud: ${from(["You blinked.", "I can do this all day.", "You are very good at this."])}
        * ${b.id} sleep tired
        ${a.id} shocked: ${from(["With the eyes open?", "Since when?", "Then who was I nodding at?"])}`, [`${b.name} sleeps standing up, like a horse`, `${b.name} has not been awake since spring`]),
      () => ending(`${a.name} and ${b.name} each waited ${long} minutes for the other to say something`, `
        ${a.id} calm: ${from(["I thought you were about to say something.", "Go on. I am listening."])}
        ${b.id} calm: ${from(["I thought you were.", "I came because you looked as if you would."])}
        * everyone stand calm
        ${a.id} worried: ${from(["It must have been important.", "One of us has forgotten something big."])}`, [`${a.name} and ${b.name} share a secret, and neither knows it`, `${a.name} and ${b.name} talk without moving their mouths`]),
      () => ending(`${a.name} spent ${long} minutes looking at a wall and ${b.name} was in front of it`, `
        ${b.id} worried: ${from(["What is it? Is it my face?", "Have I got something on me?"])}
        ${a.id} calm: ${from(["I am looking at the wall. You are in front of it.", "Could you move? I was reading that wall."])}
        * ${b.id} look-down sad
        ${b.id} sad: ${from(["I had started to enjoy it.", "Nobody has looked at me that long since school."])}`, [`${a.name} is in love with a wall`, `the wall has asked for some distance`], [feel(b.id, a.id, -0.5)]),
    ];
    const cold = () => ending(`${a.name} and ${b.name} glared at each other for ${long} minutes and booked another go`, `
        ${a.id} angry: ${from(["Same time tomorrow.", "We finish this on Thursday."])}
        ${b.id} angry: ${from(["I will bring a chair.", "I have the dentist. After four."])}
        ${a.id} calm: ${from(["After four is fine.", "Bring two."])}`, [`${a.name} and ${b.name} are not speaking, by appointment`], cross(a.id, b.id));
    const loving = () => ending(`${a.name} and ${b.name} looked at each other for ${long} minutes and called it lunch`, `
        ${a.id} happy: ${from(["This was nice.", "We should do this more."])}
        ${b.id} happy: ${from(["One day we could try it with talking.", "You are the best conversation I have had all week."])}
        * ${a.id} nod happy`, [`${a.name} and ${b.name} have stopped using words`], warm(a.id, b.id));
    return {
      title: from(["Who blinks first", "Eye contact", "Neither of them moved"]),
      before: `
        * ${a.id} stand calm
        * ${b.id} stand calm
        * ${a.id} think ${fond < 0 ? "angry" : "sly"}
        * ${b.id} stand worried
        ${c ? `${takes(c, "person", { name: a.name })}\n ${c.id} worried: ${from(["Is it a game? Is one of them winning?", "Should somebody wave a hand between them?", "I have a bus. Who is ahead?"])}` : `* ${b.id} think sly`}
        * everyone stand calm`,
      ending: (fond <= -1 ? cold : fond >= 1 && chance.roll() < 0.7 ? loving : chance.pick(always))(),
    };
  },
};

/** One person looks up. By the end it has nothing to do with them. */
const crowd: Everyday = {
  id: "crowd", minutes: 13, weight: 2, people: [3, 4],
  draw: ({ chance, from, takes, props }, a, b, others) => {
    const [c, d] = others as [Resident, Resident?];
    const [late] = props(IN_THE_WAY, 1) as [Prop];
    const { says, was } = chance.pick([
      { says: "I had a stiff neck.", was: "a stiff neck" }, { says: "I was trying not to sneeze.", was: "a sneeze on the way" }, { says: "My collar is too tight. That is all.", was: "a tight collar" },
      { says: "I was working out what day it is.", was: "to work out what day it was" }, { says: "I had water in my ear.", was: "water in one ear" }, { says: "I was waiting for my hiccups to stop.", was: "hiccups" },
    ]);
    return {
      title: from(["What is everybody looking at", "Up there", "A crowd, for some reason"]),
      before: `
        * ${a.id} look-up calm
        * ${b.id} look-up worried
        ${takes(b, "nothing", {}, "look-up")}
        ${takes(c, "nothing", {}, "point")}
        ${d ? `${takes(d, "nothing", {}, "look-up")}` : "* everyone look-up shocked"}
        ${a.id} calm: ${says}`,
      ending: chance.pick<() => Ending>([
        () => ({
          play: `
            ${takes(b, "disagreement")}
            + late drop-in
            ${a.id} shocked: ${from(["All right. Now I see it.", "That was not me.", "My neck is fine now.", "How long did you all know?"])}`,
          things: [late.as("late")], told: `a crowd stared at the sky because ${a.name} had ${was}, until ${late.inFull} came down`, whispers: [`${a.name} can call down furniture`, `${a.name} is behind the weather as well`],
        }),
        () => ({
          play: `
            ${c.id} worried whisper: ${from(["Then why is it looking back?", "Then what just moved?", "Then who told it our names?"])}
            * everyone look-up scared
            * everyone panic scared`,
          told: `${a.name} had ${was} and it ended with ${b.name} and ${c.name} running from the sky`, whispers: ["something up there knows our names", `the sky is after ${c.name}`, `the sky has been seen buying a ticket`],
        }),
        () => ({
          play: `
            ${takes(b, "disagreement")}
            ${c.id} angry: ${from(["You are blocking the view.", "If you are not going to look, make room.", "Some of us have been here for ages."])}
            * ${a.id} look-up worried
            ${a.id} worried: ${from(["Did I miss much?", "I see it now. I am sorry.", "Oh. Oh, that is why you are all here."])}`,
          told: `${a.name} had ${was}, ${b.name} and ${c.name} saw something, and then ${a.name} saw it too`, whispers: [`${a.name} discovered the sky`, `${a.name} is charging for the sky`],
        }),
      ])(),
    };
  },
};

const MOVES: readonly { readonly does: Action; readonly told: string; readonly because: string }[] = [
  { does: "wave", told: "waved at nobody", because: "There was a wasp." }, { does: "jump", told: "jumped on the spot", because: "I had a stone in my shoe." },
  { does: "clap", told: "clapped at nothing", because: "I had flour on my hands." }, { does: "swim", told: "swam on dry land", because: "I walked into a cobweb." },
  { does: "dance", told: "danced without music", because: "My foot was asleep." }, { does: "shiver", told: "shivered in turn", because: "Somebody put ice down my back." },
  { does: "look-down", told: "bowed to the pavement", because: "I dropped a button." }, { does: "refuse", told: "shook their heads at nothing", because: "I had soap in my ear." },
];
/** What the first one does by accident becomes the thing to do. */
const chain: Everyday = {
  id: "chain", minutes: 12, weight: 3, people: [3, 4],
  draw: ({ chance, from, takes }, a, b, others) => {
    const [c, d] = others as [Resident, Resident?];
    const { does, told, because } = chance.pick(MOVES);
    const names = `${a.name}, ${b.name} and ${c.name}`;
    const calmly = (who: Resident, mood: Mood = "calm") => `* ${who.id} ${does} ${mood}`;
    return {
      title: from(["Everybody is doing it", "The done thing", "One after the other"]),
      before: `
        ${calmly(a, "worried")}
        ${takes(c, "person", { name: a.name })}
        ${calmly(b)}
        ${calmly(c, "worried")}
        ${d ? calmly(d, "proud") : `* everyone ${does} calm`}
        ${a.id} shocked: ${from(["Why are you all doing that?", "What are you all doing?", "Is something the matter with everybody?"])}
        ${b.id} calm: ${from(["You started it.", "I thought it was the rule now.", "We did not want you to feel alone.", "I assumed there was a reason."])}
        ${a.id} worried: ${because}`,
      ending: chance.pick<() => Ending>([
        () => ({
          play: `
            ${c.id} proud: ${from(["Well, it has done wonders for my back.", "I have told my family about it now.", "I was going to teach it on Mondays.", "It was the first thing I have ever been good at.", "Too late. I have bought the shoes for it."])}
            * ${a.id} fall-over shocked
            * everyone fall-over calm`,
          told: `${names} all ${told}, and then all fell over to be polite`, whispers: ["falling over is the new hello", `${a.name} runs a school for falling over`],
        }),
        () => ({
          play: `
            ${a.id} calm: ${from(["I am going to stand still now.", "Watch. I am doing nothing."])}
            * everyone stand calm
            ${c.id} worried: ${from(["This is the hard one.", "Slower. I am still learning.", "What do I do with my arms?"])}`,
          told: `${names} all ${told} and could not work out how to stop`, whispers: [`${a.name} has followers now`, `${a.name} has a flag and a song`],
        }),
        () => ({
          play: `
            ${takes(a, "leaving")}
            < ${a.id}
            ${b.id} worried: ${from(["Who do we copy now?", "Did anybody see how it ends?"])}
            * ${c.id} point sly
            * ${b.id} panic scared`,
          told: `${names} all ${told}, and when ${a.name} left it was ${b.name}'s turn to lead`, whispers: [`${b.name} is in charge now and hates it`, `${b.name} has gone into hiding from the people in charge of copying`],
        }),
      ])(),
    };
  },
};

/** Three swaps later, everybody has what they came with. */
const swap: Everyday = {
  id: "swap", minutes: 18, weight: 2, people: [3, 3],
  draw: ({ chance, from, takes, props, warmth }, a, b, others) => {
    const [c] = others as [Resident];
    const [mine, yours, theirs] = props(HANDY, 3) as [Prop, Prop, Prop];
    const cold = warmth(b, a) < 0;
    return {
      title: from(["A good trade", "Fair is fair", "Three swaps"]), things: [mine.as("mine"), yours.as("yours"), theirs.as("theirs")],
      before: `
        + mine pop-in
        ${a.id} sly: ${from([`This ${mine.noun} for your ${yours.noun}.`, `I will swap you my ${mine.noun} for that ${yours.noun}.`])}
        + yours pop-in
        ${takes(b, "agreement")}
        + theirs pop-in
        ${b.id} sly: ${from([`Now this ${mine.noun} for your ${theirs.noun}.`, `Would you take ${withArticle(mine.noun)} for the ${theirs.noun}?`])}
        ${takes(c, "agreement")}
        ${c.id} calm: ${from([`And this ${mine.noun} for that ${yours.noun}?`, `Who will take ${withArticle(mine.noun)} for ${withArticle(yours.noun)}?`])}
        ${a.id} delighted: ${from([`I have always wanted ${mine.inFull}.`, `Yes. I have never seen ${mine.inFull} so fine.`, `${mine.inFull.replace(/^a/, "A")}! My luck has turned.`])}`,
      ending: chance.pick<() => Ending>([
        () => ({
          play: `
            ${b.id} ${cold ? "angry" : "calm"}: ${from([`That is the ${mine.noun} you came with.`, `You had that ${mine.noun} this morning.`, `That ${mine.noun} has your name on it.`])}
            ${a.id} proud: ${from(["And now I have earned it.", "Yes, but look what I had to do to get it.", "It has seen so much since then.", "Then it knew where it belonged.", "That one was free. This one cost me everything."])}`,
          told: `${a.name} traded ${mine.inFull} all the way round to ${a.name} again and was thrilled`, whispers: [`${a.name} is a genius with ${mine.plural}`, `${a.name} owns every ${mine.noun} in town, and it is the same one`], feelings: cold ? [feel(b.id, a.id, -0.5)] : [feel(c.id, a.id, 0.5)],
        }),
        () => ({
          play: `
            * everyone look-down calm
            ${b.id} worried: ${from([`Who is holding the ${theirs.noun}?`, `So who has the ${yours.noun} now?`])}
            * everyone point angry`,
          told: `${a.name}, ${b.name} and ${c.name} traded ${withArticle(mine.noun)}, ${withArticle(yours.noun)} and ${withArticle(theirs.noun)} until nobody knew whose`, whispers: [`${withArticle(theirs.noun)} is missing and three people are guilty`, `the ${theirs.noun} swapped itself for a person`],
        }),
        () => ({
          play: `
            + mine vanish
            ${a.id} shocked: ${from(["Whose was it when it did that?", "Whose was that, just then?", "Had we shaken hands yet?"])}
            * ${b.id} point sly
            * ${c.id} point sly`,
          told: `${mine.inFull} vanished during a trade and ${a.name}, ${b.name} and ${c.name} each said it was not theirs`, whispers: [`nobody in town has ever owned ${withArticle(mine.noun)}`, `owning ${withArticle(mine.noun)} is unlucky and possibly catching`], feelings: cross(a.id, b.id),
        }),
      ])(),
    };
  },
};

const NEWS: readonly { readonly says: string; readonly about: string }[] = [
  { says: "You are both standing in wet cement.", about: "wet cement" }, { says: "That is my foot you are both standing on.", about: "a foot being stood on" },
  { says: "A goose has gone into your house. It had a suitcase.", about: "a goose with a suitcase" }, { says: "Your bath is still running. It has reached the stairs.", about: "a bath left running" },
  { says: "They were giving away cake. They have just stopped.", about: "free cake" }, { says: "Somebody is walking off with your front door.", about: "a stolen front door" },
  { says: "The meeting is now. It is about you two.", about: "a meeting" }, { says: "You have each got the other one's coat on.", about: "two swapped coats" },
  { says: "The street is being painted. You are in the photograph of before.", about: "fresh paint" }, { says: "It is your birthday. Both of you. Everybody has gone home.", about: "a birthday party" },
];
const CHATS: readonly (readonly [string, string, string])[] = [
  ["I bought a second spoon.", "What was wrong with the first?", "Nothing. Now they have each other."], ["I have moved my chair to the window.", "What can you see?", "Where the chair was."],
  ["I counted my stairs.", "How many are there?", "I stopped when I got upstairs."], ["My aunt has a new door.", "Does it open?", "She has not said."],
  ["I had soup.", "Which one?", "The wet one."], ["I found my other glove.", "Where was it?", "On my other hand."],
  ["I am thinking of getting a hobby.", "Which one?", "This. This was it."], ["Next door has painted the fence.", "What colour?", "Fence."],
  ["I slept on the left side.", "How was the left?", "Further than I remember."], ["I have started having lunch earlier.", "How much earlier?", "Yesterday."],
];
/** Whoever is not listened to gets smaller, and it was important. */
const shrinking: Everyday = {
  id: "shrinking", minutes: 19, weight: 2, people: [3, 3],
  draw: ({ chance, from, takes }, a, b, others) => {
    const [c] = others as [Resident];
    const { says, about } = chance.pick(NEWS);
    const [opening, question, answer] = chance.pick(CHATS);
    return {
      title: from(["A small voice", "Excuse me", "If nobody minds"]),
      before: `
        ${a.id} happy wave: ${from(["Excuse me. I have some news.", "Sorry. This will only take a second.", "Hello. It is about you two."])}
        ${b.id} calm: ${opening}
        ~ ${a.id} size -1
        ${c.id} calm: ${question}
        ${a.id} worried: ${from(["It really is rather urgent.", "It is getting more urgent.", "There is not much time left."])}
        ${b.id} proud: ${answer}
        ~ ${a.id} size -4
        ${takes(c, "noise")}`,
      ending: chance.pick<() => Ending>([
        () => ({
          play: `
            ${a.id} tired: ${says}
            * everyone look-down shocked`,
          told: `${a.name} shrank to the size of a boot trying to tell ${b.name} and ${c.name} about ${about}`, whispers: [`${a.name} lives in a boot now`, `${a.name} was posted home in an envelope`], feelings: [feel(a.id, b.id, -0.5)],
        }),
        () => ({
          play: `
            ~ ${a.id} size 3
            ${a.id} angry: ${says}
            * everyone look-up scared`,
          told: `${a.name} grew as tall as a roof because ${b.name} would not hear about ${about}`, whispers: [`${a.name} has to sleep in two streets`, `${a.name} is a hill, and has always been a hill`], feelings: [feel(b.id, a.id, 0.5)],
        }),
        () => ({
          play: `
            ${b.id} calm look-down: ${from(["Did you want to say something?", "Oh. Have you been there long?"])}
            ${a.id} calm: ${from(["No. It has happened now.", "It was urgent. Now it is history.", "Not any more. Mind the step, when there is one."])}
            * ${a.id} shrug sly`,
          told: `${a.name} gave up warning ${b.name} and ${c.name} about ${about} and just watched`, whispers: [`${a.name} knew about it and said nothing`, `${a.name} planned the whole thing from ankle height`], feelings: [feel(a.id, b.id, -1), feel(a.id, c.id, -0.5)],
        }),
      ])(),
    };
  },
};

/** There is a line. Then there is a front, and somebody is in it. */
const queue: Everyday = {
  id: "line-up", minutes: 14, weight: 3, people: [3, 4],
  draw: ({ chance, from, takes, count }, a, b, others) => {
    const [c, d] = others as [Resident, Resident?];
    const { says, told } = chance.pick([
      { says: "I am not queueing. My leg has gone to sleep.", told: "whose leg was asleep" }, { says: "This is not a queue. I live here.", told: "who was only outside at home" },
      { says: "I was just waiting for you all to go away.", told: "who was waiting for them to go" }, { says: "I am not in a queue. I forgot where I was going.", told: "who had forgotten where to go" },
      { says: "I was reading the pavement. I have finished it.", told: "who was reading the pavement" },
    ]);
    const long = count();
    return {
      title: from(["Next, please", "A line of people", "The front of the queue"]),
      before: `
        * ${a.id} stand calm
        ${b.id} calm: ${from(["Is this the queue?", "Is this the end, or the other end?", "Are you the last one?"])}
        * ${a.id} shrug calm
        ${takes(b, "waiting")}
        ${takes(c, "waiting")}
        ${d ? takes(d, "waiting") : `* ${c.id} look-up calm`}
        ${a.id} calm: ${says}
        < ${a.id}`,
      ending: chance.pick<() => Ending>([
        () => ({
          play: `
            * ${b.id} look-down shocked
            ${b.id} proud: ${from(["Next.", "Next, please."])}
            ${c.id} delighted: ${from(["One, please.", "Two, please. One is for my mother.", "The same as last time."])}
            ${b.id} calm: ${from(["We have just run out.", "We close at one.", "That is a different queue.", "You need the form from the person who left.", "Do you have an appointment?"])}`,
          told: `${b.name} queued ${long} minutes behind ${a.name}, ${told}, and then took over the counter`, whispers: [`${b.name} works there now`, `${b.name} has been employee of the month since March`],
        }),
        () => ({
          play: `
            ${c.id} worried: ${from(["You are at the front. What do you see?", "Go on. You are next."])}
            * ${b.id} look-up worried
            ${b.id} sad: ${from(["The street.", "It is just more outside.", "It was better at the back.", "I can see the back from here.", "There is nobody to hide behind."])}`,
          told: `${b.name} got to the front of a queue behind ${a.name}, ${told}, after ${long} minutes`, whispers: [`${b.name} has seen the front and will not speak of it`, `there is no front, and ${b.name} knows`],
        }),
        () => ({
          play: `
            * ${b.id} panic scared
            ${b.id} worried: ${from(["I do not want to be first. After you.", "You go. I am happy as second."])}
            ${c.id} scared: ${from(["No, no. After you.", "I only know how to be behind."])}
            * everyone walk worried`,
          told: `${b.name} and ${c.name} queued ${long} minutes behind ${a.name}, ${told}, and neither dared be first`, whispers: [`the first person in the queue disappears`, `${a.name} disappeared at the front and came home for tea`],
        }),
      ])(),
    };
  },
};

/** Two people happen to be walking the same way. */
const race: Everyday = {
  id: "race", minutes: 15, weight: 2, people: [3, 3],
  draw: ({ chance, from, takes, count, warmth }, a, b, others) => {
    const [c] = others as [Resident];
    const sour = warmth(a, b) < 0 || warmth(b, a) < 0;
    const far = count();
    return {
      title: from(["Nobody said race", "Just walking", "A brisk walk"]),
      before: `
        * ${a.id} walk calm
        * ${b.id} walk sly
        ${a.id} calm: ${from(["I am not in a hurry.", "I always walk like this.", "I just like this pavement.", "Lovely day for being slightly ahead."])}
        * ${b.id} run calm
        ${b.id} calm: ${from(["Nor am I.", "I have no idea what you mean.", "This is my slow one.", "I am only stretching. Quickly."])}
        ${takes(c, "disagreement")}
        * ${a.id} run worried
        * ${b.id} run angry
        + prize drop-in`,
      things: [thing("prize", "trophy", "gold")],
      ending: chance.pick<() => Ending>([
        () => ({
          play: `
            ${a.id} tired: ${from(["Mine, I think. Not that I was racing.", "I believe that was me, by a nose.", "I will take that. For the walking."])}
            ${c.id} proud: ${from(["I was already here.", "I got here at nine.", "I have been at the end since lunch.", "And I did it without moving."])}
            * ${c.id} cheer proud`,
          told: `${a.name} and ${b.name} raced ${far} metres and ${c.name} won by standing at the end`, whispers: [`${c.name} is the fastest thing in town and never moves`, `${c.name} won before the race was invented`], feelings: [feel(a.id, c.id, -0.5), feel(b.id, c.id, -0.5)],
        }),
        () => ({
          play: `
            ${b.id} tired: ${from(["Who won?", "Was that the end?"])}
            ${c.id} calm: ${from(["That is for the slowest.", "It is for walking. You both ran.", "It is for whoever wants it least."])}
            * ${a.id} walk sly
            * ${b.id} walk sly`,
          told: `${a.name} and ${b.name} raced ${far} metres and then raced back slowly for the prize`, whispers: [`${a.name} is still walking and is expected on Sunday`, `${b.name} is so slow that it is last week over there`],
        }),
        () => (sour ? {
          play: `
            ${a.id} angry: ${from(["You started before me.", "Your legs are not allowed."])}
            ${b.id} angry: ${from(["I started before you were born.", "You were in my way the whole time. Ahead of me."])}
            + prize fly-away
            * everyone run angry`,
          told: `${a.name} and ${b.name} argued over ${far} metres of race until the cup left`, whispers: [`the cup has asked to live with somebody else`, `the cup is racing now, and it is ahead`], feelings: cross(a.id, b.id),
        } : {
          play: `
            ${a.id} happy: ${from(["You have it.", "It should be yours."])}
            ${b.id} happy: ${from(["No, you have it.", "I could not. You take it."])}
            * ${a.id} run happy
            * ${b.id} run worried`,
          told: `${a.name} and ${b.name} raced ${far} metres and then raced to give the cup away`, whispers: [`a cup is loose and nobody will have it`, `the cup has bad luck in it, and a sandwich`], feelings: warm(a.id, b.id),
        }),
      ])(),
    };
  },
};

/** One umbrella, and people who would like it. */
const umbrella: Everyday = {
  id: "umbrella", minutes: 38, weight: 2, people: [2, 3],
  draw: ({ chance, from, takes, props, warmth }, a, b, [c = b]) => {
    const [item] = props([object("umbrella")], 1) as [Prop];
    const cold = warmth(a, b) < 0 || (warmth(a, b) === 0 && chance.roll() < 0.5);
    const manners = cold
      ? `${a.id} angry: ${from(["I saw it first.", "It landed on my side."])}
        * ${b.id} push angry
        * ${a.id} push angry`
      : `${a.id} happy: ${from(["You take it.", "Please. You have the nicer coat."])}
        ${b.id} happy: ${from(["No, you. I insist.", "I could not. You take it."])}
        ${a.id} worried: ${from(["I insist as well.", "I insisted first."])}`;
    const how = cold ? "fought over" : "politely refused";
    return {
      title: from(["One umbrella", "It never rains", "Room for one"]), things: [item.as("umbrella")],
      before: `
        ^ storm
        ${takes(a, "weather", {}, "look-up")}
        ${takes(b, "weather")}
        + umbrella slide-in
        ${manners}`,
      ending: chance.pick<() => Ending>([
        () => ({
          play: `
            + umbrella fly-away
            * everyone look-up sad
            ${c.id} ${c === b ? "sad" : "calm"}: ${from(["It has made its choice.", "It wanted somebody who knew what they wanted.", "It waited as long as it could."])}`,
          told: `${a.name} and ${b.name} ${how} ${item.inFull} in the rain until it left`, whispers: ["an umbrella has left town by itself", "the umbrella is doing well in a drier country"], feelings: cold ? cross(a.id, b.id) : warm(a.id, b.id),
        }),
        () => ({
          play: `
            + umbrella shrink
            ${b.id} shocked: ${from(["It is shrinking in the wash.", "Quick. One of us still fits."])}
            * ${a.id} look-down sad
            ${a.id} calm: ${from(["It would still do for a mouse.", "One of my fingers is dry."])}`,
          told: `${a.name} and ${b.name} ${how} ${item.inFull} while the rain shrank it`, whispers: ["the rain is making things smaller", `${a.name} used to be much taller, before the rain`], feelings: cold ? cross(a.id, b.id) : [],
        }),
        () => ({
          play: `
            + umbrella break
            * everyone look-down shocked
            ${c.id} calm: ${from(["Good. Now nobody has to be polite.", "Well. That is fair.", "Now it is raining on everybody properly."])}`,
          told: `${a.name} and ${b.name} ${how} ${item.inFull} in the rain until it fell apart`, whispers: [`${b.name} has not been dry since`, `${b.name} is mostly puddle`],
        }),
      ])(),
    };
  },
};

const SOUNDS: readonly { readonly like: string; readonly told: string }[] = [
  { like: "A hum. Like a cow with a secret.", told: "a hum like a cow with a secret" }, { like: "A tapping. Always three, then one more.", told: "a tapping that could not count to three" },
  { like: "A squeak. It sounds disappointed.", told: "a disappointed squeak" }, { like: "A drip. And nothing here is wet.", told: "a drip with nothing wet near it" },
  { like: "A whistle. It keeps missing the last note.", told: "a whistle with a note missing" }, { like: "Somebody folding a very large piece of paper.", told: "somebody folding enormous paper" },
  { like: "A small bell. Annoyed.", told: "a small annoyed bell" }, { like: "Chewing. Slow, and from below.", told: "slow chewing from below" },
];
/** A sound that nobody can stand, until it stops. */
const noise: Everyday = {
  id: "noise", minutes: 15, weight: 2, people: [3, 3],
  draw: ({ chance, from, takes, count }, a, b, others) => {
    const [c] = others as [Resident];
    const { like, told } = chance.pick(SOUNDS);
    const long = count();
    return {
      title: from(["Do you hear that", "A noise", "Listen"]),
      before: `
        * ${a.id} look-up worried
        ${a.id} worried: ${like}
        ${takes(b, "noise")}
        ${takes(c, "noise")}
        * everyone think worried
        ${a.id} calm: ${from(["It has stopped.", "There. It is gone.", "Wait. Now there is nothing."])}
        * everyone stand worried`,
      ending: chance.pick<() => Ending>([
        () => ({
          play: `
            ${b.id} scared: ${from(["I do not like this one at all.", "This is much louder.", "Was it always this quiet under there?"])}
            * ${c.id} clap worried
            * everyone clap happy`,
          told: `${told} stopped, and ${a.name}, ${b.name} and ${c.name} clapped to cover the quiet`, whispers: ["the quiet got out and is still loose", `${c.name} has not dared stop clapping`],
        }),
        () => ({
          play: `
            ${b.id} sad: ${from(["I had got used to it.", "It was nearly a tune."])}
            ${c.id} sad: Mmmmm.
            ${a.id} calm: ${from(["Lower.", "Closer. More worried.", "No. It had feelings."])}
            ${c.id} worried: Mmmmm?
            ${a.id} happy: ${from(["That is it. Every night at nine, please.", "There. Now do not stop.", "Perfect. Now go and do it further away."])}`,
          told: `${a.name} and ${b.name} missed ${told} so much that ${c.name} had to do it`, whispers: [`${c.name} is the noise`, `${c.name} can be booked for parties, as a noise`], feelings: [feel(a.id, c.id, 0.5)],
        }),
        () => ({
          play: `
            ${c.id} calm: ${from(["That was me. I was thinking.", "Oh, sorry. That was me, agreeing.", "I was counting. Now I have lost my place."])}
            * everyone look-down shocked
            ${b.id} worried: ${from(["Then please do not think at night.", "And what is it like when you are upset?"])}`,
          told: `${told} went on for ${long} minutes and it was ${c.name} all along`, whispers: [`${c.name} needs oil`, `${c.name} is a small machine with a coat on`], feelings: [feel(b.id, c.id, -0.5)],
        }),
      ])(),
    };
  },
};

/** Responsibility for something goes from hand to hand and ends where nobody is looking. */
const minding: Everyday = {
  id: "minding", minutes: 14, weight: 3, people: [3, 3],
  draw: ({ chance, from, takes, props, warmth }, a, b, others) => {
    const [c] = others as [Resident];
    const [item] = props(IN_THE_WAY, 1) as [Prop];
    const fate = chance.pick<{ readonly motion: Motion; readonly says: readonly string[]; readonly told: string }>([
      { motion: "fly-away", says: ["I was asked to watch it. I watched it.", "Nobody said it could do that.", "It said it would be a minute, too."], told: "it flew away" },
      { motion: "grow", says: ["It was like that when I got here.", "I may have watched it too much.", "I gave it nothing. I swear."], told: "it grew" },
      { motion: "vanish", says: ["I blinked. Nobody said no blinking.", "I minded it so well that nobody can take it now.", "I will say it was stolen by somebody nicer."], told: "it was gone" },
      { motion: "shrink", says: ["From a distance it will look the same.", "It must be the way I look at things."], told: "it shrank" },
      { motion: "break", says: [`Now there are several ${item.plural}. You are welcome.`, "It was tired. It told me.", "I only looked at it."], told: "it fell to bits" },
    ]);
    return {
      title: from(["Only for a minute", "Keep an eye on it", "Back in a minute"]), things: [item.as("item")],
      before: `
        + item slide-in
        ${a.id} ${warmth(a, b) < 0 ? "sly" : "happy"}: ${from([`Would you watch this ${item.noun}? I will be one minute.`, `Mind my ${item.noun} for me. One minute.`])}
        ${takes(b, "agreement")}
        < ${a.id}
        ${takes(b, "object", { thing: item.noun })}
        ${b.id} sly: ${from(["Could you mind it while I mind something else?", "Would you mind it for me? I am only minding it.", "You look like somebody who can stand beside things.", "It is your turn. I have just decided there are turns."])}
        ${takes(c, "disagreement")}
        < ${b.id}`,
      ending: {
        play: `
          * ${c.id} look-up calm
          + item ${fate.motion}
          ${c.id} calm: ${from(fate.says)}`,
        told: `${a.name} left ${item.inFull} with ${b.name}, who left it with ${c.name}, and then ${fate.told}`,
        whispers: [`${c.name} does something to ${item.plural}`, `never leave ${c.name} alone with your ${item.noun}`, `${a.name} never owned ${withArticle(item.noun)}, and neither did anybody`],
        feelings: [feel(a.id, b.id, -0.5), feel(b.id, c.id, -0.5)],
      },
    };
  },
};

export const everyday: readonly Form[] = [pile, parcels, stare, crowd, chain, swap, shrinking, queue, race, umbrella, noise, minding].map(everydayForm);
