/** Fingers, mouse, wheel and keys on the picture. */
interface Spot { readonly x: number; readonly y: number }
export interface Controls {
  /** In pixels. */ readonly pan: (dx: number, dy: number) => void; /** After a flick, in pixels a second. */ readonly fling?: (x: number, y: number) => void;
  readonly turn: (yaw: number, pitch: number) => void; /** `at` is what stays where it is. */ readonly zoom: (by: number, at?: Spot) => void;
  /** In shares of the picture, from its top left. */ readonly pointAt: (spot: Spot | undefined) => void;
  readonly press: (spot: Spot) => void; /** Comes after the `press` of the first of the two. */ readonly pressTwice?: (spot: Spot) => void;
}
/** A press that moves less than this, in pixels, is not a drag. */
const STEADY = 6;
const [TWICE_WITHIN_MS, TWICE_NEAR] = [330, 26];
const [KEY_STEP, KEY_TURN, KEY_PITCH] = [70, 0.16, 0.08];
/** A flick counts what happened this shortly before the finger was lifted. */
const FLICK_MS = 90;
const [YAW_A_PIXEL, PITCH_A_PIXEL] = [0.0062, 0.0046];

export const listen = (canvas: HTMLCanvasElement, { pan, fling, turn, zoom, pointAt, press, pressTwice }: Controls) => {
  const keys: Readonly<Record<string, () => void>> = {
    ArrowLeft: () => pan(KEY_STEP, 0), ArrowRight: () => pan(-KEY_STEP, 0), ArrowUp: () => pan(0, KEY_STEP), ArrowDown: () => pan(0, -KEY_STEP),
    a: () => pan(KEY_STEP, 0), d: () => pan(-KEY_STEP, 0), w: () => pan(0, KEY_STEP), s: () => pan(0, -KEY_STEP),
    q: () => turn(-KEY_TURN, 0), e: () => turn(KEY_TURN, 0), PageUp: () => turn(0, KEY_PITCH), PageDown: () => turn(0, -KEY_PITCH),
    "+": () => zoom(0.8), "=": () => zoom(0.8), "-": () => zoom(1.25),
  };
  const turns: Readonly<Record<string, () => void>> = { ArrowLeft: () => turn(-KEY_TURN, 0), ArrowRight: () => turn(KEY_TURN, 0), ArrowUp: () => turn(0, KEY_PITCH), ArrowDown: () => turn(0, -KEY_PITCH) };
  const fingers = new Map<number, Spot>();
  const stop = new AbortController();
  let moved = 0;
  let isTurning = false;
  let pinch: { readonly apart: number; readonly angle: number; readonly middle: Spot } | undefined;
  let trail: readonly { readonly at: number; readonly x: number; readonly y: number }[] = [];
  let lastPress: { readonly at: number; readonly x: number; readonly y: number } | undefined;
  const spotOf = ({ clientX, clientY }: { readonly clientX: number; readonly clientY: number }): Spot => { const { left, top, width, height } = canvas.getBoundingClientRect(); return { x: (clientX - left) / width, y: (clientY - top) / height }; };
  const on = <T extends keyof HTMLElementEventMap>(name: T, act: (event: HTMLElementEventMap[T]) => void, passive = true) => canvas.addEventListener(name, act, { signal: stop.signal, passive });

  on("pointerdown", (event) => {
    if (!fingers.size) { moved = 0; trail = []; isTurning = event.button !== 0 || event.shiftKey || event.altKey; fling?.(0, 0); }
    canvas.setPointerCapture(event.pointerId);
    fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    pinch = undefined;
  });
  on("pointermove", (event) => {
    const before = fingers.get(event.pointerId);
    if (!before) { if (event.pointerType === "mouse") pointAt(spotOf(event)); return; }
    const [dx, dy] = [event.clientX - before.x, event.clientY - before.y];
    fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    moved += Math.abs(dx) + Math.abs(dy);
    if (fingers.size > 1) {
      const [a, b] = [...fingers.values()] as [Spot, Spot];
      const now = { apart: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)), angle: Math.atan2(a.y - b.y, a.x - b.x), middle: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } };
      if (pinch) {
        zoom(pinch.apart / now.apart, spotOf({ clientX: now.middle.x, clientY: now.middle.y }));
        const turned = Math.atan2(Math.sin(now.angle - pinch.angle), Math.cos(now.angle - pinch.angle));
        turn(turned, (now.middle.y - pinch.middle.y) * PITCH_A_PIXEL);
      }
      pinch = now;
      moved = Math.max(moved, STEADY);
      return;
    }
    if (moved < STEADY) return;
    pointAt(undefined);
    if (isTurning) { turn(-dx * YAW_A_PIXEL, dy * PITCH_A_PIXEL); return; }
    pan(dx, dy);
    const at = event.timeStamp;
    trail = [...trail.filter((one) => at - one.at < FLICK_MS), { at, x: event.clientX, y: event.clientY }];
  });
  const lift = (event: PointerEvent) => {
    if (!fingers.delete(event.pointerId)) return;
    pinch = undefined;
    if (fingers.size || event.type !== "pointerup") return;
    if (moved >= STEADY) {
      const [first, last] = [trail[0], trail.at(-1)];
      if (first && last && last.at - first.at > 12 && event.timeStamp - last.at < FLICK_MS) fling?.(((last.x - first.x) / (last.at - first.at)) * 1000, ((last.y - first.y) / (last.at - first.at)) * 1000);
      return;
    }
    const now = { at: event.timeStamp, x: event.clientX, y: event.clientY };
    const isSecond = lastPress && now.at - lastPress.at < TWICE_WITHIN_MS && Math.hypot(now.x - lastPress.x, now.y - lastPress.y) < TWICE_NEAR;
    lastPress = isSecond ? undefined : now;
    if (isSecond && pressTwice) pressTwice(spotOf(event)); else press(spotOf(event));
  };
  on("pointerup", lift);
  on("pointercancel", lift);
  on("pointerleave", () => { if (!fingers.size) pointAt(undefined); });
  on("contextmenu", (event) => event.preventDefault(), false);
  on("wheel", (event) => {
    event.preventDefault();
    const pixels = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? 18 : 1;
    /** A pinch on a trackpad arrives as a wheel with the control key held. */
    if (event.ctrlKey) zoom(Math.exp(event.deltaY * 0.011), spotOf(event));
    else if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) turn(event.deltaX * pixels * 0.0028, 0);
    else zoom(Math.exp(Math.max(-160, Math.min(160, event.deltaY * pixels)) * 0.0014), spotOf(event));
  }, false);
  on("keydown", (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const act = (event.shiftKey && turns[event.key]) || keys[event.key.length === 1 ? event.key.toLowerCase() : event.key];
    if (act) { event.preventDefault(); act(); }
  }, false);
  return { isDragging: () => fingers.size > 0 && moved >= STEADY, stop: () => stop.abort() };
};
