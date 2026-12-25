/** Whatever is pressed in town gives something back at once: leaves, a spark, a voice from behind the door. It stays with whoever pressed, so the server never hears of it. */
import { chanceFor } from "../src/chance.ts";
import { RESIDENTS } from "../src/residents.ts";
import { readingSeconds } from "../src/script.ts";
import { lastsFor, type Effect3 } from "./effects.ts";
import type { Bubble } from "./labels.ts";
import type { Touchable } from "./touch.ts";

export const POKE_SOUNDS = ["rustle", "acorn", "chirp", "tink", "knock", "snore", "clonk", "bicycle", "sniff", "clock"] as const;
export type PokeSound = (typeof POKE_SOUNDS)[number];
/** Things that come out of a tree. `critters.ts` draws them. `at` is where the tree stands. */
export interface Flight { readonly what: "leaves" | "acorn" | "bird"; readonly at: Effect3["at"]; /** Seconds. */ readonly since: number }
export const FLIGHT_LASTS: Readonly<Record<Flight["what"], number>> = { leaves: 1.9, acorn: 2.4, bird: 2.6 };
/** What a poke gives, at the moment it is given. */
export interface Poke { readonly effects: readonly Effect3[]; readonly flights: readonly Flight[]; readonly sound: PokeSound; readonly says?: { readonly name: string; readonly text: string; readonly at: Effect3["at"] } }
export interface Poked {
  readonly kind: Touchable["kind"]; /** Whose house, or which tree. What stands about begins with what it is: `lamp-0-2`, `flowers-3`, `cart-pies`. */ readonly id: string; readonly name?: string;
  readonly at: Effect3["at"]; /** Counted from 1. */ readonly nth: number; /** By the town's clock, from 0 to 24. */ readonly hour: number;
}

/** One after another, so that nobody hears the same twice in a row. Every house and tree starts somewhere else. */
const inTurn = <T>(all: readonly T[], id: string, nth: number): T => all[(Math.floor(chanceFor("poke", id).roll() * all.length) + nth) % all.length]!;
const isEvery = (nth: number, often: number) => nth % often === 0;

const BY_DAY = ["Nobody is in.", "Who is it?", "We gave at the office.", "Mind the paint.", "It is open. No, it is not.", "Is that the post?", "Just a minute. Or ten.", "We already have one."] as const;
const IN_THE_EVENING = ["We are having soup.", "At this hour?", "Is it about the noise? What noise?", "If you are the wind, stop it."] as const;
const AT_HOME: Readonly<Record<string, readonly string[]>> = {
  odile: ["Do not slam. There is dough rising.", "The buns are asleep."], gus: ["You are standing eleven centimetres too close."], mayor: ["The mayor is busy being mayor.", "Is it about the statue?"], nell: ["No comment. Wait, that is my line."],
  dot: ["One coin to knock.", "Knocking twice is extra."], agnes: ["I knew it was you.", "You are early. I am earlier."], kevin: ["Kevin is in. Kevin is not a robot."], bertrand: ["Close the door. You are letting the cold out."],
  stoop: ["Did you bring the sandwich?", "Hands where I can sniff them."], ivo: ["Is it raining? Then no."], tobias: ["Post? For me?"], lorna: ["Greetings. I mean, hello.", "I am an ordinary neighbour in here."],
};
/** For those who do not give up. */
const TRIES: Readonly<Record<number, string>> = { 5: "Do I know you?", 7: "Seven times. We are counting.", 10: "Come in, then. Oh. That was the wall." };
const BED = { wakes: 7, sleeps: 23 } as const;
const isAsleep = (who: string, hour: number) => { const { wakes, sleeps } = RESIDENTS.find(({ id }) => id === who) ?? BED; return (hour < wakes && hour + 24 >= sleeps) || hour >= sleeps; };

