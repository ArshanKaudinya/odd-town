/** What people in town say back when somebody talks to them and no model can be asked: something of their own for every kind of remark. */
import type { Mood } from "../../render/src/story-spec.ts";
import { wordsOf } from "./asking.ts";
import { chanceFor } from "./chance.ts";
import type { Order } from "./events.ts";
import { VOICES, voiceOf, type VoiceId } from "./scenes/voices.ts";
import { everybodyIn, type TownState } from "./town.ts";

/** Somebody talks to somebody else. Both are ids. */
export interface Remark { readonly who: string; readonly other: string; readonly text: string; readonly mood: Mood }
export type Answer = Pick<Extract<Order, { do: "talk" }>, "reply" | "feels" | "warmth">;

/** Good words and hard ones get an answer from `VOICES`, which has plenty of both. */
type Kind = "greeting" | "question" | "trouble" | "news";
const REPLIES: Readonly<Record<VoiceId, Readonly<Record<Kind, readonly string[]>>>> = {
  odile: {
    greeting: ["Good morning. You are up nearly as early as the rolls.", "Hello. Wipe your feet, there is flour going the other way."],
    question: ["I would have to ask the sourdough. She is resting.", "Ask me when the timer goes.", "It depends how long you leave it in."],
    trouble: ["Sit near the oven. Nobody stays sad near the oven.", "Everything sinks a little in the middle. Then it is cake."],
    news: ["Not in front of the buns, please.", "Well. That will need more flour."],
  },
  gus: {
    greeting: ["Morning. You are standing on the good part of the pavement.", "Hello. One metre is plenty, thank you."],
    question: ["I could tell you, but not without a ruler.", "Eleven centimetres. That is usually the answer.", "Who wants to know, and how tall are they?"],
    trouble: ["Something has come loose, that is all. We will tighten it.", "I have a bracket for that. Probably."],
    news: ["Did anybody measure it at the time?", "I knew it. The pavement has felt odd all day."],
  },
  mayor: {
    greeting: ["A citizen! Good day. You may admire the hat.", "Good day. Yes, it is really me."],
    question: ["An excellent question. I shall answer a different one.", "The town hall has a drawer for questions. It is full.", "I could tell you, but there would have to be a ribbon."],
    trouble: ["You have the full sympathy of the office. It is a small office.", "Chin up. I shall name a puddle after you."],
    news: ["Was this approved? By me? Was I good?", "I knew nothing. Please write down that I knew nothing."],
  },
  nell: {
    greeting: ["Hello. Is that a hello on the record?", "Morning. You look like page two."],
    question: ["I ask the questions. It is most of the job.", "Two sources say yes. Both of them were asleep.", "I printed the answer once. It was wrong, but well spelled."],
    trouble: ["I will leave it out of the paper. That is love, from me.", "Tell me slowly. Not for print. My pencil is only resting."],
    news: ["Stop there. Say it again, but as a headline.", "And you can prove that? No? Even better."],
  },
  dot: {
    greeting: ["Hello. Are you buying or blocking?", "Good day. The first hello is free."],
    question: ["Answers are two coins. Good ones are three.", "What is it worth to you? I can wait.", "I know, but my prices have just gone up."],
    trouble: ["Have a lemonade. You can owe me. I will remember.", "I was sad once. I sold it."],
    news: ["Do not tell anybody else. I want to sell that.", "Interesting. Who else knows, and what do they have on them?"],
  },
  kevin: {
    greeting: ["Hello! You said it first. I will write that down.", "Hello. I had practised this, and it is going well."],
    question: ["I do not know. May I not know it together with you?", "The answer is seven. It is not always seven.", "Is this an invitation? I said yes, just in case."],
    trouble: ["I can stand next to you. I am good at standing next to.", "I will hum. People say my humming is very steady."],
    news: ["I did not see that coming, with either of my lenses. Eyes.", "Oh. Something in my chest just went ping. How human."],
  },
  bertrand: {
    greeting: ["Hello. You came over. Most people only want milk.", "Oh. Hello. Was that to me? I am here."],
    question: ["I would have to look inside myself. It is mostly butter.", "Nobody has ever asked me that. They ask about cheese.", "Yes. No. My light flickers when I am asked things."],
    trouble: ["Lean on me. I know I am cold. Lean on me anyway.", "I keep things from going bad. Let me try it with you."],
    news: ["You have given me a chill. I know. I know.", "I shall need to hum about that for a while."],
  },
  stoop: {
    greeting: ["Hello. Where were you at lunch?", "Good day. Turn out your pockets. Only joking. Turn them out."],
    question: ["I ask that myself, nightly, in my notebook.", "That is police business. The police does not know either.", "Why do you ask? No, stay there. Why do you ask?"],
    trouble: ["Who did this to you? Was there mustard?", "You are safe. I am here, and I have a whistle."],
    news: ["Nobody touch anything. Say that again, slowly.", "I suspected as much. I suspect as much of everything."],
  },
  ivo: {
    greeting: ["Ahoy. From a dry place, ahoy.", "Hello there! You are not wet, are you? Good."],
    question: ["The sea knows. I shall not be asking it.", "I knew that once. A wave took it.", "That is a long story, and I am hoping to skip the boat."],
    trouble: ["Every storm ends. I sit under the table until it does.", "Have some tea. Shut your eyes for it. It helps."],
    news: ["By my dry left boot. Are you sure?", "I have seen worse. I had my eyes shut."],
  },
  agnes: {
    greeting: ["Hello, dear. I saw you leave the house.", "There you are. I had you down for ten minutes ago."],
    question: ["I know, dear. I am waiting to hear what you think.", "Ask your neighbour. Then tell me what they said.", "Yes, but you did not hear it from the knitting."],
    trouble: ["Come here, dear. I have already started on the scarf.", "It passes. I have seen it pass, from my window."],
    news: ["I knew that on Tuesday, dear, but you told it nicely.", "Go on. I will act surprised at the end."],
  },
  tobias: {
    greeting: ["Hello! Nothing for you today. I looked twice.", "Morning! I read lovely things about you. On a postcard."],
    question: ["That is on its way. It may have gone to next door.", "Ask me in writing. Please. Nobody ever does.", "Yes, according to a postcard I should not have read."],
    trouble: ["I will write to you. You will get it on Thursday. Ish.", "Bad news travels fast. I am slow, so we have time."],
    news: ["That was not on any of the postcards!", "Shall I deliver that to everybody, or only to most?"],
  },
  lorna: {
    greeting: ["Hello, fellow local. What normal weather we stand in.", "Greetings. I mean morning. I mean both."],
    question: ["I know, as every local knows. You say it first.", "Where I am from we ask that with lights.", "Is this a test? I have lived here for ever."],
    trouble: ["Your eyes are leaking. Is that the good kind?", "I will pat you. I have read how. Pat."],
    news: ["That is unusual, yes? I am asking as a local.", "I shall report this. To nobody. To my diary, upwards."],
  },
  grumbler: {
    greeting: ["Morning. If we must.", "Hello. There, now we both have it behind us."],
    question: ["How should I know? Nobody tells me anything, thankfully.", "Yes. No. It will be worse than either.", "I had an answer. I was not enjoying it."],
    trouble: ["Welcome. There is room on this side of the bench.", "It is awful. There. Somebody had to agree with you."],
    news: ["Typical. And on a day when I had my good shoes on.", "I am not surprised. I am annoyed, which lasts longer."],
  },
  optimist: {
    greeting: ["Hello! I was hoping it would be you, whoever it was!", "Good morning! It has only been nice so far!"],
    question: ["Probably yes! And if not, what a lovely no!", "I have no idea! Is that not exciting?", "Somebody will know. I love that about people."],
    trouble: ["It can only go up. Or sideways, which is also scenery.", "I have a spare biscuit and a spare hour. Come on."],
    news: ["No! Really? Oh, this street never lets me down.", "I am shocked, and I would like some more of it."],
  },
  stickler: {
    greeting: ["Good day. You are on time, for no appointment.", "Hello. That is the correct greeting for this hour."],
    question: ["There is a form for that. There is a form for the form.", "The rules are silent on it. I find that rude.", "One question at a time. That was one. Well done."],
    trouble: ["Being sad is permitted until six. I will wait with you.", "Rule two. Nobody sits alone. I wrote it just now."],
    news: ["That is not in the plan. I have the plan here.", "I will need the time, the place, and a witness with neat handwriting."],
  },
  dreamer: {
    greeting: ["Oh. Hello. Were you already in this part?", "Hello. You have the same shoes as last night's lake."],
    question: ["I knew it this morning, with my eyes shut.", "Yes, somewhere. It smelled of pears.", "Ask the third cloud. The second one makes things up."],
    trouble: ["Lie down and look up. It gets smaller from there.", "I had that once. It turned into a boat."],
    news: ["That happened already, only the hats were larger.", "Are we awake? Good. Then it is even stranger."],
  },
  showoff: {
    greeting: ["Hello. Yes, it is new. All of it.", "Good day. You may stand on my better side."],
    question: ["I do know. I am letting you enjoy the wait.", "Easily. I once did it with a tray in each hand.", "They ask me that everywhere. In several places, anyway."],
    trouble: ["Stand next to me. It rubs off.", "I was sad once. I was remarkably good at it."],
    news: ["That is nothing. Ask me about my Wednesday.", "Impressive. I am nearly jealous, and I am never that."],
  },
  worrier: {
    greeting: ["Hello. Is it bad? It is only hello? All right.", "Oh, hello. I had you down as a noise."],
    question: ["I would say yes, and then not sleep.", "What have you heard? Why are you asking? Is it the roof?", "I know the answer, and I wish I did not."],
    trouble: ["I worry about that too. Now we can take turns.", "Hold my hand. Not that one, it is the nervous one."],
    news: ["I knew it. I did not know what, but I knew it.", "Is it catching? Should we stand somewhere else?"],
  },
  bargainer: {
    greeting: ["Hello. I will give you a good morning for a nod.", "Good day. That is a fine button. Is it attached?"],
    question: ["I will swap you the answer for a secret. A small one.", "What are you offering? I also take pears.", "Two answers for the price of one. Both are maybe."],
    trouble: ["I will take half of it off you. No charge, for once.", "Swap you. My good mood for whatever that is."],
    news: ["Do not give that away! Hold it until the price goes up.", "For that, you get a whole spoon. No, two."],
  },
  expert: {
    greeting: ["Hello. It comes from an old word for hat.", "Good day. Strictly speaking, it is a good quarter of a day."],
    question: ["Studies say both. I wrote one of them on a napkin.", "It is simple, and it takes four hours. Sit.", "Three. Any expert will tell you three, or thereabouts."],
    trouble: ["That is quite normal. It happens in the upper sock.", "The cure is soup. The literature is mostly soup."],
    news: ["Impossible. Or very likely. I would have to see the graph.", "I predicted that. My letter must have been lost."],
  },
  sleeper: {
    greeting: ["Hello. You go on. I will catch up lying down.", "Morning. Is it still? Bother."],
    question: ["Can I answer that tomorrow, after the long nap?", "Mm. The one on the left. I was not listening.", "I knew it before you woke me."],
    trouble: ["Have my pillow. I know. That is how sorry I am.", "Sleep on it. I sleep on everything, and look."],
    news: ["That nearly opened my other eye.", "Tell me again when it has stopped happening."],
  },
  rival: {
    greeting: ["Hello. I said it first, but quietly.", "So. We meet again. Or for the first time. Even so."],
    question: ["I know. Do you know? Then we are even. For now.", "I will tell you if you guess worse than I did.", "First one to the answer wins. Go."],
    trouble: ["I will not beat you today. It would not count.", "Get well soon. I need somebody to be better than."],
    news: ["Ha. Mine was bigger. What was yours?", "And nobody called me? I would have done it louder."],
  },
  romantic: {
    greeting: ["Hello. The street was only waiting for that.", "Oh, hello. I shall remember what you wore."],
    question: ["Ask me again, but nearer to the lamp post.", "Yes. I said that too soon. Yes.", "My heart says yes. My feet would like to know more."],
    trouble: ["Then we shall be sad together, on the good bench.", "Take my handkerchief. It has seen three operas."],
    news: ["And nobody played the violin? What a waste.", "I felt it in the air. I thought it was soup."],
  },
  inventor: {
    greeting: ["Hello! Stand back a little. No, a little more.", "Good morning! Is that hat in use? I only need the middle."],
    question: ["I built a machine for that. It answers in spoons.", "Yes, if you hold this and do not let go.", "Theoretically. Have you got an old bicycle?"],
    trouble: ["I can fix that. I will need a spring and a duck.", "Here. It hums when you hug it. It should."],
    news: ["Marvellous! Did it smoke? It is no good without smoke.", "That was not one of mine. I counted mine."],
  },
};

