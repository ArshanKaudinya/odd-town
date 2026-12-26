/** Finds the answers to a question, however it is put. Everything happens in the browser, at every letter. */
import type { Neighbour } from "../town-words.ts";
import { ARTICLES } from "./articles/index.ts";
import { DEED_FACTS, FIND_FACTS, JOB_FACTS, PLACE_FACTS, RESIDENT_FACTS } from "./data.ts";
import type { Answer, Press } from "./guide.ts";
import { isGlue, kinOf, mistakesIn, stemsIn } from "./words.ts";

interface Source {
  readonly answer: Answer; /** Every way to ask for it, the question itself included. */ readonly asks: readonly string[];
  /** What was written for it goes before what follows from the data. */ readonly worth: number;
  /** Whom it is about. */ readonly person?: string; /** A deed that takes somebody else. */ readonly isWithSomebody?: boolean;
  /** A find, and whether this is how it reads once it is found. */ readonly find?: { readonly id: string; readonly isFound: boolean };
}
interface Entry extends Source { readonly phrases: readonly (readonly string[])[]; readonly weights: ReadonlyMap<string, number> }

const [OF_PLACES, OF_DEEDS, OF_FINDS] = [0.95, 0.9, 0.8];
/** A word that is only in the answer says less than one people ask with. */
const IN_ANSWER = 0.4;
const NAMES: ReadonlySet<string> = new Set(RESIDENT_FACTS.flatMap(({ resident }) => stemsIn(resident.name)));
/** Names are looked for apart, so "can I fight Kevin" is about fighting. */
const nameless = (stems: readonly string[]) => stems.filter((stem) => !NAMES.has(stem));

const SOURCES: readonly Source[] = [
  ...ARTICLES.map((one): Source => ({ answer: one, asks: [one.question, ...one.asks], worth: 1 })),
  ...DEED_FACTS.map(({ deed, fact }): Source => ({ answer: fact, asks: fact.asks, worth: OF_DEEDS, isWithSomebody: deed.needs === "somebody" })),
  ...JOB_FACTS.map((fact): Source => ({ answer: fact, asks: fact.asks, worth: 1 })),
  ...PLACE_FACTS.map((fact): Source => ({ answer: fact, asks: fact.asks, worth: OF_PLACES })),
  ...RESIDENT_FACTS.map(({ resident, fact }): Source => ({ answer: fact, asks: fact.asks, worth: 1, person: resident.id })),
  ...FIND_FACTS.flatMap(({ id, hidden, found }): Source[] => [{ answer: hidden, asks: hidden.asks, worth: OF_FINDS, find: { id, isFound: false } }, { answer: found, asks: found.asks, worth: OF_FINDS, find: { id, isFound: true } }]),
];
const entryOf = (source: Source): Entry => {
  const phrases = source.asks.map((ask) => nameless(stemsIn(ask))).filter(({ length }) => length);
  const weights = new Map(nameless(stemsIn(source.answer.answer)).map((stem) => [stem, IN_ANSWER]));
  for (const stem of phrases.flat()) weights.set(stem, 1);
  return { ...source, phrases, weights };
};
const ENTRIES = SOURCES.map(entryOf);

const KNOWN: ReadonlyMap<string, number> = ENTRIES.reduce((all, { weights }) => { for (const stem of weights.keys()) all.set(stem, (all.get(stem) ?? 0) + 1); return all; }, new Map<string, number>());
const GLUE_SAYS = 0.15;
/** How much a word says: the fewer answers have it, the more. */
const saysOf = (stem: string) => Math.log(1 + ENTRIES.length / (KNOWN.get(stem) ?? 1)) * (isGlue(stem) ? GLUE_SAYS : 1);
const SAYS: ReadonlyMap<string, number> = new Map([...KNOWN.keys()].map((stem) => [stem, saysOf(stem)]));
/** For a word that nobody has written anything with. */
const UNKNOWN_SAYS = 4;

