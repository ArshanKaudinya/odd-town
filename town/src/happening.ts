/** A viewer's idea once it can be played: read from whatever a model answered, with every name checked and every slip that has one sensible reading put right. */
import { COLOR_NAMES, type Color } from "../../render/src/colors.ts";
import { ACTIONS, EFFECTS, FACE_WEAR, FACINGS, HAIR, HATS, MOODS, MOTIONS, OUTFITS, READY_MADE, SHAPES, SKIES, SPECIES, thingNamed, tidied, type Character, type Piece, type Thing } from "../../render/src/story-spec.ts";
import { lengthOf, secondsOf, type Script, type Step } from "./script.ts";
import { hidesAWord, isSafe } from "./safety.ts";
import { stretchAt } from "./street.ts";

export interface Happening {
  readonly id: string; /** When it starts, in town time. */ readonly from: number;
  readonly title: string; readonly told: string; readonly whispers: readonly string[];
  readonly script: Script;
  readonly feelings: readonly { readonly who: string; readonly about: string; readonly by: number }[];
  readonly keeps: readonly Thing[]; readonly settles: readonly Character[];
  /** Where on the street, or wherever its people are. */ readonly x?: number;
}
export type Draft = Omit<Happening, "id" | "from">;

export const MOST = { cast: 4, newcomers: 2, things: 3, steps: 16, words: 14, seconds: 55, title: 32, told: 110, whispers: 3 } as const;
export const PAUSE_BETWEEN = 4;

/** Ideas for the same stretch of road never overlap. One that would start too soon waits for those before it. */
export const inLine = (ideas: readonly Happening[]): Happening[] => [...ideas].sort((a, b) => a.from - b.from || (a.id < b.id ? -1 : 1)).reduce<Happening[]>((line, idea) => {
  const last = line.findLast((one) => stretchAt(one.x ?? 0) === stretchAt(idea.x ?? 0));
  const free = last ? last.from + lengthOf(last.script.steps) + PAUSE_BETWEEN : -Infinity;
  return [...line, { ...idea, from: Math.max(idea.from, free) }];
}, []);

