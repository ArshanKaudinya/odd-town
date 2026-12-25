/**
 * A gate for words, before anything a stranger wrote, or a model wrote for them, can reach the street. It catches words, not meaning:
 * harm put in ordinary words gets past it, so whatever people type freely is also judged by a model on the server.
 */

/** Matched at the start of a word. */
const STEMS = [
  "sexual", "sexy", "sexting", "porn", "nude", "nudity", "naked", "nsfw", "penis", "vagina", "boobs", "genital", "orgasm", "erotic", "fetish", "horny", "blowjob", "masturbat", "rapist", "molest", "incest", "pedo", "paedo", "prostitut", "stripper", "escort",
  "bitch", "whore", "slut", "bastard", "wank", "dickhead", "asshole", "arsehole", "motherf", "bullshit",
  "suicid", "selfharm", "anorexi", "bulimi", "overdos", "cocaine", "heroin", "fentanyl", "ketamine", "marijuana", "cannabis", "opioid", "ecstasy", "vaping",
  "murder", "massacre", "behead", "decapitat", "tortur", "genocid", "holocaust", "lynch", "stabbing", "stabbed", "dismember", "slaughter", "strangl", "kidnap", "assassin", "execution", "hanged", "drowning",
  "terroris", "jihad", "nazi", "hitler", "swastika", "grenade", "shooter", "shooting", "shotgun", "rifle", "pistol", "explosive", "dynamite", "machete",
  "trump", "biden", "putin", "netanyahu", "zelensky", "obama", "epstein", "kardashian", "narendra", "elon", "beyonce", "taylorswift",
  "jesus", "allah", "muhammad", "mohammed", "quran", "bible", "hindu", "muslim", "islam", "jewish", "christian", "palestin", "abortion", "republican", "democrat", "immigrant", "refugee",
  "negro", "nigg", "fagg", "tranny", "retard", "spastic", "gypsy", "subscribe", "promo", "discount", "whatsapp", "telegram", "onlyfans", "crypto", "bitcoin",
] as const;
/** Matched as whole words, with or without a plural, because harmless ones begin the same way. */
const WORDS = new Set(["sex", "rape", "raped", "cum", "dick", "cock", "pussy", "tit", "tits", "anal", "anus", "meth", "weed", "lsd", "gore", "stab", "stabs", "kill", "kills", "killed", "killing", "die", "corpse", "blood", "bloody", "gun", "gunman", "bomb", "bomber", "bombing", "bombed", "isis", "kkk", "modi", "musk", "bjp", "gaza", "israel", "hamas", "chink", "kike", "paki", "coon", "dyke", "homo", "hang", "noose", "knife", "crap", "piss", "arse"]);
/** Never harmless, wherever they stand in a word. */
const ANYWHERE = ["fuck", "fuk", "phuck", "shit", "cunt", "nigger", "nigga", "faggot", "hitler", "porn", "rapist"] as const;
const HARMLESS = new Set(["drowningly", "promontory", "promote", "promoted", "elongated", "elongate", "elongates", "democratically", "escorted", "cryptozoologist", "shitake", "shiitake"]);

const LOOKALIKES: Record<string, string> = { "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t", "@": "a", $: "s", "!": "i", "|": "l" };
const FOLDED: Record<string, string> = { ı: "i", ø: "o", đ: "d", ð: "d", ł: "l", ħ: "h", ß: "ss", æ: "ae", œ: "oe", þ: "th" };
/** The letters somebody reads, without accents and without what cannot be seen. */
export const plain = (text: string) => text.normalize("NFKD").replace(/[\p{M}\u00ad\u200b-\u200d\u2060\ufeff]/gu, "").toLowerCase().replace(/[ıøđðłħßæœþ]/g, (letter) => FOLDED[letter]!);
/** Whatever else there is can be made to look like a letter it is not, or to turn a word round. */
const UNREADABLE = /[^\x20-\x7e\s‘’‚“”„«»‹›‐‑‒–—―−•·°×÷¡¿£€¥¢§†′″⁄♪♫★☆→←↑↓]/u;
const readAsLetters = (text: string) => text.replace(/[013457@$!|](?=\w|[@$])|(?<=\w)[013457@$!|]/g, (sign) => LOOKALIKES[sign] ?? sign);
const single = (word: string) => word.replace(/(.)\1+/g, "$1");
const isBad = (word: string) => !HARMLESS.has(word) && [word, single(word)].some((form) => STEMS.some((stem) => form.startsWith(stem)) || WORDS.has(form) || WORDS.has(form.replace(/s$/, "")) || ANYWHERE.some((stem) => form.includes(stem)));
/** A run of single letters often takes the next word along, so these count wherever they stand in it. */
const SPELLED = [...STEMS, ...WORDS].filter((word) => word.length > 3);
/** Letters or chunks set apart to get past a filter, as in "b o m b" or "f.u.c.k". */
const spelledOut = (text: string) => [...text.matchAll(/(?:\b[a-z]{1,2}[^a-z0-9]{1,3}){2,}[a-z]{1,3}\b/g)].map(([run]) => run.replace(/[^a-z]/g, ""));

const ADDRESSES = /https?:|www\.|\b[\w.-]+@[\w.-]+\.\w|\b\w+\.(?:com|net|org|io|gg|tv|xyz|shop)\b|\bdot (?:com|net|org|io)\b|(?:\+?\d[\s().-]?){8,}|#\w|(?:^|\s)@\w/;
const MASKED = /[a-z][*#%_]+[a-z]/;

export const isSafe = (text: string): boolean => {
  const read = plain(text);
  if (ADDRESSES.test(read) || MASKED.test(read) || /\p{Extended_Pictographic}/u.test(text)) return false;
  if (UNREADABLE.test(read)) return false;
  const letters = readAsLetters(read);
  return !letters.split(/[^a-z]+/).some((word) => word && isBad(word)) && !spelledOut(letters).some((run) => isBad(run) || SPELLED.some((word) => run.includes(word)));
};
/** Whether one of the worst words stands anywhere in a run of letters, for words that were cut in pieces. */
export const hidesAWord = (run: string) => { const letters = plain(run); return ["fuck", "cunt", "nigger", "nigga", "faggot", "hitler"].some((word) => letters.includes(word)); };
