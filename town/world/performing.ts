/** Which movements everybody in a scene goes through, and when: their own, and those that are the answer to somebody else's. */
import { clamp } from "../../render/src/geometry.ts";
import { moveOf } from "../src/movements.ts";
import type { AnyMove, MoveName, Move } from "../src/moves.ts";
import { GETS_THERE, type Cue } from "../src/script.ts";
import { CONTACTS, type Contact } from "./contacts.ts";
import { DAZED } from "./brawling.ts";
import { leadsBack, playingOf, type Playing } from "./moving.ts";

export interface Performance {
  readonly playing: Playing; readonly partner?: string;
  /** Whoever kneels stays on their knee until then. */ readonly stays: number;
  /** It is what somebody else's movement does to them. */ readonly isAnswer: boolean;
}
/** Seconds after the beginning of their step at which a thing changes hands, leaves a hand, and gets there. */
const OFFERS = moveOf("offer").seconds;
export const HANDS_OVER = GETS_THERE + 0.5 * OFFERS;
const THROWS = moveOf("throw");
/** The share of a throw at which the hand opens, and the share of a catch at which hands close. */
const [LETS_GO, CATCHES] = [0.51, 0.42];
export const letsGo = (from: number, seconds: number) => from + LETS_GO * seconds;
export const FLIES_FOR = 0.5;
export const RELEASES = LETS_GO * THROWS.seconds;
export const HITS = RELEASES + FLIES_FOR;
/** A brawl is a cloud between these, counted from the beginning and from the end of its step. */
export const BRAWLS = { from: GETS_THERE * 0.8, until: 0.75 } as const;

/** Whether somebody has a thing in their hands right after it was thrown to them. */
export const isCaught = (cues: readonly Cue[], i: number) => { const [now, next] = [cues[i]!.step, cues[i + 1]?.step]; return now.kind === "throw" && next?.kind === "hold" && next.who === now.to && next.thing === now.thing; };
/** The movement a step is about, once whoever does it has got there. */
export const playedIn = ({ step, from, until }: Cue): Playing | undefined => {
  if (step.kind === "perform") return playingOf(moveOf(step.move), from + (step.with ? GETS_THERE : 0), until);
  if (step.kind === "give") return playingOf(moveOf("offer"), from + GETS_THERE, from + GETS_THERE + OFFERS);
  if (step.kind === "throw") return playingOf(THROWS, from, from + THROWS.seconds);
  return undefined;
};
export const contactOf = (id: string): Contact | undefined => (Object.hasOwn(CONTACTS, id) ? CONTACTS[id as MoveName] : undefined);
const roundsOf = ({ from, until, each }: Playing) => Array.from({ length: Math.max(1, Math.round((until - from) / each)) }, (_, i) => from + i * each);
export interface Blow { readonly at: number; readonly by: string; readonly to: string; readonly contact: Contact }
export const blowsIn = (cue: Cue): readonly Blow[] => {
  const { step } = cue;
  if (step.kind !== "perform" || !step.with) return [];
  const [playing, contact] = [playedIn(cue)!, contactOf(moveOf(step.move).id)];
  return contact?.lands ? roundsOf(playing).map((from) => ({ at: from + contact.from * playing.each, by: step.who, to: step.with!, contact })) : [];
};

const MOVES_ON: ReadonlySet<string> = new Set(["perform", "act", "move", "throw", "brawl", "ride", "arrive", "leave", "wear"]);
/** Whoever is down when everything is over stays there until the street has them again. */
const FOR_GOOD = 1e6;
export const performancesOf = (who: string, cues: readonly Cue[]): readonly Performance[] => {
  const goesOnUntil = (i: number) => cues.slice(i + 1).find(({ step }) => step.kind === "all" || ("who" in step && step.who === who && MOVES_ON.has(step.kind)) || (step.kind === "perform" && step.with === who && moveOf(step.move).answer))?.from ?? FOR_GOOD;
  const once = (move: AnyMove, from: number, partner: string): Performance => { const known: Move = moveOf(move); return { playing: playingOf(known, from, from + known.seconds), partner, stays: from + known.seconds, isAnswer: true }; };
  return cues.flatMap((cue, i): Performance[] => {
    const { step, from, until } = cue;
    const playing = playedIn(cue);
    if (step.kind === "brawl") return step.who === who || step.with === who ? [{ playing: playingOf(DAZED, until - BRAWLS.until, until - BRAWLS.until + DAZED.seconds), stays: 0, isAnswer: true }] : [];
    if (!playing || !("who" in step)) return [];
    if (step.who === who) return [{ playing, partner: step.kind === "perform" ? step.with : "to" in step ? step.to : undefined, stays: leadsBack(playing.move) ? playing.until : goesOnUntil(i), isAnswer: false }];
    if (step.kind === "give" && step.to === who) return [once("accept", from + GETS_THERE + 0.08, step.who)];
    if (step.kind === "throw" && step.to === who) return [isCaught(cues, i) ? once("catch", from + HITS - CATCHES * moveOf("catch").seconds, step.who) : once("reel-back", from + HITS, step.who)];
    if (step.kind !== "perform" || step.with !== who) return [];
    const { move: { id, answer }, each } = playing;
    if (!answer) return [];
    if (answer.move === id) return [{ playing, partner: step.who, stays: playing.until, isAnswer: true }];
    return roundsOf(playing).map((begins) => once(answer.move, begins + answer.at * each, step.who));
  });
};
export const isDoneAt = ({ playing: { from, until }, stays }: Performance, into: number) => into < from || into >= Math.max(until, stays);
export const shareAt = ({ from, until, each }: Playing, into: number) => { const now = clamp(into - from, 0, until - from - 1e-6); return (now % each) / each; };
