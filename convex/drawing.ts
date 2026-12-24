/** How a reel is shared out among machines. All of it follows from one table, so a style that gets slower to draw needs one new number. */
import type { Style } from "../render/src/style-names.ts";

/**
 * Seconds one cloud machine takes to draw one frame of an ordinary scene. Some machines take twice as long as others.
 */
export const SECONDS_PER_FRAME: Record<Style, number> = { "blocky-toon": 1.2, "cartoon-3d": 1.5, "voxel-world": 1.3, "toy-diorama": 2.5, "paper-blocks": 0.3, "flat-storybook": 0.2 };

/** Daytona's starting plan allows 10 machines at once. Eight leaves room for a review and one to spare. */
export const MACHINES = 8;
/** How long one stretch should take. Convex stops an action after ten minutes, and a round also has to rent its machines and move files. */
const STRETCH_SECONDS = 240;
/** Opening a browser and building the first set. */
export const START_SECONDS = 30;
/** How long a machine may draw. A crowded scene takes twice as long as the one before it, so a stretch gets all the time there is. */
export const DRAWING_SECONDS = 420;
/** When an action gives up on its machines, whatever they are at. That leaves it time to have what is finished stored and to send the machines back. */
export const PATIENCE_SECONDS = 480;

export interface Stretch { readonly from: number; readonly frames: number }
/** Equal stretches, as many as fill every machine for one round or more. */
export const stretchesOf = (style: Style, frames: number): Stretch[] => {
  const count = MACHINES * Math.ceil((frames * SECONDS_PER_FRAME[style]) / (MACHINES * STRETCH_SECONDS));
  const startOf = (index: number) => Math.round((index * frames) / count);
  return Array.from({ length: count }, (_, index) => ({ from: startOf(index), frames: startOf(index + 1) - startOf(index) }));
};
