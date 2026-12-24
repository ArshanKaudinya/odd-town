import { z } from "zod";
import { SAMPLES } from "../../render/src/samples.ts";
import { LIMITS, wordsOf } from "../../render/src/story-spec.ts";
import { lengthOf, type Options } from "../options.ts";
import { ask, persist } from "./ask.ts";
import { factsIn, ideaIn, range, rejectedIn, type Brief, type Fact } from "./brief.ts";
import { TONE_BRIEFS } from "./tones.ts";


/** What is said, and the picture that goes with it, before anyone works out how to film it. */
const draftSchema = z.object({
  source: z.enum(["idea", "script"]),
  title: z.string(),
  lines: z.array(z.object({ text: z.string(), picture: z.string(), missed: z.number().int().min(0).max(10) })),
});
type Draft = z.infer<typeof draftSchema>;
export interface Script {
  readonly source: Draft["source"];
  /** Whether words the visitor wrote to be spoken had to go. */
  readonly leftOut: boolean;
  readonly title: string;
  readonly lines: { text: string; picture: string }[];
}

const [, MOST_WORDS] = LIMITS.words;
const everyScript = `Every script:
- At most ${LIMITS.wordsPerLine} words and ${LIMITS.charactersPerLine} characters a line; split longer sentences where a speaker would breathe. ${range(LIMITS.lines)} lines, at most ${MOST_WORDS} words. In your own writing, spell numbers and symbols as spoken words.
- picture: one or two sentences saying what we SEE while the line is spoken: who does what, where, with which object, and the look on their face. The picture adds a second joke, a reaction, or the thing the narrator politely leaves out. It never just illustrates a mood. Use what a cartoon can do: things fall, grow, multiply, fly off, tower over a city; someone says two to five words out loud. When a sign, board or screen is in the picture, give the exact words on it. Only one to four characters in the whole reel, in one place, or two when time passes or somebody leaves.
- Each thing exists once: if the laptop is a character, no other laptop stands beside it.
- No two pictures use the same gesture, joke or camera idea.
- title: up to ${LIMITS.title} characters, plain and curious.
- Never invent facts about real people, prices, claims, reviews or awards. Keep it fine for children.`;

/** How a script is written, whoever writes it. */
const scriptRules = (options: Options) => {
  const { seconds, words, lines } = lengthOf(options);
  return `- The tone: ${TONE_BRIEFS[options.tone].script}
- Line 1 is a claim or event so odd that people stay, in under 10 words. No greeting, no question, no "imagine", no "meet", no "did you know".
- It is heard once, by somebody half listening, and never explained. By the end of line 2 they know who this is about and what is going on. Every line makes sense by its words alone, without the picture.
- One oddity a story. The idea is the odd thing, and everything around it behaves as in real life. Never add a second made-up thing to get out of trouble: no invented offices, rules, machines or ceremonies. Whatever the second half needs was already there in the first.
- Then every line causes the next one. If two lines could swap places, rewrite them. Each line raises the stakes, or undercuts the line before it.
- One narrator from the first word to the last. If the story is told by "I", every line is told by that same "I", and the pictures show that person as the lead. Otherwise the narrator is nobody in the story and never says "I".
- Write for the ear: say it the way you would tell it to a friend across a table. Short but whole sentences, never headlines or telegrams. Name somebody once, then say "he", "she" or "it", as people do. Everyday words that nobody would find in a report, one thing a line, and exact details ("at 3:14 in the morning" as "at three fourteen in the morning"). The comedy is in what happens, never in fancy verbs: papers fall, they do not "migrate south".
- Banned: puns, slogans, "but here's the thing", "turns out", lists of three adjectives, feelings stated outright, anything that would fit a different idea just as well.
- It lasts about ${seconds} seconds: ${range(lines)} lines and ${range(words)} words in all, unless the visitor asks for another length.
- A promo uses only facts the visitor gave you. Name no brands or characters except the visitor's own and ones they mention.

${everyScript}`;
};

