import { z } from "zod";
import { LIMITS, storyProblems, tidied, type Line, type Story } from "../../render/src/story-spec.ts";
import type { Style } from "../../render/src/style-names.ts";
import type { Options } from "../options.ts";
import { ask, persist, type ModelKeys } from "./ask.ts";
import { filmable, lookOf, numbered, stagingOf, STAGING_RULES, stagingSchema, withoutUnknown, withoutUnseen } from "./staging.ts";

/** Has to see small pictures and write exact staging in the same breath. */
const REVIEWER = "openai/gpt-5.2";
const FIXES_AT_MOST = 6;

const { characters, things, places, lines } = stagingSchema.shape;
const reviewSchema = z.object({
  troubles: z.array(z.object({ line: z.number().int(), shot: z.number().int(), trouble: z.string(), change: z.string() })),
  characters, things, places,
  lines: z.array(lines.element.extend({ line: z.number().int().min(1) })),
});
type Review = z.infer<typeof reviewSchema>;

const REVIEW_BRIEF = `You are the last person to check a cartoon reel before it is drawn in full: one narrator, toy-like characters, simple sets, a tall phone screen. You get its staging and two test pictures of every shot, side by side. The left one is on the way to the hit word, or just as somebody touches something; the right one is once it has happened. The captions on them are the narrator's words, and are always there.

Look at the pictures first, one shot at a time, as someone who has not read the staging. Believe the pictures, not the staging. Then find what is weak, worst first:
- Unclear: with the sound off you could not say who does what. The person or thing the line is about is missing, tiny, cut off, turned away, or hidden behind something, a caption or a bubble.
- Untrue: the picture shows something other than what the line says.
- Repeated: it looks like the shot before it, or uses the same gesture, framing or joke as another shot. The same thing stands there twice. A character made of a thing stands next to that thing.
- Broken cause: a thing falls, moves or breaks before or after the words that speak of it, or somebody handles something that is not there.
- Empty: a blank board, sign or screen; a bare set; a shot where nothing changes between the two pictures although something should land on the hit word.
- Unrecognisable: a thing you could not name from its picture. Rebuild it from fewer, bigger shapes, or use a ready-made one.
- A payoff that does not land: the last shot has to be the strongest picture in the reel.
Do not mention what is fine, small matters of taste, or anything only movement would show.

Then mend at most ${FIXES_AT_MOST} shots, and leave good shots alone. An empty answer is right when nothing is weak.
- troubles: one entry for each shot you mend. change says what is different now, in plain words for the visitor, under 12 words.
- lines: every line you changed, with its number as given (the first line is 1) and all of its shots, changed or not. You may merge, split or replace shots. Never change the spoken words. Leave out the lines you did not touch.
- characters, things, places: only the ones you changed or added, complete. Change one under the id it already has, and it changes in every shot that uses it. Add a new one only when no other will do, and never more than there is room for.
- What happens in one shot changes what later shots show, so a repair must still lead to them.

What can be filmed, and how to write it:

${STAGING_RULES}`;

const withChanges = <Named extends { readonly id: string }>(before: readonly Named[], changed: readonly Named[]) => {
  const byId = new Map([...before, ...changed].map((one) => [one.id, one]));
  return [...byId.values()];
};
/** The spoken words are never the reviewer's to change. */
export const mended = (story: Story, review: Pick<Story, "characters" | "things" | "places"> & Pick<Review, "lines">): Story => {
  const restaged = new Map(review.lines.map(({ line, ...staged }) => [line - 1, filmable(staged)]));
  return withoutUnseen(tidied({
    ...story,
    characters: withChanges(story.characters, review.characters), things: withChanges(story.things, review.things), places: withChanges(story.places, review.places),
    lines: story.lines.map((line, l): Line => ({ ...line, ...restaged.get(l) })),
  }));
};

export interface Reviewed { readonly story: Story; readonly changes: string[] }

/** `pictures` holds one picture for every shot, in order. */
export const reviewShots = (story: Story, style: Style, options: Options, pictures: readonly Uint8Array[], keys: ModelKeys): Promise<Reviewed> => {
  const { title, lines } = story;
  const { lines: staged, ...stage } = stagingOf(story);
  const labels = lines.flatMap(({ text, shots }, l) => shots.map((_, s) => `Line ${l + 1}, shot ${s + 1} of ${shots.length}: "${text}"`));
  if (labels.length !== pictures.length) throw new Error(`${labels.length} shots, but ${pictures.length} pictures`);
  const room = (["characters", "things", "places"] as const).map((group) => `${LIMITS[group] - story[group].length} new ${group}`).join(", ");
  const staging = `${lookOf(style, options)}\n\nThere is room for ${room}.\n\nScript "${title}":\n${lines.map(({ text }, l) => `Line ${l + 1}. ${numbered(text)}`).join("\n")}\n\nStaging:\n${JSON.stringify({ ...stage, lines: staged.map((line, l) => ({ line: l + 1, ...line })) })}`;
  return persist({
    askWith: async (correction) => (await ask(keys, {
      model: REVIEWER, system: REVIEW_BRIEF, answer: reviewSchema,
      content: [
        { type: "text", text: `${staging}\n\nThe test pictures:` },
        ...labels.flatMap((label, i) => [{ type: "text" as const, text: label }, { type: "file" as const, data: pictures[i]!, mediaType: "image/jpeg" }]),
        ...(correction ? [{ type: "text" as const, text: correction }] : []),
      ],
    })).answer,
    finish: ({ troubles, ...review }): Reviewed => ({ story: troubles.length ? mended(story, review) : story, changes: troubles.map(({ change }) => change) }),
    problemsIn: (reviewed) => storyProblems(reviewed.story),
    lastResort: (reviewed) => ({ ...reviewed, story: withoutUnknown(reviewed.story) }),
  });
};
