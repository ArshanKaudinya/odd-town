/** Canvases that become textures. They are painted by the processor and thrown away once uploaded, because a machine has little memory. */
import * as THREE from "three";

export const blank = (width: number, height: number) => {
  const canvas = document.createElement("canvas");
  [canvas.width, canvas.height] = [width, height];
  return { canvas, g: canvas.getContext("2d", { willReadFrequently: true })! };
};
/** Gives a canvas's memory back at once instead of when the browser finds the time. */
export const discard = (canvas: HTMLCanvasElement) => { canvas.width = canvas.height = 0; };
/** A texture of something that is painted only once. */
export const textureOf = (canvas: HTMLCanvasElement) => {
  const map = new THREE.CanvasTexture(canvas);
  map.onUpdate = () => discard(canvas);
  return map;
};
