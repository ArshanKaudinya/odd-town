import type { Tone } from "../options.ts";

/** How each tone is written and acted. Structure, limits and choreography are the same for all of them. */
export const TONE_BRIEFS: Record<Tone, { readonly script: string; readonly staging: string }> = {
  deadpan: {
    script: `Deadpan comedy.
- Show the idea happening to somebody, in one small, embarrassingly specific case, and let it get worse step by step. When the idea asks why or how, the true answer is the story, told with the same straight face.
- The narrator reports nonsense as plain fact: never jokes, never explains the joke, never sums up, never moralises.
- The last line is what happens next, and something shown early makes it inevitable. It is a plain sentence that makes sense the first time it is heard, eight words or fewer. Stop there.`,
    staging: "Deadpan. The stranger the event, the calmer the faces, until one of them finally cracks.",
  },
  warm: {
    script: `Warm and gentle.
- Find the one small, true moment in this idea that people recognise in themselves or in someone they love. It grows because somebody cares a little too much.
- The humour is affectionate and nobody is the butt of it. Never sugary: no feeling is named, no lesson is drawn.
- The last line brings back something small from the start, and this time it is an act of kindness. Eight words or fewer. Stop there.`,
    staging: "Warm. Small gestures, looks that are held a moment too long, people moving closer. Soft skies and lived-in rooms.",
  },
  dramatic: {
    script: `A thriller, however small the subject.
- Treat something trivial as life and death, and never admit that it is trivial. Something is coming, and every line brings it closer.
- Short, ominous sentences. Each one holds something back that the next one gives.
- The last line is the twist that changes what we thought we were watching. Seven words or fewer. Stop there.`,
    staging: "A thriller. Night, storms, low and high angles, slow creeping cameras and long stillness, then one violent snap at the reveal.",
  },
  clear: {
    script: `A clear explanation that is a pleasure to watch.
- Afterwards the viewer understands how something works, or can do it. Open on the most surprising true thing about it, or on the mistake nearly everyone makes.
- One cause or one step a line, in the order it happens. Compare sizes and amounts to things people have held in their hands. Facts must be true and steps must work; leave out any number you are not sure of.
- The narrator is plain and exact. The pictures carry the humour.
- The last line is the one thing worth remembering, said in a way nobody has heard before. Ten words or fewer.`,
    staging: "An explanation. Show the actual thing and what happens to it, large and unmistakable, with short labels on boards and signs. Characters react to it instead of talking about it.",
  },
};
