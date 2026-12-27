/** The browser offers no 3D graphics: they are switched off, blocked or missing. Nothing of ours is broken then. */
export class NoGraphics extends Error {
  override readonly name = "NoGraphics";
  constructor() { super("this browser offers no 3D graphics"); }
}

/** Has to come before three.js, which gets the same graphics from the canvas afterwards, but writes missing ones to the console as errors. */
export const claimGraphics = (canvas: Pick<HTMLCanvasElement, "getContext">, wanted: WebGLContextAttributes) => { if (!canvas.getContext("webgl2", wanted)) throw new NoGraphics(); };
