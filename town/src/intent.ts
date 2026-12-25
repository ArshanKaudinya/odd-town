/** Finds the deed that plain words ask for: "dance", "throw hands with Gus", "always hold a letter". It only answers when nothing else is said, so that everything with more in it goes to a model. */
import { isNamed, wordsOf } from "./asking.ts";
import { DEEDS, type Deed } from "./deeds.ts";
import type { Resident } from "./residents.ts";

type Named = Pick<Resident, "id" | "name">;
export interface Intent { readonly deed: Deed; readonly other?: string; readonly always: boolean }

const ALWAYS = new Set(["always", "forever", "constantly", "nonstop", "endlessly"]);
/** How somebody gets to a place, which they do in any case. */
const TRAVELS = new Set(["walk", "walks", "run", "runs", "head", "heads", "come", "comes", "visit", "visits", "move", "moves", "stroll", "back", "there"]);
/** Words that change nothing about what is asked. */
const FILLER = new Set("a an the my me i im him her them his it its you your we us our and to with at on in of for from by up off out over around please just some bit little quick quickly go goes going do does doing make makes let lets have has having get gets getting start starts want wants wanna should can could would will now here there again character person somebody someone anyone friend people street town everybody everyone nearest really good nice big then so like try right away".split(" "));
/** The stems of a word, so that "dancing" and "dances" are "dance". */
const stemsOf = (word: string) => [word, word.replace(/(es|s)$/, ""), word.replace(/s$/, ""), word.replace(/(ing|ed)$/, ""), word.replace(/(ing|ed)$/, "e"), word.replace(/(.)\1(ing|ed)$/, "$1")];
const isSame = (said: string, meant: string) => said === meant || stemsOf(said).some((stem) => stem.length > 2 && stem === meant);
interface Phrase { readonly deed: Deed; readonly parts: readonly string[]; /** Every word that anybody uses for it. */ readonly kin: readonly string[] }
/** The longest come first, so that "dance together" is not just "dance". */
const PHRASES: readonly Phrase[] = DEEDS.flatMap((deed) => [...new Set([...deed.words, deed.label.toLowerCase()])].map((words) => ({ deed, parts: wordsOf(words), kin: deed.words.flatMap(wordsOf) }))).sort((a, b) => b.parts.length - a.parts.length || b.parts.join().length - a.parts.join().length);

/** Where the words of a phrase are, in their order and with nothing but filler between them. */
const found = (words: readonly string[], parts: readonly string[]): readonly number[] | undefined => {
  starts: for (let start = 0; start < words.length; start++) {
    if (!isSame(words[start]!, parts[0]!)) continue;
    const at = [start];
    for (const part of parts.slice(1)) {
      let next = at.at(-1)! + 1;
      while (next < words.length && !isSame(words[next]!, part) && FILLER.has(words[next]!)) next++;
      if (next >= words.length || !isSame(words[next]!, part)) continue starts;
      at.push(next);
    }
    return at;
  }
  return undefined;
};
/** `by` is the resident whose person says it. */
export const intentIn = (text: string, everybody: readonly Named[], by: string): Intent | undefined => {
  const words = wordsOf(text);
  const me = everybody.find(({ id }) => id === by);
  const named = everybody.filter((one) => one.id !== by && isNamed(one, words));
  /** "Kevin" is Kevin, also if there is a Kevin Stone, and "Kevin Stone" is not Kevin. */
  const inFull = named.filter((one) => wordsOf(one.name).every((part) => words.includes(part))).sort((a, b) => b.name.length - a.name.length);
  const others = inFull.length ? inFull.slice(0, 1) : named;
  const isPart = (one: Named, word: string) => isNamed(one, [word]) || wordsOf(one.name).includes(word);
  for (const { deed, parts, kin } of PHRASES) {
    const at = found(words, parts);
    if (!at) continue;
    const rest = words.flatMap((word, i) => (at.includes(i) || kin.includes(word) || FILLER.has(word) || ALWAYS.has(word) || (deed.place !== undefined && TRAVELS.has(word)) || (me && isPart(me, word)) ? [] : [{ word, i }]));
    const other = others.length === 1 ? others[0] : undefined;
    /** "Kevin dances" is about Kevin, and "dance with Kevin" is not. */
    const isOnlyNames = other ? rest.every(({ word, i }) => isPart(other, word) && i > at[0]!) : !rest.length;
    if (!isOnlyNames) continue;
    if (deed.needs === "nobody" && other) { const pair = deed.id === "twist" ? DEEDS.find(({ id }) => id === "waltz") : undefined; if (!pair) continue; return { deed: pair, other: other.id, always: false }; }
    return { deed, ...(other && { other: other.id }), always: words.some((word) => ALWAYS.has(word)) };
  }
  return undefined;
};