const draftBrief = (brief: Brief) => `You write cartoon reels that people send to their friends. One narrator speaks; toy-like characters act it out and can blurt a few words in a speech bubble.

First decide what the visitor gave you, and set source:
- "script": they pasted words meant to be spoken, such as a narration, a dialogue or a finished script. Keep their words exactly, in their order: split them into lines, copy every spoken word and all punctuation, fix nothing. Leave out only what is not spoken, such as speaker names, headings, scene directions and timings, and use those for the pictures. Return every spoken line, even if that is more than the limits below allow; what does not fit is taken out afterwards, by missed. Nothing under "Writing from an idea" applies.
- "idea": anything else, from three words to pages of notes. Write the script yourself, using what they gave you.

missed, for each line: how much the story would miss it, from 0 (nobody would notice) to 10 (nothing after it makes sense).

Writing from an idea:
- Commit to one angle that makes this idea worth watching. If you are given an angle, write that one and mend its weakness.
${scriptRules(brief.options)}

The rhythm to aim for. Never reuse these subjects or jokes:
${Object.values(SAMPLES).map(({ lines }) => lines.map(({ text }) => text).join(" / ")).join("\n")}`;

const VERDICTS = ["keep", "mend", "cut"] as const;
/** Line by line, so that whatever already works stays exactly as it was. */
const tableReadSchema = z.object({
  retold: z.string(),
  scrolledAwayAt: z.string(),
  endings: z.array(z.object({ text: z.string(), means: z.string() })),
  verdicts: z.array(z.object({ trouble: z.string(), verdict: z.enum(VERDICTS), text: z.string(), picture: z.string() })),
  title: z.string(),
});
const tableReadBrief = (brief: Brief) => `You run the table read for a cartoon reel. You did not write this script and owe it nothing. Read it aloud in your head once, as someone about to scroll past.

- retold: the whole story as somebody who heard it once would tell it to a friend, in two or three plain sentences, using only what the words say. Where that needs a guess or a "for some reason", the lines are not clear yet, and those are the first to mend.
- scrolledAwayAt: the moment you would have scrolled away, and why.
- endings: the last line decides whether people send this to anyone. Write five that could replace it, each made of something set up earlier. means: what someone who hears it once, at speed, now understands that they did not before. If you cannot say that in plain words, the ending is nonsense, however clever it sounds. No puns.
- verdicts: one for every line, in order, starting from line 1.
  - "keep" when it works. Most lines should. Leave trouble, text and picture empty.
  - "mend" when it has one of the troubles below. Give the new text and picture in full. A mended line is as plain as the others, and usually shorter. Different is not better: mend only when the new line is plainly funnier or clearer, and still says what the story needs there.
  - "cut" when nobody would miss it. Leave text and picture empty.
  - Compare the last line with your five endings and keep the one that makes the most sense and the biggest surprise. Often that is the old one.
- title: the old one, unless it gives the ending away. A title says plainly what the reel is about.

The troubles worth mending:
- It only makes sense with the picture, or to somebody who knows what comes later.
- It brings in something the story does not need: a second odd idea, an invented rule, a new person or thing late on.
- It does not follow from the line before, or could swap places with it.
- The narrator changes: "I" in one line and an outsider in another, or an "I" who is somebody else by the end.
- It is a joke everybody has heard. Replace it with something only this story could contain.
- It is vague where an exact word would be funnier, or it is dressed up where a plain word would be.
- It is hard to follow by ear, once, at speed.
- It explains, sums up, or gives the ending away.
- Its picture only repeats the words, repeats another picture, shows the same thing twice, or has a board or screen with nothing on it.
- It is not true.
Read the result aloud once more: it has to be one story, and each line has to follow from the one now before it.

What the script had to do:
${scriptRules(brief.options)}`;

