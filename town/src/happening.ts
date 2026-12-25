/** A viewer's idea once it can be played: read from whatever a model answered, with every name checked and every slip that has one sensible reading put right. */
import { ACTIONS, EFFECTS, MOODS, MOTIONS, SKIES, thingNamed, type Thing } from "../drawing/vocabulary.ts";
import { FACE_WEAR, GARMENTS, HATS, isEmptyChange, readLook, readLookChange, wordsOn, type Look, type Pin } from "./look.ts";
import { readHouseChange } from "./house.ts";
import { keepsake, HOLDABLE } from "./keepsakes.ts";
import { BONDS, type Habit, type Lasting } from "./lives.ts";
import { moveNamed, readMove, type Move } from "./moves.ts";
import { placeCalled } from "./places.ts";
import { asId, firstWords, list, number, oneOf, record, shortened, thingFrom } from "./reading.ts";
import { settledThing } from "../drawing/settling.ts";
import { RESIDENTS } from "./residents.ts";
import { BURSTS, GAITS, secondsOf, WAYS, WEATHERS, type Script, type Step } from "./script.ts";
import { hidesAWord, isSafe } from "./safety.ts";
import { LOTS, plotOf } from "./street.ts";

export interface Happening {
  readonly id: string; /** When it starts, in town time. */ readonly from: number;
  readonly title: string; readonly told: string; readonly whispers: readonly string[];
  readonly script: Script;
  readonly feelings: readonly { readonly who: string; readonly about: string; readonly by: number }[];
  readonly keeps: readonly Thing[]; readonly settles: readonly Look[]; /** What it changes in the lives of its people. */ readonly leaves?: readonly Lasting[];
  /** Where on the street, or wherever its people are. */ readonly x?: number; /** One of `PLACES` or `LOTS`, if it has to be there. */ readonly where?: string;
  /** The resident whose person had the idea. */ readonly by?: string;
}
export type Draft = Omit<Happening, "id" | "from" | "x" | "by">;

export const MOST = { cast: 5, newcomers: 2, things: 4, steps: 20, words: 14, line: 100, seconds: 60, title: 32, told: 110, whispers: 3, name: 24, job: 30, moves: 4, times: 8, leaves: 4, coins: 20 } as const;

/** Somebody's house can be named by its lot, by what people call it, or by who lives there. */
const placeFrom = (value: unknown, residents: readonly string[]): string | undefined => {
  const said = asId(value).replace(/^the-/, "");
  const lot = LOTS.find(({ id, name, sign }) => [id, asId(name).replace(/^the-/, ""), asId(sign)].includes(said));
  if (lot) return lot.id;
  const keeper = RESIDENTS.find(({ id }) => id === said || said.startsWith(`${id}-`));
  if (keeper) return keeper.home;
  return residents.includes(said) || plotOf(said) ? said : undefined;
};

export class UnplayableError extends Error {}

/** Everything a draft says that could be somebody's id. */
const idsSaid = (value: unknown): string[] => (Array.isArray(value) ? value.flatMap(idsSaid) : value && typeof value === "object" ? Object.values(value).flatMap(idsSaid) : typeof value === "string" ? [asId(value), asId(value).replace(/^the-/, "")] : []);
/** A draft as text, together with the residents it means. Who else lives in town by the time it is played, or on the device that plays it, can then make no difference to it. */
export const writtenDown = (answer: unknown, residents: readonly string[]) => {
  const said = new Set(idsSaid(answer));
  return JSON.stringify({ ...record(answer), known: residents.filter((id) => said.has(id)) });
};
/** `residents` is for drafts from before they said whom they mean. */
export const readWritten = (text: string, residents: readonly string[]): Draft => {
  const answer: unknown = JSON.parse(text);
  const { known } = record(answer);
  return readDraft(answer, Array.isArray(known) ? known.map(String) : residents);
};

