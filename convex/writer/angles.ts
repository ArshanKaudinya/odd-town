import { z } from "zod";
import { ask, type Account } from "./ask.ts";
import { factsIn, ideaIn, rejectedIn, type Brief, type Fact } from "./brief.ts";
import { TONE_BRIEFS } from "./tones.ts";

/** Five places to start from, so the angles cannot all be the same joke in different words. */
const STARTING_POINTS = ["what really happens, looked at more closely than anyone ever does", "somebody who has to live with it every day", "the thing or animal itself, and what it wants", "a person who takes it far too seriously", "two people who are both sure they are right"];

const anglesSchema = z.object({
  source: z.enum(["idea", "script"]),
  angles: z.array(z.object({ startsFrom: z.string(), retold: z.string(), situation: z.string(), opening: z.string(), getsWorse: z.string(), ending: z.string(), weakness: z.string() })),
  best: z.number().int().min(0),
});
const briefFor = ({ options }: Brief) => `You run the writers' room of a studio that makes short cartoon reels. Before anyone writes, you find the angle.

First decide what the visitor gave you, and set source. "script": they pasted words meant to be spoken, such as a narration, a dialogue or a finished script. Then leave angles empty, set best to 0 and stop. "idea": anything else, from three words to pages of notes.

For an idea, pitch ${STARTING_POINTS.length} angles, one from each of these: ${STARTING_POINTS.join("; ")}. They must be ${STARTING_POINTS.length} different stories, not one story told ${STARTING_POINTS.length} ways.
- retold: how somebody who saw the reel once would tell it to a friend: one plain sentence of at most 20 words, with who it is about, what they want and what goes wrong.
- situation: who wants what, where, and what is in the way, in one or two concrete sentences.
- opening: the first line as the narrator would say it, under 10 words.
- getsWorse: three turns, each one a decision somebody makes because of the turn before. A chain of objects bumping into each other is not a story.
- ending: the last line, and what it brings back from the start.
- weakness: the most damning honest thing a rival writer would say about this angle.

Whatever an angle starts from, somebody with a problem stands in the middle of it: they want something small and make it worse by trying to get it.

One oddity a story. The idea is the odd thing, and everything around it behaves as in real life: ordinary rooms, ordinary objects, people who react the way people do. Invent no offices, permits, laws, ceremonies, companies or gadgets to go with it. The visitor must be able to say "yes, that is my idea", and an idea that asks why or how gets its real answer, never a made-up reason.

Then set best to the index, counting from 0, of the angle that
1. has the clearest retold: a ten-year-old gets it at once and wants to see it,
2. is about what the visitor gave you, and not about something beside it,
3. builds, because every turn causes the next,
4. has somebody in it that viewers will recognise and send to a friend, saying "this is you",
5. ends on something they did not see coming, though it was there all along,
6. can be shown by one to four cartoon characters doing things in one place, with the sound off.
When a clever angle and a clear one are both good, take the clear one.

If the visitor already told you what happens, their story wins: every angle keeps it and sharpens it.

The tone: ${TONE_BRIEFS[options.tone].script}

Keep it fine for children. Name no brands or characters the visitor did not mention.`;

/** The angle worth writing, or nothing when the visitor pasted a finished script. */
export const findAngle = async (brief: Brief, facts: readonly Fact[], rejected: string | undefined, account: Account): Promise<string | undefined> => {
  const { source, angles, best } = await ask(account, { system: briefFor(brief), content: ideaIn(brief) + factsIn(facts) + rejectedIn(rejected), answer: anglesSchema });
  const angle = source === "idea" ? (angles[best] ?? angles[0]) : undefined;
  return angle && `In one sentence: ${angle.retold}\n${angle.situation}\nOpens: ${angle.opening}\nGets worse: ${angle.getsWorse}\nEnds: ${angle.ending}\nWatch out: ${angle.weakness}`;
};
