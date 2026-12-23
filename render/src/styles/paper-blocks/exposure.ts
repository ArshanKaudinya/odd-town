/**
 * When each puppet is touched. A stop-motion animator poses fast moves on every second or third frame and leaves a puppet
 * alone while nothing happens, so every exposure here is a decision: it starts on the word that causes a move and lasts as long as its mood allows.
 */
import { noise } from "../../geometry.ts";
import type { TimedShot } from "../../production.ts";
import type { Action, Beat, BodyPart, CastMember, Mood, Pace } from "../../story-spec.ts";
import { FPS } from "../../timing.ts";
import { TEMPERAMENTS } from "./temperament.ts";

/** Actions that never come to rest. */
const RESTLESS: ReadonlySet<Action> = new Set(["walk", "run", "cheer", "wave", "clap", "dance", "jump", "panic", "shiver", "laugh", "cry", "work", "eat", "swim", "refuse", "nod"]);
const BRISK_MOODS: ReadonlySet<Mood> = new Set(["delighted", "angry", "scared", "shocked", "happy"]);
/** How long a move takes to play out, and how many steps of the set's clock each of its poses is held. */
const PLAYED: Record<Pace, readonly [seconds: number, steps: number]> = { snap: [0.28, 1], quick: [0.42, 1], smooth: [0.75, 1], slow: [1.6, 2], springy: [0.8, 1], heavy: [0.85, 1] };
const WIND_UP_SECONDS = 0.14;
const SETTLING_SECONDS = 0.5;
const WALK_IN_SECONDS = 0.95;
const ATTITUDE_SECONDS = 0.26;

/** The clock of a whole set: the frame its first pose is shot on, and how many frames each pose lasts at least. */
export interface SetClock { readonly first: number; readonly step: 2 | 3 }
export const setClock = ({ shot: { cast, exhibits, acts = [] }, from }: TimedShot): SetClock => {
  const brisk = acts.some(({ does }) => does !== "look-at" && does !== "point-at") || exhibits.some(({ motion, beats = [] }) => motion !== "still" || beats.length > 0) || cast.some(({ action, mood, moodAfter, beats = [] }) =>
    RESTLESS.has(action) || BRISK_MOODS.has(moodAfter ?? mood) || beats.some(({ pace, repeats }) => repeats > 0 || pace === "snap" || pace === "quick" || pace === "springy"));
  return { first: Math.ceil(from * FPS - 1e-6), step: brisk ? 2 : 3 };
};
/** The moment a frame of the set was posed. */
export const posedAt = ({ first, step }: SetClock, frame: number) => (first + Math.floor(Math.max(0, frame - first) / step) * step) / FPS;

/** A way of standing that a puppet is popped into and left in. */
export interface Attitude { readonly at: number; readonly mood: Mood; readonly seed: number }
export interface Plan { /** Ascending moments at which this puppet gets a new pose. */ readonly exposures: readonly number[]; readonly attitudes: readonly Attitude[] }
interface Move { readonly from: number; readonly until: number; readonly steps: number }

const attitudesFor = ({ mood, moodAfter, level, levelAfter }: CastMember, { from, until, hitAt, index }: TimedShot, seed: number): Attitude[] => {
  const before = moodAfter || level === levelAfter ? mood : "calm";
  const after = moodAfter ?? mood;
  const attitudes: Attitude[] = [];
  let at = from;
  while (at < until) {
    const landed = at >= hitAt;
    const n = seed * 17 + index * 5.3 + attitudes.length;
    attitudes.push({ at, mood: landed ? after : before, seed: n });
    const next = at + TEMPERAMENTS[landed ? after : before].restless * (0.65 + 0.8 * noise(n));
    at = !landed && next > hitAt - ATTITUDE_SECONDS && before !== after ? hitAt : next;
  }
  return attitudes;
};
const movesOf = (beats: readonly Beat<BodyPart>[], until: number, spokenAt: (word: number) => number): Move[] => beats.map(({ at, pace, repeats }) => {
  const [seconds, steps] = PLAYED[pace];
  const start = spokenAt(at);
  return { from: start - WIND_UP_SECONDS, until: repeats > 0 ? until : start + seconds, steps };
});

export const planFor = (member: CastMember, timed: TimedShot, { first, step }: SetClock, seed: number, spokenAt: (word: number) => number): Plan => {
  const { from, until, hitAt } = timed;
  const attitudes = attitudesFor(member, timed, seed);
  const moves: Move[] = [
    { from, until: RESTLESS.has(member.action) ? until : from + (member.action === "walk-in" ? WALK_IN_SECONDS : SETTLING_SECONDS), steps: 1 },
    { from: hitAt - WIND_UP_SECONDS, until: hitAt + SETTLING_SECONDS, steps: 1 },
    ...attitudes.map(({ at }) => ({ from: at, until: at + ATTITUDE_SECONDS, steps: 1 })), ...movesOf(member.beats ?? [], until, spokenAt),
  ];
  const exposures: number[] = [];
  const last = Math.ceil(until * FPS);
  for (let frame = first; frame < last;) {
    const t = frame / FPS;
    exposures.push(t);
    const playing = moves.filter((move) => t >= move.from - 1e-6 && t < move.until);
    const mood = attitudes.findLast(({ at }) => at <= t + 1e-6)?.mood ?? member.mood;
    const steps = playing.length ? Math.min(...playing.map((move) => move.steps)) : Math.max(1, Math.round(TEMPERAMENTS[mood].rest / step));
    const interrupted = Math.min(...moves.filter((move) => move.from > t + 1e-6).map((move) => Math.ceil((move.from * FPS - first) / step - 1e-6)));
    const next = (frame - first) / step + steps;
    frame = first + Math.max((frame - first) / step + 1, Math.min(next, interrupted)) * step;
  }
  return { exposures, attitudes };
};
