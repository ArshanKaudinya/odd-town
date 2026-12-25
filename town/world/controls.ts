/** Fingers, mouse, wheel and keys on the picture. */
export interface Controls {
  readonly pan: (dx: number, dy: number) => void; readonly turn: (yaw: number, pitch: number) => void; readonly zoom: (by: number) => void;
  /** In shares of the picture, from its top left. */ readonly pointAt: (spot: { readonly x: number; readonly y: number } | undefined) => void;
  readonly press: (spot: { readonly x: number; readonly y: number }) => void;
}
/** A press that moves less than this, in pixels, is not a drag. */
const STEADY = 6;
const KEY_STEP = 60;
const KEYS: Record<string, readonly [number, number]> = { ArrowLeft: [KEY_STEP, 0], ArrowRight: [-KEY_STEP, 0], ArrowUp: [0, KEY_STEP], ArrowDown: [0, -KEY_STEP] };

export const listen = (canvas: HTMLCanvasElement, { pan, turn, zoom, pointAt, press }: Controls) => {
  const fingers = new Map<number, { readonly x: number; readonly y: number }>();
  const stop = new AbortController();
  let moved = 0;
  let isTurning = false;
  let pinch: { readonly apart: number; readonly angle: number } | undefined;
  const spotOf = ({ clientX, clientY }: PointerEvent) => { const { left, top, width, height } = canvas.getBoundingClientRect(); return { x: (clientX - left) / width, y: (clientY - top) / height }; };
  const on = <T extends keyof HTMLElementEventMap>(name: T, act: (event: HTMLElementEventMap[T]) => void, passive = true) => canvas.addEventListener(name, act, { signal: stop.signal, passive });

  on("pointerdown", (event) => {
    if (!fingers.size) { moved = 0; isTurning = event.button === 2 || event.shiftKey; }
    canvas.setPointerCapture(event.pointerId);
    fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
  });
  on("pointermove", (event) => {
    const before = fingers.get(event.pointerId);
    if (!before) { if (event.pointerType === "mouse") pointAt(spotOf(event)); return; }
    const [dx, dy] = [event.clientX - before.x, event.clientY - before.y];
    fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    moved += Math.abs(dx) + Math.abs(dy);
    if (fingers.size > 1) {
      const [a, b] = [...fingers.values()] as [{ x: number; y: number }, { x: number; y: number }];
      const now = { apart: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)), angle: Math.atan2(a.y - b.y, a.x - b.x) };
      if (pinch) { zoom(pinch.apart / now.apart); const turned = now.angle - pinch.angle; if (Math.abs(turned) < 1) turn(turned, 0); }
      pinch = now;
      moved = Math.max(moved, STEADY);
      return;
    }
    if (moved < STEADY) return;
    pointAt(undefined);
    if (isTurning) turn(-dx * 0.006, dy * 0.005); else pan(dx, dy);
  });
  const lift = (event: PointerEvent) => {
    if (!fingers.delete(event.pointerId)) return;
    pinch = undefined;
    if (fingers.size || moved >= STEADY || event.type !== "pointerup") return;
    press(spotOf(event));
  };
  on("pointerup", lift);
  on("pointercancel", lift);
  on("pointerleave", () => { if (!fingers.size) pointAt(undefined); });
  on("contextmenu", (event) => event.preventDefault(), false);
  on("wheel", (event) => { event.preventDefault(); zoom(Math.exp(event.deltaY * 0.0012)); }, false);
  on("keydown", (event) => {
    const step = KEYS[event.key];
    if (step) { event.preventDefault(); pan(...step); }
    else if (event.key === "+" || event.key === "=") zoom(0.8);
    else if (event.key === "-") zoom(1.25);
  }, false);
  return { isDragging: () => fingers.size > 0 && moved >= STEADY, stop: () => stop.abort() };
};
