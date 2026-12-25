/** What everybody in and around a scene does about each of its steps: what they were told to do, and how they take what the others do. */
import { noise } from "../../render/src/geometry.ts";
import type { Action, Mood, Motion } from "../../render/src/story-spec.ts";
import { moveOf } from "../src/movements.ts";
import type { MoveName } from "../src/moves.ts";
import { GETS_THERE, MOUNTS, type Burst, type Cue, type Weather } from "../src/script.ts";
import { LANDS_AFTER } from "./blocking.ts";
import { blowsIn, HANDS_OVER, HITS, isCaught } from "./performing.ts";

/** Something somebody does from a moment on, until their next one. */
export interface Beat { readonly from: number; readonly action: Action; readonly mood: Mood; /** Their mouth moves until then. */ readonly speaksUntil?: number; /** Which side it is done towards. */ readonly side: -1 | 1 }
export type Sight = { readonly kind: "person" | "thing"; readonly id: string } | { readonly kind: "house"; readonly place: string } | { readonly kind: "sky" } | { readonly kind: "front" };
export interface Part {
  readonly beats: readonly Beat[];
  /** What they look at from each moment on. */ readonly sights: readonly { readonly from: number; readonly at: Sight }[];
  readonly starts: readonly { readonly from: number; readonly strength: number }[];
  readonly nods: readonly number[];
  /** When they change clothes. */ readonly whirls: readonly number[];
}
/** "audience" is whoever happens to be near. */
export type Standing = "cast" | "audience";