/** Reads a draft. `residents` are the people it may use besides those it brings. */
export const readDraft = (answer: unknown, residents: readonly string[]): Draft => {
  const { title, told, whispers, newcomers, things, cast, steps, feelings, keeps, settles, moves, leaves, where } = record(answer);
  const brought = list(things).map(thingFrom).filter(({ id, base, pieces }) => id && (base !== "custom" || pieces.length)).slice(0, MOST.things).map(settledThing);
  const inHands = new Set([...list(steps), ...list(leaves)].map((one) => asId(record(one).thing)));
  const known = [...brought, ...HOLDABLE.filter((one) => inHands.has(one) && !brought.some(({ id }) => id === one)).map(keepsake)];
  const made: Move[] = list(moves).slice(0, MOST.moves).flatMap((one) => readMove(one) ?? []);
  const isThing = (name: string) => thingNamed(known, name) !== undefined;
  const people = list(newcomers).map(readLook).filter(({ id }, i, all) => id && !residents.includes(id) && all.findIndex((one) => one.id === id) === i).slice(0, MOST.newcomers)
    .map((one) => (one.species === "thing" && !isThing(one.madeOf) ? { ...one, species: "monster" as const, madeOf: "" } : one));
  const mentioned = [...list(cast), ...list(steps).flatMap((step) => { const { who, with: other, to, on } = record(step); return [who, other, to, on]; })].map(asId);
  const locals = [...new Set(mentioned)].filter((who) => residents.includes(who)).slice(0, MOST.cast);
  const here = (who: string) => locals.includes(who) || people.some(({ id }) => id === who);
  /** Somebody can put on a thing of the scene, also when it is only named, or called a hat. */
  const withThings = (change: unknown) => {
    const { pin, hat, face, on, ...rest } = record(change);
    const named = (name: unknown) => (typeof name === "string" && isThing(asId(name)) ? { ...thingNamed(known, asId(name))!, id: asId(name) } : undefined);
    const isWorn = (kind: unknown) => typeof kind === "string" && [...HATS, ...FACE_WEAR, ...GARMENTS].includes(asId(kind) as never);
    const worn = (value: unknown, at: Pin) => { const thing = isWorn(value) ? undefined : named(value); return thing ? [{ at, thing, size: 0.6 }] : []; };
    const pinned = list(pin).map((one) => { const { thing, ...how } = record(one); const { id, base, pieces } = record(thing); const meant = named(typeof thing === "string" ? thing : base || list(pieces).length ? undefined : id); return meant ? { ...how, thing: meant } : one; });
    const dressed = list(on).map((one) => (typeof one === "string" ? one : record(one).kind));
    return { ...rest, hat, face, on, pin: [...pinned, ...worn(hat, "head"), ...worn(face, "head"), ...dressed.flatMap((one) => worn(one, "back"))] };
  };

  let seconds = 0;
  const read = list(steps).flatMap((value): Step[] => {
    const { kind, who, text, mood, action, thing, motion, effect, level, pileOf, sky, to, gait, change, name, job, place, weather, of, at, burst, move, with: other, times, on } = record(value);
    const [person, felt, named] = [asId(who), oneOf(MOODS, mood, "happy"), asId(thing)];
    switch (kind) {
      case "say": { const said = shortened(firstWords(text, MOST.words), MOST.line); return here(person) && said ? [{ kind, who: person, text: said, mood: felt, ...(ACTIONS.includes(action as never) && { action: oneOf(ACTIONS, action, "talk") }) }] : []; }
      case "act": return here(person) ? [{ kind, who: person, action: oneOf(ACTIONS, action, "stand"), mood: felt }] : [];
      case "all": return [{ kind, action: oneOf(ACTIONS, action, "look-up"), mood: felt }];
      case "perform": {
        const [how, partner] = [moveNamed(move, made), asId(other)];
        return here(person) && how ? [{ kind, who: person, move: how, times: Math.round(Math.min(MOST.times, Math.max(1, number(times, 1)))), ...(here(partner) && partner !== person && { with: partner }) }] : [];
      }
      case "hold": return here(person) && (!named || isThing(named)) ? [{ kind, who: person, thing: named }] : [];
      case "give": case "throw": { const goal = asId(to); return here(person) && isThing(named) && here(goal) && goal !== person ? [{ kind, who: person, thing: named, to: goal }] : []; }
      case "brawl": { const partner = asId(other); return here(person) && here(partner) && partner !== person ? [{ kind, who: person, with: partner }] : []; }
      case "ride": {
        const [mount, goal] = [asId(on ?? thing ?? other), asId(to)];
        return here(person) && mount !== person && (here(mount) || isThing(mount)) ? [{ kind, who: person, on: mount, to: goal !== mount && here(goal) ? goal : oneOf(WAYS, goal, "round"), gait: oneOf(GAITS, gait, "walk") }] : [];
      }
      case "arrive": case "leave": return here(person) ? [{ kind, who: person }] : [];
      case "move": { const goal = asId(to); return here(person) && goal !== person ? [{ kind, who: person, to: here(goal) || isThing(goal) ? goal : oneOf(WAYS, goal, "middle"), gait: oneOf(GAITS, gait, "walk") }] : []; }
      case "thing": return isThing(named) ? [{ kind, thing: named, motion: oneOf(MOTIONS, motion, "pop-in") }] : [];
      case "change": {
        const what = oneOf(EFFECTS, effect, "none");
        const pile = asId(pileOf);
        return here(person) && (what !== "pile" || isThing(pile)) ? [{ kind, who: person, effect: what, level: Math.round(Math.min(4, Math.max(what === "size" ? -2 : 0, number(level, 1)))), pileOf: what === "pile" ? pile : "" }] : [];
      }
      case "wear": {
        const wanted = readLookChange(withThings(change ?? value));
        const difference = wanted.species === "thing" && !isThing(wanted.madeOf ?? "") ? { ...wanted, species: undefined, madeOf: undefined } : wanted;
        return here(person) && !isEmptyChange(difference) ? [{ kind, who: person, change: difference }] : [];
      }
      case "become": { const [called, does] = [shortened(name, MOST.name), shortened(job, MOST.job)]; return here(person) && (called || does) ? [{ kind, who: person, ...(called && { name: called }), ...(does && { job: does }) }] : []; }
      case "paint": { const [house, repainting] = [placeFrom(place, residents), readHouseChange(change ?? value)]; return house && Object.keys(repainting).length ? [{ kind, place: house, change: repainting }] : []; }
      case "weather": { const falls = asId(of); const what = isThing(falls) ? "things" : oneOf(WEATHERS, weather, "clear"); return what !== "things" || isThing(falls) ? [{ kind, weather: what, of: what === "things" ? falls : "" }] : []; }
      case "burst": { const spot = asId(at ?? who ?? thing); const centre = here(spot) || isThing(spot) ? spot : locals[0]; return centre ? [{ kind, at: centre, burst: oneOf(BURSTS, burst, "stars") }] : []; }
      case "sky": return [{ kind, sky: oneOf(SKIES, sky, "day") }];
      default: return [];
    }
  }).slice(0, MOST.steps).filter((step) => (seconds += secondsOf(step)) <= MOST.seconds);
  if (!read.some(({ kind }) => kind !== "say") || !locals.length) throw new UnplayableError("nothing would happen on the street");

  /** Whoever comes along is seen to arrive, and whatever is used is there first. */
  const arrivals = people.filter(({ id }) => read.some((step) => "who" in step && step.who === id) && !read.some((step) => step.kind === "arrive" && step.who === id)).map(({ id }): Step => ({ kind: "arrive", who: id }));
  const used = [...new Set(read.flatMap((step) => (step.kind === "thing" ? [step.thing] : step.kind === "ride" && isThing(step.on) ? [step.on] : [])))].slice(0, MOST.things);
  const isBrought = (name: string, before: number) => read.slice(0, before).some((step) => (step.kind === "thing" && step.thing === name) || (step.kind === "ride" && step.on === name));
  const isShown = (name: string) => used.includes(name);
  const playable: Step[] = [...arrivals, ...read.flatMap((step, i): Step[] => {
    /** Nobody can ride a thing that is not there yet. */
    if (step.kind === "ride" && !here(step.on)) return !isShown(step.on) ? [] : isBrought(step.on, i) ? [step] : [{ kind: "thing", thing: step.on, motion: "pop-in" }, step];
    /** Nobody can go up to a thing that never comes. */
    if (step.kind === "move" && !here(step.to) && !isShown(step.to) && !WAYS.includes(step.to as never)) return [{ ...step, to: "middle" }];
    if (step.kind === "burst" && !here(step.at) && !isShown(step.at)) return locals[0] ? [{ ...step, at: locals[0] }] : [];
    return step.kind !== "thing" || isShown(step.thing) ? [step] : [];
  })];
  const lasting = list(leaves).slice(0, MOST.leaves).flatMap((value): Lasting[] => {
    const { kind, who, thing, told: habit, action, move, by, text, a, b, bond } = record(value);
    const [person, one, other] = [asId(who), asId(a ?? who), asId(b)];
    if (kind === "bond") return here(one) && here(other) && one !== other ? [{ kind, a: one, b: other, ...(BONDS.includes(bond as never) && { bond: oneOf(BONDS, bond, "friends") }) }] : [];
    if (!here(person)) return [];
    switch (kind) {
      case "holds": { const held = asId(thing); return !held ? [{ kind, who: person }] : isThing(held) ? [{ kind, who: person, thing: { ...thingNamed(known, held)!, id: held } }] : []; }
      case "habit": { const how = moveNamed(move, made); const always: Habit = { told: shortened(habit, MOST.line), ...(how ? { move: how } : { action: oneOf(ACTIONS, action, "stand") }) }; return [{ kind, who: person, ...(always.told && { habit: always }) }]; }
      case "coins": return [{ kind, who: person, by: Math.round(Math.min(MOST.coins, Math.max(-MOST.coins, number(by, 0)))) }];
      case "fact": { const known = shortened(text, MOST.line); return known ? [{ kind, who: person, text: known }] : []; }
      default: return [];
    }
  });
  const named = (names: readonly string[]) => names.map((name) => ({ ...thingNamed(known, name)!, id: name }));
  const props = named(used);
  const materials = named([...new Set([...people.map(({ madeOf }) => madeOf), ...playable.flatMap((step) => (step.kind === "change" ? [step.pileOf] : step.kind === "weather" ? [step.of] : step.kind === "wear" ? [step.change.madeOf ?? ""] : step.kind === "hold" || step.kind === "give" || step.kind === "throw" ? [step.thing] : [])), ...lasting.flatMap((one) => (one.kind === "holds" && one.thing ? [one.thing.id] : []))])].filter((name) => name && !used.includes(name)));
  const kept = list(keeps).map(asId);
  const staying = list(settles).map(asId);
  const isGone = (id: string) => { const last = playable.findLast((step) => step.kind === "thing" && step.thing === id); return last?.kind === "thing" && ["vanish", "fly-away", "break", "shrink"].includes(last.motion); };
  const said = asId(where).replace(/^the-/, "");
  const setting = placeCalled(said)?.id ?? LOTS.find(({ id }) => id === said)?.id;
  const draft: Draft = {
    title: shortened(title, MOST.title).replace(/[\s,;:&-]+$/, "") || "Something happened", told: shortened(told, MOST.told).replace(/[.!]+$/, "") || "something happened that nobody can explain",
    whispers: list(whispers).slice(0, MOST.whispers).map((whisper) => shortened(whisper, 80).replace(/[.!]+$/, "")).filter(Boolean),
    script: { cast: locals, things: [...props, ...materials], newcomers: people, steps: playable },
    feelings: list(feelings).slice(0, 4).map((value) => { const { who, about, by } = record(value); return { who: asId(who), about: asId(about), by: Math.min(3, Math.max(-3, number(by, 0))) }; }).filter(({ who, about }) => here(who) && here(about) && who !== about),
    keeps: props.filter(({ id }) => kept.includes(id) && !isGone(id)).slice(0, 2),
    settles: people.filter(({ id }) => staying.includes(id)).slice(0, 1), ...(lasting.length && { leaves: lasting }), ...(setting && { where: setting }),
  };
  const lines = playable.flatMap((step) => (step.kind === "say" ? [step.text] : []));
  const everything = [...props, ...materials];
  const written = [
    draft.title, draft.told, ...draft.whispers, ...people.flatMap(({ id, trinkets }) => [id.replaceAll("-", " "), ...wordsOn(trinkets)]), ...everything.flatMap(({ id, text, pieces }) => [id.replaceAll("-", " "), text, ...pieces.map((piece) => piece.text)]),
    ...lasting.flatMap((one) => (one.kind === "habit" ? [one.habit?.told ?? ""] : one.kind === "fact" ? [one.text] : [])),
    ...playable.flatMap((step) => (step.kind === "wear" ? wordsOn(step.change.pin) : step.kind === "become" ? [step.name ?? "", step.job ?? ""] : step.kind === "paint" ? [step.change.sign ?? ""] : [])),
  ];
  /** Also read in one go, because a word can be cut in pieces. */
  const cutUp = lines.join("").replace(/[^\p{L}\p{N}]/gu, "");
  const run = [[...written, ...lines].join(" "), ...everything.map(({ pieces }) => pieces.map(({ text }) => text).join(""))];
  if (hidesAWord(cutUp) || ![...written, ...lines, ...run].every(isSafe)) throw new UnplayableError("this is not for the street");
  return draft;
};
