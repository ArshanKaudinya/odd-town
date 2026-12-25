/** Fingers, mouse, wheel and keys on the picture. What each of them does to the view is up to whoever listens. */

/** In shares of the picture, from its top left. */
export interface Spot { readonly x: number; readonly y: number }
/** Which keys are held down: how far to go across and back, round and up, and closer, each from -1 to 1. */
export interface Held { readonly across: number; readonly back: number; readonly round: number; readonly up: number; readonly closer: number; /** 1 to run. */ readonly runs: number }
export interface Controls {
  /** A hand stops whatever still moves, and is gone again. */ readonly touch: () => void; readonly letGo: () => void;
  /** One finger, or the left button. */ readonly drag: (from: Spot, to: Spot) => void;
  /** In radians. The right button, or two fingers that go the same way. */ readonly turn: (yaw: number, pitch: number) => void;
  /** Whether a drag turns, too, because there is somebody to go round. */ readonly goesRound: () => boolean;
  /** Two fingers that go apart or round each other. */ readonly pinch: (by: number, angle: number, from: Spot, to: Spot) => void;
  /** By a wheel or a trackpad. */ readonly zoom: (by: number, at: Spot) => void;
  readonly pointAt: (spot: Spot | undefined) => void; readonly press: (spot: Spot) => void; /** Comes after the `press` of the first of the two. */ readonly pressTwice: (spot: Spot) => void;
}
/** A press that gets no further than this from where it began, in pixels, is not a drag. A finger is less steady than a mouse. */
const STEADY = { mouse: 5, finger: 10 } as const;
/** How far two fingers move, in pixels, before it is clear what they want. */
const UNDECIDED = 12;
const [TWICE_WITHIN_MS, TWICE_NEAR] = [330, 26];
/** Even the shortest tap on a key does something. */
const KEY_LASTS_MS = 90;
/** Turns of a wheel this soon after each other belong together, and go one way. */
const ONE_SCROLL_MS = 160;
const [A_LINE, A_PAGE, MOST_AT_ONCE] = [18, 400, 160];
const [ZOOM_A_PIXEL, PINCH_A_PIXEL] = [0.0016, 0.011];
const [YAW_A_PIXEL, PITCH_A_PIXEL] = [0.0056, 0.0044];
const KEYS: Readonly<Record<string, Partial<Held>>> = {
  ArrowLeft: { across: -1 }, ArrowRight: { across: 1 }, ArrowUp: { back: -1 }, ArrowDown: { back: 1 }, KeyA: { across: -1 }, KeyD: { across: 1 }, KeyW: { back: -1 }, KeyS: { back: 1 },
  KeyQ: { round: -1 }, KeyE: { round: 1 }, PageUp: { up: 1 }, PageDown: { up: -1 }, Equal: { closer: 1 }, NumpadAdd: { closer: 1 }, Minus: { closer: -1 }, NumpadSubtract: { closer: -1 }, ShiftLeft: { runs: 1 }, ShiftRight: { runs: 1 },
};
/** Wherever keys mean something else already. */
const TYPES_OR_READS = "input, textarea, select, [contenteditable], dialog, aside, [inert]";

interface Pixels { readonly x: number; readonly y: number }
interface Pair { readonly a: Pixels; readonly b: Pixels }
const middleOf = ({ a, b }: Pair): Pixels => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
const apartIn = ({ a, b }: Pair) => Math.max(1, Math.hypot(a.x - b.x, a.y - b.y));
const angleBetween = (before: Pair, now: Pair) => { const turned = Math.atan2(now.a.y - now.b.y, now.a.x - now.b.x) - Math.atan2(before.a.y - before.b.y, before.a.x - before.b.x); return Math.atan2(Math.sin(turned), Math.cos(turned)); };
/** What two fingers are doing, once it is clear: going the same way, or apart and round each other. */
export const meantBy = (first: Pair, now: Pair): "turn" | "pinch" | undefined => {
  const [before, after] = [middleOf(first), middleOf(now)];
  const together = Math.hypot(after.x - before.x, after.y - before.y);
  const against = Math.max(Math.abs(apartIn(now) - apartIn(first)), (Math.abs(angleBetween(first, now)) * apartIn(first)) / 2);
  return Math.max(together, against) < UNDECIDED ? undefined : together > against ? "turn" : "pinch";
};

