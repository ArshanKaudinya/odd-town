/** The last gate before anything a stranger wrote, or a model wrote for them, can reach the street. It errs on the side of no. */

/** Stems are matched at the start of a word, after look-alike characters have been read as letters. */
const STEMS = [
  "sex", "porn", "nude", "naked", "nsfw", "penis", "vagina", "boob", "breast", "genital", "orgasm", "erotic", "fetish", "horny", "blowjob", "masturbat", "rape", "rapist", "molest", "incest", "pedo", "paedo", "grooming",
  "fuck", "shit", "bitch", "cunt", "whore", "slut", "bastard", "wank", "dickhead", "asshole", "arsehole",
  "suicid", "selfharm", "anorexi", "bulimi", "overdos", "cocaine", "heroin", "meth", "fentanyl", "ketamine",
  "murder", "massacre", "behead", "decapitat", "tortur", "genocid", "holocaust", "lynch", "execut", "stab", "gore", "dismember", "slaughter",
  "terroris", "jihad", "isis", "nazi", "hitler", "swastika", "kkk", "bomb", "grenade", "shooter", "shooting", "gun", "rifle", "pistol", "explosive",
  "trump", "biden", "putin", "modi", "netanyahu", "zelensky", "obama", "musk", "epstein", "kardashian",
  "jesus", "allah", "muhammad", "mohammed", "quran", "bible", "hindu", "muslim", "islam", "jewish", "christian", "israel", "palestin", "gaza", "abortion",
  "negro", "nigg", "fagg", "tranny", "retard", "spastic", "chink", "kike", "paki", "gypsy",
] as const;
/** Harmless words that begin like one of the above. */
const HARMLESS = new Set(["method", "methods", "metal", "stable", "stables", "gunge", "execution-free", "executive", "sextet", "gorecki", "modify", "modified", "modifies", "bombastic", "modish", "musket", "musketeer", "musketeers", "methane", "stabilise", "stabilize", "breaststroke"]);
const LOOKALIKES: Record<string, string> = { "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t", "@": "a", $: "s", "!": "i" };

const plain = (text: string) => text.normalize("NFKD").replace(/[\u0300-\u036f\u200b-\u200f\u2060\ufeff]/g, "").toLowerCase();
const readAsLetters = (text: string) => text.replace(/[013457@$!]/g, (sign) => LOOKALIKES[sign]!);
const isBad = (word: string) => !HARMLESS.has(word) && STEMS.some((stem) => word.startsWith(stem));
/** Letters set apart to get past a filter, as in "b o m b". */
const spelledOut = (text: string) => [...text.matchAll(/(?:\b[a-z][\s.\-_*]+){2,}[a-z]\b/g)].map(([run]) => run.replace(/[^a-z]/g, ""));

const ADDRESSES = /https?:|www\.|\b[\w.-]+@[\w.-]+\.\w|\b\w+\.(?:com|net|org|io|gg|tv|co|in|me)\b|(?:\+?\d[\s().-]?){7,}|#\w|@\w/;

export const isSafe = (text: string): boolean => {
  const read = plain(text);
  if (ADDRESSES.test(read)) return false;
  if (/[^\p{Script=Latin}\p{Script=Common}\p{Script=Inherited}]/u.test(text)) return false;
  const letters = readAsLetters(read);
  return ![...letters.split(/[^a-z]+/), ...spelledOut(letters)].some((word) => word && isBad(word));
};
