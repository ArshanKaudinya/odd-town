/**
 * The short way to write a scene, one step to a line:
 *   odile angry: That broom is on my side.      somebody says it; an action may follow the mood
 *   * gus point angry                            somebody does it without a word ("everyone" for all)
 *   + sign drop-in                               a thing does something
 *   ~ kevin float 2                              an exaggeration, with its level (and what a pile is made of)
 *   ^ storm                                      the sky changes
 *   > lorna   and   < lorna                      somebody comes or goes
 *   @ gus odile run                              somebody goes up to somebody, to a thing, or to one of the ways in `WAYS`
 *   ! gus hearts                                 a burst of something at somebody or a thing
 *   % snow   and   % things bun                  the weather changes, or a thing falls from the sky
 *   = gus backflip 2                             a movement from `MOVE_NAMES`, so many times
 *   = gus punch odile                            the same, done to somebody
 *   $ gus letter   and   $ gus nothing           somebody has a thing in their hand, or lets go of it
 *   / gus letter odile                           somebody hands a thing over
 *   & gus letter odile                           somebody throws a thing at somebody
 *   # gus odile                                  a fight in a cloud of dust
 *   | gus odile run                              somebody gets on somebody or something, for a lap at that gait
 */
import { ACTIONS, EFFECTS, MOODS, MOTIONS, SKIES } from "../../../render/src/story-spec.ts";
import { MOVE_NAMES } from "../moves.ts";
import { BURSTS, GAITS, WEATHERS, type Step } from "../script.ts";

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
    case "@": return { kind: "move", who: first, to: second ?? "middle", gait: oneOf(GAITS, third ?? "walk", line) };
    case "!": return { kind: "burst", at: first, burst: oneOf(BURSTS, second, line) };
    case "%": return { kind: "weather", weather: oneOf(WEATHERS, first, line), of: second ?? "" };
    case "=": return { kind: "perform", who: first, move: oneOf(MOVE_NAMES, words[1], line), ...(words[2] && !/^\d+$/.test(words[2]) && { with: words[2] }), times: Number(words.slice(2).find((word) => /^\d+$/.test(word)) ?? 1) };
    case "$": return { kind: "hold", who: first, thing: second === "nothing" ? "" : second ?? "" };
    case "/": return { kind: "give", who: first, thing: second ?? "", to: third ?? "" };
    case "&": return { kind: "throw", who: first, thing: second ?? "", to: third ?? "" };
    case "#": return { kind: "brawl", who: first, with: second ?? "" };
    case "|": return { kind: "ride", who: first, on: second ?? "", to: "round", gait: oneOf(GAITS, third ?? "walk", line) };
    case ">": return { kind: "arrive", who: first };
    case "<": return { kind: "leave", who: first };
  }
  const said = /^(\S+) ([a-z-]+)(?: ([a-z-]+))?: (.+)$/.exec(line);
  if (!said) throw new Error(`this line cannot be read: ${line}`);
  const [, who, mood, action, text] = said;
  return { kind: "say", who: who!, mood: oneOf(MOODS, mood, line), text: text!, ...(action && { action: oneOf(ACTIONS, action, line) }) };
};
export const play = (written: string): Step[] => written.split("\n").map((line) => line.trim()).filter(Boolean).map(stepFrom);