type Loose = Record<string, unknown>;
const record = (value: unknown): Loose => (value && typeof value === "object" && !Array.isArray(value) ? (value as Loose) : {});
const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);
const number = (value: unknown, otherwise: number) => (Number.isFinite(Number(value)) && value !== null && value !== "" ? Number(value) : otherwise);
const oneOf = <T extends string>(known: readonly T[], value: unknown, otherwise: T): T => (known.includes(value as T) ? (value as T) : otherwise);
const asId = (value: unknown) => String(value ?? "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 24);
const words = (value: unknown, most: number) => String(value ?? "").replace(/\s+/g, " ").trim().split(" ").slice(0, most).join(" ");
/** As many whole words as there is room for. */
const short = (value: unknown, most: number) => { const said = String(value ?? "").replace(/\s+/g, " ").trim(); return said.length <= most ? said : said.slice(0, most + 1).replace(/\s+\S*$/, ""); };

const pieceFrom = (value: unknown): Piece => {
  const { shape, color, width, height, depth, x, y, z, facing, tilt, text } = record(value);
  return { shape: oneOf(SHAPES, shape, "box"), color: oneOf<Color>(COLOR_NAMES, color, "grey"), width: number(width, 0.5), height: number(height, 0.5), depth: number(depth, 0.5), x: number(x, 0), y: number(y, 0), z: number(z, 0), facing: oneOf(FACINGS, facing, "up"), tilt: number(tilt, 0), text: String(text ?? "") };
};
const thingFrom = (value: unknown): Thing => {
  const { id, base, color, text, pieces } = record(value);
  const made = oneOf([...READY_MADE, "custom"], base, list(pieces).length ? "custom" : "gift");
  return { id: asId(id), base: made, color: oneOf<Color | "natural">([...COLOR_NAMES, "natural"], color, "natural"), text: String(text ?? ""), pieces: made === "custom" ? list(pieces).slice(0, 14).map(pieceFrom) : [] };
};
const newcomerFrom = (value: unknown): Character => {
  const { id, species, madeOf, skin, top, legs, hair, hairColor, hat, face, outfit, accent, height } = record(value);
  const color = (given: unknown, otherwise: Color) => oneOf<Color>(COLOR_NAMES, given, otherwise);
  return {
    id: asId(id), species: oneOf(SPECIES, species, "monster"), madeOf: asId(madeOf), skin: color(skin, "green"), top: color(top, "blue"), legs: color(legs, "navy"),
    hair: oneOf(HAIR, hair, "none"), hairColor: color(hairColor, "brown"), hat: oneOf(HATS, hat, "none"), face: oneOf(FACE_WEAR, face, "none"), outfit: oneOf(OUTFITS, outfit, "plain"), accent: color(accent, "red"), height: number(height, 1),
  };
};

export class UnplayableError extends Error {}

/** Reads a draft. `residents` are the people it may use besides those it brings. */
export const readDraft = (answer: unknown, residents: readonly string[]): Draft => {
  const { title, told, whispers, newcomers, things, cast, steps, feelings, keeps, settles } = record(answer);
  const story = tidied({
    title: "", places: [], lines: [],
    things: list(things).map(thingFrom).filter(({ id, base, pieces }) => id && (base !== "custom" || pieces.length)).slice(0, MOST.things),
    characters: list(newcomers).map(newcomerFrom).filter(({ id }) => id && !residents.includes(id)).slice(0, MOST.newcomers),
  });
  const isThing = (name: string) => thingNamed(story, name) !== undefined;
  const people = story.characters.map((one) => (one.species === "thing" && !isThing(one.madeOf) ? { ...one, species: "monster" as const, madeOf: "" } : one));
  const mentioned = [...list(cast), ...list(steps).map((step) => record(step).who)].map(asId);
  const locals = [...new Set(mentioned)].filter((who) => residents.includes(who)).slice(0, MOST.cast);
  const here = (who: string) => locals.includes(who) || people.some(({ id }) => id === who);

  let seconds = 0;
  const read = list(steps).flatMap((value): Step[] => {
    const { kind, who, text, mood, action, thing, motion, effect, level, pileOf, sky } = record(value);
    const [person, felt, name] = [asId(who), oneOf(MOODS, mood, "happy"), asId(thing)];
    switch (kind) {
      case "say": { const said = words(text, MOST.words); return here(person) && said ? [{ kind, who: person, text: said, mood: felt, ...(ACTIONS.includes(action as never) && { action: oneOf(ACTIONS, action, "talk") }) }] : []; }
      case "act": return here(person) ? [{ kind, who: person, action: oneOf(ACTIONS, action, "stand"), mood: felt }] : [];
      case "all": return [{ kind, action: oneOf(ACTIONS, action, "look-up"), mood: felt }];
      case "arrive": case "leave": return here(person) ? [{ kind, who: person }] : [];
      case "thing": return isThing(name) ? [{ kind, thing: name, motion: oneOf(MOTIONS, motion, "pop-in") }] : [];
      case "change": {
        const what = oneOf(EFFECTS, effect, "none");
        const pile = asId(pileOf);
        return here(person) && (what !== "pile" || isThing(pile)) ? [{ kind, who: person, effect: what, level: Math.round(Math.min(4, Math.max(what === "size" ? -2 : 0, number(level, 1)))), pileOf: what === "pile" ? pile : "" }] : [];
      }
      case "sky": return [{ kind, sky: oneOf(SKIES, sky, "day") }];
      default: return [];
    }
  }).slice(0, MOST.steps).filter((step) => (seconds += secondsOf(step)) <= MOST.seconds);
  if (!read.some(({ kind }) => kind !== "say") || !locals.length) throw new UnplayableError("nothing would happen on the street");

  /** Whoever comes along is seen to arrive, and whatever is used is there first. */
  const arrivals = people.filter(({ id }) => read.some((step) => "who" in step && step.who === id) && !read.some((step) => step.kind === "arrive" && step.who === id)).map(({ id }): Step => ({ kind: "arrive", who: id }));
  const used = [...new Set(read.flatMap((step) => (step.kind === "thing" ? [step.thing] : [])))].slice(0, MOST.things);
  const playable: Step[] = [...arrivals, ...read.filter((step) => step.kind !== "thing" || used.includes(step.thing))];
  const props = used.map((name) => ({ ...thingNamed(story, name)!, id: name }));
  const materials = [...people.map(({ madeOf }) => madeOf), ...playable.flatMap((step) => (step.kind === "change" ? [step.pileOf] : []))].filter((name) => name && !used.includes(name)).map((name) => ({ ...thingNamed(story, name)!, id: name }));
  const kept = list(keeps).map(asId);
  const staying = list(settles).map(asId);
  const draft: Draft = {
    title: short(title, MOST.title) || "Something happened", told: short(told, MOST.told).replace(/[.!]+$/, "") || "something happened that nobody can explain",
    whispers: list(whispers).slice(0, MOST.whispers).map((whisper) => short(whisper, 80).replace(/[.!]+$/, "")).filter(Boolean),
    script: { cast: locals, things: [...props, ...materials], newcomers: people, steps: playable },
    feelings: list(feelings).slice(0, 4).map((value) => { const { who, about, by } = record(value); return { who: asId(who), about: asId(about), by: Math.min(3, Math.max(-3, number(by, 0))) }; }).filter(({ who, about }) => here(who) && here(about) && who !== about),
    keeps: props.filter(({ id }) => kept.includes(id) && !playable.some((step) => step.kind === "thing" && step.thing === id && (step.motion === "vanish" || step.motion === "fly-away" || step.motion === "break"))).slice(0, 1),
    settles: people.filter(({ id }) => staying.includes(id)).slice(0, 1),
  };
  const spoken = [draft.title, draft.told, ...draft.whispers, ...people.map(({ id }) => id.replaceAll("-", " ")), ...[...props, ...materials].flatMap(({ id, text, pieces }) => [id.replaceAll("-", " "), text, ...pieces.map((piece) => piece.text)]), ...playable.flatMap((step) => (step.kind === "say" ? [step.text] : []))];
  /** Also read in one go, because a word can be cut in pieces. */
  const run = [spoken.join(" "), playable.flatMap((step) => (step.kind === "say" ? [step.text] : [])).join("").replace(/[^\p{L}\p{N}]/gu, ""), ...[...props, ...materials].map(({ pieces }) => pieces.map(({ text }) => text).join(""))];
  if (![...spoken, ...run].every((text) => text === run[1] ? !hidesAWord(text) : isSafe(text))) throw new UnplayableError("this is not for the street");
  return draft;
};