const GREETINGS = new Set(["hello", "hi", "hey", "hiya", "morning", "evening", "greetings", "howdy", "ahoy", "namaste"]);
const ASKING = new Set(["who", "what", "where", "when", "why", "how", "which", "do", "does", "did", "is", "are", "can", "could", "will", "would", "have", "has", "should"]);
const LONGEST_GREETING = 4;
const TROUBLED: readonly Mood[] = ["sad", "worried", "scared", "tired"];
const NEWS: readonly Mood[] = ["shocked", "sly"];
const answerIn = (voice: VoiceId, { text, mood }: Pick<Remark, "text" | "mood">): { readonly lines: readonly string[]; readonly feels: Mood; readonly warmth: number } => {
  const [{ temper, agreement, disagreement }, own, words] = [VOICES[voice], REPLIES[voice], wordsOf(text)];
  if (words.length <= LONGEST_GREETING && words.some((word) => GREETINGS.has(word))) return { lines: own.greeting, feels: temper, warmth: 1 };
  if (mood === "angry") return { lines: disagreement, feels: "angry", warmth: -1 };
  if (text.includes("?") || ASKING.has(words[0] ?? "")) return { lines: own.question, feels: temper, warmth: 0 };
  if (TROUBLED.includes(mood)) return { lines: own.trouble, feels: "calm", warmth: 1 };
  if (NEWS.includes(mood)) return { lines: own.news, feels: "shocked", warmth: 0 };
  return { lines: agreement, feels: temper, warmth: 0 };
};

export interface Exchange { readonly who: string; readonly text: string }
/** What the two last said to each other, the latest last. */
export const saidBetween = ({ log }: Pick<TownState, "log">, who: string, other: string): readonly Exchange[] =>
  log.filter(({ form, script: { cast } }) => form === "talk" && cast.includes(who) && cast.includes(other)).flatMap(({ script }) => script.steps.flatMap((step) => (step.kind === "say" ? [{ who: step.who, text: step.text }] : [])));

/** Nobody says the same thing to somebody twice in a row, as long as they have something else. */
export const readyAnswer = (town: TownState, time: number, { who, other, text, mood }: Remark): Answer | undefined => {
  const them = everybodyIn(town).find(({ id }) => id === other);
  if (!them) return undefined;
  const { lines, feels, warmth } = answerIn(voiceOf(them), { text, mood });
  const said = new Set(saidBetween(town, who, other).map((one) => one.text));
  const fresh = lines.filter((line) => !said.has(line));
  return { reply: chanceFor("answer", other, text, Math.round(time)).pick(fresh.length ? fresh : lines), feels, warmth };
};