const TALKS: Record<Mood, readonly Action[]> = {
  happy: ["talk", "present", "talk"], calm: ["talk", "shrug", "talk"], delighted: ["talk", "present", "clap"], proud: ["present", "talk"], sly: ["whisper", "talk"], shocked: ["talk", "point"],
  worried: ["talk", "shrug"], scared: ["talk"], sad: ["talk", "sulk"], angry: ["talk", "point", "talk"], tired: ["talk", "shrug"],
};
type Take = readonly [action: Action, mood: Mood];
/** How a listener looks while somebody says something in a mood. */
const HEARD: Record<Mood, readonly Take[]> = {
  happy: [["stand", "happy"], ["nod", "happy"]], calm: [["stand", "calm"], ["stand", "happy"]], delighted: [["stand", "delighted"], ["laugh", "delighted"], ["stand", "happy"]], proud: [["stand", "calm"], ["stand", "sly"], ["nod", "happy"]],
  sly: [["stand", "worried"], ["think", "calm"]], shocked: [["stand", "shocked"], ["stand", "worried"]], worried: [["stand", "worried"], ["stand", "calm"]], scared: [["stand", "worried"], ["stand", "shocked"]],
  sad: [["stand", "sad"], ["stand", "worried"]], angry: [["stand", "worried"], ["stand", "shocked"], ["refuse", "angry"]], tired: [["stand", "calm"], ["stand", "tired"]],
};
const SEEN: Partial<Record<Action, readonly Take[]>> = {
  dance: [["clap", "delighted"], ["dance", "delighted"], ["laugh", "delighted"]], cheer: [["clap", "happy"], ["stand", "delighted"]], "fall-over": [["stand", "shocked"], ["laugh", "delighted"], ["stand", "worried"]], cry: [["stand", "sad"], ["stand", "worried"]],
  panic: [["stand", "worried"], ["stand", "shocked"]], laugh: [["laugh", "happy"], ["stand", "happy"]], sleep: [["stand", "calm"], ["whisper", "sly"]], jump: [["stand", "delighted"], ["stand", "shocked"]], swim: [["stand", "shocked"], ["think", "calm"]], wave: [["wave", "happy"], ["stand", "happy"]], refuse: [["stand", "sad"], ["shrug", "calm"]],
};
const STRUCK: Partial<Record<Motion, readonly Take[]>> = {
  "pop-in": [["stand", "shocked"], ["stand", "delighted"]], "drop-in": [["stand", "shocked"], ["look-up", "worried"], ["stand", "shocked"]], "slide-in": [["stand", "happy"], ["stand", "worried"]], "tip-over": [["stand", "shocked"], ["panic", "worried"]], "fall-off": [["stand", "shocked"]],
  break: [["panic", "shocked"], ["stand", "shocked"], ["stand", "sad"]], vanish: [["shrug", "worried"], ["stand", "shocked"]], grow: [["look-up", "shocked"], ["stand", "scared"]], shrink: [["look-down", "shocked"], ["laugh", "delighted"]], "fly-away": [["look-up", "shocked"], ["wave", "sad"]], spin: [["stand", "delighted"], ["clap", "happy"]], bounce: [["laugh", "delighted"], ["stand", "happy"]], shake: [["stand", "worried"], ["shiver", "scared"]],
};
const SPARKED: Record<Burst, readonly Take[]> = {
  hearts: [["stand", "happy"], ["clap", "delighted"]], stars: [["stand", "delighted"], ["clap", "happy"]], confetti: [["cheer", "delighted"], ["clap", "delighted"], ["dance", "delighted"]], fireworks: [["cheer", "delighted"], ["look-up", "delighted"], ["clap", "delighted"]], notes: [["dance", "delighted"], ["clap", "happy"]], money: [["cheer", "delighted"], ["stand", "shocked"]],
  smoke: [["stand", "worried"], ["stand", "shocked"]], sparks: [["stand", "shocked"], ["stand", "worried"]], splash: [["shiver", "shocked"], ["laugh", "delighted"]], poof: [["stand", "shocked"], ["stand", "worried"]], question: [["think", "worried"], ["shrug", "calm"]], exclamation: [["stand", "shocked"]], anger: [["stand", "worried"]], zzz: [["stand", "tired"], ["stand", "calm"]],
};
type Kind = "fight" | "dance" | "stunt" | "tender" | "mishap" | "odd";
const KINDS: Partial<Record<MoveName, Kind>> = {
  punch: "fight", uppercut: "fight", kick: "fight", "reel-back": "fight", "arm-wrestle": "stunt", stomp: "mishap", tantrum: "mishap", faint: "mishap", sneeze: "mishap", zombie: "odd", tiptoe: "odd", yoga: "odd", facepalm: "odd", moonwalk: "stunt",
  karate: "stunt", backflip: "stunt", cartwheel: "stunt", handstand: "stunt", breakdance: "stunt", juggle: "stunt", bounce: "stunt", "push-up": "stunt", "star-jump": "stunt", flex: "stunt",
  spin: "dance", twist: "dance", "robot-dance": "dance", headbang: "dance", "air-guitar": "dance", "chicken-dance": "dance", worm: "dance", catwalk: "dance", conga: "dance", waltz: "dance", sing: "dance", strum: "dance", drum: "dance", conduct: "dance",
  hug: "tender", "high-five": "tender", handshake: "tender", kneel: "tender", accept: "tender", "blow-kiss": "tender", bow: "tender", pat: "tender", toast: "tender", swoon: "tender",
};
const kindOf = (id: string) => (Object.hasOwn(KINDS, id) ? KINDS[id as MoveName] : undefined);
const DONE: Record<Kind, readonly Take[]> = {
  fight: [["stand", "shocked"], ["panic", "worried"], ["stand", "worried"], ["cheer", "delighted"]], dance: [["clap", "delighted"], ["dance", "delighted"], ["laugh", "delighted"], ["clap", "happy"]], stunt: [["clap", "delighted"], ["cheer", "delighted"], ["stand", "shocked"], ["point", "shocked"]],
  tender: [["clap", "happy"], ["stand", "delighted"], ["stand", "happy"]], mishap: [["stand", "shocked"], ["stand", "worried"], ["laugh", "delighted"]], odd: [["think", "worried"], ["shrug", "calm"], ["laugh", "delighted"]],
};
/** How the one it is done to takes it, unless the movement has an answer of its own. */
const TAKEN: Partial<Record<MoveName, Take>> = { tickle: ["laugh", "delighted"], kneel: ["stand", "shocked"], pat: ["stand", "happy"], "blow-kiss": ["laugh", "delighted"], bow: ["nod", "happy"] };
/** What whoever does it feels. */
const FEELS: Record<Kind, Mood> = { fight: "angry", dance: "delighted", stunt: "proud", tender: "happy", mishap: "worried", odd: "calm" };
/** Hands held out to feel it, or a dance in it, as each of them pleases. */
const FALLEN: Record<Weather, readonly Take[]> = {
  clear: [["look-up", "happy"]], rain: [["shiver", "worried"], ["present", "worried"], ["dance", "delighted"]], snow: [["present", "delighted"], ["shiver", "worried"], ["look-up", "delighted"]], leaves: [["look-up", "happy"], ["present", "happy"]], petals: [["dance", "delighted"], ["present", "delighted"]], confetti: [["cheer", "delighted"], ["dance", "delighted"]],
  stars: [["look-up", "delighted"], ["present", "delighted"]], bubbles: [["jump", "delighted"], ["present", "delighted"]], fog: [["look-up", "worried"], ["shiver", "scared"]], things: [["panic", "shocked"], ["look-up", "shocked"], ["jump", "delighted"]],
};
/** Whoever does one of these goes on with it until there is something else for them. */
const GOES_ON: ReadonlySet<Action> = new Set(["sit", "sleep", "fall-over", "dance", "eat"]);
const LOUD: ReadonlySet<Motion> = new Set(["pop-in", "drop-in", "tip-over", "fall-off", "break", "grow", "vanish"]);
const BANGS: ReadonlySet<Burst> = new Set(["fireworks", "smoke", "sparks", "splash", "poof", "exclamation"]);
const CARRIES_ON = 1.2;