/** A typed word: which known words it may stand for, and how surely. */
interface Meant { readonly says: number; readonly by: ReadonlyMap<string, number> }
const [KIN, BEGUN, ONE_WRONG, TWO_WRONG] = [0.75, 0.85, 0.75, 0.55];
const [LONG_ENOUGH_FOR_TWO, LONG_ENOUGH_FOR_ONE, LONG_ENOUGH_TO_BEGIN] = [7, 4, 2];
/** Hardly anybody gets the first letter wrong. */
const OTHERWISE_BEGUN = 0.7;
const hasSameLetters = (a: string, b: string) => [...a].sort().join() === [...b].sort().join();
/** In a short word, only letters that changed places or are missing count: "hwo" is "how", but "cat" is not "bat". */
const misspelt = (stem: string): Map<string, number> => {
  const most = stem.length >= LONG_ENOUGH_FOR_TWO ? 2 : 1;
  const isLikely = (known: string) => stem.length >= LONG_ENOUGH_FOR_ONE || hasSameLetters(stem, known) || (known.length > stem.length && known[0] === stem[0]);
  const close = [...KNOWN.keys()].map((known) => ({ known, wrong: mistakesIn(stem, known, most) })).filter(({ known, wrong }) => wrong <= most && isLikely(known));
  const least = Math.min(...close.map(({ wrong }) => wrong));
  return new Map(close.filter(({ wrong }) => wrong === least).map(({ known }) => [known, (least > 1 ? TWO_WRONG : ONE_WRONG) * (known[0] === stem[0] ? 1 : OTHERWISE_BEGUN)]));
};
const meantBy = (stem: string, isBeingTyped: boolean): Meant => {
  const by = new Map<string, number>();
  const add = (known: string, sure: number) => { if (KNOWN.has(known) && sure > (by.get(known) ?? 0)) by.set(known, sure); };
  const begun = (sure: number) => { if (stem.length >= LONG_ENOUGH_TO_BEGIN) for (const known of KNOWN.keys()) if (known.startsWith(stem)) add(known, sure); };
  add(stem, 1);
  const isKnown = by.size > 0;
  if (isBeingTyped) begun(isKnown ? KIN * BEGUN : BEGUN);
  for (const kin of kinOf(stem)) add(kin, KIN);
  if (!by.size) for (const [known, sure] of misspelt(stem)) { add(known, sure); for (const kin of kinOf(known)) add(kin, sure * KIN); }
  if (!by.size) begun(ONE_WRONG);
  if (isKnown) return { by, says: SAYS.get(stem)! };
  const [best] = [...by].sort(([a, sure], [b, other]) => other - sure || KNOWN.get(b)! - KNOWN.get(a)!);
  return { by, says: best ? SAYS.get(best[0])! : UNKNOWN_SAYS };
};

const sum = (all: readonly number[]) => all.reduce((total, one) => total + one, 0);
const [BY_PHRASE, BY_WORDS] = [0.6, 0.4];
/** From 0 to 1: how well one way of asking fits what was typed, and how much of what was typed the whole answer knows about. */
const fitOf = ({ phrases, weights }: Entry, asked: readonly Meant[], all: number): number => {
  const inWords = sum(asked.map(({ says, by }) => says * Math.max(0, ...[...by].map(([known, sure]) => sure * (weights.get(known) ?? 0))))) / all;
  if (!inWords) return 0;
  const inPhrase = (phrase: readonly string[]) => {
    const found = asked.map(({ says, by }) => says * Math.max(0, ...phrase.map((stem) => by.get(stem) ?? 0)));
    const isHit = (stem: string) => asked.some(({ by }) => by.has(stem));
    const [recall, precision] = [sum(found) / all, sum(phrase.filter(isHit).map((stem) => SAYS.get(stem)!)) / sum(phrase.map((stem) => SAYS.get(stem)!))];
    return recall + precision ? (2 * recall * precision) / (recall + precision) : 0;
  };
  return BY_PHRASE * Math.max(...phrases.map(inPhrase)) + BY_WORDS * inWords;
};