const spoken = (text: string) => ` ${wordsOf(text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ")).join(" ")} `;
/** Pasted words are kept as they are: every line must be found in them, one after another. */
const changedLines = (lines: Script["lines"], pasted: string) => {
  const original = spoken(pasted);
  let from = 0;
  return lines.filter(({ text }) => {
    const at = original.indexOf(spoken(text), from);
    if (at >= 0) from = at + spoken(text).length - 1;
    return at < 0;
  });
};
export const scriptProblems = ({ source, title, lines }: Script, pasted: string) => {
  const words = wordsIn(lines);
  return [
    ...(title ? [] : ["The title is missing."]),
    ...(title.length > LIMITS.title ? [`The title is longer than ${LIMITS.title} characters.`] : []),
    ...(lines.length < LIMITS.lines[0] || lines.length > LIMITS.lines[1] ? [`There are ${lines.length} lines; there must be ${range(LIMITS.lines)}.`] : []),
    ...(words < LIMITS.words[0] || words > MOST_WORDS ? [`There are ${words} words; there must be ${range(LIMITS.words)}.`] : []),
    ...lines.flatMap(({ text }) => (wordsOf(text).length > LIMITS.wordsPerLine ? [`"${text}" is longer than ${LIMITS.wordsPerLine} words. Split it.`] : [])),
    ...lines.flatMap(({ text }, i) => (text.length > LIMITS.charactersPerLine ? [`Line ${i + 1} is longer than ${LIMITS.charactersPerLine} characters. Split it.`] : [])),
    ...(source === "script" ? changedLines(lines, pasted).map(({ text }) => `"${text}" is not in the visitor's script, word for word and in this order.`) : []),
  ];
};
const wordsIn = (lines: readonly { readonly text: string }[]) => lines.reduce((sum, { text }) => sum + wordsOf(text).length, 0);
/** Breaks a line that is too long to say in one breath, at the pause nearest its middle. */
const breathing = <Spoken extends { readonly text: string }>(line: Spoken): Spoken[] => {
  const words = wordsOf(line.text);
  if (words.length < 2 || (words.length <= LIMITS.wordsPerLine && line.text.length <= LIMITS.charactersPerLine)) return [line];
  const middle = words.length / 2;
  const breaks = words.flatMap((word, i) => (i + 1 < words.length && /[,;:.!?…—–-]$/.test(word) ? [i + 1] : []));
  const at = breaks.length ? breaks.reduce((a, b) => (Math.abs(b - middle) < Math.abs(a - middle) ? b : a)) : Math.round(middle);
  return [words.slice(0, at), words.slice(at)].flatMap((half) => breathing({ ...line, text: half.join(" ") }));
};
/** A pasted script that is too long loses the lines it would miss least. Its opening and its ending always stay. */
export const fitted = ({ source, title, lines }: Draft): Script => {
  const kept = source === "script" ? lines.flatMap(breathing) : [...lines];
  const all = kept.length;
  while (source === "script" && kept.length > 2 && (wordsIn(kept) > MOST_WORDS || kept.length > LIMITS.lines[1])) {
    const least = kept.slice(1, -1).reduce((a, b) => (b.missed < a.missed ? b : a));
    kept.splice(kept.indexOf(least), 1);
  }
  return { source, title, leftOut: kept.length < all, lines: kept.map(({ text, picture }) => ({ text, picture })) };
};

export const draftScript = (brief: Brief, facts: readonly Fact[], angle: string | undefined, rejected: string | undefined, apiKey: string): Promise<Script> => {
  const request = ideaIn(brief) + factsIn(facts) + (angle ? `\n\nThe angle:\n${angle}` : rejectedIn(rejected));
  return persist({
    askWith: (correction) => ask(apiKey, { effort: "medium", system: draftBrief(brief), content: request + correction, answer: draftSchema }),
    finish: fitted,
    problemsIn: (draft) => scriptProblems(draft, brief.idea),
  });
};

type Verdict = z.infer<typeof tableReadSchema>["verdicts"][number];
export const settled = (line: Script["lines"][number], { verdict, text, picture }: Verdict): Script["lines"] => {
  if (verdict === "cut") return [];
  if (verdict === "keep") return [line];
  return [{ text: text.trim() || line.text, picture: picture.trim() || line.picture }];
};

/** A fresh pair of eyes: it sees the script and what was asked for, but not the reasoning behind it. */
export const readAloud = (brief: Brief, facts: readonly Fact[], script: Script, apiKey: string): Promise<Script> => {
  const request = `${ideaIn(brief)}${factsIn(facts)}\n\nThe script "${script.title}":\n${script.lines.map(({ text, picture }, i) => `${i + 1}. ${text}\n   Picture: ${picture}`).join("\n")}`;
  const everyLineRead = tableReadSchema.extend({ verdicts: tableReadSchema.shape.verdicts.length(script.lines.length) });
  return persist({
    askWith: (correction) => ask(apiKey, { effort: "high", system: tableReadBrief(brief), content: request + correction, answer: everyLineRead }),
    finish: ({ title, verdicts }): Script => ({ ...script, title, lines: script.lines.flatMap((line, i) => settled(line, verdicts[i]!)) }),
    problemsIn: (read) => scriptProblems(read, brief.idea),
  });
};