/** Listens on everything in `host`, so that a drag may begin on a sign and still move the picture. Presses on such buttons stay theirs. */
export const listen = (host: HTMLElement, { touch, letGo, goesRound, drag, turn, pinch, zoom, pointAt, press, pressTwice }: Controls) => {
  const fingers = new Map<number, Pixels>();
  const held = new Map<string, { readonly since: number; until?: number }>();
  const stop = new AbortController();
  let start: Pixels = { x: 0, y: 0 };
  let isDragging = false;
  let isTurning = false;
  /** More than one finger was on the picture, so none of them presses anything. */
  let wasPair = false;
  let pair: { readonly first: Pair; readonly last: Pair; readonly means?: "turn" | "pinch" } | undefined;
  let lastPress: { readonly at: number } & Pixels | undefined;
  let scroll: { readonly at: number; readonly isAcross: boolean } | undefined;
  let stretched = 1;
  const spotOf = ({ x, y }: Pixels): Spot => { const { left, top, width, height } = host.getBoundingClientRect(); return width && height ? { x: (x - left) / width, y: (y - top) / height } : { x: 0.5, y: 0.5 }; };
  const pixelsOf = ({ clientX, clientY }: { readonly clientX: number; readonly clientY: number }): Pixels => ({ x: clientX, y: clientY });
  const turnBy = (before: Pixels, now: Pixels) => turn((before.x - now.x) * YAW_A_PIXEL, (now.y - before.y) * PITCH_A_PIXEL);
  const moveBy = (before: Pixels, now: Pixels) => { if (isTurning || goesRound()) turnBy(before, now); else drag(spotOf(before), spotOf(now)); };
  const pairNow = (): Pair | undefined => { const [a, b] = [...fingers.values()]; return a && b && { a, b }; };
  const options = { signal: stop.signal };
  const on = <T extends keyof HTMLElementEventMap>(name: T, act: (event: HTMLElementEventMap[T]) => void) => host.addEventListener(name, act, { ...options, passive: false });
  const release = () => { if (fingers.size) touch(); fingers.clear(); held.clear(); [pair, isDragging] = [undefined, false]; host.classList.remove("is-held"); };

  on("pointerdown", (event) => {
    /** The other button of the same mouse. */
    if (fingers.has(event.pointerId)) return;
    if (!fingers.size) { [start, isDragging, wasPair, isTurning] = [pixelsOf(event), false, false, event.button !== 0 || event.shiftKey || event.altKey || event.ctrlKey]; touch(); }
    fingers.set(event.pointerId, pixelsOf(event));
    const both = pairNow();
    pair = both && { first: both, last: both };
    if (both) { wasPair = true; for (const id of fingers.keys()) host.setPointerCapture(id); }
  });
  const withPair = (now: Pair) => {
    const { first, last, means = meantBy(first, now) } = pair!;
    /** What they did until it was clear is not made up for, so nothing jumps. */
    pair = { first, last: now, means };
    if (!means) return;
    const [from, to] = [middleOf(last), middleOf(now)];
    if (means === "turn") turnBy(from, to); else pinch(apartIn(last) / apartIn(now), angleBetween(last, now), spotOf(from), spotOf(to));
  };
  on("pointermove", (event) => {
    const before = fingers.get(event.pointerId);
    if (!before) { if (event.pointerType === "mouse") pointAt(event.target instanceof HTMLButtonElement ? undefined : spotOf(pixelsOf(event))); return; }
    /** The button was let go where nobody could tell. */
    if (!event.buttons) { lift(event); return; }
    const now = pixelsOf(event);
    if (pair) { fingers.set(event.pointerId, now); const both = pairNow(); if (both) withPair(both); return; }
    if (!isDragging) {
      if (Math.hypot(now.x - start.x, now.y - start.y) < STEADY[event.pointerType === "mouse" ? "mouse" : "finger"]) return;
      isDragging = true;
      fingers.set(event.pointerId, now);
      host.setPointerCapture(event.pointerId);
      host.classList.add("is-held");
      pointAt(undefined);
      return;
    }
    fingers.set(event.pointerId, now);
    moveBy(before, now);
  });
  const lift = (event: PointerEvent) => {
    if (!fingers.delete(event.pointerId)) return;
    const both = pairNow();
    pair = both && { first: both, last: both };
    /** The finger that is left has to set out again before it moves anything. */
    const [left] = fingers.values();
    if (left) { [start, isDragging] = [left, false]; return; }
    host.classList.remove("is-held");
    const wasDragging = isDragging;
    isDragging = false;
    /** What the system takes away was not thrown. */
    if (event.type === "pointercancel") touch(); else letGo();
    if (wasDragging || wasPair || isTurning || event.type !== "pointerup" || event.target instanceof HTMLButtonElement) return;
    const now = { at: event.timeStamp, ...pixelsOf(event) };
    const isSecond = lastPress && now.at - lastPress.at < TWICE_WITHIN_MS && Math.hypot(now.x - lastPress.x, now.y - lastPress.y) < TWICE_NEAR;
    lastPress = isSecond ? undefined : now;
    (isSecond ? pressTwice : press)(spotOf(now));
  };
  on("pointerup", lift);
  on("pointercancel", lift);
  on("pointerleave", () => { if (!fingers.size) pointAt(undefined); });
  on("contextmenu", (event) => event.preventDefault());
  on("wheel", (event) => {
    event.preventDefault();
    const at = pixelsOf(event);
    /** A pinch on a trackpad arrives as a wheel with the control key held. */
    if (event.ctrlKey) return zoom(Math.exp(event.deltaY * PINCH_A_PIXEL), spotOf(at));
    const pixels = event.deltaMode === WheelEvent.DOM_DELTA_PAGE ? A_PAGE : event.deltaMode === WheelEvent.DOM_DELTA_LINE ? A_LINE : 1;
    const isAcross = scroll && event.timeStamp - scroll.at < ONE_SCROLL_MS ? scroll.isAcross : Math.abs(event.deltaX) > Math.abs(event.deltaY);
    scroll = { at: event.timeStamp, isAcross };
    const by = Math.max(-MOST_AT_ONCE, Math.min(MOST_AT_ONCE, (isAcross ? event.deltaX : event.deltaY) * pixels));
    if (isAcross) moveBy(at, { x: at.x - by, y: at.y }); else zoom(Math.exp(by * ZOOM_A_PIXEL), spotOf(at));
  });

  /** The page itself never grows, wherever on it somebody pinches. Safari tells a pinch on a trackpad in its own way. */
  const onPage = (name: string, act: (event: Event) => void) => document.addEventListener(name, act, { ...options, passive: false });
  onPage("wheel", (event) => { if ((event as WheelEvent).ctrlKey) event.preventDefault(); });
  onPage("gesturestart", (event) => { event.preventDefault(); stretched = 1; });
  onPage("gesturechange", (event) => {
    event.preventDefault();
    const { scale, clientX, clientY } = event as Event & { readonly scale: number; readonly clientX: number; readonly clientY: number };
    if (!fingers.size && host.contains(event.target as Node)) zoom(stretched / scale, spotOf({ x: clientX, y: clientY }));
    stretched = scale;
  });

  const inWindow = <T extends keyof WindowEventMap>(name: T, act: (event: WindowEventMap[T]) => void) => addEventListener(name, act, options);
  inWindow("keydown", (event) => {
    /** While one of these is held, macOS does not tell when another key is let go. */
    if (event.metaKey || event.ctrlKey || event.altKey) { held.clear(); return; }
    if (!KEYS[event.code] || event.defaultPrevented || host.closest("[inert]") || (event.target instanceof Element && event.target.closest(TYPES_OR_READS))) return;
    event.preventDefault();
    if (!event.repeat || !held.has(event.code)) held.set(event.code, { since: performance.now() });
  });
  inWindow("keyup", (event) => { const key = held.get(event.code); if (key) key.until = key.since + KEY_LASTS_MS; });
  inWindow("blur", release);
  document.addEventListener("visibilitychange", () => { if (document.hidden) release(); }, options);
  return {
    held: (): Held => {
      for (const [code, { until }] of held) if (until !== undefined && performance.now() > until) held.delete(code);
      const all = { across: 0, back: 0, round: 0, up: 0, closer: 0, runs: 0 };
      for (const code of held.keys()) for (const [way, by] of Object.entries(KEYS[code]!)) all[way as keyof Held] += by;
      return all;
    },
    stop: () => stop.abort(),
  };
};
