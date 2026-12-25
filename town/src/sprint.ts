/** The race along Main Street: from the line to the flag and back, on foot. The page of whoever runs it keeps the time, and the town keeps the best. */
import { FASTEST } from "./footing.ts";
import { countedDeed, lifeOf, MOST_COINS, type Lives } from "./lives.ts";
import { FASTEST_PACE } from "./shop.ts";

/** On the map, which is the same as along the road here. */
export const TRACK = { line: 3, flag: 63, z: 2.6 } as const;
/** Metres there and back. */
export const TRACK_METRES = (TRACK.flag - TRACK.line) * 2;
/** Metres from the line or the flag at which somebody has reached it. */
const REACHED = 1.6;
/** Seconds. Whoever takes longer has gone to do something else. */
export const GIVEN_UP_AFTER = 90;
export const COUNTDOWN = 3;
/** Metres from the middle of the line at which they are counted in, along the road and across it, and above the ground. */
const [ON_THE_LINE, WIDE, OFF_THE_GROUND] = [1, 1.8, 1.5];

/** The seconds are those of the runner's own clock. */
export type Sprint =
  | { readonly phase: "waiting"; /** They set off before they were counted in. */ readonly isEarly?: boolean }
  | { readonly phase: "counting"; readonly startsAt: number }
  | { readonly phase: "out" | "back"; readonly startsAt: number }
  | { readonly phase: "done"; readonly seconds: number }
  | { readonly phase: "off"; /** What they are told. */ readonly why: string };
/** `up` is how far they are above the ground. */
interface Runner { readonly x: number; readonly z: number; readonly up: number; /** Somebody else has them just now. */ readonly isBusy: boolean }
export const ran = (sprint: Sprint, { x, z, up, isBusy }: Runner, time: number): Sprint => {
  if (sprint.phase === "done" || sprint.phase === "off") return sprint;
  const flies = up > OFF_THE_GROUND;
  if (sprint.phase === "waiting") return !isBusy && !flies && Math.abs(x - TRACK.line) < ON_THE_LINE && Math.abs(z - TRACK.z) < WIDE ? { phase: "counting", startsAt: time + COUNTDOWN } : sprint;
  const { startsAt } = sprint;
  if (isBusy) return { phase: "off", why: "Something else came up." };
  if (flies) return { phase: "off", why: "No flying. The flag was firm about it." };
  if (sprint.phase === "counting") return Math.abs(x - TRACK.line) > REACHED ? { phase: "waiting", isEarly: true } : time >= startsAt ? { phase: "out", startsAt } : sprint;
  if (time - startsAt > GIVEN_UP_AFTER) return { phase: "off", why: "The clock has gone home." };
  if (sprint.phase === "out") return x > TRACK.flag - REACHED ? { phase: "back", startsAt } : sprint;
  return x < TRACK.line + REACHED ? { phase: "done", seconds: Math.round((time - startsAt) * 10) / 10 } : sprint;
};

const leastSeconds = (pace: number) => (TRACK_METRES - REACHED * 4) / (FASTEST * pace);
/** Nobody is faster than what they wear, and the clock only shows tenths. */
export const isPossible = (seconds: number, pace = FASTEST_PACE) => Number.isFinite(seconds) && Math.abs(seconds * 10 - Math.round(seconds * 10)) < 1e-6 && seconds >= leastSeconds(pace) && seconds <= GIVEN_UP_AFTER;
export interface BestRun { readonly who: string; readonly seconds: number }
/** The fastest first. Whoever was as fast before stays in front. */
export const recordsIn = ({ lives }: Pick<Lives, "lives">): readonly BestRun[] => Object.entries(lives).flatMap(([who, { sprint }]) => (sprint ? [{ who, ...sprint }] : [])).sort((a, b) => a.seconds - b.seconds || a.at - b.at).map(({ who, seconds }) => ({ who, seconds }));

/** For running it at all, for being faster than ever before, and for taking the record from somebody else. */
export const [PAYS_FIRST, PAYS_BETTER, PAYS_RECORD] = [10, 3, 10];
/** In seconds, what it is measured against: their own best and everybody's, which may be the same. */
export interface Standing { readonly own?: number; readonly record?: number }
export const judged = (seconds: number, { own, record }: Standing) => {
  const [isBest, isRecord] = [own === undefined || seconds < own, record === undefined || seconds < record];
  return { isBest, isRecord, pays: (own === undefined ? PAYS_FIRST : isBest ? PAYS_BETTER : 0) + (isRecord && (record === undefined || own !== record) ? PAYS_RECORD : 0) };
};
export const inSeconds = (seconds: number) => `${seconds.toFixed(1)} seconds`;
/** Under this, it is written down among what they did. */
export const SPRINT = "sprint";
/** What a race comes to: whether it was their best or everybody's, and what it pays. Nothing, if they cannot have run it since the last one. */
export const sprinted = <Town extends Lives>(town: Town, { who, pace }: { readonly who: string; readonly pace: number }, seconds: number, at: number): { readonly town: Town; readonly isRecord: boolean } | undefined => {
  const before = lifeOf(town, who).sprint;
  if (!isPossible(seconds, pace) || (before && at - before.last < seconds)) return undefined;
  const { isBest, isRecord, pays } = judged(seconds, { own: before?.seconds, record: recordsIn(town)[0]?.seconds });
  const next = countedDeed(town, who, SPRINT);
  const life = lifeOf(next, who);
  return { isRecord, town: { ...next, lives: { ...next.lives, [who]: { ...life, coins: Math.min(MOST_COINS, life.coins + pays), sprint: isBest || !before ? { seconds, at, last: at } : { ...before, last: at } } } } };
};
