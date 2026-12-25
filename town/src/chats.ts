/** What people can say to each other with one press, and what everybody has to say to it. All of it is written, so an answer comes at once. */
import type { Mood } from "../../render/src/story-spec.ts";
import type { Chance } from "./chance.ts";
import type { Answers } from "./chats/answers.ts";
import { RESIDENTS_ANSWERS } from "./chats/residents.ts";
import { TEMPERAMENTS_ANSWERS } from "./chats/temperaments.ts";
import type { Life } from "./lives.ts";
import type { Resident } from "./residents.ts";
import { VOICES, voiceOf, type VoiceId } from "./scenes/voices.ts";
import type { Burst, Step } from "./script.ts";
import { FINDS } from "./secrets.ts";
import type { TownState } from "./town.ts";

export const ANSWERS: Readonly<Record<VoiceId, Answers>> = { ...RESIDENTS_ANSWERS, ...TEMPERAMENTS_ANSWERS };
interface Between { readonly me: Resident; readonly them: Resident; readonly life: Life; readonly chance: Chance; /** How warmly they feel about me, from -5 to 5. */ readonly feelings?: number }
export interface Chat {
  readonly id: string; /** On its button. */ readonly label: string; readonly mood: Mood;
  /** One of these is said. */ readonly says: readonly string[];
  /** One of these comes back. */ readonly answers: (between: Between) => readonly string[];
  /** Now and then, whoever asked has the last word. */ readonly comebacks?: readonly string[];
  /** How the other one looks as they say it, unless it is as usual. */ readonly feels?: Mood; /** What can be seen round them after it. */ readonly burst?: Burst;
  /** What it does to how they feel about whoever said it. */ readonly warmth: 1 | 0 | -1;
}

const about = (topic: keyof Answers) => ({ them }: Between) => ANSWERS[voiceOf(them)][topic];
const [LONGEST_LINE, MOST_WORDS] = [90, 14];
const fitsABubble = (line: string) => line.length <= LONGEST_LINE && line.split(" ").length <= MOST_WORDS;
const sentence = (words: string) => words.replace(/^./, (letter) => letter.toUpperCase());
/** What somebody wants can be so long that there is no room for anything else. */
const wanted = (between: Between) => {
  const want = sentence(between.them.want);
  const lines = about("want")(between).map((line) => line.replace("{want}", want)).filter(fitsABubble);
  return lines.length ? lines : [`${want}.`];
};
/** From here on, somebody likes them. */
const FOND = 2;
const opinion = (between: Between) => { const { feelings = 0 } = between; return about(feelings >= FOND ? "fond" : feelings < 0 ? "cool" : "undecided")(between); };
const ALL_FOUND = ["You have found them all. Now I ask you.", "There are none left. You have seen how we live.", "You know more than the lamp posts do."] as const;
const hinted = ({ life }: Between) => { const hints = FINDS.filter(({ id }) => !life.done[id]).map(({ hint }) => hint); return hints.length ? hints : ALL_FOUND; };

