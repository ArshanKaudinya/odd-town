import { useEffect, useEffectEvent, useRef } from "react";
import type { LiveTown } from "@/town/live/engine";
import { DownIcon, UpIcon } from "./icons";
import { isTyping } from "./typing";

type Way = 1 | -1;
const [RISES, SINKS, LANDS] = ["KeyR", "KeyC", "KeyV"];

/** For whoever wears wings: up and down for as long as a button or a key is held, and down to the ground with one press. */
export const Flying = ({ town, isUp }: { town: LiveTown; isUp: boolean }) => {
  /** The key or the finger that takes them up or down. */
  const held = useRef<string | number>(undefined);
  const hold = (by: string | number, way: Way) => { held.current = by; town.climb(way); };
  const letGo = (by: string | number) => { if (held.current !== by) return; held.current = undefined; town.climb(0); };
  const pressed = useEffectEvent((event: KeyboardEvent) => {
    if (event.metaKey || event.ctrlKey || event.altKey || isTyping(event)) return;
    const way = event.code === RISES || (isUp && event.code === "Space") ? 1 : isUp && event.code === SINKS ? -1 : undefined;
    if (!way && !(isUp && event.code === LANDS)) return;
    if (event.code === "Space" && event.target instanceof Element && event.target.closest("button, a")) return;
    event.preventDefault();
    if (event.repeat) return;
    if (way) hold(event.code, way); else town.land();
  });
  const released = useEffectEvent((event: KeyboardEvent) => letGo(event.code));
  const dropped = useEffectEvent(() => { if (held.current !== undefined) letGo(held.current); });
  useEffect(() => {
    document.addEventListener("keydown", pressed);
    document.addEventListener("keyup", released);
    window.addEventListener("blur", dropped);
    return () => { dropped(); document.removeEventListener("keydown", pressed); document.removeEventListener("keyup", released); window.removeEventListener("blur", dropped); };
  }, []);
  const holding = (way: Way) => ({
    onPointerDown: (event: React.PointerEvent<HTMLButtonElement>) => { if (event.button) return; event.currentTarget.setPointerCapture(event.pointerId); hold(event.pointerId, way); },
    onPointerUp: (event: React.PointerEvent) => letGo(event.pointerId),
    onPointerCancel: (event: React.PointerEvent) => letGo(event.pointerId),
    onLostPointerCapture: (event: React.PointerEvent) => letGo(event.pointerId),
    /** The space bar goes on taking them up afterwards. */
    onMouseDown: (event: React.MouseEvent) => event.preventDefault(),
    onContextMenu: (event: React.MouseEvent) => event.preventDefault(),
    /** Pressed without a finger or a mouse. */
    onClick: (event: React.MouseEvent) => { if (event.detail === 0) { town.climb(way); town.climb(0); } },
  });
  return <>
    <button type="button" className="lv-greeting is-toy is-held" {...holding(1)}><UpIcon />{isUp ? "Up" : "Fly"}<kbd>R</kbd></button>
    {isUp && <button type="button" className="lv-greeting is-toy is-held" {...holding(-1)}><DownIcon />Down<kbd>C</kbd></button>}
    {isUp && <button type="button" className="lv-greeting is-land" onMouseDown={(event) => event.preventDefault()} onClick={() => town.land()}>Land<kbd>V</kbd></button>}
  </>;
};
