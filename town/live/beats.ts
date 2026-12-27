/** Plays the beats of one step of an odd job. All of it stays on the page: the town only hears when the step is done. */
import { clamp, lerp, smooth } from "../drawing/geometry.ts";
import type { Beat, Company, Line, Spot, Standing, Token } from "../src/beats.ts";
import type { GestureId } from "../src/footing.ts";
import { companyOf, type OddJob } from "../src/odd-jobs.ts";
import type { Burst } from "../src/script.ts";
import type { Lying } from "../world/world.ts";
import type { Talk } from "./talk.ts";

/** One's own character. */
export interface Player { readonly at: Spot; /** Metres a second. */ readonly speed: number; /** Low enough to reach what is on the ground. */ readonly isLow: boolean }
/** What there is to see and to do just now. */
export interface Scene {
  readonly told: string; readonly hint: string; readonly found: number; readonly wanted: number; readonly lying: readonly Lying[]; readonly goal?: Spot;
  /** What they can answer, if they are asked something. */ readonly answers: readonly string[]; /** Running makes it harder. */ readonly bestWalked: boolean; /** Just now they had better stand still. */ readonly bestStill: boolean;
}
export interface Listeners {
  readonly onFound: (found: number, wanted: number) => void; readonly onStartled: (token: Token) => void; readonly onPop: (burst: Burst | "dust", at: Spot) => void;
  readonly onSnore: () => void; readonly onGesture: (gesture: GestureId) => void; /** All of it is done, with the answer that is to be remembered. */ readonly onOver: (chose: number | undefined) => void;
}

/** Metres. */
const [WITHIN_REACH, THERE, AT_IT, ASKED_WITHIN] = [1.2, 1.7, 2.2, 4];
/** Metres from which something runs off: from anybody, and from somebody who is heard to run. */
const STARTLED_WITHIN = { anybody: 3.6, runners: 6.5 } as const;
/** Metres a second from which somebody is heard, and below which they stand still. */
const [RUNS_FROM, STILL_BELOW] = [4.6, 0.5];
/** How much quicker whatever came closer backs off again. */
const BACKS_OFF = 1.6;
/** Seconds between two remarks on the way, two clouds of dust and two things that are spilled. */
const [REMARKS_AFTER, DIGS_EVERY, SPILLS_EVERY] = [4, 1.1, 1.3];
const MOST_SPILLED = 6;
/** Metres at which something offended follows, from which it is worth following, and after which it has forgotten why. */
const COAX = { behind: 1.6, from: 2.8, forgets: 5.5, hears: 2.6 } as const;
/** How something that is after somebody runs: metres a second, with a spurt now and then, and how long it is pleased with itself. */
const TAG = { pace: 5.4, spurt: 8.6, every: 5, spurts: 0.9, touches: 0.9, gloats: 2.8, lagsAtMost: 13 } as const;
/** Seconds that somebody snores and does not, and after which whoever still moves is heard. */
const CREEP = { snores: 4.2, hushes: 2.4, heardAfter: 0.9 } as const;
/** Metres that the first who follows is behind, that each one after that is further back, and that they are to the left and the right in turn, so that nobody walks in front of the picture. */
const [BEHIND, APART, ASIDE] = [0.55, 0.5, 0.85];
/** From one footprint to the next. */
const [FOOTPRINT, FOOTPRINTS] = [0.25, 32];
/** Metres above the ground, and between two in a pile. */
const [OVERHEAD, PILED, BESIDE] = [2.15, 0.16, 0.85];
/** Metres that whoever stands about keeps from them. */
const MAKES_ROOM = 1.35;
/** Metres from which nobody walked here. */
const JUMPED = 4;

const apart = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.z - b.z);
const nearest = (at: Spot, spots: readonly Spot[]) => spots.reduce((best, one) => (apart(one, at) < apart(best, at) ? one : best));
const towards = (from: Spot, to: Spot, metres: number): Spot => { const by = Math.min(1, metres / Math.max(1e-6, apart(from, to))); return { x: lerp(from.x, to.x, by), z: lerp(from.z, to.z, by) }; };

