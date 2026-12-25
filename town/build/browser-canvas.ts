/** Stands in for @napi-rs/canvas when the engine is bundled for a browser. */
export const createCanvas = (width: number, height: number) => Object.assign(document.createElement("canvas"), { width, height });
/** The page loads its fonts itself. */
export const GlobalFonts = { registerFromPath: () => {} };
const { Path2D } = globalThis;
export { Path2D };
