/**
 * The short way to write a scene, one step to a line:
 *   odile angry: That broom is on my side.      somebody says it; an action may follow the mood
 *   * gus point angry                            somebody does it without a word ("everyone" for all)
 *   + sign drop-in                               a thing does something
 *   ~ kevin float 2                              an exaggeration, with its level (and what a pile is made of)
 *   ^ storm                                      the sky changes
 *   > lorna   and   < lorna                      somebody comes or goes
 */
import { ACTIONS, EFFECTS, MOODS, MOTIONS, SKIES } from "../../../render/src/story-spec.ts";
import type { Step } from "../script.ts";

const oneOf = <T extends string>(known: readonly T[], word: string | undefined, line: string): T => {
  if (!known.includes(word as T)) throw new Error(`"${word}" is not known here: ${line}`);
  return word as T;
};
const stepFrom = (line: string): Step => {
  const [mark = "", ...words] = line.split(/\s+/);
  const [first = "", second, third] = words;
  switch (mark) {
    case "*": return first === "everyone" ? { kind: "all", action: oneOf(ACTIONS, second, line), mood: oneOf(MOODS, third ?? "calm", line) } : { kind: "act", who: first, action: oneOf(ACTIONS, second, line), mood: oneOf(MOODS, third ?? "calm", line) };
    case "+": return { kind: "thing", thing: first, motion: oneOf(MOTIONS, second, line) };
    case "~": return { kind: "change", who: first, effect: oneOf(EFFECTS, second, line), level: Number(third ?? 1), pileOf: words[3] ?? "" };
    case "^": return { kind: "sky", sky: oneOf(SKIES, first, line) };
    case ">": return { kind: "arrive", who: first };
    case "<": return { kind: "leave", who: first };
  }
  const said = /^(\S+) ([a-z-]+)(?: ([a-z-]+))?: (.+)$/.exec(line);
  if (!said) throw new Error(`this line cannot be read: ${line}`);
  const [, who, mood, action, text] = said;
  return { kind: "say", who: who!, mood: oneOf(MOODS, mood, line), text: text!, ...(action && { action: oneOf(ACTIONS, action, line) }) };
};
export const play = (written: string): Step[] => written.split("\n").map((line) => line.trim()).filter(Boolean).map(stepFrom);
