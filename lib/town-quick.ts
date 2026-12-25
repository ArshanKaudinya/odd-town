/** The quick buttons at the bottom. Each keeps its place and its meaning until it is used, until it can no longer be done, or until others are asked for. */
import { isWorthwhile } from "../town/src/deeds.ts";
import { offersHere, type Now, type Offer } from "./town-offers.ts";

const SECRET = { kind: "secret", id: "secret", label: "Find a secret" } as const;
export type Quick = typeof SECRET | Offer;
export interface QuickNow extends Now { /** There is a secret within reach. */ readonly hasSecret: boolean; /** Neither behind a door nor asleep. */ readonly isOut: (who: string) => boolean }

/** As many as there are number keys within reach. */
const BUTTONS = 5;
const isPossible = (one: Quick, { life, time, hasSecret, isOut }: QuickNow): boolean => {
  switch (one.kind) {
    case "secret": return hasSecret;
    case "talk": return isOut(one.other);
    case "deed":
      if (one.other !== undefined && !isOut(one.other)) return false;
      if (one.gift !== life.holds?.id && one.deed.id === "give") return false;
      if (one.deed.id === "marry") return life.bonds.some(({ id, kind }) => id === one.other && kind === "engaged");
      return one.deed.id === "stop" ? life.habit !== undefined : isWorthwhile(life, one.deed, time);
  }
};
const possible = (now: QuickNow): readonly Quick[] => [SECRET, ...offersHere(now)].filter((one) => isPossible(one, now));
const isAmong = (all: readonly Quick[]) => ({ id }: Quick) => all.some((one) => one.id === id);

/** A whole new row. Whatever is not `shown` yet comes first, apart from the secret, which is always the first of all. */
export const dealt = (now: QuickNow, shown: readonly Quick[] = []): readonly Quick[] => {
  const all = possible(now);
  const isOld = (one: Quick) => one.kind !== "secret" && isAmong(shown)(one);
  return [...all.filter((one) => !isOld(one)), ...all.filter(isOld)].slice(0, BUTTONS);
};
/** The same row, with something else in the place of whatever was used or can no longer be done. The next secret looks like the last one, so its button stays. */
export const kept = (shown: readonly Quick[], now: QuickNow, used?: string): readonly Quick[] => {
  const isOver = (one: Quick) => !isPossible(one, now) || (one.kind !== "secret" && one.id === used);
  if (!shown.some(isOver)) return shown;
  return shown.reduce<readonly Quick[]>((row, one, i) => { const fresh = isOver(one) && possible(now).find((other) => !isAmong(row)(other)); return fresh ? row.with(i, fresh) : row; }, shown);
};
