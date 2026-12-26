/** Words as people type them, brought down to what they mean. */

const IRREGULAR: Readonly<Record<string, string>> = {
  married: "marry", marriage: "marry", marrying: "marry", fought: "fight", bought: "buy", got: "get", gets: "get", won: "win", lost: "lose", threw: "throw", thrown: "throw", stole: "steal", stolen: "steal", children: "child", people: "person", died: "die", dead: "die", dying: "die", said: "say", ate: "eat", made: "make", left: "leave", gave: "give", met: "meet", sat: "sit", held: "hold", kept: "keep", went: "go", gone: "go", goes: "go", spoke: "speak", slept: "sleep", asleep: "sleep",
};
/** "Fite", as people write who have only heard it. */
const SPELT_BY_EAR = /^([flmnrt])ite$/;
/** So that "dancing", "dances" and "dance" are one word. What is left need not be a word itself. */
export const stemOf = (word: string): string => {
  const plain = IRREGULAR[word] ?? word.replace(SPELT_BY_EAR, "$1ight");
  const single = plain.replace(/(?<=..)ies$/, "y").replace(/(?<=sh|ch|x|ss|zz)es$/, "").replace(/(?<=..[^sui])s$/, "");
  const base = single.replace(/^(.*[aeiouy].*?)(?:ing|ed)$/, (whole, root: string) => (root.length < 3 ? whole : root.replace(/([^aeiouls])\1$/, "$1")));
  return base.length > 3 ? base.replace(/e$/, "").replace(/y$/, "i") : base;
};
export const wordsIn = (text: string): readonly string[] => text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/[’']s\b/g, "").replace(/\b(?:can[’']?t|cannot)\b/g, "can not").replace(/n[’']t\b/g, " not").replace(/[’']/g, "").split(/[^\p{L}\p{N}]+/u).filter(Boolean);
export const stemsIn = (text: string): readonly string[] => wordsIn(text).map(stemOf);

/** Words that stand for the same thing here, whatever a dictionary says. */
const KIN: readonly (readonly string[])[] = [
  ["marry", "wedding", "wife", "husband", "bride", "propose"], ["money", "coins", "cash", "gold"], ["fight", "punch", "hit", "attack", "battle", "beat"], ["delete", "remove", "erase"], ["photo", "picture", "photograph", "selfie"], ["sound", "audio", "noise", "music"], ["slow", "lag", "laggy", "stutter"],
  ["character", "avatar", "guy", "figure", "player"], ["clothes", "outfit", "clothing", "costume", "dress"], ["house", "home"], ["phone", "mobile", "smartphone"], ["talk", "speak", "chat"], ["friend", "buddy", "mate", "pal"], ["child", "kid", "son", "daughter"], ["begin", "start"], ["leave", "quit", "exit"],
  ["big", "large", "huge", "tall"], ["small", "tiny", "little", "short"], ["buy", "purchase", "shop"], ["creature", "animal", "critter"], ["walk", "move", "run"], ["colour", "color", "paint"], ["stop", "end", "cancel"], ["see", "look", "watch"], ["hello", "hi", "hey", "greet"], ["broken", "bug", "error"], ["sleep", "nap", "bed"],
  ["food", "eat", "hungry"], ["dizzy", "sick", "nausea"], ["kill", "die", "hurt"], ["night", "dark"], ["quest", "mission", "errand", "task", "favour"], ["sign", "signature"], ["vote", "choose", "election"], ["boyfriend", "girlfriend", "marry"], ["gift", "present"], ["thing", "item", "object"], ["street", "road"], ["make", "create"], ["find", "search"], ["alter", "change", "edit"], ["everybody", "everyone"], ["somebody", "someone"], ["nobody", "noone"], ["anybody", "anyone"],
];
const KIN_OF: ReadonlyMap<string, ReadonlySet<string>> = KIN.reduce((all, group) => {
  const stems = group.map(stemOf);
  for (const one of stems) all.set(one, new Set([...(all.get(one) ?? []), ...stems.filter((other) => other !== one)]));
  return all;
}, new Map<string, Set<string>>());
export const kinOf = (stem: string): ReadonlySet<string> => KIN_OF.get(stem) ?? new Set();

/** Words that hold a question together without saying what it is about. */
const GLUE = new Set(["a an the i me my we us you your it its is are am was be been being do does did done can could will would shall should may might must to of in on at for with from by and or but if so then there here this that these those what which who whom whose when where why how not no some any please just get have has had go want need like really very im ive dont id let"].flatMap(stemsIn));
export const isGlue = (stem: string) => GLUE.has(stem);

/** How many letters are wrong, where two that changed places are one mistake. Gives up above `most`. */
export const mistakesIn = (typed: string, meant: string, most: number): number => {
  if (Math.abs(typed.length - meant.length) > most) return Infinity;
  let [older, before] = [[] as number[], Array.from({ length: meant.length + 1 }, (_, i) => i)];
  for (let i = 1; i <= typed.length; i++) {
    const row = [i];
    for (let k = 1; k <= meant.length; k++) {
      const isSwapped = i > 1 && k > 1 && typed[i - 1] === meant[k - 2] && typed[i - 2] === meant[k - 1];
      row.push(Math.min(before[k]! + 1, row[k - 1]! + 1, before[k - 1]! + (typed[i - 1] === meant[k - 1] ? 0 : 1), isSwapped ? older[k - 2]! + 1 : Infinity));
    }
    if (Math.min(...row) > most) return Infinity;
    [older, before] = [before, row];
  }
  return before[meant.length]!;
};
