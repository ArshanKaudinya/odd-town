/** How any story can end when nobody can write its real ending. It says nothing of what happened, so it fits after everything. */
import { feel } from "../scenes/arc.ts";
import type { SagaChapter } from "./saga.ts";
import { all, built, burst, ending, move, prop, say, sky, solid, wear, weather } from "./writing.ts";

const PARTY_CAKE = built("party-cake", [
  solid("cylinder", "lavender", [3, 0.8, 3], [0, 0, 0]), solid("cylinder", "white", [2.3, 0.7, 2.3], [0, 0.8, 0]), solid("cylinder", "pink", [1.6, 0.6, 1.6], [0, 1.5, 0]), ...[-0.5, 0, 0.5].flatMap((x) => [solid("cylinder", "yellow", [0.12, 0.6, 0.12], [x, 2.1, 0]), solid("ball", "orange", [0.2, 0.28, 0.2], [x, 2.7, 0])]),
  solid("box", "gold", [1.7, 0.4, 0.08], [0, 0.2, 1.5], { text: "WELL DONE US" }),
]);
const PLAQUE = built("plaque-stone", [solid("box", "grey", [2.2, 1.5, 0.7], [0, 0, 0]), solid("roof", "grey", [2.2, 0.4, 0.7], [0, 1.5, 0]), solid("box", "gold", [1.8, 0.7, 0.06], [0, 0.5, 0.36], { text: "THIS HAPPENED" })]);

export const FINALE: SagaChapter = ending({
  heading: "And then there was cake", told: "the whole town had a party because a story was over and nobody could say how",
  whispers: ["the story is still going on behind the bank", "the cake knew how it ended", "we have all been told a different ending and Dot is selling them"],
  cast: ["mayor", "kevin", "odile", "nell"], things: [PARTY_CAKE, PLAQUE], keeps: ["plaque-stone"], feelings: [feel("kevin", "mayor", 1), feel("kevin", "odile", 1)],
  steps: [
    prop("party-cake", "drop-in"), weather("confetti"), say("mayor", "proud", "I declare this story over! I followed most of it!"),
    all("cheer", "delighted"), prop("plaque-stone", "slide-in"), say("nell", "tired", "I had a real ending. I spilled tea on it."),
    say("odile", "proud", "There is cake. Say goodbye to it first."), all("eat", "delighted"),
    wear("kevin", { hat: "party" }), move("kevin", "middle", "hop"), say("kevin", "delighted", "I was invited! It said everybody!"),
    sky("night"), burst("party-cake", "fireworks"), all("dance", "delighted"),
  ],
});
