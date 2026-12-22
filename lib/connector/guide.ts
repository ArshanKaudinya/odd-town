/** What a person's own Claude reads before it writes and films a reel. The rules are the ones our own writer works by. */
import { USUAL_OPTIONS } from "../../convex/options";
import { scriptRules } from "../../convex/writer/script";
import { lookOf, STAGING_RULES } from "../../convex/writer/staging";
import { SAMPLES } from "../../render/src/samples.ts";
import type { Style } from "../../render/src/style-names.ts";

const { title, lines, ...stage } = SAMPLES["cats-and-tables"];

export const guideTo = (style: Style) => `You are writing and directing a cartoon reel: one narrator, toy-like characters, simple sets, a tall phone screen. We draw it, record the voice and add the music and sounds. You decide the words and every movement.

HOW TO WORK
1. Settle the script first. If the person gave you words to be spoken, keep them exactly. Otherwise find several angles, choose the oddest one that is still true to the idea, write it, read it aloud in your head as someone about to scroll past, and mend it.
2. Stage it line by line with save_story. If it comes back with problems, fix those and send the whole story again.
3. Call see_shots and look hard at every picture: is it clear with the sound off, is a face hidden, is the frame empty, do two shots look alike? Fix the story and save it under the same reel_id. One or two rounds is plenty.
4. Show the person the script and ask before make_reel, unless they already told you to make it.

THE SCRIPT
${scriptRules(USUAL_OPTIONS)}

THE LOOK
${lookOf(style, USUAL_OPTIONS)}

THE STAGING
${STAGING_RULES}

AN EXAMPLE of the format. Never reuse its subject, jokes or movements:
${JSON.stringify({ title, ...stage, lines })}`;
