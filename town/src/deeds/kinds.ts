/** What belongs together, for whoever looks for something of a kind. */
import type { Deed } from "./deed.ts";

export const DANCES = ["twist", "breakdance", "moonwalk", "robot-dance", "chicken-dance", "worm", "floss", "disco-point", "tap-dance", "limbo", "hula", "ballet-leap", "conga", "squat-kick", "disco", "disco-together", "waltz", "dance-off"] as const;
export const ANIMALS = ["chicken-dance", "worm", "crab-walk", "frog-hop", "kangaroo", "penguin", "elephant", "monkey", "seal", "bull-charge"] as const;
export const GAMES = ["race", "chess", "arm-wrestle", "box", "thumb-war", "hide-and-seek", "tag", "staring-contest", "dance-off", "pillow-fight", "tug-of-war", "rock-paper-scissors"] as const;
const EARNEST = ["handshake", "hug", "give", "secret", "befriend", "propose", "marry", "sorry", "part", "compliments", "carry-shopping", "tea-party"] as const;

export interface Kind { readonly title: string; readonly deeds: readonly Deed[] }
/** The rest comes last, under a title of its own. */
const sorted = (deeds: readonly Deed[], kinds: readonly (readonly [title: string, ids: readonly string[]])[], rest: string): readonly Kind[] => {
  const listed = new Set(kinds.flatMap(([, ids]) => ids));
  return [...kinds.map(([title, ids]) => ({ title, deeds: deeds.filter(({ id }) => ids.includes(id)) })), { title: rest, deeds: deeds.filter(({ id }) => !listed.has(id)) }].filter((kind) => kind.deeds.length);
};
export const movesByKind = (deeds: readonly Deed[], acts: readonly string[]) => sorted(deeds, [["Dance", DANCES], ["Be an animal", ANIMALS], ["Put on a little show", acts]], "Show off");
export const peopleByKind = (deeds: readonly Deed[]) => sorted(deeds, [["Play a game", GAMES], ["Mean it", EARNEST]], "For a laugh");
