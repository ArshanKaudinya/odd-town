/** Chance that comes out the same on every device: the same words in, the same luck out. */
export interface Chance {
  readonly roll: () => number;
  readonly between: (low: number, high: number) => number;
  readonly pick: <T>(from: readonly T[]) => T;
  readonly shuffled: <T>(from: readonly T[]) => T[];
}

const hashOf = (words: string) => {
  let hash = 2166136261;
  for (let i = 0; i < words.length; i++) hash = Math.imul(hash ^ words.charCodeAt(i), 16777619);
  return hash >>> 0;
};

export const chanceFor = (...about: readonly (string | number)[]): Chance => {
  let state = hashOf(about.join("|"));
  const roll = () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
  const pick = <T>(from: readonly T[]) => from[Math.floor(roll() * from.length)]!;
  return {
    roll, pick,
    between: (low, high) => low + (high - low) * roll(),
    shuffled: (from) => from.map((one) => ({ one, at: roll() })).sort((a, b) => a.at - b.at).map(({ one }) => one),
  };
};