type Answer = Omit<Poke, "says" | "flights"> & { readonly flights?: Poke["flights"]; readonly says?: string; /** How high up it is said. */ readonly from?: number };
type Answers = (poked: Poked, give: (burst: Effect3["burst"], up: number, more?: Partial<Pick<Effect3, "size">> & { readonly out?: number }) => Effect3) => Answer;
const house: Answers = ({ id, nth, hour }, give) => {
  if (isAsleep(id, hour)) return { effects: [give("zzz", 2.6, { size: 1.5, out: 2.4 })], sound: "snore", says: isEvery(nth, 4) ? "Five more minutes." : undefined, from: 2.9 };
  const lines = hour >= 18 ? IN_THE_EVENING : BY_DAY;
  return { effects: [give("dust", 0.5, { size: 1.6, out: 2.3 })], sound: "knock", says: TRIES[nth] ?? inTurn([...(AT_HOME[id] ?? []), ...lines], id, nth), from: 2.7 };
};
const tree: Answers = ({ at, nth, hour }, give) => {
  const flights: Flight[] = [{ what: "leaves", at, since: 0 }];
  const isNight = hour < 6 || hour >= 20;
  if (isEvery(nth, 7)) return { effects: [give("stars", 3.2, { size: 0.6, out: 1 })], flights, sound: "rustle", says: "That tickles.", from: 3.6 };
  if (isEvery(nth, 3)) return isNight ? { effects: [give("zzz", 3.2, { out: 1 })], flights, sound: "chirp", says: "Shh. We have just got the small ones to sleep.", from: 3.6 } : { effects: [], flights: [...flights, { what: "bird", at, since: 0 }], sound: "chirp" };
  if (isEvery(nth, 5)) return { effects: [give("dust", 0.1, { out: 1.3 })], flights: [...flights, { what: "acorn", at, since: 0 }], sound: "acorn" };
  return { effects: [], flights, sound: "rustle" };
};
/** What stands about, by what its id begins with. */
const THINGS: Readonly<Record<string, Answers>> = {
  lamp: ({ nth }, give) => ({ effects: [give("sparks", 3, { size: 0.42, out: 0.6 }), ...(isEvery(nth, 5) ? [give("twinkle", 3, { size: 1.4, out: 0.6 })] : [])], sound: "tink", says: isEvery(nth, 5) ? "I am on a break until dark." : undefined, from: 3.5 }),
  flowers: ({ id, nth }, give) => ({ effects: [give("twinkle", 0.4, { size: 0.9 }), ...(isEvery(nth, 3) ? [give("hearts", 0.4, { size: 0.6 })] : [])], sound: "sniff", says: isEvery(nth, 4) ? inTurn(["One of us is plastic.", "Smell the yellow one.", "The bee was here first."], id, nth) : undefined, from: 1 }),
  cart: ({ id, nth }, give) => ({ effects: [give("dust", 0.1, { size: 1.2, out: 0.7 }), give("notes", 2.2, { size: 0.7 })], sound: "tink", says: isEvery(nth, 3) ? inTurn(["Back in a minute, says the sign.", "Please do not feed the cart."], id, nth) : undefined, from: 2.6 }),
  barrel: (_poked, give) => ({ effects: [give("impact", 0.5, { size: 0.5, out: 0.3 })], sound: "clonk" }),
  bicycle: ({ nth }, give) => ({ effects: [give("notes", 1, { size: 0.6 })], sound: "bicycle", says: isEvery(nth, 4) ? "I am resting. I am two-tyred." : undefined, from: 1.4 }),
  clock: ({ nth }, give) => ({ effects: [give("notes", 4.5, { size: 1.2, out: 1.8 })], sound: "clock", says: isEvery(nth, 3) ? "It is now. It is always now." : undefined, from: 5 }),
};
const anything: Answers = (_poked, give) => ({ effects: [give("dust", 0.2, { out: 0.4 })], sound: "clonk" });
const answersFor = ({ kind, id }: Pick<Poked, "kind" | "id">): Answers | undefined => (kind === "house" ? house : kind === "tree" ? tree : kind === "prop" ? THINGS[id.split("-")[0]!] ?? anything : undefined);

/** What a thing gives back the nth time it is poked. People, places and those who pass by have more to offer than that, so it is nothing for them. */
export const pokeOf = (poked: Poked): Poke | undefined => {
  const { kind, id, name = "", nth, at: [x, y, z] } = poked;
  const answer = answersFor(poked)?.(poked, (burst, up, { size = 1, out = 0 } = {}) => ({ key: `poke-${id}-${nth}-${burst}`, burst, at: [x, y + up, z + out], since: 0, size }));
  if (!answer) return undefined;
  const { effects, flights = [], sound, says, from = 1 } = answer;
  return { effects, flights, sound, ...(says && { says: { name, text: says, at: [x, y + from, z + (kind === "house" ? 2.3 : 0.6)] as const } }) };
};

/** So many at once are plenty. */
const MOST_AT_ONCE = 8;
/** Remembers how often each thing was poked, and hands out what is still going on. `now` is in seconds, by any clock that never stops. */
export const createPokes = ({ still = false }: { readonly still?: boolean } = {}) => {
  const counts = new Map<string, number>();
  let running: readonly { readonly poke: Poke; readonly began: number; readonly until: number; readonly id: string }[] = [];
  return {
    /** Answers with what comes of it, or with nothing if that is not a thing to poke. */
    poke: ({ kind, id, name, root: { position: { x, z } } }: Pick<Touchable, "kind" | "id" | "name" | "root">, hour: number, now: number): Poke | undefined => {
      const which = `${kind} ${id}`;
      const nth = (counts.get(which) ?? 0) + 1;
      const given = pokeOf({ kind, id, name, at: [x, 0, z], nth, hour });
      if (!given) return undefined;
      counts.set(which, nth);
      const poke = still ? { ...given, flights: [] } : given;
      const lasts = Math.max(...poke.effects.map(({ burst }) => lastsFor(burst)), ...poke.flights.map(({ what }) => FLIGHT_LASTS[what]), poke.says ? readingSeconds(poke.says.text) : 0);
      /** Whoever is asked again stops talking first. */
      running = [...running.map((one) => (one.id === which ? { ...one, poke: { ...one.poke, says: undefined } } : one)), { poke, began: now, until: now + lasts, id: which }].slice(-MOST_AT_ONCE);
      return poke;
    },
    /** What goes on just now, for `effects.show`, `critters.update` and `labels.show`. */
    current: (now: number): { readonly effects: readonly Effect3[]; readonly flights: readonly Flight[]; readonly bubbles: readonly Bubble[] } => {
      if (running.some(({ until }) => until <= now)) running = running.filter(({ until }) => until > now);
      if (!running.length) return NOTHING;
      const aged = <T extends { readonly since: number }>(all: readonly T[], began: number, lasts: (one: T) => number) => all.map((one) => ({ ...one, since: now - began })).filter((one) => one.since < lasts(one));
      return {
        effects: running.flatMap(({ poke, began }) => aged(poke.effects, began, ({ burst }) => lastsFor(burst))),
        flights: running.flatMap(({ poke, began }) => aged(poke.flights, began, ({ what }) => FLIGHT_LASTS[what])),
        bubbles: running.flatMap(({ poke: { says }, began, id }): Bubble[] => (says && now - began < readingSeconds(says.text) ? [{ who: `poke ${id}`, ...says }] : [])),
      };
    },
  };
};
const NOTHING = { effects: [], flights: [], bubbles: [] } as const;
