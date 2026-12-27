/** What the town asks of the graphics card. */
export const GRAPHICS = { antialias: true, powerPreference: "high-performance" } as const satisfies WebGLContextAttributes;

/** Whether the browser gives this canvas 3D graphics, which it keeps from then on. They can be switched off, blocked or missing. */
export const claimsGraphics = (canvas: Pick<HTMLCanvasElement, "getContext">) => canvas.getContext("webgl2", GRAPHICS) !== null;
