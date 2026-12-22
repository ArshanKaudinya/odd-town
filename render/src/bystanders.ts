/** People who pass by or look up. They belong to no story, so they never need describing. */
import type { Character } from "./story-spec.ts";

const person = (id: string, looks: Partial<Character>): Character => ({
  id, species: "person", madeOf: "", skin: "skin-light", top: "blue", legs: "navy", hair: "short", hairColor: "dark-brown",
  hat: "none", face: "none", outfit: "plain", accent: "red", height: 1, ...looks,
});
export const BYSTANDERS: readonly Character[] = [
  person("bystander-1", { skin: "skin-brown", top: "yellow", hair: "ponytail" }),
  person("bystander-2", { top: "green", legs: "brown", hair: "messy", hairColor: "orange", height: 0.8 }),
  person("bystander-3", { skin: "skin-dark", top: "teal", hair: "bob", hairColor: "black", face: "glasses" }),
  person("bystander-4", { skin: "skin-tan", top: "white", legs: "grey", outfit: "overalls", accent: "blue" }),
  person("bystander-5", { top: "purple", hair: "curly", hairColor: "brown", outfit: "belt" }),
  person("bystander-6", { skin: "skin-tan", top: "orange", legs: "dark-grey", hat: "cap" }),
];
