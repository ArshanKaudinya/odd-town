/** How a deed is put once it is known who it is done with. */
import type { Deed } from "../town/src/deeds.ts";
import { keepsakeName } from "../town/src/keepsakes.ts";
import type { Thing } from "../town/drawing/vocabulary.ts";

export interface Neighbour { readonly id: string; readonly name: string }

const WITH: Readonly<Record<string, (name: string) => string>> = {
  "high-five": (name) => `High five ${name}`, piggyback: (name) => `Ride on ${name}`, hug: (name) => `Hug ${name}`, waltz: (name) => `Dance with ${name}`, tickle: (name) => `Tickle ${name}`, "arm-wrestle": (name) => `Arm wrestle ${name}`,
  pie: (name) => `Throw a pie at ${name}`, serenade: (name) => `Serenade ${name}`, race: (name) => `Race ${name}`, secret: (name) => `Tell ${name} a secret`, sorry: (name) => `Say sorry to ${name}`,
  befriend: (name) => `Befriend ${name}`, propose: (name) => `Propose to ${name}`, marry: (name) => `Marry ${name}`, box: (name) => `Box ${name} in the ring`, boo: (name) => `Shout boo at ${name}`, joke: (name) => `Tell ${name} a joke`,
};
/** The Dragon is the Dragon within a sentence. */
export const nameWithin = (name: string) => name.replace(/^The /, "the ");
export const deedWith = (deed: Deed, called: string, holds?: Pick<Thing, "id">) => {
  const name = nameWithin(called);
  return deed.id === "give" ? `Give ${name} ${holds ? `the ${keepsakeName(holds.id)}` : "flowers"}` : (WITH[deed.id] ?? ((who) => `${deed.label} with ${who}`))(name);
};
