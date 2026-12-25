import type { Happening } from "../src/happening.ts";
import { openTown, runTown } from "../src/town.ts";
import { createStage } from "./stage.ts";

/** Draws the town at any second, starting over from its opening. */
export const drawnAt = (canvas: Parameters<typeof createStage>[0], ideas: readonly Happening[] = []) => {
  const draw = createStage(canvas);
  return (second: number) => draw(runTown(openTown(), second, ideas), second);
};
