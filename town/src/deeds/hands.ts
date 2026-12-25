/** What people hold for good. */
import { HOLDABLE, keepsake, keepsakeName, type Keepsake } from "../keepsakes.ts";
import { lifeOf } from "../lives.ts";
import { holds, type Deed } from "./deed.ts";

const article = (word: string) => (word === "flowers" ? word : `${/^[aeiou]/.test(word) ? "an" : "a"} ${word}`);
/** What else people call them. */
const ALSO: Partial<Record<Keepsake, readonly string[]>> = {
  "rubber-duck": ["bath duck", "duckie", "hold a duck"], "magic-wand": ["wand", "hold a wand"], "giant-pencil": ["big pencil", "hold a pencil", "crayon"], "teddy-bear": ["hold a teddy", "stuffed animal", "soft toy", "bear"], "lollipop": ["lolly", "sweet", "candy", "sucker"],
  "potted-cactus": ["hold a cactus", "pot plant", "house plant"], "magnifying-glass": ["magnifier", "looking glass"], "telephone": ["old phone", "landline"], "slice-of-toast": ["hold toast", "bread", "toast and butter", "breakfast"], "trombone": ["hold a trombone", "instrument"],
  "flag": ["hold a flag", "banner"], "lantern": ["hold a lantern", "torch", "light", "lamp"], "wedge-of-cheese": ["hold cheese", "piece of cheese", "cheddar"], "snow-globe": ["snowglobe", "hold a snow globe"], "banana": ["hold a banana", "fruit"],
  "rubber-chicken": ["toy chicken", "hold a chicken", "prop"], "watering-can": ["hold a watering can", "sprinkler"], "pillow": ["hold a pillow", "hold a cushion"],
};
const held = (what: Keepsake): Deed => {
  const word = keepsakeName(what);
  const one = keepsake(what);
  return {
    id: `hold-${what}`, group: "hands", label: word.replace(/^./, (letter) => letter.toUpperCase()), about: `You keep ${article(word)} in your hand until you put it down.`,
    words: ["hold", "holds", "holding", "carry", "take", "grab", "pick up"].map((verb) => `${verb} ${word}`).concat(ALSO[what] ?? []), needs: "nobody",
    enact: ({ me }) => ({ title: "In hand", told: `${me.name} was seen with ${article(word)}`, things: [one], leaves: [holds(me, one)], play: `$ ${me.id} ${one.id}\n! ${me.id} sparks` }),
  };
};
export const HANDS: readonly Deed[] = [
  ...HOLDABLE.map(held),
  { id: "put-down", group: "hands", label: "Put it down", about: "Both hands free again.", words: ["put it down", "put down", "let go", "drop it", "drop", "empty hands", "hold nothing"], needs: "nobody", enact: ({ me, town }) => { const one = lifeOf(town, me.id).holds; return { title: "Hands free", told: `${me.name} put it down`, things: one ? [one] : [], leaves: [holds(me)], play: `${one ? `$ ${me.id} nothing\n` : ""}* ${me.id} shrug happy` }; } },
];
