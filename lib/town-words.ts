/** How a deed is put once it is known who it is done with, and what typed words ask for besides deeds. */
import { isNamed, wordsOf } from "../town/src/asking.ts";
import type { Deed } from "../town/src/deeds.ts";
import { keepsakeName } from "../town/src/keepsakes.ts";
import type { Life } from "../town/src/lives.ts";
import { LONGEST_LINE } from "../town/src/making.ts";

export interface Neighbour { readonly id: string; readonly name: string }

const WITH: Readonly<Record<string, (name: string) => string>> = {
  "high-five": (name) => `High five ${name}`, piggyback: (name) => `Ride on ${name}`, hug: (name) => `Hug ${name}`, waltz: (name) => `Dance with ${name}`, tickle: (name) => `Tickle ${name}`, "arm-wrestle": (name) => `Arm wrestle ${name}`,
  pie: (name) => `Throw a pie at ${name}`, serenade: (name) => `Serenade ${name}`, race: (name) => `Race ${name}`, secret: (name) => `Tell ${name} a secret`, sorry: (name) => `Say sorry to ${name}`,
  befriend: (name) => `Befriend ${name}`, propose: (name) => `Propose to ${name}`, marry: (name) => `Marry ${name}`, box: (name) => `Box ${name} in the ring`,
};
export const deedWith = (deed: Deed, name: string, holds?: Life["holds"]) => (deed.id === "give" ? `Give ${name} ${holds ? `the ${keepsakeName(holds.id)}` : "flowers"}` : (WITH[deed.id] ?? ((who) => `${deed.label} with ${who}`))(name));

const MOST_WORDS_IN_A_NAME = 4;
const TALK = /^\s*(?:go and )?(?:talk|speak|chat)(?: to| with)? (.+)$/i;
/** Whom somebody wants to talk to, if that is all they typed. */
export const talkIn = (text: string, everybody: readonly Neighbour[]): Neighbour | undefined => {
  const words = wordsOf(TALK.exec(text)?.[1] ?? "");
  if (!words.length || words.length > MOST_WORDS_IN_A_NAME) return undefined;
  return everybody.find(({ name }) => wordsOf(name).join() === words.join()) ?? everybody.find((one) => isNamed(one, words));
};

const [QUOTED, SAID] = [/^\s*["“”](.+?)["“”]?\s*$/, /^\s*(?:say|shout|yell|announce)[\s:,]+["“”]?(.+?)["“”]?\s*$/i];
/** The words somebody wants said out loud to nobody in particular: anything in quotation marks, or after "say". */
export const lineIn = (text: string, everybody: readonly Neighbour[]): string | undefined => {
  const line = (QUOTED.exec(text) ?? SAID.exec(text))?.[1]?.trim();
  if (!line || line.length > LONGEST_LINE) return undefined;
  /** "Say hello to Kevin" is about more than words. */
  return !QUOTED.test(text) && everybody.some((one) => isNamed(one, wordsOf(line))) ? undefined : line;
};