/** How far they are with the beat they are at. */
interface Progress { found: readonly number[]; hops: number; calm: number; /** When it went quiet enough to begin. */ from?: number; said: number; remarks: number; hasRefused: boolean; token?: Spot; until: number }
const fresh = (): Progress => ({ found: [], hops: 0, calm: 0, said: 0, remarks: 0, hasRefused: false, until: 0 });
/** The same for a step. It is kept when they leave for something else and come back. */
interface Underway { nth: number; progress: Progress; chose?: number; readonly grown: Standing[]; isOver: boolean }

type Along = Pick<Company, "token" | "how"> & { readonly nths: readonly number[] };
const allOf = ({ token, how, count }: Company): Along => ({ token, how, nths: [...Array(count).keys()] });

export const createBeats = (talk: Talk, { onFound, onStartled, onPop, onSnore, onGesture, onOver }: Listeners) => {
  const steps = new Map<string, Underway>();
  /** What was planted for a job stays until that is done. */
  const gardens = new Map<string, Standing[]>();
  let footprints: Spot[] = [];
  let answered: number | undefined;

  const follow = (at: Spot) => {
    const last = footprints[0];
    if (last && apart(last, at) > JUMPED) footprints = [];
    if (!footprints[0] || apart(footprints[0], at) > FOOTPRINT) footprints = [{ x: at.x, z: at.z }, ...footprints.slice(0, FOOTPRINTS - 1)];
  };
  const behind = (at: Spot, nth: number): { readonly spot: Spot; readonly yaw: number } => {
    const metres = BEHIND + nth * APART;
    const [ahead, on] = [behindAt(at, metres - BEHIND), behindAt(at, metres)];
    const [long, side] = [Math.max(1e-6, apart(ahead, on)), nth % 2 ? -ASIDE : ASIDE];
    const spot = { x: on.x - ((ahead.z - on.z) / long) * side, z: on.z + ((ahead.x - on.x) / long) * side };
    return { spot, yaw: Math.atan2(at.x - spot.x, at.z - spot.z) };
  };
  const behindAt = (at: Spot, metres: number): Spot => {
    let [left, from] = [metres, at];
    for (const print of footprints) { const long = apart(from, print); if (long >= left) return towards(from, print, left); left -= long; from = print; }
    /** Nobody has come this way for so long, so they stand to the front. */
    return { x: from.x + left * 0.35, z: from.z + left };
  };
  /** `nths` tells those of a kind apart, in the order in which they go. */
  const along = (company: readonly Along[], at: Spot): Lying[] => {
    let inLine = 0;
    let overhead = 0;
    return company.flatMap(({ token, nths, how }) => nths.map((i): Lying => {
      const known = { key: `${token} ${i}`, token, isTaken: true, glides: true };
      if (how === "beside") return { ...known, x: at.x + BESIDE, z: at.z + 0.1 };
      if (how === "overhead") return { ...known, x: at.x, z: at.z, up: OVERHEAD + overhead++ * PILED };
      const { spot, yaw } = behind(at, inLine++);
      return { ...known, ...spot, yaw };
    }));
  };
  const standing = (all: readonly Standing[], before: (token: Token) => number): Lying[] => { const counted = new Map<Token, number>(); return all.map(({ token, x, z }) => { const nth = counted.get(token) ?? before(token); counted.set(token, nth + 1); return { key: `${token} ${nth}`, token, x, z, isTaken: true, glides: true }; }); };

  /** Whoever stands about looks at them, and makes room. */
  const looksAt = (one: Lying, at: Spot): Lying => {
    const away = apart(one, at);
    const { x, z } = away >= MAKES_ROOM ? one : away > 0.05 ? { x: at.x + ((one.x - at.x) * MAKES_ROOM) / away, z: at.z + ((one.z - at.z) * MAKES_ROOM) / away } : { x: at.x, z: at.z - MAKES_ROOM };
    return { ...one, x, z, yaw: Math.atan2(at.x - x, at.z - z) };
  };

  interface Turn { readonly isOver?: boolean; /** Before anything else that is to be said. */ readonly says?: readonly Line[]; readonly goal?: Spot; readonly lying?: readonly Lying[]; readonly found?: number; readonly wanted?: number; readonly told?: string; readonly hint?: string; readonly answers?: readonly string[]; readonly bestWalked?: boolean; readonly bestStill?: boolean }
  /** Goes on with one beat. `nth` is how many of a kind are along already. */
  const play = (beat: Beat, now: Progress, { at, speed, isLow }: Player, time: number, seconds: number, nth: (token: Token) => number): Turn => {
    switch (beat.kind) {
      case "gather": case "visit": {
        const { spots, token } = beat;
        const left = spots.flatMap((_, i) => (now.found.includes(i) ? [] : [i]));
        const reached = isLow ? left.find((i) => apart(at, spots[i]!) < (token ? WITHIN_REACH : THERE)) : undefined;
        if (reached !== undefined) {
          now.found = [...now.found, reached];
          if (token) onFound(now.found.length, spots.length);
        }
        const says = reached === undefined ? [] : (beat.kind === "gather" ? beat.says?.slice(now.found.length - 1, now.found.length) : beat.says?.[reached]) ?? [];
        const remaining = left.filter((i) => i !== reached);
        if (!remaining.length) return { isOver: true, says };
        const lying = token ? remaining.map((i): Lying => ({ key: `${token} ${nth(token) + i}`, token, ...spots[i]! })) : [];
        return { goal: nearest(at, remaining.map((i) => spots[i]!)), lying, found: now.found.length, wanted: spots.length, says };
      }
      case "chase": {
        const { spots, token, startledBy, says } = beat;
        const isHeard = isLow && (startledBy === "anybody" || speed > RUNS_FROM);
        if (isHeard && now.hops < spots.length - 1 && apart(at, spots[now.hops]!) < STARTLED_WITHIN[startledBy]) { onStartled(token); talk.say(says[now.hops++] ?? []); }
        const spot = spots[now.hops]!;
        if (isLow && apart(at, spot) < WITHIN_REACH) { onFound(1, 1); return { isOver: true }; }
        return { goal: spot, lying: [{ key: `${token} ${nth(token)}`, token, ...spot }], bestWalked: startledBy === "runners" };
      }
      case "wait": {
        const { spot, seconds: lasts, comes = [], says = [], digs } = beat;
        const isThere = isLow && apart(at, spot) < AT_IT;
        const before = now.calm;
        now.calm = isThere && speed < STILL_BELOW ? now.calm + seconds : Math.max(0, now.calm - seconds * BACKS_OFF);
        const next = says[now.said];
        if (next && now.calm >= next[0]) { now.said++; talk.say([next[1]]); }
        if (digs && Math.floor(now.calm / DIGS_EVERY) > Math.floor(before / DIGS_EVERY)) onPop("dust", { x: at.x + 0.2, z: at.z + 0.5 });
        if (now.calm >= lasts) return { isOver: true };
        /** They stand round in front, so that nobody has their back to them. */
        const out = 0.75 + comes.length * 0.2;
        const lying = comes.map(({ token, x, z }, i): Lying => {
          const share = smooth(clamp((now.calm - i * 0.25) / (lasts * (comes.length > 3 ? 0.3 : 0.75))));
          const angle = comes.length > 1 ? lerp(-1.9, 1.9, i / (comes.length - 1)) : 0;
          return { key: `${token} ${nth(token) + comes.slice(0, i).filter((one) => one.token === token).length}`, token, x: lerp(x, at.x + Math.sin(angle) * out, share), z: lerp(z, at.z + Math.cos(angle) * out, share), glides: true, isTaken: share > 0 };
        });
        return { ...(!isThere && { goal: spot }), lying };
      }
      case "coax": {
        const { token, from, refuses, then } = beat;
        now.token ??= from;
        const away = apart(at, now.token);
        if (!now.hasRefused && isLow && away < COAX.hears) { now.hasRefused = true; onStartled(token); talk.say(refuses); }
        if (now.hasRefused && away > COAX.from) now.token = towards(now.token, at, Math.min(away - COAX.behind, Math.max(speed, 2) * 1.25 * seconds));
        else if (now.hasRefused && away < COAX.behind * 0.8) now.token = towards(now.token, from, speed * seconds);
        if (apart(now.token, from) > COAX.forgets) { onFound(1, 1); return { isOver: true }; }
        return { goal: now.hasRefused ? then.to : from, lying: [{ key: `${token} ${nth(token)}`, token, ...now.token, glides: true, isTaken: now.hasRefused }], ...(now.hasRefused && { told: then.told, hint: then.hint }) };
      }
      case "tag": {
        const { token, from, to, says } = beat;
        if (isLow && apart(at, to) < THERE) return { isOver: true };
        now.token ??= from;
        if (apart(now.token, at) > TAG.lagsAtMost) now.token = towards(at, now.token, TAG.lagsAtMost);
        if (time > now.until) {
          now.token = towards(now.token, at, seconds * (time % TAG.every < TAG.spurts ? TAG.spurt : TAG.pace));
          if (isLow && apart(now.token, at) < TAG.touches) { now.until = time + TAG.gloats; onStartled(token); onPop("exclamation", at); talk.say([says[now.hops++ % says.length]!]); }
        }
        return { goal: to, lying: [{ key: `${token} ${nth(token)}`, token, ...now.token, glides: true, isTaken: true, yaw: Math.atan2(at.x - now.token.x, at.z - now.token.z) }] };
      }
      case "carry": return apart(at, beat.to) < THERE && isLow ? { isOver: true } : { goal: beat.to, bestWalked: true };
      case "creep": {
        const { to, snores, stirs, hush } = beat;
        if (isLow && apart(at, to) < THERE) return { isOver: true };
        /** What was said before is heard out first. */
        now.from ??= talk.quietFor(time) ? time : undefined;
        if (now.from === undefined) return { goal: to, bestWalked: true };
        const into = (time - now.from) % (CREEP.snores + CREEP.hushes) - CREEP.snores;
        if (into < 0) {
          if (time > now.until) { now.until = time - into; onSnore(); talk.say([snores[now.said++ % snores.length]!]); }
          return { goal: to, bestWalked: true };
        }
        if (isLow && into > CREEP.heardAfter && speed > STILL_BELOW && time > now.until) { now.until = time - into + CREEP.hushes; onPop("exclamation", at); talk.say([stirs[now.hops++ % stirs.length]!]); }
        return { goal: to, ...hush, bestStill: true };
      }
      case "ride": {
        if (isLow && apart(at, beat.to) < THERE) return { isOver: true };
        if (!now.found.length && apart(at, beat.past) < THERE) { now.found = [0]; talk.say(beat.says); }
        return { goal: now.found.length ? beat.to : beat.past };
      }
      case "ask": {
        const isAsked = isLow && apart(at, beat.spot) < ASKED_WITHIN;
        const chosen = answered === undefined || !isAsked ? undefined : beat.answers[answered];
        if (chosen) { onGesture(chosen.does); if (chosen.pops) onPop(chosen.pops, at); return { isOver: true, says: chosen.says }; }
        if (!isAsked) return { goal: beat.spot };
        /** First they hear what it is about. */
        return { answers: talk.hasMore() ? [] : beat.answers.map(({ label }) => label) };
      }
    }
  };
  /** Something grows wherever they spill. */
  const spill = (beat: Extract<Beat, { readonly kind: "carry" }>, now: Progress, grown: Standing[], { at, speed, isLow }: Player, seconds: number) => {
    if (!isLow || speed < RUNS_FROM) return;
    now.calm += seconds;
    if (now.calm < SPILLS_EVERY) return;
    now.calm = 0;
    if (grown.length < MOST_SPILLED) grown.push({ token: beat.spills, x: at.x, z: at.z });
    onPop("splash", at);
    const line = beat.says[now.hops++];
    if (line) talk.say([line]);
  };

  const next = (job: OddJob, step: number, player: Player, time: number, seconds: number): Scene | undefined => {
    const leg = job.legs[step]!;
    const key = `${job.id} ${step}`;
    const underway = steps.get(key) ?? { nth: 0, progress: fresh(), grown: gardens.get(job.id) ?? [], isOver: false };
    steps.set(key, underway);
    gardens.set(job.id, underway.grown);
    const beat = underway.isOver ? undefined : leg.beats[underway.nth];
    if (!beat) return undefined;
    const { progress, grown } = underway;
    const company = companyOf(job, step, underway.nth);
    const nth = (token: Token) => company.find((one) => one.token === token)?.count ?? 0;
    if (beat.kind === "carry") spill(beat, progress, grown, player, seconds);
    const turn = play(beat, progress, player, time, seconds, nth);
    const remark = beat.chatter?.[progress.remarks];
    if (remark && !turn.isOver && talk.quietFor(time) > REMARKS_AFTER) { progress.remarks++; talk.goOn([remark]); }
    const isLast = turn.isOver && step === job.legs.length - 1 && underway.nth === leg.beats.length - 1;
    talk.say([...(turn.says ?? []), ...(turn.isOver ? beat.ends ?? [] : [])]);
    if (turn.isOver) {
      if (beat.kind === "ask" && beat.isKept) underway.chose = answered;
      if (beat.pops) onPop(beat.pops, player.at);
      for (const one of beat.grows ?? []) if (grown.length < MOST_SPILLED) grown.push(one);
      Object.assign(underway, { nth: underway.nth + 1, progress: fresh() });
      if (underway.nth === leg.beats.length) {
        underway.isOver = true;
        if (isLast) gardens.delete(job.id);
        onOver(underway.chose);
      }
    }
    answered = undefined;
    if (turn.isOver && !underway.isOver) return next(job, step, player, time, 0);
    const now = (turn.isOver ? companyOf(job, step + 1, 0) : company).map(allOf);
    if (!turn.isOver && beat.kind === "gather" && beat.brings) {
      const { token, how } = beat.brings;
      const [known, found] = [now.findIndex((one) => one.token === token), progress.found.map((i) => nth(token) + i)];
      if (known < 0) now.push({ token, how, nths: found }); else now[known] = { token, how, nths: [...now[known]!.nths, ...found] };
    }
    const { told, hint } = beat;
    return {
      told: turn.told ?? told, hint: turn.hint ?? hint, found: turn.found ?? 0, wanted: turn.wanted ?? 1, answers: turn.answers ?? [], bestWalked: turn.bestWalked ?? false, bestStill: turn.bestStill ?? false, ...(turn.goal && { goal: turn.goal }),
      lying: [...(turn.lying ?? []), ...(turn.isOver && !isLast ? [] : standing(beat.beside ?? [], nth).map((one) => looksAt(one, player.at))), ...standing(grown, () => 0), ...along(now, player.at)],
    };
  };

  return {
    /** `chose` counts from 0. It holds for the next picture. */
    answer: (chose: number) => { answered = chose; },
    /** Goes on with the step that somebody is at, and answers what there is of it, or nothing if it is over. */
    next: (...now: Parameters<typeof next>) => { follow(now[2].at); return next(...now); },
    /** The town never heard of it, so it can be done again. */
    again: (job: string, step: number) => { steps.delete(`${job} ${step}`); },
  };
};
export type Beats = ReturnType<typeof createBeats>;
