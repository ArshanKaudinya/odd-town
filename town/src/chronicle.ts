/** Everything that ever happened between two moments. The town itself lets go of what it no longer needs. */
import { HOUR } from "./clock.ts";
import type { Happening } from "./happening.ts";
import { openTown, runTown, type Scene, type TownState } from "./town.ts";

export const chronicleOf = (until: number, ideas: readonly Happening[], opening: TownState = openTown()): Scene[] => {
  const scenes = new Map<string, Scene>(opening.log.map((scene) => [scene.id, scene]));
  for (let town = opening; town.time < until;) {
    town = runTown(town, Math.min(until, town.time + HOUR), ideas);
    for (const scene of town.log) if (scene.until <= town.time) scenes.set(scene.id, scene);
  }
  return [...scenes.values()].sort((a, b) => a.from - b.from);
};