export const CHATS: readonly Chat[] = [
  { id: "hello", label: "Say hello", mood: "happy", says: ["Hello there.", "Good to see you.", "Hello. I was just passing."], answers: about("hello"), warmth: 1 },
  { id: "news", label: "What is new?", mood: "calm", says: ["What is new?", "Has anything happened?", "What have I missed?"], answers: about("hasNews"), comebacks: ["I will need to sit down.", "And nobody rang me.", "I am only gone for five minutes."], warmth: 0 },
  { id: "tell-news", label: "Guess what", mood: "shocked", says: ["You will not believe what I have just seen.", "Guess what. No, you never will.", "Something has happened, and I was there."], answers: about("hearsNews"), comebacks: ["I have said too much.", "That is all I know. It is not much.", "You did not hear it from me. You did, though."], feels: "shocked", warmth: 0 },
  { id: "joke", label: "Ask for a joke", mood: "happy", says: ["Do you know a joke?", "Make me laugh.", "Tell me a funny one."], answers: about("joke"), comebacks: ["I will laugh at that on the way home.", "Was that the end?", "I am telling everybody that one, slightly wrong."], warmth: 0 },
  { id: "compliment", label: "Say something nice", mood: "delighted", says: ["You are the best thing on this pavement.", "The street would be flat without you.", "You look very well today."], answers: about("compliment"), comebacks: ["I meant it.", "I practised that one."], feels: "delighted", burst: "hearts", warmth: 1 },
  { id: "tease", label: "Tease them", mood: "sly", says: ["Did you get dressed in the dark?", "I have seen faster lamp posts.", "You were funnier yesterday."], answers: about("tease"), comebacks: ["That is fair.", "I walked into that.", "I take it back. Most of it."], warmth: -1 },
  { id: "advice", label: "Ask for advice", mood: "worried", says: ["Should I do it, do you think?", "I have an idea. Is it a good one?", "Would you do it, in my place?"], answers: about("advice"), comebacks: ["I will do it, then. Or not.", "That is what the bench said.", "Thank you. I am none the wiser."], warmth: 0 },
  { id: "trouble", label: "I am having a day", mood: "sad", says: ["I am having a day.", "It is one of those afternoons, whatever the time is.", "Nothing has gone the way it should."], answers: about("trouble"), comebacks: ["That helped. I do not know why.", "I feel a little better, on one side."], feels: "calm", burst: "hearts", warmth: 1 },
  { id: "want", label: "What do you want most?", mood: "calm", says: ["What do you want most?", "If you had one wish, what would it be?"], answers: wanted, comebacks: ["I will keep my eyes open.", "I would have said a bigger pocket."], warmth: 0 },
  { id: "food", label: "What is for lunch?", mood: "happy", says: ["What is for lunch?", "Have you eaten?", "I am hungry. What do you have?"], answers: about("food"), comebacks: ["I am still hungry, but in a new way.", "I will bring a spoon."], warmth: 0 },
  { id: "weather", label: "Talk about the weather", mood: "calm", says: ["What do you make of this weather?", "How do you find the sky today?"], answers: about("weather"), comebacks: ["I had only noticed the top of it.", "I will go and look at it again."], warmth: 0 },
  { id: "secret", label: "Know any secrets?", mood: "sly", says: ["Heard any secrets lately?", "What does nobody tell me?", "You look like somebody who knows something."], answers: hinted, feels: "sly", warmth: 0 },
  { id: "story", label: "What about the story?", mood: "worried", says: ["What do you make of this whole story?", "How do you think it will end?"], answers: about("story"), comebacks: ["I only hope that I am in it.", "Do not tell me any more."], warmth: 0 },
  { id: "opinion", label: "Do you like me?", mood: "worried", says: ["What do you think of me?", "Be honest. Do you like me?"], answers: opinion, comebacks: ["I will take that.", "I did ask."], warmth: 0 },
  { id: "goodbye", label: "Say goodbye", mood: "happy", says: ["I must be off.", "Goodbye for now.", "I have to go and be somewhere else."], answers: about("goodbye"), warmth: 0 },
];
const BY_ID = new Map(CHATS.map((chat) => [chat.id, chat]));
export const chatCalled = (id: string) => BY_ID.get(id);

/** Nobody says the same thing to somebody twice in a row, as long as they have something else. */
const fresh = (lines: readonly string[], said: ReadonlySet<string>) => { const others = lines.filter((line) => !said.has(line)); return others.length ? others : lines; };
const HAS_THE_LAST_WORD = 0.4;
export const chatted = ({ says, answers, comebacks, mood, feels, burst, warmth }: Chat, between: Between, said: ReadonlySet<string>): { readonly steps: readonly Step[]; readonly warmth: number } => {
  const { me, them, chance } = between;
  const steps: Step[] = [
    { kind: "say", who: me.id, text: chance.pick(fresh(says, said)), mood },
    { kind: "say", who: them.id, text: chance.pick(fresh(answers(between), said)), mood: feels ?? VOICES[voiceOf(them)].temper },
  ];
  if (burst) steps.push({ kind: "burst", at: them.id, burst });
  if (comebacks && chance.roll() < HAS_THE_LAST_WORD) steps.push({ kind: "say", who: me.id, text: chance.pick(fresh(comebacks, said)), mood });
  return { warmth, steps };
};
export interface Exchange { readonly who: string; readonly text: string }
/** What the two last said to each other, the latest last. */
export const saidBetween = ({ log }: Pick<TownState, "log">, who: string, other: string): readonly Exchange[] =>
  log.filter(({ form, script: { cast } }) => form === "talk" && cast.includes(who) && cast.includes(other)).flatMap(({ script }) => script.steps.flatMap((step) => (step.kind === "say" ? [{ who: step.who, text: step.text }] : [])));
