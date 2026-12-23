/** What the lens keeps sharp: everybody, and whatever they handle or the story shows, wherever it goes. */
import type { Staged } from "../../director.ts";
import { dot, lerp, normalize, smooth, sub, type Vec3 } from "../../geometry.ts";

/** The nearest and furthest distances that must stay sharp. */
export interface Focus { readonly near: number; readonly far: number }
/** In metres before and behind them. */
const MARGIN = { before: 0.7, behind: 0.9 } as const;
/** Something that is growing or vanishing draws the focus along gently; at this scale it has all of it. */
const NOTICED = 0.5;
const CLOSEST = 0.2;

export const focusOn = ({ camera: { eye, target }, performers, things }: Pick<Staged, "camera" | "performers" | "things">): Focus => {
  const ahead = normalize(sub(target, eye));
  const distance = (at: Vec3) => dot(sub(at, eye), ahead);
  const people = performers.map(({ pose: { x, y, z } }) => distance([x, y + 0.6, z])).filter((away) => away > CLOSEST);
  const [nearest, furthest] = people.length ? [Math.min(...people), Math.max(...people)] : [distance(target), distance(target)];
  const shown = things.map(({ at }) => ({ away: distance([at[3]!, at[7]!, at[11]!]), noticed: smooth(Math.hypot(at[1]!, at[5]!, at[9]!) / NOTICED) })).filter(({ away }) => away > CLOSEST);
  const reaching = (from: number, bound: (...values: number[]) => number) => bound(from, ...shown.map(({ away, noticed }) => lerp(from, bound(from, away), noticed)));
  return { near: Math.max(CLOSEST, reaching(nearest, Math.min) - MARGIN.before), far: reaching(furthest, Math.max) + MARGIN.behind };
};
