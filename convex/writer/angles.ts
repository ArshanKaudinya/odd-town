import { z } from "zod";
import { ask, type ModelKeys } from "./ask.ts";
import { factsIn, ideaIn, rejectedIn, type Brief, type Fact } from "./brief.ts";
import { TONE_BRIEFS } from "./tones.ts";

const HEAD_WRITER = "openai/gpt-5.2";
/** Five places to start from, so the angles cannot all be the same joke in different words. */
const STARTING_POINTS = ["a person who takes it far too seriously", "someone hiding it from the people around them", "the thing or animal itself, and what it wants", "a rule, an office or a tradition that treats it as official business", "two people who are both sure they are right"];

const anglesSchema = z.object({
  source: z.enum(["idea", "script"]),
  angles: z.array(z.object({ startsFrom: z.string(), situation: z.string(), opening: z.string(), getsWorse: z.string(), ending: z.string(), weakness: z.string() })),
  best: z.number().int().min(0),
});
const briefFor = ({ options }: Brief) => `You run the writers' room of a studio that makes short cartoon reels. Before anyone writes, you find the angle.

First decide what the visitor gave you, and set source. "script": they pasted words meant to be spoken, such as a narration, a dialogue or a finished script. Then leave angles empty, set best to 0 and stop. "idea": anything else, from three words to pages of notes.

For an idea, pitch ${STARTING_POINTS.length} angles, one from each of these: ${STARTING_POINTS.join("; ")}. They must be ${STARTING_POINTS.length} different stories, not one story told ${STARTING_POINTS.length} ways.
- situation: who wants what, where, and what is in the way, in one or two concrete sentences.
- opening: the first line as the narrator would say it, under 10 words.
- getsWorse: three turns, each one a decision somebody makes because of the turn before. A chain of objects bumping into each other is not a story.
- ending: the last line, and what it brings back from the start.
- weakness: the most damning honest thing a rival writer would say about this angle.

Whatever an angle starts from, a person with a problem stands in the middle of it: someone who wants something small and makes it worse by trying to get it.

Then set best to the index, counting from 0, of the angle that
1. could not be told about any other idea,
2. builds, because every turn causes the next,
3. has a person in it that viewers will recognise and send to a friend, saying "this is you",
4. ends somewhere the viewer did not see coming,
5. can be shown by one to four cartoon characters doing things, with the sound off.
The first angle that comes to mind comes to everyone's mind. Prefer the one you have never seen.

If the visitor already told you what happens, their story wins: every angle keeps it and sharpens it.

The tone: ${TONE_BRIEFS[options.tone].script}

Keep it fine for children. Name no brands or characters the visitor did not mention.`;

/** The angle worth writing, or nothing when the visitor pasted a finished script. */
export const findAngle = async (brief: Brief, facts: readonly Fact[], rejected: string | undefined, keys: ModelKeys): Promise<string | undefined> => {
  const { answer: { source, angles, best } } = await ask(keys, { model: HEAD_WRITER, effort: "high", system: briefFor(brief), content: ideaIn(brief) + factsIn(facts) + rejectedIn(rejected), answer: anglesSchema });
  const angle = source === "idea" ? (angles[best] ?? angles[0]) : undefined;
  return angle && `${angle.situation}\nOpens: ${angle.opening}\nGets worse: ${angle.getsWorse}\nEnds: ${angle.ending}\nWatch out: ${angle.weakness}`;
};