export interface Company { readonly cues: readonly Cue[]; readonly seedOf: (id: string) => number; readonly addressee: (cue: Cue) => string | undefined; readonly sideOf: (who: string, sight: Sight, into: number) => -1 | 1; readonly isKnown: (id: string) => boolean; /** Which way somebody topples. */ readonly topples: (who: string, into: number) => -1 | 1 }

const actorIn = ({ step }: Cue) => ("who" in step ? step.who : undefined);
export const partOf = (who: string, standing: Standing, { cues, seedOf, addressee, sideOf, isKnown, topples }: Company): Part => {
  const seed = seedOf(who);
  const isCast = standing === "cast";
  const beats: Beat[] = [{ from: -Infinity, action: "stand", mood: "calm", side: 1 }];
  const sights: { readonly from: number; readonly at: Sight }[] = [];
  const starts: { readonly from: number; readonly strength: number }[] = [];
  const [nods, whirls]: [number[], number[]] = [[], []];
  const last = () => beats.at(-1)!;
  let at: Sight = { kind: "front" };
  const look = (from: number, next: Sight) => { at = next; sights.push({ from, at }); };
  const beat = (from: number, action: Action, mood: Mood, speaksUntil?: number) => beats.push({ from, action, mood, speaksUntil, side: action === "fall-over" ? topples(who, from) : sideOf(who, at, from) });

  const isPerson = (id: string) => cues.some((one) => actorIn(one) === id) || isKnown(id);

  for (const [i, cue] of cues.entries()) {
    const { step: now, from, until } = cue;
    const luck = noise(seed * 1.7 + i * 7.3);
    const [quickly, later] = [from + 0.08 + luck * 0.3, noise(seed + i * 3.1)];
    const pick = <T>(all: readonly T[]) => all[Math.floor(noise(seed * 2.9 + i * 5.7) * all.length)]!;
    /** People who are asleep or on the ground do not notice much. */
    const isBusy = GOES_ON.has(last().action) && last().action !== "dance" && last().action !== "eat";
    const take = (time: number, [action, mood]: Take) => { if (isBusy) return; beat(time, action, mood); if (action !== "stand") beat(Math.max(time + 1, until + later * 0.5), "stand", mood); };
    const start = (time: number, strength: number) => { if (!isBusy) starts.push({ from: time, strength: strength * (0.55 + later * 0.6) * (isCast ? 1 : 0.7) }); };
    if (actorIn(cue) === who) {
      switch (now.kind) {
        case "say": case "act": {
          const to = addressee(cue);
          look(from - 0.05, now.action === "look-up" ? { kind: "sky" } : to && !(now.kind === "act" && (now.action === "dance" || now.action === "cheer")) ? { kind: "person", id: to } : { kind: "front" });
          beat(from, now.action ?? pick(TALKS[now.mood]), now.mood, now.kind === "say" ? until - 0.45 : undefined);
          if (now.mood === "shocked") start(from, 0.9);
          if (!GOES_ON.has(last().action)) beat(until, "stand", now.mood);
          break;
        }
        case "perform": {
          const mood = FEELS[kindOf(moveOf(now.move).id) ?? "odd"];
          look(from - 0.05, now.with ? { kind: "person", id: now.with } : { kind: "front" });
          beat(from, "stand", mood);
          break;
        }
        case "hold": look(from - 0.05, { kind: "front" }); beat(from, "stand", now.thing ? "happy" : last().mood); break;
        case "give": look(from - 0.05, { kind: "person", id: now.to }); beat(from, "stand", "happy"); beat(from + HANDS_OVER + 0.3, "stand", "delighted"); break;
        case "throw": look(from - 0.05, isPerson(now.to) ? { kind: "person", id: now.to } : { kind: "thing", id: now.to }); beat(from, "stand", "sly"); beat(until, "stand", "delighted"); break;
        case "brawl": look(from - 0.05, { kind: "person", id: now.with }); beat(from, "stand", "angry"); beat(until, "stand", "tired"); break;
        case "ride": look(from - 0.1, isPerson(now.on) ? { kind: "person", id: now.on } : { kind: "thing", id: now.on }); look(from + MOUNTS, { kind: "front" }); beat(from, "stand", "sly"); beat(from + MOUNTS, "stand", "delighted"); break;
        case "arrive": look(until - 0.3, { kind: "front" }); beat(until - 0.1, "wave", luck > 0.4 ? "delighted" : "happy"); beat(until + 1.1, "stand", "happy"); break;
        case "leave": beat(from, "stand", last().mood); break;
        case "move": look(from - 0.1, cues.some((one) => actorIn(one) === now.to) || now.to === who ? { kind: "person", id: now.to } : { kind: "front" }); beat(from, "stand", now.gait === "sneak" ? "sly" : now.gait === "run" ? "worried" : now.gait === "walk" ? last().mood : "delighted"); break;
        case "wear": {
          /** What they say next tells whether they like it. */
          const next = cues.slice(i + 1, i + 4).find((one) => actorIn(one) === who && "mood" in one.step)?.step;
          const mood: Mood = next && "mood" in next ? next.mood : pick(["delighted", "proud", "delighted"]);
          whirls.push(from); look(from - 0.4, { kind: "front" });
          beat(from - 0.3, "stand", "shocked"); beat(from + 0.55, "look-down", mood === "delighted" ? "happy" : mood); beat(from + 1.15, mood === "angry" || mood === "sad" ? "sulk" : "present", mood); beat(until + 0.2, "stand", mood);
          break;
        }
        case "become": look(from, { kind: "front" }); beat(from, "present", "proud"); beat(until + 0.3, "stand", "proud"); break;
        case "change": look(from, { kind: "front" }); start(from + 0.1, 0.8); beat(from, now.effect === "float" ? "swim" : "look-down", "shocked"); beat(until, "stand", now.effect === "float" ? "worried" : pick(["worried", "delighted", "proud"])); break;
      }
      continue;
    }
    switch (now.kind) {
      case "perform": {
        const { id } = moveOf(now.move);
        const [kind, blow] = [kindOf(id), blowsIn(cue).at(0)];
        const begins = from + (now.with ? GETS_THERE : 0);
        look(now.with === who ? from : quickly, { kind: "person", id: now.who });
        if (now.with === who) { const taken = Object.hasOwn(TAKEN, id) ? TAKEN[id as MoveName] : undefined; take(begins + 0.25, taken ?? ["stand", kind === "fight" ? "worried" : kind === "odd" || !kind ? "shocked" : "happy"]); break; }
        if (kind === "fight" && blow) start(blow.at + 0.04 + luck * 0.1, 0.85);
        if (kind) take((blow?.at ?? begins + 0.35) + 0.2 + later * 0.4, !isCast && kind === "dance" ? ["clap", "delighted"] : pick(DONE[kind]));
        break;
      }
      case "hold": if (now.thing) look(quickly, { kind: "person", id: now.who }); break;
      case "give": look(quickly, { kind: "person", id: now.who }); if (now.to === who) { take(from + GETS_THERE, ["stand", "delighted"]); look(from + HANDS_OVER + 0.35, { kind: "front" }); } else take(from + HANDS_OVER + later * 0.4, pick([["clap", "happy"], ["stand", "happy"], ["stand", "delighted"]])); break;
      case "throw": {
        const caught = isCaught(cues, i);
        look(quickly, { kind: "person", id: now.who });
        if (now.to === who) { take(from + HITS - 0.3, ["stand", "shocked"]); if (!caught) take(until + 0.2, ["stand", pick(["angry", "sad", "shocked"])]); break; }
        look(from + HITS - 0.36, isPerson(now.to) ? { kind: "person", id: now.to } : { kind: "thing", id: now.to });
        if (!caught) start(from + HITS + 0.05 + luck * 0.1, 0.6);
        take(from + HITS + 0.25 + later * 0.3, caught ? ["clap", "delighted"] : pick<Take>([["laugh", "delighted"], ["stand", "shocked"], ["laugh", "delighted"]]));
        break;
      }
      case "ride": {
        look(quickly, { kind: "person", id: now.who });
        if (now.on === who) { start(from + MOUNTS - 0.1, 1); take(from + MOUNTS, ["stand", "shocked"]); take(until, ["stand", pick(["tired", "worried", "delighted"])]); break; }
        take(from + MOUNTS + 0.3 + later * 0.6, pick<Take>([["laugh", "delighted"], ["cheer", "delighted"], ["clap", "happy"], ["stand", "shocked"]]));
        break;
      }
      case "brawl": {
        look(quickly, { kind: "person", id: now.who });
        if (now.with === who) { take(from, ["stand", "angry"]); take(until, ["stand", "tired"]); break; }
        start(from + GETS_THERE + luck * 0.15, 1);
        take(from + GETS_THERE + 0.5 + later * 0.5, pick(DONE.fight));
        break;
      }
      case "all": if (isCast) { if (now.action === "look-up") look(quickly, { kind: "sky" }); beat(from + luck * 0.28, now.action, now.mood); if (!GOES_ON.has(now.action)) beat(until + CARRIES_ON + later * 0.4, "stand", now.mood); } else if (now.action === "dance" || now.action === "cheer" || now.action === "clap") take(quickly + 0.3, ["clap", "delighted"]); break;
      case "say": {
        look(quickly, { kind: "person", id: now.who });
        const [action, mood] = pick(HEARD[now.mood]);
        const isMeant = addressee(cue) === who;
        if (isCast && (isMeant || luck > 0.45)) take(from + 0.45 + later * 0.4, [isMeant || luck > 0.7 ? action : "stand", mood]);
        if ((now.mood === "happy" || now.mood === "calm" || now.mood === "proud") && later > 0.55) nods.push(until - 0.35);
        if (now.mood === "angry" && isMeant) start(from + 0.25, 0.5);
        break;
      }
      case "act": { look(quickly, { kind: "person", id: now.who }); const seen = SEEN[now.action]; if (seen) take(from + 0.4 + later * 0.35, isCast ? pick(seen) : [pick(seen)[0] === "dance" ? "clap" : pick(seen)[0], pick(seen)[1]]); if (now.action === "fall-over") start(from + 0.32, 0.8); break; }
      case "arrive": look(quickly, { kind: "person", id: now.who }); take(until + later * 0.3, luck > 0.6 ? ["wave", "happy"] : ["stand", luck > 0.3 ? "happy" : "shocked"]); break;
      case "leave": look(quickly, { kind: "person", id: now.who }); if (luck > 0.55) take(from + 0.35, ["wave", luck > 0.8 ? "sad" : "happy"]); break;
      case "move": look(from + luck * 0.2, { kind: "person", id: now.who }); if (now.to === who && now.gait === "run") start(until - 0.35, 0.7); break;
      case "thing": {
        look(from + luck * 0.15, now.motion === "fly-away" && !isCast ? { kind: "sky" } : { kind: "thing", id: now.thing });
        const lands = LANDS_AFTER[now.motion] ?? 0.32;
        if (LOUD.has(now.motion)) start(from + lands + 0.03 + luck * 0.1, now.motion === "pop-in" || now.motion === "vanish" ? 0.6 : 1);
        const taken = STRUCK[now.motion];
        if (taken) take(from + lands + 0.4 + later * 0.3, pick(taken));
        break;
      }
      case "wear": look(quickly - 0.3, { kind: "person", id: now.who }); start(from + 0.08 + luck * 0.1, 0.6); take(from + 0.75 + later * 0.4, pick([["clap", "delighted"], ["laugh", "delighted"], ["stand", "shocked"], ["stand", "delighted"]])); break;
      case "become": look(quickly, { kind: "person", id: now.who }); take(from + 0.4 + later * 0.3, pick([["clap", "happy"], ["nod", "calm"], ["stand", "shocked"]])); break;
      case "change": look(quickly, { kind: "person", id: now.who }); start(from + 0.15 + luck * 0.15, 0.8); take(from + 0.6 + later * 0.3, pick<Take>(now.effect === "size" && now.level > 0 ? [["stand", "scared"], ["look-up", "shocked"]] : [["stand", "shocked"], ["laugh", "delighted"], ["point", "shocked"]])); break;
      case "paint": look(quickly, { kind: "house", place: now.place }); start(from + 0.1 + luck * 0.12, 0.45); take(from + 0.5 + later * 0.4, pick([["point", "delighted"], ["clap", "delighted"], ["stand", "shocked"], ["stand", "happy"]])); break;
      case "weather": look(quickly, { kind: "sky" }); if (isCast || luck > 0.4) take(from + 0.45 + later * 0.4, pick(FALLEN[now.weather])); break;
      case "burst": {
        if (now.at !== who) look(quickly, now.burst === "fireworks" ? { kind: "sky" } : cues.some((one) => actorIn(one) === now.at) ? { kind: "person", id: now.at } : { kind: "thing", id: now.at });
        if (BANGS.has(now.burst)) start(from + 0.06 + luck * 0.14, now.burst === "poof" ? 0.5 : 0.85);
        take(from + 0.35 + later * 0.35, pick(SPARKED[now.burst]));
        break;
      }
      case "sky": look(quickly, { kind: "sky" }); start(from + 0.1 + luck * 0.2, 0.4); take(from + 0.3 + later * 0.4, now.sky === "storm" ? ["shiver", "scared"] : now.sky === "underwater" && luck > 0.5 ? ["swim", "shocked"] : ["look-up", now.sky === "day" || now.sky === "sunset" ? "happy" : "shocked"]); break;
    }
  }
  const ends = cues.at(-1)?.until ?? 0;
  /** Nobody leaves without a little applause, and now and then somebody catches the eye of whoever watches. */
  if (!isCast) { beat(ends + noise(seed) * 0.5, "clap", "delighted"); }
  else if (noise(seed + 17) > 0.6) sights.push({ from: ends + 0.5, at: { kind: "front" } });
  const inOrder = beats.map((one, i) => ({ one, i })).sort((a, b) => a.one.from - b.one.from || a.i - b.i).map(({ one }) => one);
  return { beats: settled(inOrder, cues.filter((cue) => actorIn(cue) === who)), sights: [...sights].sort((a, b) => a.from - b.from), starts, nods, whirls };
};
/** Nothing that was still on its way to somebody comes between them and what they are told to do. */
const settled = (beats: readonly Beat[], own: readonly Cue[]) => beats.filter(({ from, speaksUntil, action }) => speaksUntil !== undefined || !own.some((cue) => (cue.step.kind === "say" || cue.step.kind === "act" || cue.step.kind === "perform") && from > cue.from && from < cue.until - 0.05 && action !== "fall-over"));
