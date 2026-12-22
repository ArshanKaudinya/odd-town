/** The rhythms of a stiff toy: it snaps, holds dead still, hops and rattles. All are pure functions of time. */
import { clamp, lerp, noise } from "../../geometry.ts";

/** Reaches 1 with one small overshoot, like a joint clicking into place. */
export const click = (since: number, seconds: number) => (since <= 0 ? 0 : 1 - Math.exp((-5 * since) / seconds) * Math.cos((6 * since) / seconds));
/** A blow at 0 that rings and dies away. */
export const ring = (since: number, perSecond: number, fading: number) => (since <= 0 ? 0 : Math.exp(-fading * since) * Math.sin(2 * Math.PI * perSecond * since));
/** 0 at `from`, 1 at `peak`, 0 again at `until`. */
export const swell = (at: number, from: number, peak: number, until: number) => {
  const k = clamp(at < peak ? (at - from) / (peak - from) : (until - at) / (until - peak));
  return k * k * (3 - 2 * k);
};
export const wave = (t: number, perSecond: number, seed = 0) => Math.sin(2 * Math.PI * (perSecond * t + noise(seed)));

/** Moments that come about every `every` seconds, but never on a regular beat. */
const lastMoment = (t: number, every: number, seed: number) => {
  const startOf = (index: number) => (index + 0.55 * noise(index * 3.1 + seed)) * every;
  const slot = Math.floor(t / every);
  const index = t >= startOf(slot) ? slot : slot - 1;
  return { index, since: t - startOf(index) };
};
export const sinceLast = (t: number, every: number, seed: number) => lastMoment(t, every, seed).since;
/** Between -1 and 1: snaps to somewhere new about every `every` seconds and holds still in between. */
export const clicks = (t: number, every: number, seed: number, seconds = 0.3) => {
  const { index, since } = lastMoment(t, every, seed);
  const placeAt = (i: number) => noise(i * 7.7 + seed + 0.5) * 2 - 1;
  return lerp(placeAt(index - 1), placeAt(index), click(since, seconds));
};

export interface Hop {
  readonly index: number;
  /** 0 on the floor, then up to 1 as the feet come down again. */
  readonly flown: number;
  readonly height: number;
  /** How far the legs give way under a landing and the next push. */
  readonly squash: number;
}
/** Each hop starts on the floor and is in the air for its last `airShare`. */
export const hopAt = (since: number, every: number, airShare: number): Hop => {
  const index = Math.floor(since / every);
  const phase = since / every - index;
  const grounded = 1 - airShare;
  if (phase < grounded) return { index, flown: 0, height: 0, squash: Math.sin((Math.PI * phase) / grounded) };
  const flown = (phase - grounded) / airShare;
  return { index, flown, height: 4 * flown * (1 - flown), squash: 0 };
};
