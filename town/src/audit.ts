/** Checks a history from its record alone, without knowing how it was made. */
import type { Scene } from "./town.ts";

/** What is impossible in it, in words. */
export const problemsIn = (history: readonly Scene[]): string[] => {
  const problems: string[] = [];
  const known = new Map(history.map((scene) => [scene.id, scene]));
  if (known.size !== history.length) problems.push("two scenes share an id");
  const last = new Map<string, Scene>();
  for (const scene of [...history].sort((a, b) => a.from - b.from)) {
    if (!(scene.until > scene.from)) problems.push(`${scene.id} ends before it starts`);
    for (const who of new Set(scene.script.cast)) {
      const before = last.get(who);
      if (before && before.until > scene.from + 0.001) problems.push(`${who} is in ${before.id} and ${scene.id} at once`);
      last.set(who, scene);
    }
    for (const about of scene.because) {
      const cause = known.get(about);
      if (!cause) problems.push(`${scene.id} refers to ${about}, which never happened`);
      else if (cause.until > scene.from) problems.push(`${scene.id} refers to ${about} before it was over`);
    }
  }
  return problems;
};
