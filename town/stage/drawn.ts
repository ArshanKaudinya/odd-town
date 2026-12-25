import type { TownEvent } from "../src/events.ts";
import { openTown, runTown } from "../src/town.ts";
import { createStage, type View } from "./stage.ts";

/** Draws the town at any second, starting over from its opening. */
export const drawnAt = (canvas: Parameters<typeof createStage>[0], events: readonly TownEvent[] = []) => {
  const draw = createStage(canvas);
  return (second: number, view?: View) => draw(runTown(openTown(), second, events), second, view);
};