/** Everybody somebody may be asking about, by the names people use for them. */
const TITLES = new Set(["officer"]);
const namedIn = (stems: readonly string[], people: readonly Neighbour[], isBeingTyped: boolean): { readonly who: Neighbour; readonly parts: readonly string[] } | undefined => {
  const last = stems.at(-1);
  const partsOf = ({ name }: Neighbour) => stemsIn(name).filter((part) => !TITLES.has(part));
  const titles = stems.filter((stem) => TITLES.has(stem));
  const said = (part: string) => stems.find((stem) => stem === part || (isBeingTyped && stem === last && stem.length > 2 && !KNOWN.has(stem) && part.startsWith(stem)) || (stem.length > LONG_ENOUGH_FOR_ONE && !KNOWN.has(stem) && mistakesIn(stem, part, 1) <= 1));
  const named = people.map((who) => ({ who, parts: partsOf(who).flatMap((part) => said(part) ?? []) })).filter(({ who, parts }) => parts.length > 0 && (parts.length === partsOf(who).length || !KNOWN.has(parts[0]!) || NAMES.has(parts[0]!)));
  const [best] = named.sort((a, b) => b.parts.length - a.parts.length);
  return best && { who: best.who, parts: [...titles, ...best.parts] };
};
const NAME_SAYS = 5;
/** Whoever names somebody probably wants something from them. */
const WITH_THEM = 1.05;
const withPerson = (answer: Answer, other: Neighbour): Answer => ({ ...answer, presses: answer.presses.map((one): Press => (one.kind === "deed" && WITH_SOMEBODY.has(one.id) ? { ...one, other } : one)) });
const WITH_SOMEBODY: ReadonlySet<string> = new Set(DEED_FACTS.flatMap(({ deed }) => (deed.needs === "somebody" ? [deed.id] : [])));

export interface Found { readonly answers: readonly Answer[]; /** Nothing really fits, so these are only the closest. */ readonly isGuess: boolean }
const [MOST_FOUND, FITS, AS_GOOD_AS] = [8, 0.45, 0.5];
/** Something for whoever we do not understand. */
const FOR_THE_LOST = ["what-can-i-do", "first-steps", "contact"];
const CLOSE_ENOUGH = 3;
const guesses = (close: readonly Answer[] = []): Found => ({ isGuess: true, answers: [...new Set([...close.slice(0, CLOSE_ENOUGH), ...ARTICLES.filter(({ id }) => FOR_THE_LOST.includes(id))])] });

/** `found` has the ids of what is in one's book, because the rest of it is not given away. `people` is everybody who can be asked about by name. */
export const searchGuide = (text: string, { found = new Set(), people = RESIDENT_FACTS.map(({ resident }) => resident) }: { readonly found?: ReadonlySet<string>; readonly people?: readonly Neighbour[] } = {}): Found => {
  const stems = stemsIn(text);
  if (!stems.length) return guesses();
  const isBeingTyped = /[\p{L}\p{N}]$/u.test(text);
  const named = namedIn(stems, people, isBeingTyped);
  const rest = stems.filter((stem) => !named?.parts.includes(stem));
  const asked = rest.map((stem, i) => meantBy(stem, isBeingTyped && i === rest.length - 1 && stem === stems.at(-1)));
  const all = sum(asked.map(({ says }) => says));
  const scored = ENTRIES.flatMap((entry) => {
    const { find, person, isWithSomebody, worth } = entry;
    if (find && find.isFound !== found.has(find.id)) return [];
    const fit = asked.length ? fitOf(entry, asked, all) : 0;
    const isThem = person !== undefined && person === named?.who.id;
    const score = isThem ? (NAME_SAYS + fit * all) / (NAME_SAYS + all) : person !== undefined && named ? 0 : fit * (named && isWithSomebody ? WITH_THEM : worth);
    return score > 0 ? [{ entry, score }] : [];
  }).sort((a, b) => b.score - a.score);
  const best = scored[0]?.score ?? 0;
  if (!best) return guesses();
  const answers = scored.filter(({ score }) => score >= best * AS_GOOD_AS).slice(0, MOST_FOUND).map(({ entry: { answer } }) => (named ? withPerson(answer, named.who) : answer));
  return best < FITS ? guesses(answers) : { answers, isGuess: false };
};
