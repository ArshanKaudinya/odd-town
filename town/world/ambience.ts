/** What everything that moves or glows by itself goes by: the time, and how dark it is. */
import * as THREE from "three";

/** In seconds. Starts again every hour, so it stays fine enough for shaders. */
export const seconds = { value: 0 };
export const AN_HOUR = 3600;
/** How far the lamps are up, from 0 to 1. */
export const dusk = { value: 0 };
/** How often something that takes about so long fits into the hour, so that nothing jumps when the hour starts again. */
export const roundsOf = (length: number) => (Math.round(AN_HOUR / length) * Math.PI * 2) / AN_HOUR;

/** Moves something each time a picture is drawn, for as long as it is part of the scene. */
export const whenDrawn = (root: THREE.Object3D, move: (time: number) => void) => {
  const update = root.updateMatrixWorld;
  /** Comes before it is known what is in the picture, so what moves into it is not missed. */
  root.updateMatrixWorld = (force) => { move(seconds.value); update.call(root, force); };
};
